/* Aprovar e agendar. De cima para baixo, na ordem do que pede atenção:
   o que espera o ok da pessoa, o que falta ela gravar, o que está sendo feito e a agenda. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR;
  let semana = 0, rolX = 0, pousou = null;
  const P = PR.producao, S = () => PR.estado, achar = (id) => S().videos.find((v) => v.id === id);
  const um = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const daEtapa = (e) => S().videos.filter((v) => v.estado === e);
  const redesenhar = () => { if (PR.rota().id === 'videos') PR.redesenhar(); };

  /* Toda ação passa por aqui: erro vira aviso, e o que dá para desfazer mostra o botão */
  async function agir(fazer, texto) {
    try {
      const x = await fazer();
      redesenhar();
      if (texto) PR.avisar(texto, x && x.volta ? { acao: 'Desfazer', ms: 8000, aoAgir: () => agir(x.volta) } : {});
      return x || true;
    } catch (e) { PR.avisar(e.message, { tipo: 'erro' }); return null; }
  }
  const agendar = (v, dia, hora, mais = {}) => { if (!v) { redesenhar(); return PR.avisar('Esse post não está mais aqui.', { tipo: 'erro' }); } pousou = v.id; return agir(() => P.aprovar([{ id: v.id, dia, hora, ...mais }]), `“${v.titulo}” vai para ${PR.dataCurta(dia)}, ${hora}.`); };
  const tirar = (v) => { pousou = v.id; return agir(() => P.tirarHorario(v.id), `“${v.titulo}” saiu da agenda.`); };
  function aprovarTodos() {
    const l = daEtapa('aprovar'), vagas = PR.vagasLivres(l.length);
    if (!l.length) return;
    const itens = l.slice(0, vagas.length).map((v, i) => ({ id: v.id, ...vagas[i] })), fim = vagas[itens.length - 1];
    return agir(() => P.aprovar(itens), `${um(itens.length, 'post aprovado', 'posts aprovados')}. O último sai ${PR.dataCurta(fim.dia)}, ${fim.hora}.`);
  }

  /* ---------- Mudar: atalhos primeiro, texto livre depois ---------- */
  const htmlMudar = (v) => {
    const carro = PR.eCarrossel(v), pronto = ['aprovar', 'agendado'].includes(v.estado), temRef = !!(v.pedido && v.pedido.ref);
    const prontas = (carro ? PR.MUDANCAS_CARROSSEL : PR.MUDANCAS).filter((m) => m !== `Fazer em ${(v.formato || '').toUpperCase()}` && (pronto && (temRef || v.nuvem) || m !== 'Mais igual à referência'));
    const ex = !pronto ? 'Ex.: começar pela frase do preço, deixar mais curto' : carro ? 'Ex.: no slide 3, trocar o texto por “obra parada custa caro”. Deixar o fundo escuro. Tirar o último slide.' : 'Ex.: corta de 0:05 até 0:08. Deixa o começo mais rápido. Troca o azul por verde. Aumenta a legenda.';
    return `<div class="mu"><h3>O que você quer mudar?</h3><div class="fichas">${prontas.map((m) => `<button type="button" class="ficha" data-m="${m}" aria-pressed="false">${m}</button>`).join('')}${pronto ? (carro ? PR.COMECOS_CARROSSEL : PR.COMECOS).map(([t, c]) => `<button type="button" class="ficha" data-c="${c}">${t}</button>`).join('') : ''}</div>
    <div class="campo"><label for="mu-t">Escreva do seu jeito</label><textarea class="entrada" id="mu-t" rows="4" maxlength="600" placeholder="${ex}"></textarea>${pronto && !carro && !PR.semPrevia() ? '<p class="dica">Para cortar: pare o vídeo onde começa e toque em Cortar um trecho. Depois pare onde termina e toque de novo.</p>' : ''}${v.nuvem ? '<p class="dica">Este já está na nuvem: copie o pedido e cole na conversa do seu Claude. Se tinha horário, ele sai da agenda até a versão nova ficar pronta.</p>' : ''}</div><p class="msg-erro" role="alert"></p>
    <div class="bts"><button type="button" class="bt bt-vai" data-mu="ok">${v.nuvem ? 'Copiar o pedido' : 'Pedir mudanças'}</button><button type="button" class="bt bt-nu" data-mu="nao">Voltar</button></div></div>`;
  };
  /* Post que já está na nuvem não tem mais a pasta de trabalho no painel: o pedido vai pela conversa. E a versão antiga não pode sair enquanto isso */
  const pedirMudanca = async (v, texto) => {
    if (!v.nuvem) return P.mudar(v.id, texto);
    try { await navigator.clipboard.writeText(`Refaça o post “${v.titulo}” do meu painel (id ${v.id}) com estas mudanças: ${texto}`); } catch (e) { throw new Error('O navegador não deixou copiar. Selecione o texto e copie com Ctrl+C.'); }
    const l = PR.nuvem.linha(v.id);
    return l && ['approved', 'scheduled'].includes(l.status) ? P.tirarHorario(v.id) : null;
  };
  const mudancaFeita = (x) => (x.nuvem ? 'Pedido copiado. Agora cole na conversa do seu Claude.' : `Pedido de mudança enviado. “${x.titulo}” volta para você aprovar.`);
  /* chama feito(texto) quando a pessoa confirma e volta() quando desiste */
  function ligarMudar(raiz, { feito, volta }) {
    const ms = $$('[data-m]', raiz), t = $('#mu-t', raiz), erro = $('.msg-erro', raiz);
    ms.forEach((b) => b.addEventListener('click', () => {
      const liga = b.getAttribute('aria-pressed') !== 'true';
      if (liga && /^Fazer em/.test(b.dataset.m)) ms.filter((x) => /^Fazer em/.test(x.dataset.m)).forEach((x) => x.setAttribute('aria-pressed', false));
      b.setAttribute('aria-pressed', liga); erro.innerHTML = '';
    }));
    $$('[data-c]', raiz).forEach((b) => b.addEventListener('click', () => {
      const w = $('video', raiz.closest('dialog') || raiz), s = w && w.currentTime ? Math.round(w.currentTime) : 0, agora = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (w) w.pause();
      const corta = b.dataset.c.startsWith('Cortar de'), falta = corta && /(Cortar de \d+:\d\d até )$/.test(t.value);
      const novo = t.value + (falta ? `${agora}. ` : (t.value && !/\s$/.test(t.value) ? (/[.!?]$/.test(t.value) ? ' ' : '. ') : '') + b.dataset.c.replace('{t}', agora));
      t.value = novo.slice(0, 600); erro.innerHTML = ''; t.focus(); t.setSelectionRange(t.value.length, t.value.length);
    }));
    $('[data-mu=nao]', raiz).addEventListener('click', volta);
    $('[data-mu=ok]', raiz).addEventListener('click', () => {
      const txt = [...ms.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.m), t.value.trim()].filter(Boolean).join('. ');
      if (!txt) { erro.innerHTML = icone('alerta') + '<span>Escolha uma mudança ou escreva o que quer.</span>'; t.focus(); return; }
      feito(txt);
    });
    ms[0].focus();
  }

  /* ---------- Legenda do post: só existe quando a nuvem publica ---------- */
  const LEGENDA = (v) => (PR.nuvem.ativo && !PR.eYoutube(v) ? `<div class="campo jv-leg"><label for="lg-t">Legenda do post</label><textarea class="entrada" id="lg-t" rows="5" maxlength="2200" placeholder="O texto que sai embaixo do post">${esc(v.legenda || '')}</textarea></div>` : '');
  const lerLegenda = (d) => { const t = $('#lg-t', d); return t ? { legenda: t.value.trim() } : {}; };

  /* ---------- Dia e hora ---------- */
  const HORA = (v, dia, hora) => {
    const dias = Array.from({ length: 28 }, (_, i) => PR.dia(i));
    if (!dias.includes(dia)) dias.unshift(dia);
    return `<div class="sh-l"><div class="campo"><label for="sh-dia">Dia</label><select class="entrada" id="sh-dia">${dias.map((x) => `<option value="${x}" ${x === dia ? 'selected' : ''}>${PR.dataCurta(x)}</option>`).join('')}</select></div><div class="campo"><label for="sh-h">Hora</label><input class="entrada" type="time" id="sh-h" value="${hora}"></div></div><p class="msg-erro" id="sh-erro" role="alert"></p>`;
  };
  function lerHora(d, v) {
    const dia = $('#sh-dia', d).value, campo = $('#sh-h', d), hora = campo.value, o = S().videos.find((x) => x !== v && x.id !== v.id && x.dia === dia && x.hora === hora);
    const t = !hora ? 'Escolha uma hora.' : PR.passou({ dia, hora }) ? 'Esse horário já passou. Escolha outro.' : o ? `Já tem “${o.titulo}” nesse horário. Escolha outro.` : '';
    if (!t) return { dia, hora };
    $('#sh-erro', d).innerHTML = icone('alerta') + `<span>${esc(t)}</span>`; campo.focus();
    return null;
  }

  /* ---------- Aprovar um por um: um vídeo grande, uma decisão ---------- */
  function aprovarUmPorUm(primeiro) {
    const fila = daEtapa('aprovar').map((v) => v.id), total = fila.length;
    if (primeiro) fila.sort((a, b) => (b === primeiro) - (a === primeiro));
    let i = 0, feitos = 0, vaga = null, ocupado = false, mudando = false;
    const d = PR.janela('<div class="ap"><div class="ap-cel"></div><div class="ap-d"></div></div>', { rotulo: 'Aprovar', classe: 'janela-larga janela-ap', aoFechar: () => { removeEventListener('keydown', tecla, true); redesenhar(); } });
    const cel = PR.celular({ video: achar(fila[0]), largura: 300, app: false, inclina: false }), lado = $('.ap-d', d);
    $('.ap-cel', d).append(cel.el);
    const v = () => achar(fila[i]);
    function pintar() {
      while (i < fila.length && (!v() || v().estado !== 'aprovar')) i++; /* sumiu do Drive ou foi decidido em outra aba: passa para o próximo */
      const x = v();
      mudando = false;
      if (!x) {
        cel.el.hidden = true; $('.ap', d).classList.add('ap-fim');
        lado.innerHTML = `<h2>Tudo visto</h2><p class="apoio">${feitos ? `${um(feitos, 'post entrou', 'posts entraram')} na agenda.` : 'Nada mais esperando seu ok.'}</p><div class="bts"><button type="button" class="bt bt-vai" data-a="fechar">Ver a agenda</button></div>`;
        $('[data-a=fechar]', lado).focus(); return;
      }
      cel.definir(x);
      vaga = vaga && !S().videos.some((y) => y.id !== x.id && y.dia === vaga.dia && y.hora === vaga.hora) ? vaga : PR.vagasLivres(1)[0];
      lado.innerHTML = `${total > 1 ? `<p class="ap-n nums">${i + 1} de ${total}</p>` : ''}<h2>${esc(x.titulo)}</h2><p class="apoio">${esc(PR.nomeJeito(x.formato))}${PR.eYoutube(x) ? ', para o YouTube' : ''}</p>${PR.semPrevia() ? '<p class="dica">O vídeo está na conversa do seu Claude.</p>' : ''}${x.obs ? `<p class="ap-obs">${esc(x.obs)}</p>` : ''}
        <p class="ap-hora">${icone('calendario')}<span>${PR.eYoutube(x) ? 'Você posta' : 'Sai'} <b class="nums">${PR.dataCurta(vaga.dia)}, ${vaga.hora}</b></span><button type="button" class="elo" data-a="hora">Outro horário</button></p><div class="ap-troca" hidden></div>${LEGENDA(x)}
        <div class="ap-bts"><button type="button" class="bt bt-vai" data-a="ok">${icone('check')}Aprovar</button><button type="button" class="bt" data-a="mudar">Mudanças</button><button type="button" class="bt bt-nu bt-perigo" data-a="fora">Descartar</button></div>
        ${matchMedia('(pointer: fine)').matches ? `<p class="dica ap-t">No teclado: <kbd>Enter</kbd> aprova, <kbd>M</kbd> mudanças, <kbd>→</kbd> pula</p>` : ''}`;
      $('[data-a=ok]', lado).focus({ preventScroll: true });
    }
    async function decidir(fazer, texto, conta) {
      if (ocupado) return;
      ocupado = true;
      const x = v();
      if (!x) { ocupado = false; PR.avisar('Esse post não está mais aqui. Vamos para o próximo.', { tipo: 'erro' }); vaga = null; pintar(); return; }
      try {
        const res = await fazer(x);
        if (conta) feitos++;
        PR.avisar(texto(x), res && res.volta ? { acao: 'Desfazer', aoAgir: async () => { try { await res.volta(); if (conta) feitos--; if (d.isConnected) { i = Math.max(0, fila.indexOf(x.id)); cel.el.hidden = false; $('.ap', d).classList.remove('ap-fim'); vaga = null; pintar(); } else redesenhar(); } catch (e) { PR.avisar(e.message, { tipo: 'erro' }); } } } : {});
        i++; vaga = null; pintar();
      } catch (e) { PR.avisar(e.message, { tipo: 'erro' }); } finally { ocupado = false; }
    }
    function mudar() {
      mudando = true; lado.innerHTML = htmlMudar(v());
      ligarMudar(lado, { volta: pintar, feito: (t) => decidir((x) => pedirMudanca(x, t), mudancaFeita) });
    }
    const ACAO = {
      ok: () => { const h = $('.ap-troca', lado); if (h && !h.hidden) { const q = lerHora(d, v()); if (!q) return; vaga = q; } const { dia, hora } = vaga, leg = lerLegenda(lado); if (leg.legenda === '') { PR.avisar('Escreva a legenda antes de aprovar.', { tipo: 'erro' }); return $('#lg-t', lado).focus(); } decidir((x) => P.aprovar([{ id: x.id, dia, hora, ...leg }]), (x) => `“${x.titulo}” ${PR.eYoutube(x) ? 'está na agenda:' : 'sai'} ${PR.dataCurta(dia)}, ${hora}.`, true); },
      mudar, fora: () => decidir((x) => P.descartar(x.id), (x) => `“${x.titulo}” descartado.`),
      hora: () => { const h = $('.ap-troca', lado); h.innerHTML = HORA(v(), vaga.dia, vaga.hora); h.hidden = false; $('.ap-hora', lado).hidden = true; $('#sh-h', h).focus(); },
      fechar: () => d.fechar()
    };
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) ACAO[b.dataset.a](); });
    function tecla(e) {
      if (!d.isConnected || mudando || !v() || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.target.closest('.carro') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.toLowerCase() === 'm') { e.preventDefault(); mudar(); }
      if (e.key === 'ArrowRight' && i < fila.length - 1) { i++; vaga = null; pintar(); }
      if (e.key === 'ArrowLeft' && i > 0 && v() && achar(fila[i - 1]) && achar(fila[i - 1]).estado === 'aprovar') { i--; vaga = null; pintar(); }
    }
    addEventListener('keydown', tecla, true);
    pintar();
  }

  /* ---------- Janela de um vídeo ---------- */
  function abrir(v) {
    if (!v) return;
    if (v.estado === 'aprovar') return aprovarUmPorUm(v.id);
    const yt = PR.eYoutube(v), nada = !PR.postaSozinho(v), passou = v.dia && PR.passou(v);
    let meio = '', acoes = '';
    if (v.estado === 'produzindo') {
      meio = v.erro ? `<p class="msg-erro">${icone('alerta')}<span>${esc(v.erro)}</span></p>` : `<div class="jv-prod"><strong>${!v.pct ? 'Na fila' : 'O Claude está fazendo'}</strong>${PR.barraPct(v)}</div>`;
      if (v.nuvem) meio = '<p class="apoio">O Claude ainda está fazendo este. Ele aparece para aprovar quando ficar pronto.</p>';
      acoes = `${v.erro ? `<button class="bt bt-vai" data-a="denovo">${icone('girar')}Tentar de novo</button><button class="bt" data-a="mudar">Mudar o pedido</button>` : ''}<button class="bt bt-nu bt-perigo" data-a="fora">Cancelar pedido</button>`;
    }
    if (v.estado === 'gravar') {
      meio = `<div class="jv-fala"><p>${esc(v.fala)}</p><button class="bt bt-mini" data-a="copiar">${icone('copiar')}Copiar o texto</button></div><p class="dica">Leia do seu jeito, ${yt ? 'com o celular deitado e o rosto no meio' : 'na vertical e com o rosto na metade de baixo'}.</p>${S().brutos.length ? `<div class="campo"><label for="jv-b">Já está no painel?</label><select class="entrada" id="jv-b"><option value="">Escolher gravação</option>${S().brutos.map((b) => `<option value="${esc(b.id)}">${esc(b.nome)}</option>`).join('')}</select></div>` : ''}`;
      acoes = `<label class="bt bt-vai rf-arq"><input type="file" accept="video/*,.mkv" class="so-leitor" id="jv-arq">${icone('adicionar')}Mandar gravação</label><button class="bt" data-a="mudar">Mudar o texto</button><button class="bt bt-nu bt-perigo jv-exc" data-a="fora">Descartar</button>`;
    }
    if (v.estado === 'agendado') {
      meio = `${passou && nada ? '<p class="ap-obs">Está na hora de postar. ' + (yt ? 'Baixe, suba no seu canal do YouTube' : 'Baixe, poste pelo celular') + ' e marque aqui.</p>' : ''}${HORA(v, v.dia, v.hora)}`;
      acoes = `${passou && nada ? `<button class="bt bt-vai" data-a="postei">${icone('check')}Já postei</button>` : '<button class="bt bt-vai" data-a="hora">Salvar horário</button>'}<button class="bt" data-a="baixar">${icone('baixar')}Baixar</button>${yt && v.legenda ? `<button class="bt" data-a="descricao">${icone('copiar')}Copiar título e descrição</button>` : ''}<button class="bt" data-a="mudar">Mudanças</button>${passou && nada ? '<button class="bt" data-a="hora">Salvar horário</button>' : nada ? '<button class="bt bt-nu" data-a="postei">Já postei</button>' : ''}<button class="bt bt-nu" data-a="tirar">Tirar da agenda</button>`;
      if (v.nuvem) {
        meio = v.saindo ? '<p class="apoio">Está sendo publicado agora.</p>' : HORA(v, v.dia, v.hora) + LEGENDA(v);
        acoes = v.saindo ? '' : `<button class="bt bt-vai" data-a="hora">Salvar</button><button class="bt" data-a="mudar">Mudanças</button><button class="bt" data-a="tirar">Tirar da agenda</button><button class="bt bt-nu bt-perigo" data-a="fora">Descartar</button>`;
      }
    }
    if (v.estado === 'publicado') {
      meio = v.m && !nada ? `<dl class="jv-num">${[[v.nuvem ? 'Visualizações' : 'Alcance', v.m.alcance], ['Curtidas', v.m.curtidas], ['Salvos', v.m.salvos], ['Comentários', v.m.comentarios]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b == null ? '—' : PR.num(b)}</dd></div>`).join('')}</dl>` : '';
      const leituras = v.nuvem ? [['1h', '1 hora'], ['24h', '24 horas'], ['72h', '3 dias']].map(([k, t]) => [t, (PR.nuvem.medidas || []).find((x) => x.post_id === v.id && x.window_label === k)]).filter((x) => x[1] && x[1].views != null) : [];
      if (leituras.length) meio += `<p class="dica nums">Visualizações depois de ${leituras.map(([t, x]) => `${t}: ${PR.num(x.views)}`).join(' · ')}</p>`;
      acoes = `${PR.soVer() ? '' : `<a class="bt bt-vai" href="#/criar?de=${v.id}">${icone('criar')}Fazer outro parecido</a>`}${v.nuvem ? `${v.link ? `<a class="bt" href="${esc(v.link)}" target="_blank" rel="noopener noreferrer">${icone('instagram')}Ver no Instagram</a>` : ''}${['pending', 'publishing', 'draft_sent'].includes(v.tiktok) ? `<button class="bt" data-a="tiktok">${icone('copiar')}Copiar legenda do TikTok</button>` : ''}` : `<button class="bt" data-a="baixar">${icone('baixar')}Baixar</button>`}`;
      if (v.tiktok) meio += `<p class="dica">TikTok: ${{ pending: 'na fila', publishing: 'enviando', published: 'publicado', draft_sent: 'rascunho no aplicativo, falta você publicar', failed: 'falhou' }[v.tiktok]}${v.tiktokErro ? `. ${esc(v.tiktokErro)}` : ''}</p>`;
    }
    const d = PR.janela(`<div class="jv"><div class="jv-cel"></div><div class="jv-info"><h2>${esc(v.titulo)}</h2><p class="apoio">${[PR.nomeEstado(v.estado), v.dia ? PR.quando(v) : PR.nomeJeito(v.formato), yt ? 'YouTube' : ''].filter(Boolean).map(esc).join(', ')}</p><div class="jv-meio">${meio}<div class="bts jv-acoes">${acoes}</div></div></div></div>`,
      { rotulo: v.titulo, classe: 'janela-larga', aoFechar: () => { if (vivo && atrasado) { atrasado = false; redesenhar(); } } });
    $('.jv-cel', d).append(PR.celular({ video: v.estado === 'produzindo' || v.estado === 'gravar' ? null : v, vazio: v.nuvem && v.estado === 'publicado' ? 'Este já está no Instagram' : v.estado === 'gravar' ? 'Falta a sua gravação' : 'Aparece aqui quando ficar pronto', largura: 252 }).el);
    const soltarArquivo = () => $$('video', d).forEach((x) => { x.pause(); x.removeAttribute('src'); x.load(); });
    const sair = (fazer, texto) => { soltarArquivo(); d.fechar(); setTimeout(() => agir(fazer, texto), 180); };
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'baixar') return PR.baixarVideo(b, v);
      if (a === 'copiar') { try { await navigator.clipboard.writeText(v.fala); PR.avisar('Texto copiado.'); } catch (x) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); } return; }
      if (a === 'descricao') { try { await navigator.clipboard.writeText(`${v.titulo}\n\n${v.legenda}`); PR.avisar('Título e descrição copiados.'); } catch (x) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); } return; }
      if (a === 'tiktok') { try { await navigator.clipboard.writeText(v.legendaTikTok); PR.avisar('Legenda copiada.'); } catch (x) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); } return; }
      if (a === 'hora') { const q = lerHora(d, v), leg = lerLegenda(d); if (q) { soltarArquivo(); d.fechar(); setTimeout(() => agendar(v, q.dia, q.hora, leg), 180); } return; }
      if (a === 'mudar') { const m = $('.jv-meio', d), antes = m.innerHTML; m.innerHTML = htmlMudar(v); return ligarMudar(m, { volta: () => { m.innerHTML = antes; }, feito: (t) => sair(() => pedirMudanca(v, t), mudancaFeita(v)) }); }
      if (a === 'denovo') sair(() => P.deNovo(v.id), 'O Claude vai tentar de novo.');
      if (a === 'fora') sair(() => P.descartar(v.id), v.estado === 'produzindo' ? 'Pedido cancelado.' : `“${v.titulo}” descartado.`);
      if (a === 'tirar') sair(() => P.tirarHorario(v.id), `“${v.titulo}” saiu da agenda.`);
      if (a === 'postei') sair(() => P.postei(v.id), 'Marcado como postado.');
    });
    d.addEventListener('change', async (e) => {
      const usar = (id) => sair(() => P.gravei(v.id, id), 'Gravação recebida. O Claude vai montar o vídeo.');
      if (e.target.id === 'jv-b' && e.target.value) usar(e.target.value);
      if (e.target.id === 'jv-arq' && e.target.files[0]) { PR.avisar('Guardando a gravação…'); try { usar(await P.guardarBruto(e.target.files[0])); } catch (x) { PR.avisar(x.message, { tipo: 'erro' }); } }
    });
  }

  /* ---------- Quantos por dia ---------- */
  function ritmo() {
    const horas = (sel) => [...new Set([...Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`), sel])].sort().map((h) => `<option ${h === sel ? 'selected' : ''}>${h}</option>`).join('');
    const R = S().ritmo, d = PR.janela(`<h2>Quantos posts por dia?</h2><div class="rt"><div class="rt-n"><input type="range" min="1" max="${PR.MAX_DIA}" value="${R.n}" id="rt-r" aria-label="Posts por dia"><input class="entrada nums" type="number" min="1" max="${PR.MAX_DIA}" value="${R.n}" id="rt-n" aria-label="Posts por dia, número"></div>
      <div class="sh-l"><div class="campo"><label for="rt-das">Das</label><select class="entrada" id="rt-das">${horas(R.das)}</select></div><div class="campo"><label for="rt-ate">Até as</label><select class="entrada" id="rt-ate">${horas(R.ate)}</select></div></div>
      <p class="rt-f" aria-live="polite"></p><p class="ap-obs" id="rt-aviso" hidden>O Instagram limita quantos vídeos um programa posta em 24 horas: a página da Meta fala em 100 e, em outro trecho, em 50. Acima de 50, conte com postar uma parte pelo celular.</p></div>
      <div class="bts"><button type="button" class="bt bt-vai" data-ok>Salvar</button></div>`, { rotulo: 'Vídeos por dia', classe: 'janela-hora' });
    const n = $('#rt-n', d), rg = $('#rt-r', d), das = $('#rt-das', d), ate = $('#rt-ate', d);
    const ler = () => ({ n: PR.limitar(Math.round(+n.value) || 1, 1, PR.MAX_DIA), das: das.value, ate: ate.value });
    const pintar = () => { const r = ler(), ok = r.das < r.ate, h = ok ? PR.horarios(r.n, r.das, r.ate) : []; $('.rt-f', d).textContent = !ok ? 'A hora final precisa ser depois da primeira.' : h.length <= 10 ? h.join(', ') : `Um a cada ${Math.round(((+r.ate.slice(0, 2) * 60 + +r.ate.slice(3)) - (+r.das.slice(0, 2) * 60 + +r.das.slice(3))) / (r.n - 1))} minutos: ${h.slice(0, 4).join(', ')}… até ${h.at(-1)}`; $('#rt-aviso', d).hidden = r.n <= 50; $('[data-ok]', d).disabled = !ok; };
    rg.addEventListener('input', () => { n.value = rg.value; pintar(); });
    n.addEventListener('input', () => { rg.value = n.value; pintar(); });
    [das, ate].forEach((x) => x.addEventListener('change', pintar));
    $('[data-ok]', d).addEventListener('click', () => { const antes = S().ritmo; S().ritmo = ler(); d.fechar(); agir(P.salvarRitmo, 'Pronto. Vale para os próximos: o que já tem horário fica onde está.').then((ok) => { if (!ok) { S().ritmo = antes; redesenhar(); } }); });
    pintar();
  }

  /* ---------- Agenda: cada coluna é um dia. Acima de 6 por dia os cartões afinam; acima de 16, agrupam por hora ---------- */
  function agenda(raiz) {
    const hoje = PR.dia(), hs = PR.horarios(), n = S().ritmo.n, junto = n > 16, dias = Array.from({ length: 7 }, (_, i) => PR.dia(semana * 7 + i));
    const f = (x, o) => PR.data(x).toLocaleDateString('pt-BR', o).replace('.', '');
    const tarde = (v) => !PR.postaSozinho(v) && v.estado === 'agendado' && PR.passou(v);
    const card = (v) => `<li><button type="button" class="ag-c ${tarde(v) ? 'na-hora' : v.estado === 'publicado' ? 'foi' : ''}" data-v="${v.id}" ${v.estado === 'publicado' || v.saindo ? '' : 'data-leva'} data-anima><span data-mini="${v.id}"></span><span><b class="nums">${v.hora}</b><strong>${esc(v.titulo)}</strong>${v.estado === 'publicado' ? `<small>${icone('check')}Postado</small>` : tarde(v) ? '<small>Hora de postar</small>' : PR.eYoutube(v) ? '<small>YouTube</small>' : ''}</span></button></li>`;
    const livre = (d, h) => `<li><button type="button" class="ag-livre nums" data-livre="${d}|${h}" aria-label="Horário livre: ${PR.dataCurta(d)}, ${h}"><span>${h}</span>${icone('adicionar')}</button></li>`;
    const doDia = (d) => { const vs = S().videos.filter((v) => v.dia === d); return { vs, horas: [...new Set([...hs, ...vs.map((v) => v.hora)])].sort() }; };
    const bloco = (d, h2, vs, vagas) => { const postados = vs.filter((v) => v.estado === 'publicado').length, t = vs.filter(tarde).length; return `<li><button type="button" class="ag-h ${vs.length ? '' : 'vaga'} ${t ? 'na-hora' : ''}" data-hora="${d}|${h2}" data-anima><b class="nums">${+h2}h</b><span class="ag-pilha">${vs.slice(0, 3).map((v) => `<span data-mini="${v.id}"></span>`).join('')}</span><small class="nums">${t ? um(t, 'para postar', 'para postar') : postados && postados === vs.length ? `${postados}${icone('check')}` : vs.length ? `${vs.length} de ${vs.length + vagas}` : um(vagas, 'livre', 'livres')}</small></button></li>`; };
    raiz.append(el(`<div class="ag-topo"><h2>Agenda</h2><div class="bts"><button type="button" class="bt bt-mini" data-ritmo>${icone('relogio')}${um(n, 'post', 'posts')} por dia</button>${semana ? '<button type="button" class="bt bt-mini" data-s="0">Hoje</button>' : ''}<button type="button" class="bt bt-mini" data-s="-1" aria-label="7 dias antes">${icone('voltar')}</button><button type="button" class="bt bt-mini" data-s="1" aria-label="Próximos 7 dias">${icone('avancar')}</button></div></div>`));
    const c = el(`<div class="ag-dias ${junto ? 'junto' : n > 6 ? 'fino' : ''}" tabindex="0" role="region" aria-label="Agenda por dia">${dias.map((d) => {
      const { vs, horas } = doDia(d), some = (h) => PR.passou({ dia: d, hora: h });
      const linhas = junto
        ? [...new Set(horas.map((h) => h.slice(0, 2)))].map((h2) => { const l = vs.filter((v) => v.hora.startsWith(h2)).sort((a, b) => a.hora.localeCompare(b.hora)), vagas = hs.filter((h) => h.startsWith(h2) && !some(h) && !vs.some((v) => v.hora === h)).length; return l.length || vagas ? bloco(d, h2, l, vagas) : ''; }).join('')
        : horas.map((h) => { const v = vs.find((x) => x.hora === h); return v ? card(v) : some(h) ? '' : livre(d, h); }).join('');
      return `<section class="ag-dia ${d === hoje ? 'hoje' : ''} ${d < hoje ? 'passado' : ''}" data-d="${d}" aria-label="${f(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${vs.length} de ${n} vídeos"><h2><span><b>${f(d, { day: 'numeric' })}</b>${d === hoje ? 'hoje' : f(d, { weekday: 'short' })}</span><em class="nums">${vs.length}/${n}</em></h2>${linhas ? `<ul>${linhas}</ul>` : `<p class="ag-vazio">${d < hoje ? 'Nada postado.' : 'Os horários de hoje já passaram.'}</p>`}</section>`; }).join('')}</div>`);
    raiz.append(c);
    PR.miniaturas(c, achar);
    c.scrollLeft = rolX;
    c.addEventListener('scroll', () => { rolX = c.scrollLeft; }, { passive: true });
    if (pousou) { const p = $(`[data-v="${pousou}"]`, c); pousou = null; if (p) { p.classList.add('pousou'); setTimeout(() => p.classList.remove('pousou'), 700); } }
    $$('[data-s]', raiz).forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.s; semana = k ? semana + k : 0; rolX = 0; PR.redesenhar(); const x = $(`[data-s="${k || 1}"]`); x && x.focus(); }));
    $('[data-ritmo]', raiz).addEventListener('click', ritmo);

    /* Horário livre: escolher aqui já aprova */
    function preencher(dia, hora) {
      const l = daEtapa('aprovar');
      const d = PR.janela(`<h2>O que sai ${PR.dataCurta(dia)}, ${hora}?</h2>${l.length ? `<div class="opcoes">${l.map((v) => `<button type="button" class="opcao opcao-v" data-v="${v.id}" data-anima><span data-mini="${v.id}"></span><div><strong>${esc(v.titulo)}</strong><span>${PR.nomeJeito(v.formato)}</span></div></button>`).join('')}</div><p class="dica">Escolher aqui já aprova o vídeo.</p>` : '<p class="apoio">Nenhum vídeo pronto agora.</p>'}${PR.soVer() ? '' : `<div class="bts"><a class="bt ${l.length ? '' : 'bt-vai'}" href="#/criar">${icone('criar')}Criar um vídeo</a></div>`}`, { rotulo: 'Escolher vídeo' });
      PR.miniaturas(d, achar);
      $$('[data-v]', d).forEach((x) => x.addEventListener('click', () => { d.fechar(); setTimeout(() => agendar(achar(x.dataset.v), dia, hora), 180); }));
    }
    function abrirHora(dia, h2) {
      const { vs, horas } = doDia(dia), l = horas.filter((h) => h.startsWith(h2)).map((h) => { const v = vs.find((x) => x.hora === h); return v ? card(v) : PR.passou({ dia, hora: h }) ? '' : livre(dia, h); }).join('');
      const d = PR.janela(`<h2>${PR.dataCurta(dia)}, ${+h2}h</h2><ul class="ag-lista">${l}</ul>`, { rotulo: `Vídeos das ${+h2} horas`, classe: 'janela-hora' });
      PR.miniaturas(d, achar);
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-v],[data-livre]'); if (!b) return; d.fechar(); setTimeout(() => (b.dataset.v ? abrir(achar(b.dataset.v)) : preencher(...b.dataset.livre.split('|'))), 180); });
    }
    c.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.v) abrir(achar(b.dataset.v));
      if (b.dataset.livre) preencher(...b.dataset.livre.split('|'));
      if (b.dataset.hora) abrirHora(...b.dataset.hora.split('|'));
    });
    /* Arrastar é atalho: a janela do vídeo faz a mesma coisa */
    if (!junto) PR.arrastavel(c, {
      itens: '[data-leva]', trilho: '.ag-dias',
      alvo: (e) => e.closest('[data-livre]'),
      rotulo: (o) => o.dataset.livre.replace(/(.*)\|(.*)/, (_, d, h) => `${PR.dataCurta(d)}, ${h}`),
      soltar: (id, onde) => agendar(achar(id), ...onde.dataset.livre.split('|'))
    });
  }

  let vivo = false, atrasado = false;
  PR.telas.videos = {
    titulo: 'Aprovar e agendar',
    desenhar(r, q) {
      const ver = daEtapa('aprovar'), gravar = daEtapa('gravar'), prod = daEtapa('produzindo'), claude = P.claude();
      r.append(el(`<header class="tela-topo"><div><h1>Aprovar e agendar</h1></div></header>`));

      if (ver.length) {
        const c = el(`<section class="cartao vd-ok" aria-labelledby="t-ok"><div class="vd-ok-t"><h2 id="t-ok">${PR.contar(ver, 'espera', 'esperam')} seu ok</h2><div class="bts"><button type="button" class="bt bt-vai" data-um>${ver.length === 1 ? 'Ver e aprovar' : 'Ver um por um'}</button>${ver.length > 1 ? '<button type="button" class="bt" data-todos>Aprovar todos</button>' : ''}</div></div><ul class="vd-fila">${ver.slice(0, 12).map((v) => `<li><button type="button" class="vd-f" data-v="${v.id}" data-anima><span data-mini="${v.id}"></span><span>${esc(v.titulo)}</span></button></li>`).join('')}</ul></section>`);
        r.append(c); PR.miniaturas(c, achar);
        c.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if ('todos' in b.dataset) aprovarTodos(); else aprovarUmPorUm(b.dataset.v); });
      }
      if (gravar.length || prod.length) {
        const c = el(`<div class="vd-meio">${gravar.length ? `<section aria-labelledby="t-gr"><h2 id="t-gr">Falta você gravar</h2><ul>${gravar.map((v) => `<li><button type="button" class="vd-l" data-v="${v.id}">${icone('microfone')}<span><strong>${esc(v.titulo)}</strong><small>O texto está pronto</small></span></button></li>`).join('')}</ul></section>` : ''}
          ${prod.length ? `<section aria-labelledby="t-pr"><h2 id="t-pr">${claude === 'desligado' && prod.some((v) => !v.nuvem) ? 'Guardados para o Claude' : 'O Claude está fazendo'} <span class="nums">${prod.length}</span></h2>${claude === 'desligado' && prod.some((v) => !v.nuvem) ? '<p class="dica">Ele está desligado. <a class="elo" href="#/conexoes?abrir=claude">Como ligar</a></p>' : ''}<ul>${[...prod].sort((a, b) => (b.pct || 0) - (a.pct || 0)).slice(0, 6).map((v) => `<li><button type="button" class="vd-l ${v.erro ? 'erro' : ''}" data-v="${v.id}">${icone(v.erro ? 'alerta' : 'varinha')}<span><strong>${esc(v.titulo)}</strong>${v.erro ? `<small>${esc(v.erro)}</small>` : PR.barraPct(v)}</span></button></li>`).join('')}</ul>${prod.length > 6 ? `<p class="dica">E mais ${prod.length - 6} na fila.</p>` : ''}</section>` : ''}</div>`);
        r.append(c); $$('[data-v]', c).forEach((b) => b.addEventListener('click', () => abrir(achar(b.dataset.v))));
      }
      if (!S().videos.length) r.append(el(`<p class="vazio vd-nada">Nada por aqui ainda. ${PR.soVer() ? 'Quando um ficar pronto, ele' : '<a class="elo" href="#/criar">Peça o primeiro</a> e ele'} aparece aqui para você aprovar.</p>`));
      const ag = el('<section class="ag2" aria-label="Agenda"></section>'); r.append(ag); agenda(ag);

      vivo = true; atrasado = false;
      const retrato = () => JSON.stringify([S().videos.map((v) => [v.id, v.estado, v.dia, v.hora, v.erro, v.titulo, v.clipe, PR.capa(v.clipe || '').length]), P.claude() === 'desligado']);
      let antes = retrato();
      P.aoMudar = () => {
        const n = retrato();
        if (n === antes) return S().videos.forEach((v) => v.estado === 'produzindo' && PR.andar(v));
        antes = n;
        if ($('dialog[open]') || document.documentElement.classList.contains('arrastando')) atrasado = true; else redesenhar();
      };
      const id = q.get('abrir'), tudo = q.has('aprovar');
      if (id || tudo) { history.replaceState(null, '', '#/videos'); setTimeout(() => { if ($('dialog[open]')) return; if (tudo && daEtapa('aprovar').length) aprovarUmPorUm(); else if (id) abrir(achar(id)); }, 80); }
      return () => { vivo = false; };
    }
  };
})();
