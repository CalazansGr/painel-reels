/* Referências: a tela mais importante. A pessoa cola quantos links quiser e separa em pastas com o nome dela.
   Cada pasta daqui é uma pasta no Drive (js/acervo.js cuida disso). */
PR.telas.referencias = {
  titulo: 'Referências',
  desenhar(r, q) {
    'use strict';
    const { $, $$, el, esc, icone } = PR, S = PR.estado, A = PR.acervo, P = PR.producao, T = PR.telas.referencias;
    const TODAS = '*', IDEIAS = ['Animação', 'Tela dividida', 'Gancho', '3D'];
    let vivo = true, retrato = '', atrasado = false;
    if (T.pasta === undefined) T.pasta = TODAS; /* pasta aberta: '*' é tudo, '' é sem pasta */
    const achar = (id) => S.refs.find((x) => x.id === id);
    const nomeP = (p) => p || 'Sem pasta';
    const destino = () => (T.pasta !== TODAS ? T.pasta : S.pastas.includes(T.em) ? T.em : '');
    const quantos = (n) => `${n} ${n === 1 ? 'vídeo' : 'vídeos'}`, tipo = (x) => PR.palavra([x])[0];
    if (!T.ver) T.ver = 'tudo'; /* tudo, videos ou carrosseis */
    const vale = (x) => T.ver === 'tudo' || PR.eCarrossel(x) === (T.ver === 'carrosseis');

    /* Toda mudança passa por aqui: erro vira aviso, e o que dá para desfazer mostra o botão */
    async function agir(fazer, texto) {
      try {
        const x = await fazer();
        if (texto) PR.avisar(texto, x && x.volta ? { acao: 'Desfazer', ms: 8000, aoAgir: () => agir(x.volta) } : {});
        return x === undefined ? true : x;
      } catch (e) { PR.avisar(e.message, { tipo: 'erro' }); return null; }
    }

    r.append(el('<header class="heroi"><h1>Quero um post parecido com <em>isso</em>.</h1><p class="apoio">Cole os links dos vídeos que você gostou ou mande as imagens de um carrossel. Depois é só pedir.</p></header>'));
    const form = el(`<form class="rf-cola" novalidate><label class="so-leitor" for="link">Links dos vídeos, quantos quiser</label><div class="rf-campo">${icone('link')}<textarea id="link" rows="1" inputmode="url" autocomplete="off" spellcheck="false" placeholder="${innerWidth < 560 ? 'Cole os links, quantos quiser' : 'Cole um ou vários links do Instagram, TikTok ou YouTube'}" aria-describedby="link-erro"></textarea><button class="bt bt-vai" type="submit">Salvar</button></div>
      <p class="msg-erro" id="link-erro" role="alert"></p>
      <div class="rf-nota"><span class="rf-onde"></span><label class="bt bt-mini rf-arq"><input type="file" accept="image/*" multiple class="so-leitor" data-carro>${icone('camada')}Mandar um carrossel</label><label class="elo rf-arq"><input type="file" accept="video/*,.mkv" multiple class="so-leitor">Vídeos do computador</label>${A.real || A.servidor ? '' : '<button type="button" class="elo" id="exemplo">Usar links de exemplo</button>'}</div></form>`);
    const corpo = el('<div class="rf-corpo"></div>');
    r.append(form, corpo);

    /* ---------- Desenho ---------- */
    const detalhe = (x) => [T.pasta === TODAS && S.pastas.length ? nomeP(x.pasta) : PR.jeito(x.formato) ? PR.nomeJeito(x.formato) : x.origem, PR.slides(x.clipe) ? `${PR.slides(x.clipe).length} slides` : x.dur ? `${x.dur} s` : ''].filter(Boolean).join(', ');
    const cartao = (x) => `<li class="rf-v ${PR.eCarrossel(x) ? 'rf-carro' : ''}" data-anima data-v="${x.id}"><button type="button" class="rf-abre" data-abre="${x.id}" aria-label="Abrir ${esc(x.titulo)}"><span data-mini="${x.id}"></span></button><div class="rf-t"><strong>${esc(x.titulo)}</strong><small>${esc(detalhe(x))}</small></div><a class="bt bt-mini" href="#/criar?ref=${x.id}">Quero parecido</a></li>`;
    const chegando = (t) => `<li class="rf-v rf-chega ${t.estado === 'erro' ? 'rf-falhou' : ''}" data-t="${t.id}"><div class="rf-abre"><span class="mini mini-vazia"><span class="rf-chega-c">${t.estado === 'erro' ? icone('alerta') : '<span class="giro" aria-hidden="true"></span>'}<b class="nums"></b></span></span></div><div class="rf-t"><strong>${t.estado === 'erro' ? 'Não deu para baixar' : esc(t.origem || 'Vídeo')}</strong><small>${t.estado === 'erro' ? esc(t.erro) : 'Vai para ' + esc(nomeP(t.pasta))}</small></div>${t.estado === 'erro' ? `<div class="rf-b"><button type="button" class="bt bt-mini" data-denovo="${t.id}">${icone('girar')}De novo</button><button type="button" class="bt bt-mini bt-nu" data-fora="${t.id}">Tirar</button></div>` : ''}</li>`;

    function barra() {
      const n = (p) => S.refs.filter((x) => x.pasta === p).length, soltos = n('');
      const f = (id, nome, c, solta) => `<button type="button" class="ficha rf-p" data-f="${esc(id)}" ${solta ? `data-solta="${esc(id)}"` : ''} aria-pressed="${T.pasta === id}">${id === TODAS ? '' : icone('pasta')}<span>${esc(nome)}</span><b class="nums">${c}</b></button>`;
      return `<div class="rf-pastas" role="group" aria-label="Pastas">${f(TODAS, 'Todas', S.refs.length)}${S.pastas.map((p) => f(p, p, n(p), true)).join('')}${S.pastas.length && (soltos || T.pasta === '') ? f('', 'Sem pasta', soltos, true) : ''}<button type="button" class="ficha rf-p rf-nova" data-nova>${icone('adicionar')}Nova pasta</button></div>`;
    }
    const estadoDrive = () => (A.fora ? `<span class="estado estado-erro">${icone('alerta')}Sem acesso ao Drive</span>`
      : A.real ? `<span class="estado estado-ok" title="${esc(A.servidor.drive || '')}">${icone('check')}Salvo no seu Drive</span>`
        : A.servidor ? '<a class="elo" href="#/conexoes?abrir=drive">Ligar ao meu Drive</a>' : '');

    function pintar() {
      if (T.pasta !== TODAS && T.pasta && !S.pastas.includes(T.pasta)) T.pasta = TODAS;
      const daqui = T.pasta === TODAS ? S.refs : S.refs.filter((x) => x.pasta === T.pasta), carros = S.refs.filter(PR.eCarrossel).length, misto = carros && carros < S.refs.length;
      if (!misto) T.ver = 'tudo';
      const l = daqui.filter(vale), fila = T.pasta === TODAS ? A.baixando : A.baixando.filter((t) => t.pasta === T.pasta);
      const foco = corpo.contains(document.activeElement) && document.activeElement.dataset.f, rolo = $('.rf-pastas', corpo), rolou = rolo ? rolo.scrollLeft : 0;
      const pastaAberta = T.pasta !== TODAS && T.pasta;
      corpo.innerHTML = `<section aria-labelledby="t-refs"><div class="linha-t"><h2 id="t-refs">Suas referências</h2>${estadoDrive()}</div>
        ${A.fora ? `<p class="msg-erro rf-sem">${icone('alerta')}<span>${esc(A.fora)} Nada foi apagado. <button type="button" class="elo" data-olhar>Tentar de novo</button></span></p>` : ''}
        ${misto ? `<div class="rf-ver">${PR.segmentos('ver', [['tudo', 'Tudo'], ['videos', 'Vídeos'], ['carrosseis', 'Carrosséis']], T.ver, 'O que mostrar')}</div>` : ''}${barra()}
        ${pastaAberta ? `<div class="rf-aberta"><div class="rf-sobre"><h3>${esc(T.pasta)}</h3><label>Os posts desta pasta falam de <input class="entrada" id="rf-sobre" maxlength="120" autocomplete="off" placeholder="Ex.: obra" value="${esc(S.sobre[T.pasta] || '')}"></label></div><div class="bts">${l.length ? `<a class="bt bt-vai" href="#/criar?pasta=${encodeURIComponent(T.pasta)}">${icone('criar')}Fazer posts desta pasta</a>` : ''}<button type="button" class="bt bt-mini bt-nu" data-renomear>Mudar nome</button><button type="button" class="bt bt-mini bt-nu bt-perigo" data-apagar>${icone('lixo')}Apagar</button></div></div>` : ''}
        ${l.length || fila.length ? `<ul class="rf-grade">${fila.map(chegando).join('')}${l.map(cartao).join('')}</ul>${l.length && S.pastas.length ? '<p class="dica rf-dica">Arraste até uma pasta para mudar de lugar, ou abra e escolha a pasta.</p>' : ''}`
          : `<p class="vazio">${daqui.length ? `Nenhum ${T.ver === 'videos' ? 'vídeo' : 'carrossel'} aqui.` : T.pasta === TODAS ? 'Nenhuma referência ainda. Cole os links aí em cima, ou solte vídeos e imagens nesta tela.' : `Nada em “${esc(nomeP(T.pasta))}” ainda. Cole os links aí em cima que eles caem aqui.`}</p>`}</section>`;
      PR.miniaturas(corpo, achar);
      $('.rf-pastas', corpo).scrollLeft = rolou;
      if (typeof foco === 'string') { const f = $$('[data-f]', corpo).find((b) => b.dataset.f === foco); f && f.focus({ preventScroll: true }); }
      $('.rf-onde', form).innerHTML = S.pastas.length ? `<label>Salvar em <select id="rf-destino">${['', ...S.pastas].map((p) => `<option value="${esc(p)}" ${p === destino() ? 'selected' : ''}>${esc(nomeP(p))}</option>`).join('')}</select></label>` : 'Um link por linha.';
      andamento();
    }
    const andamento = () => A.baixando.forEach((t) => { const b = $(`[data-t="${t.id}"] b`, corpo); if (b) b.textContent = t.estado === 'fila' ? 'Na fila' : t.estado === 'baixando' ? `${Math.round(t.pct)}%` : ''; });
    /* Só redesenha se algo mudou, e nunca debaixo do dedo de quem está arrastando ou com uma janela aberta */
    const ver = () => JSON.stringify([S.pastas, A.fora, S.refs.map((x) => [x.id, x.titulo, x.pasta, x.dur, PR.capa(x.clipe).length, x.gostei]), A.baixando.map((t) => [t.id, t.estado, t.pasta])]);
    function mudou() {
      if (!vivo) return;
      const novo = ver();
      if (novo === retrato) return andamento();
      if ($('dialog[open]') || document.documentElement.classList.contains('arrastando')) { atrasado = true; return; }
      retrato = novo; atrasado = false; pintar();
    }
    const abrirPasta = (p) => { T.pasta = p; pintar(); };

    /* ---------- Pastas ---------- */
    function pedirNome({ titulo, valor = '', botao, ideias = [], fazer }) {
      const d = PR.janela(`<form class="rf-nome" novalidate><h2>${titulo}</h2><div class="campo"><label for="rf-n">Nome da pasta</label><input class="entrada" id="rf-n" maxlength="40" autocomplete="off" placeholder="Ex.: Gancho" value="${esc(valor)}" aria-describedby="rf-n-erro"><p class="msg-erro" id="rf-n-erro" role="alert"></p></div>
        ${ideias.length ? `<div class="fichas" role="group" aria-label="Ideias de nome">${ideias.map((i) => `<button type="button" class="ficha" data-i="${i}">${i}</button>`).join('')}</div>` : ''}
        <div class="bts"><button type="submit" class="bt bt-vai">${botao}</button></div>${A.real ? '<p class="dica">A pasta do seu Drive acompanha.</p>' : ''}</form>`, { rotulo: titulo, aoFechar: () => { if (vivo && atrasado) mudou(); } });
      const c = $('#rf-n', d), erro = $('#rf-n-erro', d);
      c.focus(); c.select();
      const enviar = async () => {
        const b = $('[type=submit]', d); if (b.disabled) return;
        try { await PR.ocupar(b, 'Salvando…', () => fazer(c.value)); d.fechar(); } catch (e) { erro.innerHTML = icone('alerta') + `<span>${esc(e.message)}</span>`; c.setAttribute('aria-invalid', 'true'); c.focus(); }
      };
      $('form', d).addEventListener('submit', (e) => { e.preventDefault(); enviar(); });
      c.addEventListener('input', () => { erro.innerHTML = ''; c.removeAttribute('aria-invalid'); });
      d.addEventListener('click', (e) => { const i = e.target.closest('[data-i]'); if (i) { c.value = i.dataset.i; enviar(); } });
    }
    const novaPasta = (depois) => pedirNome({
      titulo: 'Nova pasta', botao: 'Criar pasta', ideias: IDEIAS.filter((i) => !S.pastas.some((p) => p.toLowerCase() === i.toLowerCase())),
      fazer: async (n) => { const nome = await A.criarPasta(n); PR.avisar(A.real ? `Pasta “${nome}” criada aqui e no Drive.` : `Pasta “${nome}” criada.`); if (depois) await depois(nome); else T.pasta = nome; atrasado = true; }
    });
    function apagarPasta(nome) {
      const n = S.refs.filter((x) => x.pasta === nome).length, outros = A.real ? A.outros[nome] || 0 : 0;
      const onde = A.real ? 'aqui e no Drive' : '', apagar = (manter) => { T.pasta = TODAS; return agir(() => A.apagarPasta(nome, manter), manter ? `Pasta apagada. ${quantos(n)} em “Sem pasta”.` : `Pasta “${nome}” apagada${onde ? ' ' + onde : ''}.`); };
      if (!n && !outros) return apagar(false);
      const d = PR.janela(`<h2>Apagar a pasta “${esc(nome)}”?</h2><p class="apoio">Ela tem ${quantos(n)}${outros ? ` e mais ${outros} ${outros === 1 ? 'arquivo' : 'arquivos'} que você guardou no Drive` : ''}.</p><div class="opcoes">
        <button type="button" class="opcao" data-m="1"><strong>Apagar só a pasta</strong><span>O que tem dentro vai para “Sem pasta”.</span></button>
        <button type="button" class="opcao rf-tudo" data-m=""><strong>Apagar a pasta e tudo dentro</strong><span>${A.real ? 'Some do painel e do Drive. Fica 30 dias na Lixeira do Drive.' : 'Os vídeos dela somem das suas referências.'}</span></button></div>`, { rotulo: 'Apagar pasta', aoFechar: () => { if (vivo && atrasado) mudou(); } });
      d.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) { d.fechar(); setTimeout(() => apagar(!!b.dataset.m), 180); } });
    }
    async function mover(id, pasta) {
      const x = S.refs.find((y) => y.id === id);
      if (x && x.pasta !== pasta) await agir(() => A.mover(id, pasta), `Foi para “${nomeP(pasta)}”.`);
    }
    PR.arrastavel(corpo, {
      itens: '.rf-v[data-v]', trilho: '.rf-pastas',
      alvo: (e, id) => { const p = e.closest('[data-solta]'), x = S.refs.find((y) => y.id === id); return p && x && x.pasta !== p.dataset.solta ? p : null; },
      soltar: (id, p) => mover(id, p.dataset.solta).then(() => { mudou(); }),
      rotulo: (p) => `Mover para ${nomeP(p.dataset.solta)}`
    });

    corpo.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if ('f' in d) { T.pasta = d.f; pintar(); }
      if ('nova' in d) novaPasta();
      if ('renomear' in d) { const de = T.pasta; pedirNome({ titulo: 'Mudar o nome', valor: de, botao: 'Salvar nome', fazer: async (n) => { const nome = await A.renomearPasta(de, n); T.pasta = nome; atrasado = true; } }); }
      if ('apagar' in d) apagarPasta(T.pasta);
      if ('olhar' in d) PR.ocupar(b, 'Olhando…', () => A.atualizar());
      if (d.abre) abrir(achar(d.abre));
      if (d.fora) agir(() => A.tirarDaFila(d.fora));
      if (d.denovo) { const t = A.baixando.find((x) => x.id === d.denovo); if (t) agir(async () => { await A.links([{ link: t.link, origem: t.origem }], t.pasta); }); }
    });
    corpo.addEventListener('change', (e) => { if (e.target.closest('[data-seg=ver]')) { T.ver = e.target.value; pintar(); const s = $('.rf-ver input:checked', corpo); s && s.focus(); } });
    corpo.addEventListener('input', (e) => { if (e.target.id === 'rf-sobre') A.falarDe(T.pasta, e.target.value.trim()); });

    /* ---------- Carrossel: as imagens que ela salvou, na ordem certa. O link não serve: o Instagram só entrega vídeo ---------- */
    function montar(fs, pasta) {
      if (fs.length < 2) return PR.avisar('Um carrossel tem pelo menos 2 imagens. Escolha todas de uma vez.', { tipo: 'erro' });
      if (fs.length > 20) return PR.avisar(`São ${fs.length} imagens. Um carrossel tem até 20.`, { tipo: 'erro' });
      const l = fs.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { numeric: true })).map((f) => ({ f, url: URL.createObjectURL(f) }));
      const d = PR.janela(`<form class="mc" novalidate><h2>Confira a ordem</h2><p class="apoio">O primeiro é a capa. Use as setas para trocar de lugar.</p><ol class="mc-l"></ol>
        <div class="campo"><label for="mc-n">Nome <small>(para você achar depois)</small></label><input class="entrada" id="mc-n" maxlength="60" autocomplete="off" placeholder="Ex.: 5 erros da obra"></div>
        <div class="bts"><button type="submit" class="bt bt-vai"></button></div></form>`, { rotulo: 'Mandar um carrossel', classe: 'janela-larga', aoFechar: () => { l.forEach((x) => URL.revokeObjectURL(x.url)); if (vivo && atrasado) mudou(); } });
      const ol = $('.mc-l', d), bt = $('[type=submit]', d);
      const pintarL = (foco) => {
        ol.innerHTML = l.map((x, i) => `<li><img src="${x.url}" alt="${esc(x.f.name)}"><b class="nums">${i + 1}</b><span><button type="button" data-v="${i}" data-k="-1" aria-label="Mover o slide ${i + 1} para antes" ${i ? '' : 'disabled'}>${icone('voltar')}</button><button type="button" data-x="${i}" aria-label="Tirar o slide ${i + 1}">${icone('x')}</button><button type="button" data-v="${i}" data-k="1" aria-label="Mover o slide ${i + 1} para depois" ${i < l.length - 1 ? '' : 'disabled'}>${icone('avancar')}</button></span></li>`).join('');
        bt.textContent = `Guardar ${l.length} slides`; bt.disabled = l.length < 2;
        if (foco) { const b = $(`[data-v="${foco[0]}"][data-k="${foco[1]}"]:not(:disabled)`, ol) || $(`[data-v="${foco[0]}"]:not(:disabled)`, ol); b && b.focus(); }
      };
      ol.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.x) { URL.revokeObjectURL(l.splice(+b.dataset.x, 1)[0].url); return pintarL(); }
        const i = +b.dataset.v, k = +b.dataset.k; [l[i], l[i + k]] = [l[i + k], l[i]]; pintarL([i + k, k]);
      });
      $('form', d).addEventListener('submit', async (e) => {
        e.preventDefault(); if (bt.disabled) return;
        const nome = $('#mc-n', d).value.trim() || 'Carrossel';
        try { await PR.ocupar(bt, 'Guardando…', () => A.guardarCarrossel(l.map((x) => x.f), nome, pasta)); T.ver = 'tudo'; atrasado = true; d.fechar(); PR.avisar(`“${nome}” guardado em “${nomeP(pasta)}”.${A.real && P.claude() !== 'desligado' ? ' O Claude já vai olhar.' : ''}`); } catch (x) { PR.avisar(x.message, { tipo: 'erro' }); }
      });
      pintarL();
    }

    /* ---------- O que o Claude entendeu do vídeo (skill analisar-referencia). Aceita também a análise antiga, com a abertura em texto ---------- */
    function analise(x) {
      const a = x.analise, t = (v) => esc(typeof v === 'string' || typeof v === 'number' ? v : ''), caixa = (h) => `<section class="an">${h}</section>`;
      const pedir = (n) => `<div class="bts"><button type="button" class="bt bt-mini" data-analisa>${icone('varinha')}${n}</button></div>`;
      if (x.analisar) return caixa(PR.producao.claude() === 'desligado' ? `<p class="cx-espera">${icone('relogio')}<span>O Claude vai analisar este ${tipo(x)} quando você ligar ele.</span></p>` : `<p class="cx-espera"><span class="giro" aria-hidden="true"></span><span>${x.analisando ? 'O Claude está analisando este ${tipo(x)}…' : 'Na fila para o Claude analisar…'}</span></p>`);
      if (x.analise_erro) return caixa(`<p>${esc(x.analise_erro)}</p>${pedir('Tentar de novo')}`);
      if (!a) return A.real ? caixa(`<p>O Claude pode ver por que este ${tipo(x)} funciona: ${PR.eCarrossel(x) ? 'a capa, o caminho e o visual' : 'o gancho, o caminho e o ritmo'}.</p>${pedir(`Analisar este ${tipo(x)}`)}`) : '';
      const g = a.gancho && typeof a.gancho === 'object' ? a.gancho : { tipo: a.gancho || a.abertura }, l = (v) => (Array.isArray(v) ? v : v ? [v] : []);
      const fala = g.fala || String(x.fala || '').split(/(?<=[.?!])\s/)[0];
      const passos = l(a.estrutura).map((p) => (p && typeof p === 'object' ? `<li><b class="nums">${p.slide != null ? Math.round(+p.slide || 0) : p.de != null ? Math.round(+p.de || 0) + ' s' : ''}</b><span>${t(p.funcao)}<small>${t(p.como)}</small></span></li>` : `<li><b></b><span>${t(p)}</span></li>`)).join('');
      const resto = [['Na tela', g.tela], ['Encenação', a.encenacao], ['Visual', a.visual], ['Legenda', a.legenda], ['Som', a.som], ['Transição', a.transicao], ['Melhor não copiar', a.evitar]].filter(([, v]) => typeof v === 'string' && v);
      const copia = l(a.copiar || a.o_que_copiar).filter((v) => typeof v === 'string');
      return caixa(`<h3>Por que este ${tipo(x)} prende</h3><div>${fala ? `<p class="an-g">“${esc(String(fala).slice(0, 200))}”</p>` : ''}<p>${[g.tipo, g.por_que].filter((v) => typeof v === 'string' && v).map((v) => t(v.replace(/[.\s]+$/, '')) + '.').join(' ')}</p></div>${copia.length ? `<ul>${copia.map((v) => `<li style="display:list-item">${t(v)}</li>`).join('')}</ul>` : ''}
        ${passos || resto.length ? `<details><summary>Ver o passo a passo</summary>${passos ? `<ol>${passos}</ol>` : ''}${resto.length ? `<dl>${resto.map(([n, v]) => `<div><dt>${n}</dt><dd>${t(v)}</dd></div>`).join('')}</dl>` : ''}${A.real ? pedir('Analisar de novo') : ''}</details>` : ''}`);
    }

    /* ---------- Janela do vídeo: dizer O QUE copiar é o que vira direção para o Claude ---------- */
    function abrir(x) {
      if (!x) return;
      let olha = 0;
      const fichasPasta = () => ['', ...S.pastas].map((p) => `<button type="button" class="ficha" data-p="${esc(p)}" aria-pressed="${x.pasta === p}">${esc(nomeP(p))}</button>`).join('') + `<button type="button" class="ficha rf-nova" data-pnova>${icone('adicionar')}Nova</button>`;
      const d = PR.janela(`<div class="jv"><div class="jv-cel"></div><div class="jv-info"><h2>${esc(x.titulo)}</h2><p class="apoio">${[PR.jeito(x.formato) ? PR.nomeJeito(x.formato) : '', x.origem, PR.slides(x.clipe) ? `${PR.slides(x.clipe).length} slides` : x.dur ? `${x.dur} segundos` : ''].filter(Boolean).map(esc).join(', ')}</p>
        <div class="rf-an" aria-live="polite"></div>
        <fieldset class="campo"><legend class="rotulo">O que copiar dele?</legend><div class="fichas">${PR.copiarDe(x).map((g) => `<button type="button" class="ficha" data-g="${g}" aria-pressed="${x.gostei.includes(g)}">${g}</button>`).join('')}</div><small>O assunto é sempre o seu. Nada marcado: o Claude copia ${PR.eCarrossel(x) ? 'o jeito de explicar, o visual, as letras e a quantidade de slides' : 'o jeito de explicar, o ritmo, o visual e a legenda'}, menos no que você preencheu em Meu jeito.</small></fieldset>
        <div class="campo"><label for="rf-nota">Algum detalhe? <small>(opcional)</small></label><input class="entrada" id="rf-nota" maxlength="300" placeholder="Ex.: ${PR.eCarrossel(x) ? 'o número gigante em cada slide' : 'a divisão da tela esfumaçada'}" value="${esc(x.nota)}"></div>
        <fieldset class="campo"><legend class="rotulo">Pasta</legend><div class="fichas rf-escolhe">${fichasPasta()}</div></fieldset>
        <div class="bts jv-acoes"><a class="bt bt-vai" href="#/criar?ref=${x.id}">Quero parecido</a><button type="button" class="bt bt-nu bt-perigo jv-exc" data-tira>${icone('lixo')}Apagar</button></div></div></div>`,
      { rotulo: x.titulo, classe: 'janela-larga', aoFechar: () => { clearInterval(olha); if (PR.rota().q.has('ref')) history.replaceState(null, '', '#/referencias'); if (vivo) mudou(); } });
      $('.jv-cel', d).append(PR.celular({ video: x, largura: 252 }).el);
      /* A análise chega sozinha enquanto a janela está aberta */
      const pintarAn = () => { const h = analise(S.refs.find((y) => y.id === x.id) || x), c = $('.rf-an', d); if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; } };
      pintarAn();
      if (A.real) olha = setInterval(async () => { const y = S.refs.find((z) => z.id === x.id); if (!document.hidden && y && y.analisar) { await A.atualizar(); pintarAn(); } }, 5000);
      /* o Drive devolve a lista nova a cada mudança: grava sempre no vídeo atual */
      const atual = () => S.refs.find((y) => y.id === x.id) || x;
      const anotar = () => { Object.assign(atual(), { gostei: x.gostei, nota: x.nota }); A.anotar(atual()); };
      const trocar = async (p) => { if (p !== x.pasta && await agir(() => A.mover(x.id, p))) { x.pasta = p; } if (d.isConnected) { $('.rf-escolhe', d).innerHTML = fichasPasta(); const f = $('.rf-escolhe [aria-pressed=true]', d); f && f.focus(); } };
      d.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if ('analisa' in b.dataset) { if (await agir(() => A.analisar(x.id))) pintarAn(); }
        if ('p' in b.dataset) trocar(b.dataset.p);
        if ('pnova' in b.dataset) novaPasta(trocar);
        if (b.dataset.g) { const i = x.gostei.indexOf(b.dataset.g); i >= 0 ? x.gostei.splice(i, 1) : x.gostei.push(b.dataset.g); b.setAttribute('aria-pressed', i < 0); anotar(); }
        if ('tira' in b.dataset) { $$('video', d).forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); }); d.fechar(); setTimeout(() => agir(() => A.tirar(x.id), A.real ? 'Apagado aqui e no Drive.' : 'Referência apagada.'), 180); }
      });
      const nota = $('#rf-nota', d); nota && nota.addEventListener('input', () => { x.nota = nota.value; anotar(); });
    }

    /* ---------- Colar links: um, vários, com ou sem https, grudados ou em linhas ---------- */
    const campo = $('#link', form), erro = $('#link-erro', form), bt = $('[type=submit]', form);
    const SITES = { 'instagram.com': 'Instagram', 'tiktok.com': 'TikTok', 'youtube.com': 'YouTube Shorts', 'youtu.be': 'YouTube Shorts' };
    /* Perfil e stories não servem: tem de ser o link de um vídeo só (a mesma regra está em servidor.py) */
    const VIDEO = { 'instagram.com': /\/(reels?|p|tv|share)\/[^/]+/, 'tiktok.com': /\/(video|photo|v|t)\/[^/]+|^\/[A-Za-z0-9]{6,}\/?$/, 'youtube.com': /^\/watch$|^\/(shorts|live|embed)\/[^/]+/, 'youtu.be': /^\/[\w-]{11}\/?$/ };
    const origem = (u) => { try { const h = new URL(u).hostname; const s = Object.keys(SITES).find((k) => h === k || h.endsWith('.' + k)); return s && VIDEO[s].test(new URL(u).pathname) ? SITES[s] : null; } catch (e) { return null; } };
    const separar = (t) => [...new Set(t.replace(/(https?:\/\/)/gi, ' $1').split(/[\s,;]+/).filter((x) => /\.\w+\//.test(x)).map((x) => (/^https?:/i.test(x) ? x : 'https://' + x)))].map((link) => ({ link, origem: origem(link) }));
    const falhar = (t) => { erro.innerHTML = t ? icone('alerta') + `<span>${esc(t)}</span>` : ''; campo.setAttribute('aria-invalid', !!t); if (t) campo.focus(); };
    const crescer = () => { campo.style.height = 'auto'; campo.style.height = Math.min(campo.scrollHeight, 220) + 'px'; const n = separar(campo.value).filter((l) => l.origem).length; bt.textContent = n > 1 ? `Salvar ${n} vídeos` : 'Salvar'; };
    campo.addEventListener('input', () => { falhar(''); crescer(); });
    campo.addEventListener('paste', () => setTimeout(() => { if (campo.value && !/\s$/.test(campo.value)) { campo.value += '\n'; crescer(); } }));
    campo.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
    form.addEventListener('change', (e) => {
      if (e.target.id === 'rf-destino') { T.em = e.target.value; if (T.pasta !== TODAS) abrirPasta(e.target.value); }
      if ('carro' in e.target.dataset) { montar([...e.target.files], paraOnde()); e.target.value = ''; } else if (e.target.type === 'file') { receber([...e.target.files]); e.target.value = ''; }
    });
    const paraOnde = () => { const s = $('#rf-destino', form); return s ? s.value : ''; };
    const exemplo = $('#exemplo', form);
    exemplo && exemplo.addEventListener('click', () => { const k = Date.now() % 100000; campo.value = `https://www.instagram.com/reel/EXEMPLO${k}\nhttps://www.tiktok.com/@exemplo/video/${k}\nhttps://youtube.com/shorts/EXEMPLO${k}`; falhar(''); crescer(); bt.focus(); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (bt.disabled) return;
      const todos = separar(campo.value), bons = todos.filter((l) => l.origem), ruins = todos.length - bons.length, pasta = paraOnde();
      if (!campo.value.trim()) return falhar('Cole o link de um vídeo para salvar.');
      if (!bons.length) return falhar('Não achei link de vídeo aí. Abra o vídeo no Instagram, TikTok ou YouTube, toque em Compartilhar e em Copiar link. Link de perfil ou de stories não serve.');
      bt.disabled = true;
      const x = await agir(() => A.links(bons, pasta));
      bt.disabled = false;
      if (!x || !vivo) return;
      campo.value = ''; crescer(); falhar('');
      const partes = [x.novos ? `${x.novos === 1 ? 'Baixando 1 vídeo' : `Baixando ${x.novos} vídeos`} para “${nomeP(pasta)}”.` : '', x.repetidos ? (x.repetidos === 1 ? '1 já estava salvo.' : `${x.repetidos} já estavam salvos.`) : '', ruins ? (ruins === 1 ? '1 link não é de vídeo.' : `${ruins} links não são de vídeo.`) : ''];
      PR.avisar(partes.filter(Boolean).join(' '), x.novos ? {} : { tipo: 'erro' });
      acompanhar();
    });

    /* ---------- Vídeos do computador: escolhidos ou soltos na tela ---------- */
    async function receber(fs, pasta = paraOnde()) {
      const fotos = fs.filter((f) => /^image\//.test(f.type));
      if (fotos.length && fotos.length === fs.length) return montar(fotos, pasta);
      const bons = fs.filter((f) => /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(f.name));
      if (!bons.length) return PR.avisar('Não dá para abrir isso. Mande um vídeo (MP4, MOV ou WEBM) ou as imagens de um carrossel.', { tipo: 'erro' });
      if (bons.length > 1 || bons[0].size > 2e7) PR.avisar(`Guardando ${quantos(bons.length)}…`);
      let n = 0;
      for (const f of bons) if (await agir(() => A.guardarArquivo(f, pasta))) n++;
      if (n) PR.avisar(`${n === 1 ? '1 vídeo guardado' : `${n} vídeos guardados`} em “${nomeP(pasta)}”.`);
    }
    const temArquivo = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    const sobre = (e) => { if (!temArquivo(e)) return; e.preventDefault(); r.classList.add('rf-solte'); $$('.rf-p.mira', corpo).forEach((b) => b.classList.remove('mira')); const p = e.target.closest && e.target.closest('[data-solta]'); p && p.classList.add('mira'); };
    const saiu = (e) => { if (!e.relatedTarget) r.classList.remove('rf-solte'); };
    const caiu = (e) => { if (!temArquivo(e)) return; e.preventDefault(); r.classList.remove('rf-solte'); const p = e.target.closest && e.target.closest('[data-solta]'); receber([...e.dataTransfer.files], p ? p.dataset.solta : paraOnde()); };
    addEventListener('dragover', sobre); addEventListener('dragleave', saiu); addEventListener('drop', caiu);

    /* ---------- Acompanhar o Drive: rápido enquanto baixa, devagar no resto do tempo ---------- */
    let relogio;
    const acompanhar = () => {
      clearTimeout(relogio);
      if (!vivo || !A.real) return;
      relogio = setTimeout(async () => { if (!document.hidden) await A.atualizar(); acompanhar(); }, A.baixando.some((t) => t.estado !== 'erro') ? 1000 : 12000);
    };
    const voltou = () => A.atualizar();
    addEventListener('focus', voltou);

    A.aoMudar = mudou;
    retrato = ver(); pintar();
    A.atualizar(); acompanhar();
    const alvo = q.get('ref') && achar(q.get('ref'));
    if (alvo) setTimeout(() => vivo && !$('dialog[open]') && abrir(alvo), 80);
    return () => { vivo = false; A.aoMudar = null; clearTimeout(relogio); removeEventListener('focus', voltou); removeEventListener('dragover', sobre); removeEventListener('dragleave', saiu); removeEventListener('drop', caiu); };
  }
};
