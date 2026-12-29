/* Produção: os vídeos, do pedido ao horário de postar. Dois modos, com as mesmas ações (igual a js/acervo.js):
   real          servidor.py guarda os pedidos, o Claude da pessoa busca e entrega, e os prontos ficam no Drive.
   demonstração  tudo acontece só no navegador e o "Claude" é um relógio.
   Toda ação que dá para desfazer devolve { volta }. */
(function () {
  'use strict';
  const P = PR.producao = { aoMudar: null, visto: null, previsao: 0 };
  const S = () => PR.estado, A = () => PR.acervo, achar = (id) => S().videos.find((v) => v.id === id);
  const avisarTela = () => { PR.desenharMenu && PR.desenharMenu(); P.aoMudar && P.aoMudar(); };
  P.avisarTela = avisarTela;
  const mudei = (volta) => { PR.salvar(); PR.desenharProblemas && PR.desenharProblemas(); avisarTela(); return { volta }; };
  const foto = () => { const antes = S().videos.map((v) => ({ ...v })); return async () => { S().videos = antes; mudei(); }; };

  /* ---------- Real ---------- */
  /* Com a nuvem ligada, o que já foi aprovado aqui está lá: a lista daqui mostra só o que ainda depende da pessoa ou do Claude */
  let feitos = [], tarde = 0;
  const N = () => PR.nuvem;
  P.montar = () => {
    if (!A().real) return;
    S().videos = N().ativo ? [...feitos.filter((v) => ['produzindo', 'gravar', 'aprovar'].includes(v.estado) || (PR.eYoutube(v) && v.estado !== 'descartado')), ...N().posts] : feitos;
    PR.salvar(); PR.desenharProblemas && PR.desenharProblemas(); avisarTela();
  };
  function aplicar(d) {
    const est = S();
    feitos = d.videos.map((v) => {
      const clipe = v.arquivo ? 'v:' + v.id + ':' + (v.versao || 0) : null;
      if (clipe && v.slides) {
        const slides = v.slides.map((f, i) => ({ src: `/api/slide?v=${v.id}&n=${i + 1}&k=${v.versao || 0}`, video: f === 'mp4' })), capa = v.capa ? `/api/capa?id=${v.id}&n=${v.versao || 0}` : (PR.locais[clipe] || {}).webp || '';
        PR.locais[clipe] = { mp4: slides[0].video ? slides[0].src : '', webp: slides[0].video ? capa : slides[0].src, slides };
        return { ...v, clipe, capa: v.capa || !slides[0].video };
      }
      if (clipe) PR.locais[clipe] = { mp4: `/api/video?v=${v.id}&n=${v.versao || 0}`, webp: v.capa ? `/api/capa?id=${v.id}&n=${v.versao || 0}` : (PR.locais[clipe] || {}).webp || '' };
      return { ...v, clipe };
    });
    est.brutos = d.brutos.map((b) => {
      const clipe = 'b:' + b.id;
      PR.locais[clipe] = { mp4: `/api/video?b=${encodeURIComponent(b.id)}`, webp: b.capa ? `/api/capa?id=${b.chave}` : (PR.locais[clipe] || {}).webp || '' };
      return { ...b, clipe };
    });
    /* mexe por dentro: a tela aberta segura estes objetos. Com algo ainda por salvar, o que ela acabou de escrever vale mais que o do Drive */
    if (!tarde) {
      est.marca = Object.assign(est.marca || {}, d.marca);
      const e = est.estilo = est.estilo || {}, n = d.estilo || {};
      Object.keys(e).forEach((k) => { if (!(k in n)) delete e[k]; }); Object.assign(e, n);
    }
    if (!N().ativo) est.ritmo = d.ritmo; est.dms = d.dms; est.dmPedido = d.dmPedido;
    P.folha = d.folha || { duvidas: [], fontes: [] };
    P.visto = d.claude; P.previsao = d.previsao || 0;
    Object.assign(est.conexoes, d.chaves, { claude: d.claude.estado === 'desligado' ? 'falta' : 'ok', ...(N().ativo ? {} : { instagram: d.instagram.estado }) });
    est.ig = d.instagram;
    P.montar(); fazerCapas();
    return d;
  }
  const agir = async (rota, dados) => {
    const d = aplicar(await PR.api(rota, dados));
    return { ...d, volta: d.desfazer ? async () => { aplicar(await PR.api('producao/desfazer', { chave: d.desfazer })); } : null };
  };
  P.atualizar = async () => { if (A().real && A().servidor.ligado) try { aplicar(await PR.api('producao')); if (A().fora) A().atualizar(); } catch (e) { if (A().fora !== e.message) { A().fora = e.message; PR.desenharProblemas(); } } };

  const semCapa = new Set();
  let fazendo = false;
  async function fazerCapas() {
    if (fazendo) return;
    fazendo = true;
    try {
      for (let x; A().real && (x = [...S().videos, ...S().brutos].find((v) => v.clipe && !v.capa && !semCapa.has(v.clipe)));) {
        semCapa.add(x.clipe);
        const { capa, dur } = await PR.lerVideo(PR.locais[x.clipe].mp4);
        if (!capa) continue;
        await PR.api(`capa?id=${x.chave || x.id}${x.chave && dur ? '&dur=' + Math.max(1, Math.round(dur)) : ''}`, null, { method: 'PUT', headers: { 'X-Painel': '1' }, body: await (await fetch(capa)).blob() });
        PR.locais[x.clipe].webp = capa; x.capa = true; avisarTela();
      }
    } catch (e) { /* sem capa, o cartão mostra o ícone */ } finally { fazendo = false; }
  }

  /* ligado: esperando pedido. produzindo: fazendo um. desligado: a pasta não está aberta no Claude */
  P.claude = () => {
    if (A().real) return P.visto ? P.visto.estado : 'desligado';
    if (S().conexoes.claude !== 'ok') return 'desligado';
    return S().videos.some((v) => v.estado === 'produzindo' && !v.erro) ? 'produzindo' : 'ligado';
  };

  /* ---------- Pedir ---------- */
  P.titulo = (t) => { t = t.replace(/https?:\/\/\S+/g, '').trim() || 'Comentário da notícia'; return t.length > 64 ? t.slice(0, 64).replace(/\s+\S*$/, '') + '…' : t; };
  P.pedir = async (lista) => {
    A().exigir();
    if (A().real) return agir('producao/pedir', { pedidos: lista });
    const p = PR.pessoa(), agora = Date.now();
    const sai = (j) => (p.feitos.find((f) => f[1] === j) || [])[2] || PR.jeito(j)[4], qual = (x) => { const j = x.jeito === 'auto' ? '2d' : x.jeito; return PR.eYoutube(x) ? PR.exemplo(j, 'youtube') : sai(j); };
    S().videos.push(...lista.map((x, i) => ({ id: 'n' + agora + i, titulo: x.titulo, fala: '', formato: x.jeito === 'auto' ? '2d' : x.jeito, clipe: qual(x), estado: 'produzindo', pct: 0, roteiro: x.roteiro, pedido: x })));
    return mudei();
  };
  /* Dez assuntos novos. No real, quem pensa é o Claude; a tela espera e a pessoa pode cancelar. */
  P.sugerir = async (dados, vivo) => {
    A().exigir();
    if (!A().real) { await PR.espera(900); const t = PR.pessoa().temas; return [...t].sort(() => Math.random() - 0.5).slice(0, dados.n); }
    const { id } = await PR.api('producao/sugerir', dados);
    while (vivo()) {
      const d = await PR.api('producao/sugestoes?id=' + id);
      if (d.erro) throw new Error(d.erro);
      if (d.temas) return d.temas;
      await PR.espera(1500);
    }
    PR.api('producao/sugerir/cancelar', { id }).catch(() => {});
    return null;
  };

  /* ---------- Decidir ---------- */
  async function aprovarNaNuvem(itens) {
    const daqui = itens.filter((x) => !N().eMeu(x.id)).map((x) => ({ ...x, v: achar(x.id) })), sobe = daqui.filter((x) => !PR.eYoutube(x.v)), voltas = [];
    sobe.forEach((x) => { x.legenda = (x.legenda ?? x.v.legenda ?? '').trim(); if (!x.legenda) throw new Error(`“${x.v.titulo}” está sem legenda. Abra e escreva antes de aprovar.`); });
    if (sobe.length) PR.avisar(sobe.length === 1 ? `Enviando o ${PR.palavra([sobe[0].v])[0]} para a nuvem…` : `Enviando ${PR.contar(sobe.map((x) => x.v))} para a nuvem…`, { ms: 9000 });
    let erro = null;
    for (const x of itens) try {
      const d = daqui.find((y) => y.id === x.id);
      if (!d) { voltas.push(await N().agendar(x)); continue; }
      if (PR.eYoutube(d.v)) { const y = await agir('producao/aprovar', { itens: [{ id: x.id, dia: x.dia, hora: x.hora }] }); voltas.push(async () => { if (y.volta) await y.volta(); }); continue; } /* fica na agenda daqui: a nuvem só posta no Instagram e no TikTok */
      const nuvem = await N().enviar(d.v, d);
      let local;
      try { local = await agir('producao/aprovar', { itens: [{ id: x.id, dia: x.dia, hora: x.hora }] }); } catch (e) { await nuvem(); throw e; }
      voltas.push(async () => { await nuvem(); if (local.volta) await local.volta(); });
    } catch (e) { erro = e; break; }
    await N().atualizar();
    if (erro) throw voltas.length ? new Error(`${voltas.length} de ${itens.length} entraram na agenda. Parou porque: ${erro.message}`) : erro;
    return { volta: async () => { for (const v of voltas) await v(); await N().atualizar(); } };
  }
  P.aprovar = async (itens) => {
    if (N().ativo) return aprovarNaNuvem(itens);
    if (A().real) return agir('producao/aprovar', { itens });
    const volta = foto();
    itens.forEach((x) => { const v = achar(x.id); if (v) Object.assign(v, { estado: 'agendado', dia: x.dia, hora: x.hora }); });
    return mudei(volta);
  };
  P.tirarHorario = async (id) => {
    if (N().eMeu(id)) return N().tirar(id);
    if (A().real) return agir('producao/desagendar', { id });
    const volta = foto(), v = achar(id);
    v.estado = 'aprovar'; delete v.dia; delete v.hora;
    return mudei(volta);
  };
  P.mudar = async (id, texto) => {
    if (A().real) return agir('producao/ajustar', { id, texto });
    const volta = foto(), v = achar(id), j = /\b3d\b/i.test(texto) ? '3d' : /\b2d\b/i.test(texto) ? '2d' : null;
    if (j) { v.formato = j; v.clipe = PR.eYoutube(v) ? PR.exemplo(j, 'youtube') : (PR.pessoa().feitos.find((f) => f[1] === j) || [])[2] || PR.jeito(j)[4]; }
    Object.assign(v, { estado: 'produzindo', pct: 0, ajuste: texto }); delete v.dia; delete v.hora; delete v.erro;
    return mudei(volta);
  };
  P.descartar = async (id) => {
    if (N().eMeu(id)) return N().descartar(id);
    if (A().real) return agir('producao/descartar', { id });
    const volta = foto();
    S().videos = S().videos.filter((v) => v.id !== id);
    return mudei(volta);
  };
  P.postei = async (id) => {
    if (A().real) return agir('producao/postado', { id });
    const volta = foto();
    achar(id).estado = 'publicado';
    return mudei(volta);
  };
  P.deNovo = async (id) => {
    if (A().real) return agir('producao/de-novo', { id });
    const v = achar(id); delete v.erro; v.pct = 0;
    return mudei();
  };
  P.gravei = async (id, bruto) => {
    if (A().real) return agir('producao/gravei', { id, gravacao: bruto });
    const volta = foto(), v = achar(id);
    Object.assign(v, { estado: 'produzindo', pct: 0, roteiro: false, clipe: PR.eYoutube(v) ? PR.exemplo(v.formato, 'youtube') : (PR.pessoa().feitos.find((f) => f[1] === v.formato) || [])[2] || PR.jeito(v.formato)[4] });
    return mudei(volta);
  };

  /* ---------- Mensagens automáticas ---------- */
  P.salvarDm = async (d) => {
    A().exigir();
    if (A().real) return agir('dms/salvar', { dm: d });
    const l = S().dms, i = l.findIndex((x) => x.id === d.id);
    i >= 0 ? (l[i] = d) : l.unshift({ ...d, id: d.id || 'd' + Date.now() });
    return mudei();
  };
  P.apagarDm = async (id) => {
    const lista = S().dms, i = lista.findIndex((x) => x.id === id), era = lista[i];
    if (A().real) { await agir('dms/apagar', { id }); return { volta: () => agir('dms/salvar', { dm: era, volta: i }) }; }
    lista.splice(i, 1);
    return mudei(async () => { S().dms.splice(i, 0, era); mudei(); });
  };
  /* O Claude monta e deixa desligado: quem liga é a pessoa, depois de ler */
  P.montarDms = async (pedido) => {
    A().exigir();
    if (A().real) return agir('dms/montar', pedido);
    S().dmPedido = { pedido, anda: 0 };
    return mudei();
  };
  P.religarDms = () => agir('instagram/religar', {}); /* só existe no real */
  P.cancelarDms = async () => {
    if (A().real) return agir('dms/cancelar', {});
    S().dmPedido = null;
    return mudei();
  };
  function montarNaDemo() {
    const p = S().dmPedido, m = PR.pessoa().dmsClaude, quais = p.pedido.quer.length ? p.pedido.quer : ['link', 'duvida'];
    S().dms.unshift(...quais.map((q, i) => ({ ...m[q], id: 'd' + Date.now() + i, link: m[q].botao ? p.pedido.link || m[q].link : '', ligada: false, nova: true })));
    S().dmPedido = null;
    mudei();
    PR.avisar('Suas mensagens estão prontas para revisar.', PR.rota().id === 'instagram' ? {} : { acao: 'Ver', aoAgir: () => PR.ir('#/instagram?aba=mensagens') });
  }

  /* ---------- Gravações, marca e ritmo ---------- */
  P.guardarBruto = async (f) => {
    A().exigir();
    if (A().real) {
      const d = await PR.api(`bruto?nome=${encodeURIComponent(f.name)}`, null, { method: 'PUT', headers: { 'X-Painel': '1' }, body: f });
      aplicar(d);
      return d.novo;
    }
    const url = URL.createObjectURL(f), lido = await PR.lerVideo(url), id = 'meu-' + Date.now() + f.size;
    PR.locais[id] = { mp4: url, webp: lido.capa };
    S().brutos.unshift({ id, nome: f.name.replace(/\.[^.]+$/, '').slice(0, 60), clipe: id, dur: Math.round(lido.dur) });
    mudei();
    return id;
  };
  P.salvarRitmo = async () => { if (N().ativo) return N().ajustar('slots', PR.horarios(S().ritmo.n, S().ritmo.das, S().ritmo.ate)); P.ajustes(); };
  const mandarAjustes = () => PR.api('ajustes', { marca: S().marca, estilo: S().estilo || {}, ...(N().ativo ? {} : { ritmo: S().ritmo }) });
  /* Antes de abrir, baixar ou trocar o arquivo de estilo: o que está na tela vai para ele agora */
  P.salvarJa = async () => { if (!tarde) return; clearTimeout(tarde); tarde = 0; await mandarAjustes(); };
  P.usarFolha = async (texto) => { const d = await PR.api('folha/usar', { texto }); aplicar(d); return d; };
  P.mandarFonte = async (f) => {
    await P.salvarJa();
    const d = await PR.api(`fonte?nome=${encodeURIComponent(f.name)}`, null, { method: 'PUT', headers: { 'X-Painel': '1' }, body: f });
    aplicar(d); return d.nova;
  };
  /* tarde: espera ou envio em andamento. Só volta a zero quando o Drive já tem o que está na tela */
  P.ajustes = () => {
    PR.salvar();
    if (!A().real || !A().servidor.ligado) return;
    clearTimeout(tarde);
    const este = tarde = setTimeout(() => mandarAjustes().catch((e) => PR.avisar(e.message, { tipo: 'erro' })).finally(() => { if (tarde === este) tarde = 0; }), 450);
  };

  /* ---------- O relógio: na demonstração ele faz um vídeo por vez; no real, pergunta ao servidor ---------- */
  const ROTEIRO = (t) => `Você já parou para pensar nisso? ${t}. Pouca gente explica direito, e o motivo é simples. Faça uma coisa de cada vez, confira antes de seguir e você não paga duas vezes pelo mesmo erro.`;
  let conta = 0;
  setInterval(() => {
    if (!PR.estado || !PR.estado.logado || document.hidden) return;
    if (A().real) { const corre = S().dmPedido || S().videos.some((v) => v.estado === 'produzindo'); if (++conta % (corre ? 2 : 6) === 0) P.atualizar(); return; }
    if (S().dmPedido && P.claude() !== 'desligado' && ++S().dmPedido.anda > 3) montarNaDemo();
    if (P.claude() !== 'produzindo') return;
    const v = S().videos.find((x) => x.estado === 'produzindo' && !x.erro);
    v.pct = Math.min(100, (v.pct || 0) + 5 + Math.random() * 8);
    if (v.pct < 100) { PR.salvar(); PR.andar(v); return; }
    delete v.pct; delete v.ajuste;
    if (v.roteiro) { v.estado = 'gravar'; v.fala = ROTEIRO(v.titulo); v.clipe = null; } else { v.estado = 'aprovar'; v.fala = v.fala || `${v.titulo}. Veja até o fim.`; }
    mudei();
    PR.avisar(v.estado === 'gravar' ? `O texto de “${v.titulo}” está pronto para você gravar.` : `“${v.titulo}” ficou pronto.`, { acao: 'Ver', aoAgir: () => PR.ir(`#/videos?abrir=${v.id}`) });
  }, 1100);
  /* Só mexe na barrinha, sem redesenhar a tela debaixo do dedo */
  PR.andar = (v) => PR.$$(`[data-pct="${v.id}"]`).forEach((n) => { n.style.setProperty('--p', (v.pct || 0) / 100); const b = PR.$('b', n); if (b) b.textContent = PR.textoPct(v); });
  PR.textoPct = (v) => (v.erro ? 'Parou' : v.nuvem ? 'Sendo feito' : !v.pct ? 'Na fila' : v.etapa || Math.round(v.pct) + '%');
  PR.barraPct = (v) => `<span class="anda" data-pct="${v.id}" style="--p:${(v.pct || 0) / 100}"><i></i><b class="nums">${PR.esc(PR.textoPct(v))}</b></span>`;
})();
