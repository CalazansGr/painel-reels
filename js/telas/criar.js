/* Criar: dois caminhos.
   De uma referência   qual é (solta, cola, envia ou escolhe uma salva), o que copiar, se a pessoa aparece
   Do zero             um estilo pronto
   Depois, para onde vai: Instagram e TikTok (em pé) ou YouTube (deitado). Cada um só mostra as referências dele. Carrossel não vai para o YouTube.
   Os dois terminam igual: quantos, e uma caixinha para o assunto de cada um.
   Cada parte só aparece quando a anterior já tem resposta. */
PR.telas.criar = {
  titulo: 'Criar',
  desenhar(r, q) {
    'use strict';
    const { $, $$, el, esc, icone } = PR, S = PR.estado, P = PR.producao, A = PR.acervo, MAX = PR.MAX_DIA, TODAS = '*';
    const APARECE = (j) => !!(PR.jeito(j) || [])[5];
    let vivo = true, sugerindo = false, guardando = '', digitado = '', erroLink = '', verPasta = TODAS;

    /* ---------- Rascunho: sair e voltar não perde nada ---------- */
    const novo = () => ({ que: 'video', destino: '', tipo: 'ref', id: '', n: 1, assuntos: [], copiar: null, link: '', jeito: '', gravei: null, gravs: {}, musica: 'sim', voz: 'sim' });
    const R = S.rascunho = Object.assign(novo(), S.rascunho);
    if (typeof R.texto === 'string') { /* rascunho de antes das caixinhas: um assunto por linha */
      const l = R.texto.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, MAX);
      if (l.length) Object.assign(R, { assuntos: l, n: l.length });
      delete R.texto;
    }
    /* que: vídeo ou carrossel. Cada um só mostra as referências do tipo dele; o "Fazer em" troca um pelo outro */
    const para = () => (R.que === 'carrossel' ? 'reels' : R.destino), yt = () => para() === 'youtube';
    const minhas = () => S.refs.filter((x) => PR.eCarrossel(x) === (R.que === 'carrossel') && PR.destinoDe(x) === para());
    const ref = (id) => S.refs.find((x) => x.id === id), daPasta = (p) => minhas().filter((x) => x.pasta === p);
    const seguir = (x) => { if (!x) return; R.que = PR.eCarrossel(x) ? 'carrossel' : 'video'; if (x.id && R.que === 'video') R.destino = PR.destinoDe(x); };
    const base = (tipo, id) => { if (R.tipo !== tipo || R.id !== id) Object.assign(R, { tipo, id, copiar: null, jeito: '', gravei: null, gravs: {} }); };
    if (q.get('ref') && ref(q.get('ref'))) seguir(ref(q.get('ref'))), base('ref', q.get('ref'));
    if (q.get('pasta') && S.pastas.includes(q.get('pasta'))) (PR.DESTINOS.some((d) => d[0] === q.get('para')) && (R.destino = q.get('para')), daPasta(q.get('pasta')).length || seguir(S.refs.find((x) => x.pasta === q.get('pasta') && (!q.get('para') || PR.destinoDe(x) === q.get('para'))))), base('pasta', q.get('pasta'));
    if (PR.jeito(q.get('jeito'))) seguir({ formato: q.get('jeito') }), R.destino = '', base('jeito', q.get('jeito'));
    const de = q.get('de') && S.videos.find((v) => v.id === q.get('de'));
    if (de) { const p = de.pedido || {}; seguir(ref(p.ref) || de); if (R.que === 'video') R.destino = PR.destinoDe(ref(p.ref) || de); ref(p.ref) ? base('ref', p.ref) : base('jeito', R.que === 'carrossel' ? 'carrossel' : PR.jeito(de.formato) ? de.formato : '2d'); }
    if (location.hash.includes('?')) history.replaceState(null, '', '#/criar');
    /* A referência ou a pasta pode ter sido apagada desde a última vez */
    const conferir = () => { if ((R.tipo === 'ref' && !minhas().some((x) => x.id === R.id)) || (R.tipo === 'pasta' && !daPasta(R.id).length)) R.id = ''; if (R.tipo === 'jeito' && R.que === 'carrossel') R.id = 'carrossel'; };
    const pronto = () => !!R.id && !!para();
    conferir();
    let escolhendo = !pronto();

    const caixas = () => Array.from({ length: R.n }, (_, i) => (R.assuntos[i] || '').trim());
    const refDe = (i) => (R.tipo === 'ref' ? ref(R.id) : R.tipo === 'pasta' ? daPasta(R.id)[i % daPasta(R.id).length] : null);
    /* Que jeito vai sair: o que ela escolheu, ou o da referência */
    const jeitoDe = (i) => { if (R.jeito) return R.jeito; if (R.tipo === 'jeito') return R.id; const x = refDe(i); return x && PR.jeito(x.formato) ? x.formato : 'auto'; };
    const comRosto = () => !!R.id && caixas().some((_, i) => APARECE(jeitoDe(i)));
    const palavra = () => PR.palavra(R.id ? caixas().map((_, i) => ({ formato: jeitoDe(i) })) : [{ formato: R.que }]);
    const quantos = (n = R.n) => `${n} ${palavra()[n === 1 ? 0 : 1]}`;
    const slidesSo = () => palavra()[0] === 'carrossel';
    const marcados = (x) => R.copiar || (x.gostei.length ? x.gostei : PR.padraoDe(x));
    /* Copiar o assunto também: não há o que escrever nas caixinhas */
    const mesmoAssunto = () => R.tipo === 'ref' && !!R.id && marcados(ref(R.id)).includes('Assunto');
    const assuntoPasta = () => { const x = R.tipo === 'ref' && ref(R.id), p = R.tipo === 'pasta' ? R.id : x ? x.pasta : ''; return (S.sobre[p] || '').trim(); };
    const guardar = () => PR.salvar();

    r.append(el(`<header class="tela-topo cr2-topo"><div><h1>O que vamos criar?</h1></div>${PR.segmentos('que', [['video', 'Vídeo'], ['carrossel', 'Carrossel']], R.que, 'O que criar')}</header>`));
    $('.cr2-topo', r).addEventListener('change', (e) => {
      const zero = R.tipo === 'jeito';
      R.que = e.target.value; Object.assign(R, { tipo: zero ? 'jeito' : 'ref', id: '', copiar: null, jeito: '', gravei: null, gravs: {} });
      verPasta = TODAS; conferir(); escolhendo = !pronto(); tudo(); guardar();
    });
    const f = el('<form class="cr2" novalidate><div class="cr2-vias" role="group" aria-label="Por onde começar"></div><section class="cr2-p" aria-labelledby="cr-p"></section><section class="cr2-p" aria-labelledby="cr-1"></section><section class="cr2-p" aria-labelledby="cr-c"></section><section class="cr2-p" aria-labelledby="cr-3"></section><section class="cr2-p" aria-labelledby="cr-n"></section><section class="cr2-p" aria-labelledby="cr-2"></section><footer class="cr2-fim"></footer></form>');
    r.append(f);
    const vias = $('.cr2-vias', f), [pp, p1, pc, p3, pn, p2] = $$('.cr2-p', f), fim = $('.cr2-fim', f);
    const tudo = (foco) => { onde(); um(foco); copiar(); tres(); numero(); dois(); resumo(); };

    /* ---------- Os dois caminhos ---------- */
    function caminhos() {
      const zero = R.tipo === 'jeito';
      vias.innerHTML = [['ref', 'copiar', 'De uma referência', `Quero parecido com um ${R.que === 'carrossel' ? 'carrossel' : 'vídeo'} que eu vi`, !zero], ['zero', 'varinha', 'Do zero', R.que === 'carrossel' ? 'O Claude cria o visual com as minhas cores' : 'Escolho um estilo pronto', zero]]
        .map(([v, ic, t, s, on]) => `<button type="button" class="cr2-via" data-via="${v}" aria-pressed="${on}">${icone(ic)}<strong>${t}</strong><small>${s}</small></button>`).join('');
    }
    vias.addEventListener('click', (e) => {
      const b = e.target.closest('[data-via]'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
      const via = b.dataset.via;
      Object.assign(R, { tipo: via === 'zero' ? 'jeito' : 'ref', id: '', copiar: null, jeito: '', gravei: null, gravs: {} });
      conferir(); escolhendo = !pronto(); tudo(); guardar(); $(`[data-via=${via}]`, vias).focus();
    });

    /* ---------- Para onde vai: decide se o vídeo sai em pé ou deitado e quais referências aparecem ---------- */
    function onde() {
      const so = R.que === 'carrossel';
      pp.innerHTML = `<h2 id="cr-p">Para onde vai?</h2><div class="cr2-vias" role="group" aria-labelledby="cr-p">${PR.DESTINOS.filter((d) => !so || d[0] === 'reels').map(([v, t, s, ic]) => `<button type="button" class="cr2-via" data-para="${v}" aria-pressed="${para() === v}">${icone(ic)}<strong>${t}</strong><small>${so ? 'Slides para passar com o dedo' : s}</small></button>`).join('')}</div>`;
    }
    pp.addEventListener('click', (e) => {
      const b = e.target.closest('[data-para]'); if (!b || b.getAttribute('aria-pressed') === 'true') return;
      R.destino = b.dataset.para; verPasta = TODAS;
      if (R.tipo !== 'jeito') Object.assign(R, { tipo: 'ref', id: '', copiar: null, jeito: '', gravei: null, gravs: {} });
      conferir(); escolhendo = !pronto(); tudo(); guardar(); $(`[data-para=${R.destino}]`, pp).focus({ preventScroll: true });
    });

    /* ---------- 1. Qual referência, ou qual estilo ---------- */
    const midiaDe = () => { const x = R.tipo === 'jeito' ? null : refDe(0), j = PR.jeito(R.id); return x || (j && { clipe: PR.exemplo(j[0], para()) }); };
    const sobreJeito = (j) => (yt() && j[0] === 'dividida' ? 'Você de um lado, animação do outro' : j[2]);
    const baixando = () => R.link && A.baixando.find((t) => PR.linkLimpo(t.link) === PR.linkLimpo(R.link));
    /* O card: soltar, clicar ou colar. Enquanto o vídeo chega, ele mesmo mostra o andamento */
    function cartao() {
      if (R.que === 'carrossel') return `<div class="cr2-solta">${icone('camada')}<strong>Carrossel novo</strong><p>Mande as imagens em Referências, na ordem dos slides. Depois clique em Quero parecido.</p><a class="bt bt-mini" href="#/referencias">Mandar as imagens</a></div>`;
      const t = baixando();
      if (guardando || (R.link && !(t && t.estado === 'erro'))) return `<div class="cr2-solta" role="status"><span class="giro" aria-hidden="true"></span><strong>${esc(guardando || 'Trazendo o vídeo do link…')}</strong><p>Ele também fica salvo em Referências.</p></div>`;
      return `<div class="cr2-solta" data-solta="ref"><label class="cr2-solta-arq"><input type="file" accept="video/*,.mkv" class="so-leitor" data-arq="ref">${icone('adicionar')}<strong>Arraste o vídeo até aqui</strong><span>ou clique para escolher no computador</span></label>
        <div class="cr2-cola"><label class="so-leitor" for="cr-link">Link da referência</label><input class="entrada" id="cr-link" inputmode="url" autocomplete="off" spellcheck="false" placeholder="${yt() ? 'Ou cole o link do YouTube' : 'Ou cole o link do vídeo'}" value="${esc(digitado)}" aria-describedby="cr-link-erro" ${erroLink ? 'aria-invalid="true"' : ''}><button type="button" class="bt" data-usar>Usar</button></div>
        <p class="msg-erro" id="cr-link-erro" role="alert">${erroLink ? icone('alerta') + `<span>${esc(erroLink)}</span>` : ''}</p></div>`;
    }
    function um(foco) {
      caminhos(); p1.hidden = !para();
      if (p1.hidden) return;
      /* apagada enquanto a tela estava aberta */
      if (!escolhendo && R.tipo !== 'jeito' && !refDe(0)) { R.id = ''; conferir(); escolhendo = !pronto(); }
      if (!escolhendo) {
        const x = refDe(0), j = PR.jeito(R.id), n = R.tipo === 'pasta' ? daPasta(R.id).length : 0;
        const nome = R.tipo === 'ref' ? x.titulo : R.tipo === 'pasta' ? `Pasta ${R.id}` : j[1];
        const sub = R.tipo === 'ref' ? [PR.rotuloRef(x), x.nota ? `“${x.nota}”` : ''].filter(Boolean).join('. ') : R.tipo === 'pasta' ? `${n} ${n === 1 ? 'referência' : 'referências'}, uma para cada ${R.que === 'carrossel' ? 'carrossel' : 'vídeo'}` : R.id === 'carrossel' ? 'O Claude escolhe o visual, com as suas cores' : sobreJeito(j);
        p1.innerHTML = `<h2 id="cr-1">${R.tipo === 'jeito' ? 'Estilo' : 'Parecido com'}</h2><div class="cr2-base ${yt() ? 'cr2-deit' : ''}" data-anima><span data-mini="base"></span><div><strong>${esc(nome)}</strong><small>${esc(sub)}</small>${R.tipo === 'jeito' ? '' : `<label class="cr2-em">Fazer em <select id="cr-jeito"><option value="">${R.tipo === 'pasta' ? 'O mesmo jeito de cada uma' : PR.jeito(x.formato) ? `${PR.nomeJeito(x.formato)}, igual` : 'O mesmo jeito'}</option>${PR.JEITOS.filter((y) => (R.tipo === 'pasta' || y[0] !== x.formato) && !(yt() && y[0] === 'carrossel')).map((y) => `<option value="${y[0]}" ${R.jeito === y[0] ? 'selected' : ''}>${y[1]}</option>`).join('')}</select></label>`}</div>${R.id === 'carrossel' && R.tipo === 'jeito' ? '' : '<button type="button" class="bt bt-mini" data-trocar>Trocar</button>'}</div>${R.tipo === 'ref' ? `<div class="cr2-an" aria-live="polite">${PR.analise(x)}</div>` : ''}`;
        PR.miniaturas(p1, midiaDe);
        if (foco) { const t = $('[data-trocar]', p1); t && t.focus(); }
        return;
      }
      const grade = (l) => { return `<ul class="cr2-escolha ${yt() ? 'cr2-deit' : ''}">${l.map(([id, t, s], i) => `<li><button type="button" class="cr2-c" data-anima data-b="${esc(id)}"><span data-mini="${i}"></span><strong>${esc(t)}</strong><small>${esc(s)}</small></button></li>`).join('')}</ul>`; };
      let lista;
      if (R.tipo === 'jeito') {
        lista = PR.JEITOS.filter((j) => !PR.eCarrossel({ formato: j[0] })).map((j) => [j[0], j[1], sobreJeito(j), { clipe: PR.exemplo(j[0], para()) }]);
        p1.innerHTML = `<h2 id="cr-1">Qual estilo?</h2>${grade(lista)}`;
      } else {
        const pastas = S.pastas.filter((p) => daPasta(p).length);
        if (verPasta !== TODAS && !pastas.includes(verPasta)) verPasta = TODAS;
        const l = verPasta === TODAS ? minhas() : daPasta(verPasta);
        lista = l.map((x) => [x.id, x.titulo, x.analise ? `${PR.rotuloRef(x)}, já analisada` : PR.rotuloRef(x), x]);
        const outras = R.que === 'video' && !l.length && S.refs.some((x) => !PR.eCarrossel(x)) ? `<p class="dica">Você ainda não salvou nenhuma referência ${yt() ? 'do YouTube' : 'do Instagram ou do TikTok'}. Traga a primeira por aqui, ou mude a de um vídeo já salvo na tela <a class="elo" href="#/referencias">Referências</a>.</p>` : '';
        p1.innerHTML = `<h2 id="cr-1">Qual é a referência?</h2>${cartao()}${outras}
          ${minhas().length ? `<div class="cr2-salvas"><h3>Ou escolha uma ${R.que === 'carrossel' ? 'que você já salvou' : yt() ? 'do YouTube que você já salvou' : 'do Instagram ou TikTok que você já salvou'}</h3>${pastas.length ? `<div class="fichas" role="group" aria-label="Pastas">${[TODAS, ...pastas].map((p) => `<button type="button" class="ficha" data-pasta="${esc(p)}" aria-pressed="${p === verPasta}">${p === TODAS ? 'Todas' : icone('pasta') + esc(p)}</button>`).join('')}</div>` : ''}${grade(lista)}
          ${verPasta !== TODAS && l.length > 1 ? `<button type="button" class="bt bt-mini cr2-inteira" data-inteira>${icone('pasta')}Usar a pasta inteira, uma para cada ${R.que === 'carrossel' ? 'carrossel' : 'vídeo'}</button>` : ''}</div>` : ''}`;
      }
      PR.miniaturas(p1, (i) => lista[+i][3]);
      if (foco) { const n = $('.cr2-c, #cr-link', p1); n && n.focus(); }
    }
    function escolher(tipo, id) { R.id = ''; base(tipo, id); R.link = ''; escolhendo = false; tudo(true); guardar(); }
    p1.addEventListener('change', (e) => {
      if (e.target.id === 'cr-jeito') { R.jeito = e.target.value; tres(); numero(); dois(); resumo(); }
      if (e.target.dataset.arq) { trazer([...e.target.files]); e.target.value = ''; }
      guardar();
    });
    p1.addEventListener('input', (e) => { if (e.target.id === 'cr-link') { digitado = e.target.value; if (erroLink) { erroLink = ''; $('#cr-link-erro', p1).innerHTML = ''; e.target.removeAttribute('aria-invalid'); } } });
    p1.addEventListener('keydown', (e) => { if (e.target.id === 'cr-link' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); usarLink(); } });
    p1.addEventListener('paste', (e) => { if (e.target.id === 'cr-link') setTimeout(() => { if (vivo && PR.separarLinks(digitado).some((l) => l.origem)) usarLink(); }); });
    p1.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if ('trocar' in d) { escolhendo = true; tudo(true); }
      if ('usar' in d) usarLink();
      if ('inteira' in d) escolher('pasta', verPasta);
      if (d.pasta) { verPasta = d.pasta; um(); $$('[data-pasta]', p1).find((x) => x.dataset.pasta === verPasta).focus(); }
      if (d.b) escolher(R.tipo === 'jeito' ? 'jeito' : 'ref', d.b);
      if ('analisa' in d) try { await A.analisar(R.id); } catch (err) { PR.avisar(err.message, { tipo: 'erro' }); }
    });

    /* ---------- Referência nova: link ou arquivo. Fica salva e já vem escolhida ---------- */
    const falharLink = (t) => { erroLink = t; if (vivo && escolhendo) { um(); const c = $('#cr-link', p1); c && c.focus(); } };
    const ondeSalvar = () => (verPasta === TODAS ? '' : verPasta);
    async function usarLink() {
      if (R.link || guardando) return;
      const l = PR.separarLinks(digitado), bons = l.filter((x) => x.origem);
      if (!digitado.trim()) return falharLink('Cole o link de um vídeo.');
      if (!bons.length) return falharLink('Não achei link de vídeo aí. Abra o vídeo no Instagram, TikTok ou YouTube, toque em Compartilhar e em Copiar link.');
      if (bons.length > 1) return falharLink('Aqui é um link por vez. Para guardar vários, use a tela Referências.');
      R.link = bons[0].link; erroLink = ''; guardar(); um();
      try { await A.links([bons[0]], ondeSalvar()); digitado = ''; if (vivo) { await A.atualizar(); chegou(); } } catch (err) { R.link = ''; guardar(); if (!vivo) return; PR.avisar(err.message, { tipo: 'erro' }); falharLink(''); }
    }
    /* Devolve true se a referência esperada já está na lista */
    /* Ela escolheu o destino antes de trazer: vale a escolha dela, mesmo que o vídeo tenha o outro formato */
    const assumir = async (x) => { if (PR.eCarrossel(x) || PR.destinoDe(x) === R.destino) return; x.destino = R.destino; try { await A.paraOnde(x.id, R.destino); } catch (err) { PR.avisar(err.message, { tipo: 'erro' }); } };
    function chegou() {
      if (!vivo || !R.link) return false;
      const x = S.refs.find((y) => y.link && PR.linkLimpo(y.link) === PR.linkLimpo(R.link)), t = baixando();
      if (x && R.tipo !== 'jeito' && escolhendo && para()) { R.link = ''; assumir(x); seguir(x); $$('.cr2-topo input', r).forEach((i) => { i.checked = i.value === R.que; }); escolher('ref', x.id); return true; }
      if (x) { R.link = ''; guardar(); }
      if (t && t.estado === 'erro') { const id = t.id; digitado = R.link; R.link = ''; guardar(); A.tirarDaFila(id).catch(() => {}); falharLink(t.erro || 'Não consegui baixar esse vídeo. Tente de novo ou solte o arquivo aqui.'); }
      return false;
    }
    async function trazer(fs) {
      if (guardando || !fs.length) return;
      if (fs.every((x) => /^image\//.test(x.type))) return PR.avisar('Imagens de carrossel entram por Referências, na ordem dos slides.', { acao: 'Abrir', aoAgir: () => PR.ir('#/referencias') });
      const bons = fs.filter(PR.eVideo);
      if (!bons.length) return PR.avisar('Isso não é um vídeo. Use MP4, MOV ou WEBM.', { tipo: 'erro' });
      if (bons.length > 1) PR.avisar('Aqui é uma referência por vez. Usei a primeira.');
      const antes = new Set(S.refs.map((x) => x.id));
      guardando = `Guardando “${bons[0].name}”…`; um();
      try { await A.guardarArquivo(bons[0], ondeSalvar()); } catch (err) { PR.avisar(err.message, { tipo: 'erro' }); }
      guardando = '';
      if (!vivo) return;
      const x = S.refs.find((y) => !antes.has(y.id));
      if (x && R.tipo !== 'jeito' && escolhendo) { assumir(x); escolher('ref', x.id); } else um();
    }

    /* ---------- 2. O que copiar ---------- */
    function copiar() {
      pc.hidden = R.tipo !== 'ref' || !R.id || escolhendo;
      if (pc.hidden) return;
      const x = ref(R.id), m = marcados(x), l = [...PR.copiarDe(x), 'Assunto'], todas = l.every((c) => m.includes(c));
      pc.innerHTML = `<h2 id="cr-c">O que você quer copiar?</h2><div class="fichas">${l.map((c) => `<button type="button" class="ficha" data-c="${c}" aria-pressed="${m.includes(c)}">${PR.nomeCopiar(c)}</button>`).join('')}<button type="button" class="ficha" data-c="*" aria-pressed="${todas}">Tudo</button></div><p class="dica">${m.includes('Assunto') ? 'Mesmo assunto, com fala e imagens novas.' : 'O assunto é seu. A fala e as imagens são sempre novas.'}</p>`;
    }
    pc.addEventListener('click', (e) => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      const x = ref(R.id), l = [...PR.copiarDe(x), 'Assunto'], c = b.dataset.c, m = marcados(x), tinha = b.getAttribute('aria-pressed') === 'true';
      if (c === '*') R.copiar = tinha ? null : l;
      else {
        const nova = tinha ? m.filter((y) => y !== c) : [...m, c];
        if (!nova.length) return PR.avisar('Deixe pelo menos uma coisa marcada. Para não copiar nada, use Do zero.', { tipo: 'erro' });
        R.copiar = nova;
      }
      copiar(); dois(); resumo(); guardar(); $(`[data-c="${c}"]`, pc).focus();
    });

    /* ---------- 3. Você aparece? ---------- */
    function tres() {
      const umaRef = R.tipo === 'ref';
      p3.hidden = !R.id || escolhendo || slidesSo() || (!umaRef && !comRosto());
      if (p3.hidden) return;
      const quais = caixas().map((l, i) => [l, i]).filter(([, i]) => APARECE(jeitoDe(i))), rosto = quais.length > 0;
      const gravei = R.gravei === null ? S.brutos.length >= quais.length && S.brutos.length > 0 : R.gravei;
      const usado = (k) => R.gravs[k] && S.brutos.some((b) => b.id === R.gravs[k]) ? R.gravs[k] : '';
      p3.innerHTML = `<h2 id="cr-3">${umaRef ? 'Você aparece no vídeo?' : 'Sua gravação'}</h2>${PR.segmentos('gravei', [...(umaRef ? [['fora', 'Não']] : []), ['sim', umaRef ? 'Sim, já gravei' : 'Já gravei'], ['nao', umaRef ? 'Sim, vou gravar' : 'Ainda não gravei']], !rosto ? 'fora' : gravei ? 'sim' : 'nao', 'Você aparece no vídeo?')}
        ${umaRef && rosto && R.jeito === 'dividida' ? '<p class="dica">Sai em tela dividida: ' + (yt() ? 'você de um lado e a animação, no estilo da referência, do outro. Grave com o celular deitado.' : 'você embaixo e a animação, no estilo da referência, em cima.') + '</p>' : ''}
        ${!rosto ? '' : gravei ? `<div class="cr2-solta cr2-solta-p" data-solta="bruto"><label class="cr2-solta-arq"><input type="file" accept="video/*,.mkv" multiple class="so-leitor" data-arq="bruto">${icone('filme')}<strong>Arraste o seu vídeo bruto até aqui</strong><span>ou clique para escolher no computador</span></label></div>
          ${S.brutos.length ? `<ul class="cr2-grav">${quais.map(([l, i]) => `<li><span class="cr2-grav-t">${esc(nomeGrav(l, i))}</span><select class="entrada" data-g="${i}" aria-label="Gravação para o vídeo ${i + 1}"><option value="">Escolher gravação</option>${S.brutos.map((b) => `<option value="${esc(b.id)}" ${usado(i) === b.id ? 'selected' : ''}>${esc(b.nome)}${b.dur ? ` (${b.dur} s)` : ''}</option>`).join('')}</select></li>`).join('')}</ul>` : ''}
          <p class="msg-erro" id="cr-g-erro" role="alert"></p>${A.real ? '<p class="dica">Do celular: mande para a pasta Vídeos brutos, no seu Drive. Ela aparece aqui.</p>' : ''}`
          : '<p class="apoio">O Claude escreve o que falar. Quando o texto estiver pronto, você grava e manda a gravação pelo painel.</p>'}`;
    }
    async function receberBruto(todos) {
      const fs = todos.filter(PR.eVideo);
      if (!fs.length) return PR.avisar('Isso não é um vídeo. Use MP4, MOV ou WEBM.', { tipo: 'erro' });
      for (const x of fs) try {
        PR.avisar(`Guardando “${x.name}”…`);
        const id = await P.guardarBruto(x), vaga = caixas().findIndex((_, i) => APARECE(jeitoDe(i)) && !R.gravs[i]);
        if (vaga >= 0) R.gravs[vaga] = id;
      } catch (err) { PR.avisar(err.message, { tipo: 'erro' }); }
      R.gravei = true; guardar(); vivo && tres();
    }
    p3.addEventListener('change', (e) => {
      const t = e.target;
      if (t.type === 'radio') {
        if (R.tipo === 'ref') { const dela = APARECE((ref(R.id) || {}).formato); if (t.value === 'fora') { if (APARECE(jeitoDe(0))) R.jeito = dela ? '2d' : ''; } else if (!APARECE(jeitoDe(0))) R.jeito = dela ? '' : 'dividida'; const s = $('#cr-jeito', p1); if (s) s.value = R.jeito; }
        R.gravei = t.value === 'fora' ? null : t.value === 'sim'; tres(); dois(); resumo(); $('input:checked', p3).focus();
      }
      if (t.dataset.g) { R.gravs[t.dataset.g] = t.value; if (R.gravei === null) R.gravei = true; $('#cr-g-erro', p3).innerHTML = ''; }
      if (t.dataset.arq && t.files.length) { receberBruto([...t.files]); t.value = ''; }
      guardar();
    });

    /* ---------- 4. Quantos ---------- */
    const RAPIDOS = [1, 2, 3, 5, 10];
    function numero() {
      pn.hidden = !R.id || escolhendo;
      if (pn.hidden) return;
      pn.innerHTML = `<h2 id="cr-n">Quantos ${PR.palavra([{ formato: jeitoDe(0) }])[1]}?</h2><div class="fichas cr2-n">${RAPIDOS.map((n) => `<button type="button" class="ficha nums" data-n="${n}" aria-pressed="${n === R.n}">${n}</button>`).join('')}<label>Outro número <input class="entrada nums" type="number" id="cr-outro" min="1" max="${MAX}" inputmode="numeric" value="${RAPIDOS.includes(R.n) ? '' : R.n}"></label></div>`;
    }
    const mudarN = (n) => { R.n = PR.limitar(Math.round(n) || 1, 1, MAX); $$('[data-n]', pn).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === R.n)); tres(); dois(); resumo(); guardar(); };
    pn.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { $('#cr-outro', pn).value = ''; mudarN(+b.dataset.n); } });
    pn.addEventListener('input', (e) => { if (e.target.value) mudarN(+e.target.value); });
    pn.addEventListener('change', (e) => { if (e.target.id === 'cr-outro') e.target.value = RAPIDOS.includes(R.n) ? '' : R.n; });

    /* ---------- 5. O assunto de cada um, na caixinha dele ---------- */
    const crescer = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
    function dois() {
      p2.hidden = !R.id || escolhendo;
      if (p2.hidden) return;
      if (mesmoAssunto()) { p2.innerHTML = `<h2 id="cr-2">Sobre o quê?</h2><p class="apoio">${R.n === 1 ? 'O mesmo assunto da referência, contado do seu jeito.' : `O mesmo assunto da referência, em ${R.n} versões diferentes.`} Quer escolher o assunto? Desmarque Assunto em “O que você quer copiar?”.</p>`; return; }
      const sobre = assuntoPasta(), noticia = (i) => jeitoDe(i) === 'noticia';
      p2.innerHTML = `<h2 id="cr-2">Sobre o que é ${R.n === 1 ? `o ${palavra()[0]}` : 'cada um'}?</h2><ol class="cr2-caixas">${caixas().map((_, i) => `<li>${R.n > 1 ? `<b class="nums" aria-hidden="true">${i + 1}</b>` : ''}<textarea class="entrada" rows="1" maxlength="600" data-i="${i}" aria-label="Assunto ${R.n > 1 ? `do número ${i + 1}` : ''}" aria-describedby="cr-erro" placeholder="${esc(noticia(i) ? 'Cole o link da notícia ou escreva a manchete' : i === 0 ? `Ex.: ${sobre || S.marca.nicho || 'o erro que todo mundo comete'}` : 'Escreva o assunto')}">${esc(R.assuntos[i] || '')}</textarea></li>`).join('')}</ol>
        <p class="msg-erro" id="cr-erro" role="alert"></p><div class="cr2-atalhos"><button type="button" class="ficha" data-ideias></button></div>`;
      $$('textarea', p2).forEach(crescer); ideias();
    }
    const vazias = () => caixas().map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
    function ideias() {
      const b = $('[data-ideias]', p2); if (!b) return;
      const v = vazias().length;
      b.hidden = !v && !sugerindo;
      b.innerHTML = sugerindo ? '<span class="giro" aria-hidden="true"></span>Pensando… Cancelar' : `${icone('varinha')}${R.n === 1 ? 'Me dá uma ideia' : v === R.n ? 'Me dá ideias para todos' : v === 1 ? 'Me dá ideia para o que falta' : `Me dá ideias para os ${v} que faltam`}`;
    }
    const falhar = (t, i) => { const e = $('#cr-erro', p2); if (!e) return; e.innerHTML = t ? icone('alerta') + `<span>${esc(t)}</span>` : ''; $$('textarea', p2).forEach((c) => (t && !c.value.trim() ? c.setAttribute('aria-invalid', 'true') : c.removeAttribute('aria-invalid'))); if (t) $(`[data-i="${i}"]`, p2).focus(); };
    /* O nome de cada vídeo na lista de gravações acompanha o que ela escreve, sem redesenhar */
    const nomeGrav = (l, i) => (R.n > 1 ? `Vídeo ${i + 1}${l ? `: ${l}` : ''}` : 'Gravação usada');
    const nomear = (i) => { const g = $(`[data-g="${i}"]`, p3); if (g) g.previousElementSibling.textContent = nomeGrav(caixas()[i], +i); };
    const preencher = (i, v) => { R.assuntos[i] = v; nomear(i); const c = $(`[data-i="${i}"]`, p2); if (c) { c.value = v; crescer(c); } };
    p2.addEventListener('input', (e) => { const i = e.target.dataset.i; if (i === undefined) return; R.assuntos[i] = e.target.value; nomear(i); falhar(''); crescer(e.target); ideias(); guardar(); });
    /* Enter vai para a próxima caixinha. Lista colada se espalha, uma linha em cada uma */
    p2.addEventListener('keydown', (e) => { if (e.target.dataset.i === undefined || e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const n = $(`[data-i="${+e.target.dataset.i + 1}"]`, p2); n && n.focus(); });
    p2.addEventListener('paste', (e) => {
      if (e.target.dataset.i === undefined || R.n === 1) return;
      const i = +e.target.dataset.i, l = e.clipboardData.getData('text').split(/\r?\n/).map((x) => x.replace(/^\s*(\d+[.)]|[-•*])\s+/, '').trim()).filter(Boolean);
      if (l.length < 2 || e.target.value.trim()) return;
      e.preventDefault();
      const livres = vazias().filter((k) => k >= i); l.slice(0, livres.length).forEach((x, k) => preencher(livres[k], x.slice(0, 600)));
      if (l.length > livres.length) PR.avisar(`Coloquei ${livres.length} de ${l.length}. Aumente a quantidade para caber o resto.`);
      falhar(''); ideias(); guardar();
    });
    p2.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-ideias]'); if (!b) return;
      if (sugerindo) { sugerindo = false; ideias(); return; }
      if (A.real && P.claude() === 'desligado') return PR.avisar('Quem pensa nos assuntos é o Claude, e ele está desligado.', { tipo: 'erro', acao: 'Como ligar', aoAgir: () => PR.ir('#/conexoes?abrir=claude') });
      const vez = sugerindo = {}; ideias(); /* cada pedido tem o seu: cancelar e pedir de novo não mistura */
      try {
        const x = refDe(0), ls = await P.sugerir({ n: Math.min(20, vazias().length), sobre: assuntoPasta(), ref: x ? x.id : '', jeito: jeitoDe(0), menos: caixas().filter(Boolean) }, () => vivo && sugerindo === vez);
        if (vivo && ls && sugerindo === vez) { const v = vazias(), ja = caixas(); ls.filter((l) => !ja.includes(l)).slice(0, v.length).forEach((l, k) => preencher(v[k], l)); falhar(''); guardar(); }
      } catch (err) { PR.avisar(err.message, { tipo: 'erro' }); }
      if (sugerindo === vez) sugerindo = false;
      if (vivo) ideias();
    });

    /* ---------- Resumo e envio ---------- */
    function resumo() {
      fim.hidden = !R.id || escolhendo;
      if (fim.hidden) return;
      const tempo = P.previsao ? P.previsao * R.n : 0, aberto = $('details', fim) && $('details', fim).open;
      const so = slidesSo(), animado = !comRosto() && !so;
      fim.innerHTML = `${tempo ? `<p class="cr2-frase"><span>Leva mais ou menos ${tempo < 90 ? `${Math.round(tempo)} min` : `${Math.round(tempo / 60)} h`}.</span></p>` : ''}
        <button type="submit" class="bt bt-vai">${icone('criar')}Fazer ${R.n > 1 ? quantos() : `o ${palavra()[0]}`}</button>
        <details class="cr2-mais" ${aberto ? 'open' : ''}><summary>Mais opções</summary><div>
          ${so ? '' : `<div class="aj-l"><span><strong>Música de fundo</strong></span>${PR.segmentos('musica', [['sim', 'Com'], ['nao', 'Sem']], R.musica, 'Música de fundo')}</div>`}
          ${animado ? `<div class="aj-l"><span><strong>Voz</strong><small>${PR.temVoz() ? 'Lida pela voz que você conectou.' : 'Sem voz conectada, sai só com texto na tela.'}</small></span>${PR.segmentos('voz', [['sim', 'Com'], ['nao', 'Só texto']], PR.temVoz() ? R.voz : 'nao', 'Voz')}</div>` : ''}
          <div class="aj-l"><span><strong>Cores e @</strong><small>@${esc(S.marca.arroba || 'sua.marca')}</small></span><span class="cr2-cores">${S.marca.cores.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}<a class="elo" href="#/conexoes?foco=marca">Mudar</a></span></div></div></details>`;
    }
    fim.addEventListener('change', (e) => { const s = e.target.closest('[data-seg]'); if (s) { R[s.dataset.seg] = e.target.value; guardar(); } });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bt = $('[type=submit]', fim);
      if (!bt || fim.hidden || bt.disabled) return;
      const igual = mesmoAssunto(), v = vazias();
      if (!igual && v.length) return falhar(R.n === 1 ? 'Escreva o assunto, ou peça uma ideia ao Claude.' : v.length === 1 ? `Falta o assunto do número ${v[0] + 1}.` : `Faltam ${v.length} assuntos. Escreva, peça ideias ao Claude ou diminua a quantidade.`, v[0]);
      const gravei = !p3.hidden && !!$('input[value=sim]:checked', p3);
      if (gravei) {
        const falta = $$('[data-g]', p3).find((s) => !s.value);
        if (falta || !S.brutos.length) { $('#cr-g-erro', p3).innerHTML = icone('alerta') + `<span>${S.brutos.length ? 'Escolha uma gravação para cada vídeo' : 'Mande a sua gravação'}, ou marque que ainda vai gravar.</span>`; (falta || $('[data-arq]', p3)).focus(); return; }
      }
      const pedidos = caixas().map((c, i) => {
        const x = refDe(i), j = jeitoDe(i), cara = APARECE(j), escolhi = !!(x && (R.tipo === 'ref' && R.copiar || x.gostei.length));
        const assunto = igual ? `O mesmo assunto de “${x.titulo}”, com fala nova.${R.n > 1 ? ` Versão ${i + 1} de ${R.n}: gancho e exemplo diferentes das outras.` : ''}` : c;
        return { destino: para(), titulo: igual ? `${x.titulo.slice(0, 64)}${R.n > 1 ? ` (${i + 1})` : ''}` : P.titulo(assunto), assunto, jeito: j, ref: x ? x.id : '', copiar: x ? (R.tipo === 'ref' ? marcados(x) : x.gostei.length ? x.gostei : PR.padraoDe(x)) : [], escolhi, nota: x ? x.nota : '', gravacao: cara && gravei ? R.gravs[i] : '', roteiro: cara && !gravei, musica: j !== 'carrossel' && R.musica === 'sim', voz: j !== 'carrossel' && !cara && R.voz === 'sim' && PR.temVoz() };
      });
      try { await PR.ocupar(bt, 'Enviando…', () => P.pedir(pedidos)); } catch (err) { return PR.avisar(err.message, { tipo: 'erro' }); }
      S.rascunho = null; PR.salvar();
      PR.ir('#/videos');
      const off = P.claude() === 'desligado', n = pedidos.length;
      PR.avisar(off ? `${n === 1 ? 'Pedido guardado' : `${n} pedidos guardados`}. O Claude começa assim que você ligar.` : `${n === 1 ? 'Pedido enviado' : `${n} pedidos enviados`}. O Claude já vai começar.`, off ? { ms: 8000, acao: 'Como ligar', aoAgir: () => PR.ir('#/conexoes?abrir=claude') } : {});
    });

    /* ---------- Soltar um arquivo em qualquer lugar da tela: vai para o card que está pedindo ---------- */
    const temArquivo = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
    const alvo = (e) => (e.target.closest && e.target.closest('[data-solta]')) || $('[data-solta]', f);
    const mirar = (a) => $$('[data-solta]', f).forEach((x) => x.classList.toggle('mira', x === a));
    const sobre = (e) => { if (temArquivo(e)) { e.preventDefault(); mirar(alvo(e)); } };
    const saiu = (e) => { if (!e.relatedTarget) mirar(null); };
    const caiu = (e) => { if (!temArquivo(e)) return; e.preventDefault(); const a = alvo(e), fs = [...e.dataTransfer.files]; mirar(null); if (a) a.dataset.solta === 'ref' ? trazer(fs) : receberBruto(fs); };
    addEventListener('dragover', sobre); addEventListener('dragleave', saiu); addEventListener('drop', caiu);

    tudo();
    /* A lista muda sozinha: vídeo baixando, análise que chega. Só redesenha o que mudou, sem tirar o foco de quem escreve */
    const verRefs = () => { const x = !escolhendo && R.tipo === 'ref' && ref(R.id), t = baixando(); return JSON.stringify([escolhendo ? minhas().map((y) => [y.id, y.titulo, y.pasta, !!y.analise, PR.capa(y.clipe).length]) : R.tipo === 'pasta' ? daPasta(R.id).length : 0, R.link, t && t.estado, x && [x.titulo, x.formato, PR.capa(x.clipe).length, PR.analise(x)]]); };
    let visto = verRefs();
    A.aoMudar = () => {
      if (!vivo || chegou()) { visto = verRefs(); return; }
      const n = verRefs(); if (n === visto) return;
      visto = n;
      const no = document.activeElement, meu = p1.contains(no) && (no.id || no.dataset.b), some = !escolhendo;
      um(); if (some) { tres(); if (escolhendo) tudo(); else resumo(); }
      if (meu) { const b = no.id ? $('#' + no.id, p1) : $$('[data-b]', p1).find((x) => x.dataset.b === no.dataset.b); b && b.focus({ preventScroll: true }); }
    };
    const relogio = setInterval(() => { const x = R.tipo === 'ref' && ref(R.id); if (A.real && !document.hidden && (R.link || (x && x.analisar))) A.atualizar(); }, 2500);
    A.atualizar();
    const pos = () => JSON.stringify([S.brutos.map((b) => b.id), P.claude()]);
    let antes = pos();
    P.aoMudar = () => { const n = pos(); if (vivo && n !== antes && !f.contains(document.activeElement)) { tres(); resumo(); } antes = n; };
    return () => { vivo = false; A.aoMudar = null; clearInterval(relogio); removeEventListener('dragover', sobre); removeEventListener('dragleave', saiu); removeEventListener('drop', caiu); };
  }
};
