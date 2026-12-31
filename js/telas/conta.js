/* Instagram com a nuvem da pessoa ligada: resultados, mensagens, stories e ajustes de verdade (js/nuvem.js).
   Nada aqui publica nem responde: cada botão muda uma linha no banco, e a nuvem faz o resto. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR, N = PR.nuvem, P = PR.producao;
  let aba = 'resultados', todas = false, busca = '';
  const erro = (x) => PR.avisar(x.message, { tipo: 'erro' });
  const plural = (n, a, b) => `${PR.num(n)} ${n === 1 ? a : b}`;
  const quando = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const futuro = (iso) => iso && new Date(iso) > new Date();
  /* Faz, redesenha e oferece o desfazer quando existe */
  async function agir(fazer, texto, bt, espera = 'Salvando…') {
    try {
      const x = await (bt ? PR.ocupar(bt, espera, fazer) : fazer());
      PR.redesenhar();
      if (texto) PR.avisar(texto, x && x.volta ? { acao: 'Desfazer', ms: 8000, aoAgir: () => agir(x.volta) } : {});
      return true;
    } catch (e) { erro(e); return false; }
  }

  /* ---------- Entrar: e-mail e senha da própria nuvem da pessoa ---------- */
  PR.entrarNaNuvem = (r) => {
    document.title = 'Entrar · Painel de Reels';
    r.innerHTML = `<div class="login login-n"><p class="logo">${PR.LOGO}Painel de Reels</p><h1>Entre no seu painel</h1><p class="login-sub">É o mesmo e-mail e senha da sua nuvem. Só precisa uma vez neste navegador.</p>
      <form class="cartao" novalidate><div class="campo"><label for="ln-e">E-mail</label><input class="entrada" id="ln-e" type="email" autocomplete="username"></div><div class="campo"><label for="ln-s">Senha</label><input class="entrada" id="ln-s" type="password" autocomplete="current-password"></div><p class="msg-erro" role="alert"></p><button class="bt bt-vai">Entrar</button></form>
      <details class="ln-esq"><summary>Esqueci a senha</summary><p>Nada se perde: vídeos, agenda e mensagens continuam guardados. Abra o Claude na pasta do painel e escreva <strong>esqueci a senha do painel</strong>. Ele mostra onde clicar para criar outra.</p><button type="button" class="bt bt-mini">Copiar a frase</button></details></div>`;
    const f = $('form', r), e = $('#ln-e', r), s = $('#ln-s', r), msg = $('.msg-erro', r);
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); msg.innerHTML = '';
      if (!e.value.trim() || !s.value) { msg.innerHTML = icone('alerta') + '<span>Escreva o e-mail e a senha.</span>'; (e.value.trim() ? s : e).focus(); return; }
      try { await PR.ocupar($('button', f), 'Entrando…', async () => { await N.entrar(e.value.trim(), s.value); await PR.acervo.acertar(); }); s.value = ''; PR.mostrar(); } catch (x) { msg.innerHTML = icone('alerta') + `<span>${esc(x.message)}</span>`; s.focus(); }
    });
    $('.ln-esq button', r).addEventListener('click', () => navigator.clipboard.writeText('esqueci a senha do painel').then(() => PR.avisar('Frase copiada. Cole no seu Claude.'), () => PR.avisar('Não deu para copiar. Escreva a frase no seu Claude.', { tipo: 'erro' })));
    e.focus();
  };

  /* ---------- O que a pessoa precisa saber em qualquer tela ---------- */
  N.avisos = () => {
    const c = N.cfg, fora = [], ir = (acao) => ({ acao, rota: '#/instagram?aba=ajustes' }), falhou = N.posts.filter((v) => /^O Instagram não aceitou/.test(v.obs));
    if (N.fora) fora.push({ titulo: 'Sem contato com a sua nuvem', texto: 'O que está agendado continua saindo. Mostrando os últimos dados que vi.', ...ir('Ver') });
    if (c.paused === true) fora.push({ titulo: 'Tudo está pausado', texto: 'Nenhum post sai e nenhuma mensagem é enviada até você religar.', ...ir('Religar') });
    if (PR.estado.conexoes.instagram === 'erro') fora.push({ titulo: 'O Instagram desconectou', texto: 'A chave da Meta parou de funcionar. Cole uma nova em Ajustes.', ...ir('Resolver') });
    if (falhou.length) fora.push({ titulo: falhou.length === 1 ? `“${falhou[0].titulo}” não foi publicado` : `${falhou.length} posts não foram publicados`, texto: 'Veja o motivo e escolha outro horário.', acao: 'Ver', rota: `#/videos?abrir=${falhou[0].id}` });
    return fora;
  };

  /* ---------- Resultados ---------- */
  const mediana = (l) => { const o = [...l].sort((a, b) => a - b); return o.length ? o[Math.floor(o.length / 2)] : 0; };
  function resultados(r) {
    const med = mediana((N.medidas || []).filter((m) => m.window_label === '24h' && m.views != null).map((m) => m.views));
    const vs = N.posts.filter((v) => v.m).sort((a, b) => b.m.alcance - a.m.alcance), max = Math.max(1, ...vs.map((v) => v.m.alcance)), soma = (k) => vs.reduce((a, v) => a + (v.m[k] || 0), 0), nm = (x) => (x == null ? '—' : PR.num(x));
    const lido = N.medidas && N.medidas[0] ? new Date(N.medidas[0].captured_at) : null, hh = lido && lido.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (!vs.length) { r.append(el('<p class="vazio">Os números aparecem uma hora depois do primeiro post.</p>')); return; }
    r.append(el(`<div class="ig-kpis">${[['Visualizações', PR.num(soma('alcance')), `em ${plural(vs.length, 'post', 'posts')}`], ['Mediana em 24 horas', PR.num(med), 'metade dos posts passa disso'], ['Salvos', PR.num(soma('salvos')), `${PR.num(soma('envios'))} compartilhados`], ['Comentários', PR.num(soma('comentarios')), `${PR.num(soma('curtidas'))} curtidas`]].map(([a, b, c]) => `<div><span>${a}</span><b class="nums">${b}</b><small class="nums">${c}</small></div>`).join('')}</div>`));
    const lista = todas ? vs : vs.slice(0, 12);
    r.append(el(`<section class="ig-top" aria-labelledby="t-top"><div class="linha-t"><h2 id="t-top">Resultado por post</h2>${lido ? `<span class="dica nums">Atualizado ${lido.toDateString() === new Date().toDateString() ? 'às' : `em ${lido.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')}, às`} ${hh}</span>` : ''}</div><div class="ig-tab"><table><thead><tr><th scope="col">Post</th><th scope="col">Visualizações</th><th scope="col">Curtidas</th><th scope="col">Salvos</th><th scope="col">Comentários</th><th scope="col">Compartilhados</th><th scope="col">Perto dos outros</th></tr></thead><tbody>${lista.map((v) => { const x = med && v.m.em24 != null ? v.m.em24 / med : null; return `<tr data-anima><td><a href="#/videos?abrir=${v.id}"><span data-mini="${v.id}"></span><span><strong>${esc(v.titulo)}</strong><small>${v.dia ? PR.dataCurta(v.dia) : ''}</small></span></a></td><td class="ig-barra" data-r="Visualizações"><b class="nums">${PR.num(v.m.alcance)}</b><i style="--k:${v.m.alcance / max}"></i></td><td class="nums" data-r="Curtidas">${nm(v.m.curtidas)}</td><td class="nums" data-r="Salvos">${nm(v.m.salvos)}</td><td class="nums" data-r="Comentários">${nm(v.m.comentarios)}</td><td class="nums" data-r="Compartilhados">${nm(v.m.envios)}</td><td data-r="Perto dos outros">${x == null ? '<small>depois de 24h</small>' : `<b class="ct-x nums ${x >= 3 ? 'bom' : ''}">${x.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}x</b>`}</td></tr>`; }).join('')}</tbody></table></div>${vs.length > 12 ? `<button type="button" class="bt bt-mini" data-todas>${todas ? 'Ver menos' : `Ver todos os ${vs.length}`}</button>` : ''}</section>`));
    r.append(el('<p class="dica dm-regra">Posts dos últimos 3 dias se atualizam a cada meia hora. Os mais antigos, algumas vezes por dia. “Perto dos outros” compara as primeiras 24 horas de cada post: acima de 3x, o assunto merece outro.</p>'));
    PR.miniaturas(r, (id) => N.posts.find((v) => v.id === id));
    const b = $('[data-todas]', r); b && b.addEventListener('click', () => { todas = !todas; PR.redesenhar(); });
  }

  /* ---------- Mensagens: cada post tem a palavra e a resposta dele ---------- */
  const bytes = (t) => new TextEncoder().encode(t).length;
  const nomeDe = (x) => { const p = N.linha(x.post_id); return p ? p.title : 'Post que saiu da lista'; };
  function editar(x) {
    const links = (x.links || []).map((l) => (typeof l === 'string' ? { url: l } : l)).filter((l) => l && l.url);
    const d = PR.janela(`<form class="ct-ed" novalidate><h2>${esc(nomeDe(x))}</h2>
      <div class="campo"><label for="cr-p">Quem comentar</label><input class="entrada" id="cr-p" autocomplete="off" value="${esc((x.keywords || []).join(', '))}" aria-describedby="cr-pd"><small id="cr-pd">Separe com vírgula.</small></div>
      <div class="campo"><label for="cr-t">Recebe no direct</label><textarea class="entrada" id="cr-t" rows="12">${esc(x.dm_text)}</textarea><small id="cr-c" class="nums"></small></div>
      ${links.length ? `<p class="dica">Links que vão junto: ${links.map((l) => esc(l.label || l.url)).join(', ')}.</p>` : ''}<p class="msg-erro" role="alert"></p>
      <div class="bts"><button class="bt bt-vai">Salvar</button></div></form>`, { rotulo: 'Mudar a resposta' });
    const t = $('#cr-t', d), c = $('#cr-c', d), msg = $('.msg-erro', d), contar = () => { const n = bytes(t.value); c.textContent = n > 850 ? 'Está longa. O Instagram corta: os últimos parágrafos sem link podem não ir.' : ''; };
    t.addEventListener('input', contar); contar();
    $('form', d).addEventListener('submit', async (e) => {
      e.preventDefault();
      const palavras = [...new Set($('#cr-p', d).value.split(/[,;\n]/).map((p) => p.trim()).filter(Boolean))], texto = t.value.trim();
      if (!texto || (!palavras.length && x.match_mode !== 'any')) { msg.innerHTML = icone('alerta') + `<span>${texto ? 'Escreva pelo menos uma palavra.' : 'Escreva a mensagem.'}</span>`; return; }
      if (await agir(() => N.salvarRegra(x.id, { keywords: palavras, dm_text: texto }), 'Resposta salva.', $('.bt-vai', d))) d.fechar();
    });
  }
  /* O que houve com cada pedido, em palavras de gente */
  let regAberto = false;
  const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const situacaoDm = (x, g) => (x.status === 'sent' ? ['ct-bom', 'Enviada'] : x.status === 'skipped' ? ['', 'Não precisou'] : !g || !N.temLink(g) ? ['ct-ruim', 'Parada'] : x.status === 'failed' ? ['ct-ruim', 'Não saiu'] : x.status === 'aguardando' ? ['', 'Esperando a pessoa'] : x.status === 'enviando' ? ['', 'Enviando'] : ['', 'Na fila']);
  function mensagens(r) {
    const c = N.cfg, e = N.entregas, ligadas = N.regras.filter((x) => x.enabled).length;
    r.append(el('<div class="linha-t dm-topo"><div><h2>Mensagens automáticas</h2><p class="apoio">Quem comenta a palavra recebe o passo a passo no direct.</p></div></div>'));
    const pausa = [c.ig_limite_ate, c.dm_descanso_ate].filter(futuro).sort().at(-1), num = e ? `${PR.num(e.hoje)} hoje · ${PR.num(e.fila)} na fila · ${PR.num(e.enviadas)} em 14 dias${e.parados ? ` · ${plural(e.parados, 'parado', 'parados')}` : ''}` : 'Contando…', uso = c.ig_uso && c.ig_uso.uso;
    const parado = c.paused === true ? 'Tudo está pausado. Religue em Ajustes.' : c.dm_ligada === false ? 'As mensagens estão desligadas na sua nuvem.' : pausa ? `O Instagram pediu uma pausa. Volta sozinho em ${quando(pausa)}.` : '';
    r.append(el(parado ? `<div class="dm-aviso">${icone('alerta')}<span>${parado}</span><small class="nums">${num}</small></div>` : `<p class="dm-vivo" role="status"><i></i><span><strong>Respondendo.</strong> Funciona com o computador desligado.</span><small class="nums">${num}</small></p>`));
    if (e && e.parados) r.append(el('<p class="dica">Parados são pedidos de posts sem o link com 🔗 na legenda. Eles não saem.</p>'));
    const reg = el(`<details class="cartao ct-reg"><summary><strong>Registro das mensagens</strong> <small>últimas 40${uso != null ? ` · ${Math.round(uso)}% do limite do Instagram em uso` : ''}</small></summary><ul class="ct-ev"></ul></details>`);
    const lerReg = async () => {
      const ul = $('.ct-ev', reg); if (!ul.children.length) ul.innerHTML = '<li class="dica">Lendo…</li>';
      try { const l = await N.ultimasDms(); ul.innerHTML = l.map((x) => { const g = N.regras.find((y) => y.id === x.automation_id), [cor, t] = situacaoDm(x, g); return `<li><small class="nums">${quando(x.sent_at || x.created_at)}</small><span><b class="${cor}">${t}</b> ${g ? `“${esc((g.keywords || [])[0] || 'qualquer coisa')}” em ${esc(nomeDe(g))}` : ''}${x.error || t === 'Parada' ? `<small>${t === 'Parada' ? 'A legenda desse post não tem o link com 🔗' : esc(maiuscula(x.error).slice(0, 160))}</small>` : ''}</span></li>`; }).join('') || '<li class="dica">Nenhuma mensagem ainda.</li>'; } catch (x) { ul.innerHTML = `<li class="dica">${esc(x.message)}</li>`; }
    };
    reg.open = regAberto; if (regAberto) lerReg();
    reg.addEventListener('toggle', () => { if (reg.open !== regAberto) { regAberto = reg.open; if (regAberto) lerReg(); } });
    r.append(reg);
    if (!N.regras.length) { r.append(el('<p class="vazio">Nenhuma resposta ainda. Quando um post tiver palavra-chave, ela aparece aqui.</p>')); return; }
    r.append(el(`<div class="linha-t"><span class="dica nums">${plural(ligadas, 'ligada', 'ligadas')} de ${N.regras.length}</span><div class="campo ct-busca"><label class="so-leitor" for="cr-b">Procurar</label><input class="entrada" id="cr-b" type="search" placeholder="Procurar post ou palavra" value="${esc(busca)}"></div></div>`));
    const ul = el('<ul class="dm-l"></ul>'), mais = el('<button type="button" class="bt bt-mini ct-mais"></button>');
    r.append(ul, mais);
    const nota = (x) => { const p = N.linha(x.post_id), ev = e && e.por[x.id]; return [ev ? plural(ev, 'enviada', 'enviadas') : '', x.enabled && p && !N.temLink(x) ? '<em>Não envia: a legenda do post não tem o link com 🔗</em>' : x.enabled && p && p.status !== 'published' ? 'Começa quando o post sair' : ''].filter(Boolean).join(' · '); };
    const pintar = () => {
      const q = busca.trim().toLowerCase(), l = N.regras.filter((x) => !q || (nomeDe(x) + ' ' + (x.keywords || []).join(' ')).toLowerCase().includes(q)).sort((a, b) => b.enabled - a.enabled), vis = todas || q ? l : l.slice(0, 12);
      ul.innerHTML = vis.map((x) => `<li class="cartao" data-r="${x.id}"><button type="button" class="dm-abre"><span class="dm-ic">${icone('comentario')}</span><span class="dm-x"><strong>Quem comenta <b>${(x.keywords || []).map(esc).join('</b> ou <b>') || 'qualquer coisa'}</b></strong><span>${esc(nomeDe(x))}</span><small class="nums">${nota(x)}</small></span></button><div class="dm-a"><label class="chaveta"><span class="so-leitor">Ligar a resposta de ${esc(nomeDe(x))}</span><input type="checkbox" role="switch" ${x.enabled ? 'checked' : ''}></label></div></li>`).join('') || '<li class="vazio">Nada com essa palavra.</li>';
      mais.hidden = !!q || l.length <= 12; mais.textContent = todas ? 'Ver menos' : `Ver todas as ${l.length}`;
    };
    pintar();
    mais.addEventListener('click', () => { todas = !todas; pintar(); });
    $('#cr-b', r).addEventListener('input', (ev) => { busca = ev.target.value; pintar(); });
    const achar = (n) => N.regras.find((x) => x.id === n.closest('[data-r]').dataset.r);
    ul.addEventListener('click', (ev) => { const b = ev.target.closest('.dm-abre'); if (b) editar(achar(b)); });
    ul.addEventListener('change', async (ev) => { const i = ev.target, x = achar(i); i.disabled = true; try { await N.salvarRegra(x.id, { enabled: i.checked }); PR.avisar(i.checked ? 'Resposta ligada.' : 'Resposta desligada.'); } catch (y) { i.checked = !i.checked; erro(y); } finally { i.disabled = false; } });
    if (!e || Date.now() - e.em > 60000) N.lerEntregas().then(() => { if (PR.rota().id === 'instagram' && aba === 'mensagens' && !$('dialog[open]') && document.activeElement.id !== 'cr-b') PR.redesenhar(); }).catch(() => {});
  }

  /* ---------- Stories ---------- */
  function stories(r) {
    const hoje = PR.dia(), l = N.stories, ver = l.filter((p) => ['draft', 'approved', 'failed'].includes(p.status)), auto = ver.filter((p) => !p.figurinha && p.status === 'draft' && p.outbox_path);
    const nome = { draft: 'Para aprovar', approved: 'Aprovado', scheduled: 'Agendado', publishing: 'Publicando', published: 'Postado', failed: 'Falhou' };
    const cartao = (p) => {
      const mexe = ['draft', 'approved', 'scheduled', 'failed'].includes(p.status), palavra = N.regras.filter((x) => x.post_id === p.id).flatMap((x) => x.keywords || []).join(', ');
      return `<li class="cartao ct-s" data-s="${p.id}"><p class="ct-st nums">${p.hora ? `<b>${p.hora}</b> ` : ''}${nome[p.status]}</p><h3>${esc(p.title)}</h3>
        ${p.figurinha ? `<p class="dica">Poste pelo celular, com a figurinha de ${esc(p.figurinha)}${p.caption ? `: “${esc(p.caption)}”` : ''}.</p>` : ''}${palavra ? `<p class="dica">Palavra: ${esc(palavra)}</p>` : ''}${/^https?:\/\//.test(p.source_url || '') ? `<a class="elo" href="${esc(p.source_url)}" target="_blank" rel="noopener noreferrer">Ver a fonte</a>` : ''}${p.error ? `<p class="msg-erro">${icone('alerta')}<span>${esc(p.error)}</span></p>` : ''}
        ${mexe ? `<div class="bts">${p.figurinha ? `${p.outbox_path ? '<button type="button" class="bt bt-mini" data-a="arte">Abrir a arte</button>' : ''}<button type="button" class="bt bt-mini bt-vai" data-a="postei">Já postei</button>` : ['draft', 'failed'].includes(p.status) ? '<button type="button" class="bt bt-mini bt-vai" data-a="ok">Aprovar</button>' : '<button type="button" class="bt bt-mini" data-a="tirar">Tirar da agenda</button>'}<button type="button" class="bt bt-mini bt-nu bt-perigo" data-a="fora">Descartar</button></div>` : ''}</li>`;
    };
    const bloco = (t, x) => `<section class="ct-b"><h2>${t} <span class="nums">${x.length}</span></h2>${x.length ? `<ul class="ct-sl">${x.map(cartao).join('')}</ul>` : '<p class="vazio">Nada aqui.</p>'}</section>`;
    const dia = (d) => l.filter((p) => !ver.includes(p) && p.dia === d).sort((a, b) => a.hora.localeCompare(b.hora));
    const c = el(`<div><div class="linha-t"><p class="apoio">Horários: ${esc((N.cfg.story_slots || []).join(', '))}</p>${auto.length ? `<button type="button" class="bt bt-vai" data-a="todos">Aprovar ${auto.length === 1 ? 'o que falta' : `os ${auto.length}`}</button>` : ''}</div>${bloco('Para você ver', ver)}${bloco('Hoje', dia(hoje))}${bloco('Amanhã', dia(PR.dia(1)))}</div>`);
    r.append(c);
    c.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a, id = a === 'todos' ? '' : b.closest('[data-s]').dataset.s;
      if (a === 'todos') agir(() => N.aprovarStories(auto.map((p) => p.id)), 'Aprovados. Entram na agenda em até 5 minutos.', b);
      if (a === 'ok') agir(() => N.aprovarStories([id]), 'Aprovado. Entra na agenda em até 5 minutos.', b);
      if (a === 'arte') { const w = window.open('', '_blank'); if (w) w.opener = null; N.arte(id).then((u) => { if (w) w.location = u; }).catch((x) => { w && w.close(); erro(x); }); } /* aberta já no clique: depois da espera o navegador bloqueia */
      if (a === 'postei') agir(() => N.storyPostado(id), 'Marcado como postado.', b);
      if (a === 'tirar') agir(() => N.tirar(id), 'Saiu da agenda.', b);
      if (a === 'fora') agir(() => N.descartar(id), 'Story descartado.', b);
    });
  }

  /* ---------- Ajustes: o que ficava espalhado no painel antigo ---------- */
  const EVENTO = { published: 'Post publicado', publish_failed: 'Post não saiu', comentario_falhou: 'O comentário com o link não saiu', tiktok_draft_sent: 'Rascunho enviado ao TikTok', tiktok_failed: 'TikTok recusou', tiktok_connected: 'TikTok conectado', legenda_com_link: 'Legenda ganhou o link', dm_direta: 'Mensagem respondida no direct', dm_erro: 'Uma mensagem não foi aceita', dm_cota: 'Conferi o limite do Instagram', dm_descanso: 'Pausa nas mensagens', dm_freio: 'Ritmo das mensagens diminuiu', dm_bloqueio: 'O Instagram bloqueou as mensagens', dm_fora_24h: 'Passou das 24 horas para responder', dm_ritmo: 'Ritmo das mensagens mudou', dm_teste: 'Teste de mensagem', vigia_recuperados: 'Comentários recuperados', video_estourou: 'Um vídeo passou do esperado', limpeza: 'Limpeza dos dados antigos', subscribed: 'Conta inscrita na Meta', subscribe_failed: 'A inscrição na Meta falhou', setup_diag: 'Teste da conexão', comment_no_post: 'Comentário em post de fora do painel' };
  let espiar = null;
  function ajustes(r) {
    const c = N.cfg, s = N.segredos, pausado = c.paused === true, auto = c.auto_approve === true, marca = (ok, a, b) => `<span class="estado estado-${ok ? 'ok' : 'falta'}">${icone(ok ? 'check' : 'conexoes')}${ok ? a : b}</span>`;
    const senha = (id, rot, salva) => `<div class="campo"><label for="${id}">${rot}</label><input class="entrada" id="${id}" type="password" autocomplete="off" spellcheck="false" placeholder="${salva ? 'Já está salva. Deixe vazio para manter' : 'Cole aqui'}"></div>`;
    const g = el(`<div class="ct-aj">
      <section class="cartao"><label class="chaveta"><span><strong>Postar e responder</strong><small>${pausado ? 'Pausado: nada sai' : 'Ligado: os posts saem no horário'}</small></span><input type="checkbox" role="switch" data-pausa ${pausado ? '' : 'checked'}></label><hr>
        <label class="chaveta"><span><strong>Aprovar sozinho</strong><small>${auto ? 'O que fica pronto já entra na agenda' : 'Nada sai sem o seu ok'}</small></span><input type="checkbox" role="switch" data-auto ${auto ? 'checked' : ''}></label></section>
      <section class="cartao"><div class="linha-t"><h2>Instagram</h2>${PR.estado.conexoes.instagram === 'erro' ? `<span class="estado estado-erro">${icone('alerta')}A chave parou</span>` : marca(s.IG_USER_ID, 'Conectado', 'Falta conectar')}</div>
        <form data-f="ig" novalidate>${senha('aj-ig', 'Chave da Meta', s.IG_TOKEN)}<div class="campo" id="aj-idc" hidden><label for="aj-id">Número da conta <small>(aparece ao lado da conta, onde você gerou a chave)</small></label><input class="entrada" id="aj-id" inputmode="numeric" autocomplete="off"></div><p class="ct-msg" role="status"></p><button class="bt">Testar a conexão</button></form></section>
      <section class="cartao"><div class="linha-t"><h2>TikTok</h2>${marca(s.TT_REFRESH_TOKEN, 'Conectado', 'Falta conectar')}</div>
        <form data-f="tt" novalidate><p class="apoio">${s.TT_REFRESH_TOKEN_PAUSADO ? 'Pausado: os posts saem só no Instagram. Para voltar, peça ao Claude.' : 'O que sai no Instagram vai também para o TikTok.'}</p><details><summary>Chaves do aplicativo</summary>${senha('aj-ttk', 'Client key', s.TT_CLIENT_KEY)}${senha('aj-tts', 'Client secret', s.TT_CLIENT_SECRET)}<div class="campo"><label for="aj-ttm">Como mandar</label><select class="entrada" id="aj-ttm"><option value="">Manter como está</option><option value="draft">Rascunho: você toca em publicar</option><option value="direct">Direto: fica privado até o TikTok aprovar o app</option></select></div></details><p class="ct-msg" role="status"></p><div class="bts"><button class="bt" data-v="salvar">Salvar</button><button class="bt bt-nu" data-v="ligar">${s.TT_REFRESH_TOKEN ? 'Conectar de novo' : 'Conectar'}</button></div></form></section>
      <section class="cartao"><div class="linha-t"><h2>Avisos no Telegram</h2>${marca(s.TG_CHAT_ID, 'Ligado', 'Desligado')}</div>
        <form data-f="tg" novalidate><p class="apoio">Avisa no celular se algo parar.</p><details ${s.TG_CHAT_ID ? '' : 'open'}><summary>${s.TG_CHAT_ID ? 'Trocar o robô' : 'Ligar'}</summary><p class="dica">No Telegram, abra o @BotFather, mande /newbot, escolha um nome e cole aqui a chave que ele der.</p>${senha('aj-tg', 'Chave do robô', s.TG_BOT_TOKEN)}<button class="bt">Salvar e ligar</button></details><p class="ct-msg" role="status"></p></form></section>
      <details class="cartao" data-wh><summary><strong>Receber comentários na hora</strong> <small>avançado</small></summary><form data-f="wh" novalidate><p class="apoio">Cadastre estes dois dados no webhook do seu app da Meta.</p><div class="campo"><label for="aj-u">Endereço</label><input class="entrada" id="aj-u" readonly></div><div class="campo"><label for="aj-v">Token de verificação</label><input class="entrada" id="aj-v" readonly></div>${senha('aj-as', 'Chave secreta do app', s.APP_SECRET)}<p class="ct-msg" role="status"></p><button class="bt">Salvar</button></form></details>
      <details class="cartao" data-ev><summary><strong>O que aconteceu</strong> <small>últimos 30</small></summary><ul class="ct-ev"><li class="dica">Lendo…</li></ul></details></div>`);
    r.append(g);
    const msg = (f, t, tipo = '') => { const m = $('.ct-msg', f); m.className = 'ct-msg ' + tipo; m.textContent = t; };
    const chave = (n, set, q, perigo, textos) => n.addEventListener('change', async () => {
      const v = n.checked;
      if (perigo(v) && !(await PR.confirmar(q, v))) { n.checked = !v; return; }
      n.disabled = true;
      try { await set(v); PR.redesenhar(); PR.mudou(); PR.avisar(textos[v ? 0 : 1]); } catch (x) { n.checked = !v; n.disabled = false; erro(x); }
    });
    chave($('[data-pausa]', g), (v) => N.ajustar('paused', !v), 'Religar os posts e as mensagens? O que já passou do horário sai em seguida.', (v) => v, ['Religado.', 'Tudo pausado.']);
    chave($('[data-auto]', g), (v) => N.ajustar('auto_approve', v), 'Aprovar sozinho? Todo vídeo pronto entra na agenda sem passar por você.', (v) => v, ['Aprovação automática ligada.', 'Agora só sai com o seu ok.']);
    const guardar = async (id, k) => { const i = $('#' + id, g), v = i.value.trim(); if (v) { await N.segredo(k, v); i.value = ''; } return !!v; };
    const FAZ = {
      async ig(f) {
        const numero = $('#aj-id', g).value.trim(); msg(f, 'Testando com a Meta…'); await guardar('aj-ig', 'IG_TOKEN');
        const d = await N.funcao('ig-setup', { user_id: numero });
        if (!d.ok) { if (d.precisaId) $('#aj-idc', g).hidden = false; return msg(f, `Não funcionou. ${d.erro || ''}${d.precisaId ? ' Escreva o número da conta e teste de novo.' : ''}`, 'ruim'); }
        msg(f, `Conectado como @${d.username || '?'}.`, 'bom'); await N.atualizar();
      },
      async tt(f, b) {
        const ligar = b.dataset.v === 'ligar', aba2 = ligar ? window.open('', '_blank') : null; /* aberta já no clique: depois da espera o navegador bloqueia */
        try {
          await guardar('aj-ttk', 'TT_CLIENT_KEY'); await guardar('aj-tts', 'TT_CLIENT_SECRET'); const m = $('#aj-ttm', g).value; if (m) await N.segredo('TT_MODE', m);
          if (!ligar) return msg(f, 'Salvo.', 'bom');
          const u = await N.linkTikTok(); if (!/^https:\/\//.test(u || '')) throw new Error('O TikTok não devolveu o endereço de entrada. Confira as chaves.');
          if (aba2) { aba2.opener = null; aba2.location = u; } msg(f, 'Termine na aba que abriu.');
        } catch (x) { aba2 && aba2.close(); throw x; }
      },
      async tg(f) {
        clearInterval(espiar); await guardar('aj-tg', 'TG_BOT_TOKEN'); msg(f, 'Falando com o Telegram…');
        const d = await N.funcao('ig-vigia', { acao: 'telegram_iniciar' });
        if (!d.ok) return msg(f, d.erro || 'O Telegram não respondeu.', 'ruim');
        msg(f, `Falta um passo: no Telegram, abra @${d.robo} e mande o código ${d.codigo}. Esperando…`);
        let n = 0; espiar = setInterval(async () => { if (!f.isConnected || ++n > 60) return clearInterval(espiar); const c2 = await N.funcao('ig-vigia', { acao: 'telegram_conferir' }); if (c2.ok) { clearInterval(espiar); msg(f, 'Ligado. Mandei uma mensagem de teste.', 'bom'); } }, 5000);
      },
      async wh(f) { if (!(await guardar('aj-as', 'APP_SECRET'))) return msg(f, 'Cole a chave primeiro.', 'ruim'); msg(f, 'Salvo.', 'bom'); }
    };
    $$('form', g).forEach((f) => f.addEventListener('submit', async (e) => { e.preventDefault(); const b = e.submitter || $('.bt', f); try { await PR.ocupar(b, 'Um instante…', () => FAZ[f.dataset.f](f, b)); } catch (x) { msg(f, x.message, 'ruim'); } }));
    $('[data-wh]', g).addEventListener('toggle', async (e) => { if (e.target.open && !$('#aj-u', g).value) try { const w = await N.webhook(); $('#aj-u', g).value = w.url; $('#aj-v', g).value = w.verificacao; } catch (x) { erro(x); } });
    $('[data-ev]', g).addEventListener('toggle', async (e) => { if (!e.target.open) return; const ul = $('.ct-ev', g); try { const l = await N.eventos(); ul.innerHTML = l.map((x) => { const p = x.detail && N.linha(x.detail.post), m = x.detail && (x.detail.motivo || x.detail.e); return `<li><small class="nums">${quando(x.at)}</small><span>${esc(EVENTO[x.kind] || x.kind)}${p ? `: ${esc(p.title)}` : ''}${m ? `<small>${esc(String(m).slice(0, 160))}</small>` : ''}</span></li>`; }).join('') || '<li class="dica">Nada ainda.</li>'; } catch (x) { ul.innerHTML = `<li class="dica">${esc(x.message)}</li>`; } });
  }
  PR.confirmar = (pergunta) => new Promise((ok) => {
    let sim = false;
    const d = PR.janela(`<h2>${esc(pergunta.split('? ')[0])}?</h2><p class="apoio">${esc(pergunta.split('? ')[1] || '')}</p><div class="bts"><button type="button" class="bt bt-vai" data-s>Sim</button><button type="button" class="bt bt-nu" data-n>Não</button></div>`, { rotulo: 'Confirmar', classe: 'janela-hora', aoFechar: () => ok(sim) });
    $('[data-s]', d).addEventListener('click', () => { sim = true; d.fechar(); }); $('[data-n]', d).addEventListener('click', d.fechar);
  });

  /* ---------- A tela ---------- */
  PR.minhaConta = (r, q) => {
    if (q.get('aba')) { aba = q.get('aba'); history.replaceState(null, '', '#/instagram'); }
    const TELA = { resultados, mensagens, stories, ajustes }; if (!TELA[aba]) aba = 'resultados';
    const esperam = N.stories.filter((p) => p.status === 'draft').length;
    r.append(el(`<header class="tela-topo"><div><h1>Instagram</h1><p class="apoio">${PR.estado.marca.arroba ? `@${esc(PR.estado.marca.arroba)}` : N.cfg.paused === true ? 'Tudo pausado' : 'Postando e respondendo sozinho'}</p></div></header>`));
    const abas = el(`<div class="abas">${PR.segmentos('aba', [['resultados', 'Resultados'], ['mensagens', 'Mensagens'], ['stories', esperam ? `Stories (${esperam})` : 'Stories'], ['ajustes', 'Ajustes']], aba, 'Parte da tela')}</div>`);
    r.append(abas);
    $$('input', abas).forEach((i) => i.addEventListener('change', () => { aba = i.value; todas = false; PR.redesenhar(); $(`[data-seg=aba] input[value=${aba}]`).focus(); }));
    TELA[aba](r);
    const cara = () => JSON.stringify(aba === 'mensagens' ? [N.regras, N.cfg.paused, N.cfg.dm_ligada, N.cfg.ig_limite_ate] : aba === 'stories' ? N.stories.map((p) => [p.id, p.status, p.scheduled_at]) : aba === 'resultados' ? [...N.numeros.values()] : [N.cfg.paused, N.cfg.auto_approve, Object.keys(N.segredos), PR.estado.conexoes.instagram]);
    let antes = cara();
    P.aoMudar = () => { const n = cara(), foco = document.activeElement; if (n === antes || $('dialog[open]') || (r.contains(foco) && /^(INPUT|TEXTAREA|SELECT)$/.test(foco.tagName) && !['radio', 'checkbox'].includes(foco.type)) || (aba === 'ajustes' && $$('details[open], .ct-msg:not(:empty)', r).length)) return; antes = n; PR.redesenhar(); };
    return () => clearInterval(espiar);
  };
})();
