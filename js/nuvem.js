/* Nuvem: o Supabase da própria pessoa. Lá ficam a fila de posts, o relógio que publica e o robô que responde.
   O painel só mostra e comanda. Quem posta e quem responde é a nuvem, mesmo com o computador desligado.
   Só existe com ~/.painel-reels/nuvem.json (endereço e chave pública). A pessoa entra com o e-mail e a senha dela,
   e as regras do banco (só administrador) é que protegem os dados: a chave pública sozinha não abre nada. */
(function () {
  'use strict';
  const N = PR.nuvem = { ativo: false, dentro: false, posts: [], stories: [], regras: [], numeros: new Map(), cfg: {}, segredos: {}, entregas: null, capas: new Set(), lido: 0, fora: '' };
  let url = '', chave = '', gaveta = '', sessao = null, renovando = null;

  /* ---------- Entrada. A sessão usa o mesmo formato da biblioteca do Supabase ---------- */
  const guardar = (s) => { sessao = s; try { s ? localStorage.setItem(gaveta, JSON.stringify(s)) : localStorage.removeItem(gaveta); } catch (e) { /* navegação privada */ } };
  const lerSessao = () => { try { return JSON.parse(localStorage.getItem(gaveta)); } catch (e) { return null; } };
  const erroDe = (t, extra) => Object.assign(new Error(t), extra);
  async function bater(caminho, op = {}) {
    try { return await fetch(url + caminho, op); } catch (e) { throw erroDe('Sem resposta da sua nuvem. Veja se a internet está funcionando.', { tipo: 'rede' }); }
  }
  async function pedirSessao(tipo, corpo) {
    const r = await bater('/auth/v1/token?grant_type=' + tipo, { method: 'POST', headers: { apikey: chave, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    const d = await r.json().catch(() => ({}));
    if (r.status >= 500 || r.status === 429) throw erroDe('A sua nuvem não respondeu agora. Tente de novo em instantes.', { tipo: 'rede' });
    if (!r.ok || !d.access_token) throw erroDe('E-mail ou senha não conferem.', { tipo: 'sessao' });
    guardar({ ...d, expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600) });
  }
  async function token() {
    sessao = lerSessao() || sessao; /* outra aba pode ter renovado */
    if (!sessao) throw erroDe('Entre de novo.', { tipo: 'sessao' });
    if (sessao.expires_at * 1000 < Date.now() + 60000) {
      renovando = renovando || pedirSessao('refresh_token', { refresh_token: sessao.refresh_token }).finally(() => { renovando = null; });
      await renovando;
    }
    return sessao.access_token;
  }
  async function falar(caminho, { metodo = 'GET', corpo, tipo, cab = {} } = {}) {
    const r = await bater(caminho, { method: metodo, headers: { apikey: chave, Authorization: 'Bearer ' + await token(), ...(corpo !== undefined ? { 'Content-Type': tipo || 'application/json' } : {}), ...cab }, body: corpo === undefined ? undefined : tipo ? corpo : JSON.stringify(corpo) });
    const d = await r.json().catch(() => null);
    if (r.status === 401) { guardar(null); throw erroDe('Sua entrada venceu. Entre de novo.', { tipo: 'sessao' }); }
    if (r.status >= 500 && !/^\/functions\//.test(caminho)) throw erroDe('A sua nuvem não respondeu agora. Tente de novo em instantes.', { tipo: 'rede', dados: d });
    if (!r.ok) throw erroDe((d && (d.erro || d.message || d.error)) || 'A nuvem recusou. Tente de novo.', { dados: d });
    return d;
  }
  const ler = (q) => falar('/rest/v1/' + q);
  const rpc = (nome, dados = {}) => falar('/rest/v1/rpc/' + nome, { metodo: 'POST', corpo: dados });
  /* Muda só se ainda estiver na etapa que a pessoa viu. Se o robô já pegou o post, nada é escrito por cima */
  async function mudar(id, dados, etapas) {
    const l = await falar(`/rest/v1/posts?id=eq.${id}${etapas ? `&status=in.(${etapas})` : ''}`, { metodo: 'PATCH', corpo: dados, cab: { Prefer: 'return=representation' } });
    if (!l.length) { N.atualizar().catch(() => {}); throw erroDe('Esse post mudou de etapa. Olhe de novo.'); }
    return l[0];
  }

  N.iniciar = async () => {
    const d = await PR.perguntar('/api/nuvem');
    if (!d || !d.url) return;
    url = d.url.replace(/\/+$/, ''); chave = d.chave; gaveta = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
    N.ativo = true; N.capas = new Set(d.capas);
    if (lerSessao()) try { await abrir(); } catch (e) { if (e.tipo === 'rede') { N.dentro = true; N.fora = e.message; } }
  };
  async function abrir() {
    if (await rpc('is_admin') !== true) { guardar(null); throw erroDe('Essa conta não tem acesso a este painel.', { tipo: 'sessao' }); }
    N.dentro = true;
    await N.atualizar();
  }
  N.entrar = async (email, senha) => { await pedirSessao('password', { email, password: senha }); await abrir(); };
  N.sair = () => { guardar(null); Object.assign(N, { dentro: false, posts: [], stories: [], regras: [], entregas: null, numeros: new Map() }); };

  /* ---------- Ler ---------- */
  const doisD = (n) => String(n).padStart(2, '0');
  const partes = (iso) => { const d = new Date(iso); return { dia: `${d.getFullYear()}-${doisD(d.getMonth() + 1)}-${doisD(d.getDate())}`, hora: `${doisD(d.getHours())}:${doisD(d.getMinutes())}` }; };
  const CAMPOS = 'id,created_at,format,title,status,scheduled_at,published_at,expires_at,caption,outbox_path,outbox_paths,ig_permalink,error,tt_status,tt_error,tt_caption,figurinha,source_url,source_account';
  const video = (c) => /\.mp4$/i.test(c || '');
  const assinados = new Map(); /* caminho -> {url, ate} */
  async function assinar(caminhos) {
    const faltam = [...new Set(caminhos.filter(Boolean))].filter((c) => !(assinados.get(c) && assinados.get(c).ate > Date.now()));
    if (!faltam.length) return;
    const l = await falar('/storage/v1/object/sign/outbox', { metodo: 'POST', corpo: { expiresIn: 7200, paths: faltam } });
    l.forEach((x) => { const u = x.signedURL || x.signedUrl; if (u) assinados.set(x.path, { url: `${url}/storage/v1${u}`, ate: Date.now() + 5400000 }); });
  }
  const link = (c) => (assinados.get(c) || {}).url || '';
  const capaDe = (id) => id.replace(/-/g, '').slice(0, 12);

  const ETAPA = { draft: 'aprovar', approved: 'aprovar', failed: 'aprovar', scheduled: 'agendado', publishing: 'agendado', published: 'publicado' };
  function virarVideo(p) {
    const clipe = 'n:' + p.id, capa = capaDe(p.id), m = N.numeros.get(p.id), quando = p.status === 'published' ? p.scheduled_at || p.published_at : p.scheduled_at;
    const mp4 = video(p.outbox_path) ? link(p.outbox_path) : '', imagem = p.outbox_path && !mp4 ? link(p.outbox_path) : '';
    PR.locais[clipe] = { mp4, webp: imagem || (N.capas.has(capa) ? `/api/capa?id=${capa}` : (PR.locais[clipe] || {}).webp || '') };
    const lista = p.format === 'carousel' && p.outbox_paths && p.outbox_paths.length > 1 ? p.outbox_paths.map((c) => ({ src: link(c), video: video(c) })) : null;
    if (lista && lista.every((x) => x.src)) PR.locais[clipe].slides = lista;
    const semMidia = !p.outbox_path && ['draft', 'failed'].includes(p.status);
    return {
      id: p.id, nuvem: true, titulo: p.title, legenda: p.caption || '', formato: p.format, clipe, temArquivo: !!(mp4 || imagem), etapa: '',
      estado: semMidia && p.status === 'draft' ? 'produzindo' : ETAPA[p.status], pct: 0,
      ...(quando && !['draft', 'failed', 'approved'].includes(p.status) ? partes(quando) : {}), saindo: p.status === 'publishing',
      obs: p.status === 'failed' ? `O Instagram não aceitou: ${p.error || 'sem motivo'}` : p.status === 'approved' ? 'Já aprovado. Entra na agenda sozinho em até 5 minutos, ou escolha o horário agora.' : '',
      link: p.ig_permalink || '', tiktok: p.tt_status || '', tiktokErro: p.tt_error || '', legendaTikTok: p.tt_caption || p.caption || '',
      ...(m ? { m: { alcance: m.views || 0, curtidas: m.likes, salvos: m.saves, comentarios: m.comments, envios: m.shares, janela: m.window_label, em24: (N.em24 || {})[p.id] } } : {})
    };
  }

  const NUMEROS_A_CADA = 300000;
  let numerosEm = 0, ocupada = null;
  N.atualizar = () => (ocupada = ocupada || ler_tudo().finally(() => { ocupada = null; }));
  async function ler_tudo() {
    if (!N.dentro) return;
    try {
      const comNumeros = Date.now() - numerosEm > NUMEROS_A_CADA;
      const [cfg, posts, regras, segredos, numeros] = await Promise.all([
        ler('settings?select=key,value'),
        ler(`posts?select=${CAMPOS}&status=not.in.(discarded,expired)&order=scheduled_at.desc.nullsfirst&limit=1000`),
        ler('automations?select=id,post_id,trigger,match_mode,keywords,dm_text,links,enabled,created_at&order=created_at.desc&limit=1000'),
        rpc('secret_status'),
        comNumeros ? ler('post_metrics?select=post_id,window_label,captured_at,views,likes,comments,saves,shares&order=captured_at.desc&limit=1000') : null
      ]);
      N.cfg = Object.fromEntries(cfg.map((x) => [x.key, x.value]));
      N.segredos = Object.fromEntries(segredos.map((x) => [x.key, x.updated_at]));
      N.regras = regras;
      if (numeros) { numerosEm = Date.now(); N.medidas = numeros; N.em24 = Object.fromEntries(numeros.filter((x) => x.window_label === '24h' && x.views != null).map((x) => [x.post_id, x.views])); N.numeros = new Map(); numeros.forEach((x) => { if (!N.numeros.has(x.post_id)) N.numeros.set(x.post_id, x); }); }
      await assinar(posts.flatMap((p) => [p.outbox_path, ...((p.format === 'carousel' && p.outbox_paths) || [])])).catch(() => {});
      N.linhas = new Map(posts.map((p) => [p.id, p]));
      N.posts = posts.filter((p) => p.format !== 'story').map(virarVideo);
      N.stories = posts.filter((p) => p.format === 'story').map((p) => ({ ...p, midia: link(p.outbox_path), video: video(p.outbox_path), ...(p.scheduled_at ? partes(p.scheduled_at) : {}) }));
      N.fora = ''; N.lido = Date.now();
    } catch (e) {
      if (e.tipo === 'sessao') { N.sair(); PR.estado.logado = false; PR.fecharJanelas(); PR.mostrar(); PR.avisar('Sua entrada venceu. Entre de novo: nada foi perdido.', { tipo: 'erro', ms: 8000 }); return; }
      N.fora = e.message; if (!N.lido) throw e;
    } finally { N.juntar(); }
  }
  /* Entrega o que leu para as telas: vídeos, horários e o estado da conexão */
  N.juntar = () => {
    if (!N.ativo || !PR.estado) return;
    const est = PR.estado, s = N.segredos, saude = N.cfg.vigia_saude || {}, hs = N.horarios();
    est.conexoes.instagram = N.fora && !N.lido ? est.conexoes.instagram : !(s.IG_TOKEN && s.IG_USER_ID) ? 'falta' : saude.chave && saude.chave !== 'ok' ? 'erro' : 'ok';
    if (hs.length) est.ritmo = { n: hs.length, das: hs[0], ate: hs.at(-1) };
    PR.producao.montar();
    fazerCapas();
  };
  N.horarios = () => (Array.isArray(N.cfg.slots) ? [...N.cfg.slots].sort() : []);
  /* Dois posts colados disputam o mesmo público: o painel deixa pelo menos 2 horas, ou o intervalo dos horários se for menor */
  N.folga = () => { const m = N.horarios().map((h) => +h.slice(0, 2) * 60 + +h.slice(3)); return Math.min(120, ...m.slice(1).map((x, i) => x - m[i])); };
  N.linha = (id) => N.linhas && N.linhas.get(id);

  /* Quem pediu a mensagem e quem já recebeu. São milhares de linhas: só lê com a aba aberta */
  N.lerEntregas = async () => {
    if (N.entregas && Date.now() - N.entregas.em < 60000) return;
    const l = [];
    for (let i = 0; i < 20; i++) { const p = await ler(`deliveries?select=id,automation_id,status,sent_at&order=id&limit=1000&offset=${i * 1000}`); l.push(...p); if (p.length < 1000) break; }
    const hoje = new Date().toDateString(), por = {}, comLink = new Set(N.regras.filter((r) => N.temLink(r)).map((r) => r.id));
    let enviadas = 0, dia = 0, fila = 0, parados = 0;
    l.forEach((x) => {
      if (x.status === 'sent') { enviadas++; por[x.automation_id] = (por[x.automation_id] || 0) + 1; if (x.sent_at && new Date(x.sent_at).toDateString() === hoje) dia++; }
      else if (['pending', 'enviando', 'failed'].includes(x.status) && comLink.has(x.automation_id)) fila++;
      else if (['pending', 'enviando', 'failed', 'aguardando'].includes(x.status) && !comLink.has(x.automation_id)) parados++;
    });
    N.entregas = { em: Date.now(), enviadas, hoje: dia, fila, parados, por };
  };
  /* O registro das mensagens, da mais nova para a mais antiga */
  N.ultimasDms = () => ler('deliveries?select=automation_id,status,error,created_at,sent_at&order=created_at.desc&limit=40');
  /* O robô só manda a mensagem se o link também estiver aberto na legenda do post */
  N.temLink = (r) => { const p = N.linha(r.post_id); return !!p && String(p.caption || '').includes('🔗'); };
  N.eventos = () => ler('events?select=at,kind,detail&order=at.desc&limit=30');

  /* ---------- Capas: tiradas do próprio vídeo e guardadas neste computador, porque depois de postar o arquivo sai da nuvem ---------- */
  const semCapa = new Set();
  let fazendo = false;
  async function fazerCapas() {
    if (fazendo) return;
    fazendo = true;
    try {
      for (let v; N.dentro && (v = N.posts.find((x) => x.temArquivo && !N.capas.has(capaDe(x.id)) && !semCapa.has(x.id)));) {
        semCapa.add(v.id);
        const l = PR.locais[v.clipe], capa = l.mp4 ? (await PR.lerVideo(l.mp4)).capa : await fetch(l.webp).then((r) => r.blob()).then((b) => PR.paraJpeg(b, 360, 0.8)).then((b) => URL.createObjectURL(b)).catch(() => '');
        if (!capa) continue;
        await PR.api('capa?id=' + capaDe(v.id), null, { method: 'PUT', headers: { 'X-Painel': '1' }, body: await (await fetch(capa)).blob() });
        N.capas.add(capaDe(v.id)); PR.locais[v.clipe].webp = capa; PR.producao.avisarTela();
      }
    } catch (e) { /* sem capa, o cartão mostra o ícone */ } finally { fazendo = false; }
  }

  /* ---------- Decidir ---------- */
  const fotoDe = (p) => ({ status: p.status === 'approved' ? 'draft' : p.status, scheduled_at: p.scheduled_at, expires_at: p.expires_at, caption: p.caption });
  const PODE = 'draft,approved,scheduled,failed';
  const depois = async (volta) => { await N.atualizar(); return { volta }; };
  /* A validade acompanha a data: post marcado para depois dela não pode vencer antes de sair */
  function horario(dia, hora, vence) {
    const t = new Date(`${dia}T${hora}:00`);
    if (!(t > Date.now() + 120000)) throw erroDe('Esse horário já passou. Escolha outro.');
    return { status: 'scheduled', scheduled_at: t.toISOString(), error: null, ...(vence && new Date(vence) < +t + 2 * 864e5 ? { expires_at: new Date(+t + 2 * 864e5).toISOString() } : {}) };
  }
  N.eMeu = (id) => N.ativo && N.posts.some((v) => v.id === id);
  N.agendar = async (x) => {
    const p = N.linha(x.id), antes = fotoDe(p);
    await mudar(x.id, { ...horario(x.dia, x.hora, p.expires_at), ...(x.legenda !== undefined ? { caption: x.legenda } : {}) }, PODE);
    return () => mudar(x.id, antes, PODE);
  };
  N.legenda = async (id, legenda) => { const antes = N.linha(id).caption; await mudar(id, { caption: legenda }, PODE); return depois(async () => { await mudar(id, { caption: antes }, PODE); await N.atualizar(); }); };
  N.tirar = async (id) => { const antes = fotoDe(N.linha(id)); await mudar(id, { status: 'draft', scheduled_at: null }, PODE); return depois(async () => { await mudar(id, antes, PODE); await N.atualizar(); }); };
  N.descartar = async (id) => { const antes = fotoDe(N.linha(id)); await mudar(id, { status: 'discarded' }, PODE); return depois(async () => { await mudar(id, antes, 'discarded'); await N.atualizar(); }); };
  N.storyPostado = async (id) => { const t = new Date().toISOString(), antes = fotoDe(N.linha(id)); await mudar(id, { status: 'published', published_at: t, scheduled_at: t }, PODE); return depois(async () => { await mudar(id, { ...antes, published_at: null }, 'published'); await N.atualizar(); }); };
  N.aprovarStories = async (ids) => { for (const id of ids) await mudar(id, { status: 'approved' }, 'draft,failed'); return depois(async () => { for (const id of ids) await mudar(id, { status: 'draft', scheduled_at: null }, 'approved,scheduled'); await N.atualizar(); }); };

  /* Post feito aqui (vídeo ou carrossel): sobe para a nuvem e entra na agenda. Se cair no meio, o post fica descartado e nada sai pela metade */
  N.enviar = async (v, { dia, hora, legenda }) => {
    if (PR.eYoutube(v)) throw erroDe('Este é do YouTube. Baixe e suba no seu canal.');
    const h = horario(dia, hora), slides = PR.slides(v.clipe), partes = [];
    for (const s of slides || [{ src: PR.locais[v.clipe].mp4, video: true }]) { const r = await fetch(s.src); if (!r.ok) throw erroDe('O arquivo não abriu. Tente de novo.'); partes.push({ ...s, arquivo: await r.blob() }); }
    if (partes.some((x) => x.arquivo.size > 50 * 1048576)) throw erroDe('Esse vídeo passa de 50 MB, o limite da nuvem.');
    const [p] = await falar('/rest/v1/posts', { metodo: 'POST', corpo: { format: slides ? 'carousel' : 'reel', title: v.titulo, caption: legenda, status: 'draft', expires_at: new Date(+new Date(h.scheduled_at) + 14 * 864e5).toISOString() }, cab: { Prefer: 'return=representation' } });
    const caminhos = partes.map((x, i) => `${p.id}/${slides ? 'slide_' + doisD(i + 1) : 'video'}.${x.video ? 'mp4' : 'jpg'}`);
    try {
      for (const [i, x] of partes.entries()) await falar('/storage/v1/object/outbox/' + caminhos[i], { metodo: 'POST', corpo: x.arquivo, tipo: x.video ? 'video/mp4' : 'image/jpeg' });
      await mudar(p.id, { ...h, outbox_path: caminhos[0], ...(slides ? { outbox_paths: caminhos } : {}) }, 'draft');
    } catch (e) { await mudar(p.id, { status: 'discarded' }).catch(() => {}); throw erroDe(`O ${slides ? 'carrossel' : 'vídeo'} não subiu e nada foi agendado. ${e.message}`, { tipo: e.tipo }); }
    return () => mudar(p.id, { status: 'discarded' }, PODE);
  };

  /* ---------- Ajustes e respostas ---------- */
  N.ajustar = async (key, value) => { await falar('/rest/v1/settings?on_conflict=key', { metodo: 'POST', corpo: { key, value, updated_at: new Date().toISOString() }, cab: { Prefer: 'resolution=merge-duplicates' } }); await N.atualizar(); };
  N.salvarRegra = async (id, dados) => { const l = await falar('/rest/v1/automations?id=eq.' + id, { metodo: 'PATCH', corpo: dados, cab: { Prefer: 'return=representation' } }); if (!l.length) throw erroDe('Essa resposta não existe mais.'); await N.atualizar(); };
  N.segredo = (k, v) => rpc('save_secret', { k, v });
  N.webhook = async () => { const l = await rpc('webhook_info'); return { url: url + '/functions/v1/ig-webhook', verificacao: (l && l[0] && l[0].verify_token) || '' }; };
  N.linkTikTok = () => rpc('tt_auth_url');
  N.funcao = async (nome, corpo) => { try { return await falar('/functions/v1/' + nome, { metodo: 'POST', corpo }); } catch (e) { return { ok: false, erro: e.message, ...(e.dados || {}) }; } };

  setInterval(() => { if (N.dentro && !document.hidden && Date.now() - N.lido > 28000) N.atualizar().catch(() => {}); }, 5000);
})();
