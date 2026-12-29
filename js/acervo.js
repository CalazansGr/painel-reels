/* Acervo: as referências e as pastas dela. Dois modos, com as mesmas ações:
   real          o painel foi aberto por servidor.py e o Drive está ligado. Cada ação mexe na pasta do Drive
                 e a tela é redesenhada com o que ficou lá de verdade.
   demonstração  site publicado ou Drive desligado. Tudo acontece só no navegador.
   Toda ação que apaga ou move devolve uma função que desfaz. */
(function () {
  'use strict';
  const A = PR.acervo = { servidor: null, real: false, fora: '', baixando: [], outros: {}, aoMudar: null };
  const S = () => PR.estado;
  const igual = (a, b) => a.normalize('NFC').toLowerCase() === b.normalize('NFC').toLowerCase();
  const avisarTela = () => { A.aoMudar && A.aoMudar(); };

  /* ---------- Conversa com o servidor ---------- */
  const api = PR.api = async (rota, dados, opcoes) => {
    let r, d;
    try {
      r = await fetch('/api/' + rota, opcoes || (dados ? { method: 'POST', headers: { 'X-Painel': '1', 'Content-Type': 'application/json' }, body: JSON.stringify(dados) } : {}));
      d = await r.json();
    } catch (e) { throw Object.assign(new Error('O painel parou de responder. Abra de novo pelo arquivo “Abrir painel”.'), { tipo: 'parado' }); }
    if (!r.ok) throw Object.assign(new Error(d.erro || 'Algo falhou. Tente de novo.'), { tipo: d.tipo });
    return d;
  };

  function aplicar(d) {
    const est = S();
    est.pastas = d.pastas.map((p) => p.nome);
    est.sobre = Object.fromEntries(d.pastas.map((p) => [p.nome, p.sobre || '']));
    A.outros = Object.fromEntries(d.pastas.map((p) => [p.nome, p.outros]));
    A.baixando = d.baixando; A.fora = '';
    est.refs = d.refs.map((x) => {
      const clipe = 'd:' + x.id, capa = x.capa ? `/api/capa?id=${x.id}` : '';
      if (x.slides) { const slides = Array.from({ length: x.slides }, (_, i) => ({ src: `/api/slide?id=${x.id}&n=${i + 1}`, video: false })); PR.locais[clipe] = { mp4: '', webp: slides[0].src, slides }; return { ...x, clipe }; }
      PR.locais[clipe] = { mp4: `/api/video?id=${x.id}`, webp: capa || (PR.locais[clipe] || {}).webp || '' };
      return { ...x, clipe };
    });
    PR.salvar(); avisarTela(); fazerCapas();
    return d;
  }
  const agir = async (rota, dados) => {
    const d = aplicar(await api(rota, dados));
    return { ...d, volta: d.desfazer ? async () => { aplicar(await api('desfazer', { chave: d.desfazer })); } : null };
  };

  /* A capa sai do próprio vídeo, um por vez, e fica guardada fora do Drive */
  const semCapa = new Set();
  let fazendo = false;
  async function fazerCapas() {
    if (fazendo) return;
    fazendo = true;
    let fez = false;
    try {
      for (let x; A.real && (x = S().refs.find((r) => !r.capa && !semCapa.has(r.id)));) {
        semCapa.add(x.id);
        const { capa, dur } = await PR.lerVideo(`/api/video?id=${x.id}`);
        if (!capa) continue;
        const blob = await (await fetch(capa)).blob();
        await api('capa?id=' + x.id, null, { method: 'PUT', headers: { 'X-Painel': '1' }, body: blob });
        fez = true;
        if (!x.dur && dur) await api('ref/dados', { id: x.id, dados: { dur: Math.round(dur) } });
        const agora = S().refs.find((r) => r.id === x.id);
        if (agora) { agora.capa = true; agora.dur = agora.dur || Math.round(dur); PR.locais[agora.clipe].webp = `/api/capa?id=${x.id}`; avisarTela(); }
      }
    } catch (e) { /* sem capa, o cartão mostra o ícone de filme */ } finally { fazendo = false; }
    if (fez) A.atualizar(); /* com a capa, o servidor sabe se o vídeo é em pé ou deitado */
  }

  /* Painel instalado e ainda sem o Drive: guardar de mentira faria a pessoa perder tudo. Simular, só na Demonstração escolhida por ela */
  A.exigir = () => { if (A.servidor && !A.real && S().cenario === 'novo') throw new Error(PR.SEM_DRIVE); };

  /* ---------- Ligar e acompanhar ---------- */
  A.iniciar = async () => {
    if (!/^http/.test(location.protocol) || !['localhost', '127.0.0.1'].includes(location.hostname)) return;
    A.servidor = await PR.perguntar('/api/estado');
    if (A.servidor) { await PR.nuvem.iniciar(); await A.acertar(); }
  };
  /* Também roda depois de trocar a situação da Demonstração. Com o painel instalado de verdade, nada inventado
     aparece: ou é o que está no Drive, ou está vazio, ou a pessoa escolheu ver a Demonstração. */
  A.acertar = async () => {
    if (!A.servidor) return;
    const N = PR.nuvem, sim = A.servidor.ligado || N.ativo; /* com a nuvem ligada, nunca mostra a demonstração */
    if (sim !== S().real) { // sem nada escolhido ainda (undefined), quem instalou começa do zero, não na demonstração
      const { movimento, docs } = S();
      PR.estado = Object.assign(PR.cenario('novo'), { movimento, docs, real: sim });
    }
    const est = S();
    est.logado = !N.ativo || N.dentro; A.real = sim; A.fora = '';
    if (sim) { est.conexoes.drive = A.servidor.ligado ? 'ok' : 'falta'; est.pasta = A.servidor.ligado ? 'Painel de Reels' : null; await Promise.all([A.atualizar(), PR.producao.atualizar()]); N.juntar(); } else A.baixando = [];
    PR.salvar();
  };
  /* A marca e o jeito preenchidos antes de ligar vão junto, se o Drive ainda não tiver os dela */
  A.ligar = async () => {
    const { real, cenario, marca, estilo } = S();
    A.servidor = await api('ligar', {}); await A.acertar();
    if (real || cenario !== 'novo') return;
    const m = S().marca, levaM = !m.arroba && !m.nicho && (marca.arroba || marca.nicho), levaE = !Object.keys(S().estilo || {}).length && Object.keys(estilo || {}).length;
    if (levaM) Object.assign(m, marca);
    if (levaE) S().estilo = estilo;
    if (levaM || levaE) PR.producao.ajustes();
  };
  A.desligar = async () => { A.servidor = await api('desligar', {}); await A.acertar(); };
  /* Drive fechado não é Drive vazio: mantém o que estava na tela e avisa */
  A.atualizar = async () => {
    if (!A.real) return;
    try { aplicar(await api('refs')); } catch (e) { A.fora = e.message; avisarTela(); }
  };

  /* ---------- Demonstração ---------- */
  const foto = () => { const est = S(), refs = est.refs.map((x) => ({ ...x })), pastas = [...est.pastas], sobre = { ...est.sobre }; return async () => { Object.assign(est, { refs, pastas, sobre }); PR.salvar(); avisarTela(); }; };
  const mudei = (volta) => { PR.salvar(); avisarTela(); return { volta }; };
  function nomeValido(nome, menos) {
    nome = nome.replace(/\s+/g, ' ').trim();
    if (!nome) throw new Error('Escreva um nome para a pasta.');
    if (nome.length > 40) throw new Error('Use um nome com até 40 letras.');
    if (/[<>:"/\\|?*]/.test(nome) || /^[._]|\.$/.test(nome)) throw new Error('O nome não pode ter / \\ : * ? " < > | nem começar com ponto ou traço baixo.');
    if (igual(nome, 'Todas') || igual(nome, 'Sem pasta')) throw new Error('Esse nome não pode ser usado. Escolha outro.');
    if (S().pastas.some((p) => p !== menos && igual(p, nome))) throw new Error(`Você já tem uma pasta “${nome}”.`);
    return nome;
  }
  async function simularFila() {
    for (let t; (t = A.baixando.find((x) => x.estado === 'fila'));) {
      t.estado = 'baixando';
      for (let p = 0; p <= 100; p += 20) { t.pct = p; avisarTela(); await PR.espera(170); }
      if (!A.baixando.includes(t)) continue; /* trocaram a situação da demonstração no meio */
      A.baixando = A.baixando.filter((x) => x !== t);
      const est = S(), m = PR.CHEGADAS[est.refs.length % PR.CHEGADAS.length];
      est.refs.unshift({ ...m, destino: t.origem === 'YouTube' && !/\/shorts\//.test(t.link) ? 'youtube' : 'reels', id: 'r' + t.id, origem: t.origem, link: t.link, gostei: [], pasta: est.pastas.includes(t.pasta) ? t.pasta : '' });
      mudei();
    }
  }

  /* ---------- Ações ---------- */
  A.criarPasta = async (nome) => {
    A.exigir();
    nome = nomeValido(nome);
    if (A.real) return (await agir('pasta/criar', { nome })).nome;
    S().pastas.push(nome); mudei();
    return nome;
  };
  A.renomearPasta = async (de, para) => {
    para = nomeValido(para, de);
    if (A.real) return (await agir('pasta/renomear', { de, para })).nome;
    S().pastas = S().pastas.map((p) => (p === de ? para : p));
    [...S().refs, ...A.baixando].forEach((x) => { if (x.pasta === de) x.pasta = para; });
    if (de !== para) { S().sobre[para] = S().sobre[de] || ''; delete S().sobre[de]; }
    mudei();
    return para;
  };
  A.apagarPasta = async (nome, manter) => {
    if (A.real) return agir('pasta/apagar', { nome, manter });
    const volta = foto(), est = S();
    est.pastas = est.pastas.filter((p) => p !== nome);
    est.refs = manter ? est.refs.map((x) => (x.pasta === nome ? { ...x, pasta: '' } : x)) : est.refs.filter((x) => x.pasta !== nome);
    return mudei(volta);
  };
  /* "Esta pasta fala de…": vira o assunto dos vídeos feitos a partir dela */
  let sobreTarde;
  A.falarDe = (nome, texto) => {
    S().sobre[nome] = texto; PR.salvar();
    if (!A.real) return;
    clearTimeout(sobreTarde);
    sobreTarde = setTimeout(() => api('pasta/sobre', { nome, texto }).catch((e) => PR.avisar(e.message, { tipo: 'erro' })), 400);
  };
  A.mover = async (id, pasta) => {
    if (A.real) return agir('ref/mover', { id, pasta });
    const volta = foto();
    S().refs.find((x) => x.id === id).pasta = pasta;
    return mudei(volta);
  };
  A.tirar = async (id) => {
    if (A.real) return agir('ref/apagar', { id });
    const volta = foto();
    S().refs = S().refs.filter((x) => x.id !== id);
    return mudei(volta);
  };
  /* O que ela gostou: salva na hora na tela e, no Drive, quando ela para de mexer */
  const esperando = {};
  A.anotar = (x) => {
    PR.salvar();
    if (!A.real) return;
    clearTimeout(esperando[x.id]);
    esperando[x.id] = setTimeout(() => api('ref/dados', { id: x.id, dados: { gostei: x.gostei, nota: x.nota, formato: x.formato } }).catch((e) => PR.avisar(e.message, { tipo: 'erro' })), 400);
  };
  /* Ela disse para onde este serve: vale mais que o formato do vídeo */
  A.paraOnde = async (id, destino) => {
    if (A.real) return agir('ref/dados', { id, dados: { destino } });
    const volta = foto();
    S().refs.find((x) => x.id === id).destino = destino;
    return mudei(volta);
  };
  A.analisar = async (id) => { if (A.real) return agir('ref/analisar', { id }); };
  A.links = async (links, pasta) => {
    A.exigir();
    if (A.real) return agir('links', { links: links.map((l) => l.link), pasta });
    const ja = new Set([...S().refs, ...A.baixando].map((x) => x.link)), novos = links.filter((l) => !ja.has(l.link));
    A.baixando.push(...novos.map((l, i) => ({ id: String(Date.now()) + i, ...l, pasta, estado: 'fila', pct: 0, erro: '' })));
    avisarTela(); simularFila();
    return { novos: novos.length, repetidos: links.length - novos.length };
  };
  A.tirarDaFila = async (id) => { if (A.real) return agir('links/tirar', { id }); A.baixando = A.baixando.filter((t) => t.id !== id); avisarTela(); };
  /* imgs: arquivos já na ordem. Vira JPEG aqui e vai tudo num pedido só: ou entra o carrossel inteiro, ou nada */
  A.guardarCarrossel = async (imgs, nome, pasta) => {
    A.exigir();
    const fotos = []; for (const f of imgs) fotos.push(await PR.paraJpeg(f));
    if (A.real) return aplicar(await api(`slides?nome=${encodeURIComponent(nome)}&pasta=${encodeURIComponent(pasta)}&tams=${fotos.map((b) => b.size)}`, null, { method: 'PUT', headers: { 'X-Painel': '1' }, body: new Blob(fotos) }));
    const clipe = 'meu-' + Date.now(), slides = fotos.map((b) => ({ src: URL.createObjectURL(b), video: false }));
    PR.locais[clipe] = { mp4: '', webp: slides[0].src, slides };
    S().refs.unshift({ id: 'r' + clipe, titulo: nome.slice(0, 60) || 'Carrossel', formato: 'carrossel', slides: slides.length, clipe, dur: 0, fala: '', gostei: [], nota: '', origem: 'Seu computador', pasta });
    mudei();
  };
  A.guardarArquivo = async (f, pasta) => {
    A.exigir();
    if (A.real) return aplicar(await api(`arquivo?nome=${encodeURIComponent(f.name)}&pasta=${encodeURIComponent(pasta)}`, null, { method: 'PUT', headers: { 'X-Painel': '1' }, body: f }));
    const url = URL.createObjectURL(f), lido = await PR.lerVideo(url), clipe = 'meu-' + Date.now() + f.size;
    PR.locais[clipe] = { mp4: url, webp: lido.capa };
    S().refs.unshift({ id: 'r' + clipe, titulo: f.name.replace(/\.[^.]+$/, '').slice(0, 60), formato: null, destino: lido.deitado ? 'youtube' : 'reels', clipe, dur: Math.round(lido.dur), fala: '', gostei: [], nota: '', origem: 'Seu computador', pasta });
    mudei();
  };
})();
