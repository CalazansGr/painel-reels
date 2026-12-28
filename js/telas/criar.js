/* Criar vídeo: três começos (uma referência, um vídeo bruto ou uma ideia) e depois a edição acontecendo.
   Em cima de tudo, a caixinha "Visualizar passo a passo" mostra um exemplo antes de a pessoa decidir. */
PR.telas.criar = {
  titulo: 'Criar vídeo',
  desenhar(r, q) {
    'use strict';
    const { $, $$, el, esc, icone } = PR, S = PR.estado;
    const D = S.rascunho = Object.assign({ modo: 'ref', ref: null, seguir: [], assunto: '', gravacao: null, formato: 'dividida', musica: 'calma', noticia: '', ideia: '', tipo: 'animacao', estilos: ['claro'], paleta: 'marca', cores: ['#FF6A1A', '#FFFFFF'] }, S.rascunho);
    const COM_GRAVACAO = ['dividida', 'noticia', 'lifestyle'];
    const PALETAS = [['lima', 'Lima', ['#C8FF3D', '#FFFFFF']], ['azul', 'Azul', ['#4D8DFF', '#FFFFFF']], ['rosa', 'Rosa', ['#FF7FB0', '#FFF1DC']], ['amarelo', 'Amarelo', ['#FFD23D', '#111113']]];
    const IDEIAS = ['Todo mundo erra isso no primeiro dia. Quer ver se você também erra?', 'Fiz do jeito rápido e do jeito certo. Adivinha qual ficou melhor.', 'Se eu começasse hoje, faria só estas três coisas.'];
    let ed = null, demo = null, cel = null, pv = null, vez = 0, vivo = true, vista = D.estilos[0];

    /* ---------- De onde a pessoa veio ---------- */
    const usarRef = (x) => { D.ref = x.id; D.seguir = [...x.gostei]; };
    const deRef = S.refs.find((x) => x.id === q.get('ref')), deVideo = S.videos.find((v) => v.id === q.get('de')), deGrav = PR.GRAVACOES.find((g) => g.formato === q.get('gravacao'));
    if (['ref', 'bruto', 'ideia'].includes(q.get('modo'))) D.modo = q.get('modo');
    if (deRef) { D.modo = 'ref'; usarRef(deRef); }
    if (deGrav) Object.assign(D, { modo: 'bruto', gravacao: deGrav.id, formato: deGrav.formato });
    if (deVideo) {
      if (COM_GRAVACAO.includes(deVideo.formato)) Object.assign(D, { modo: 'bruto', formato: deVideo.formato });
      else Object.assign(D, { modo: 'ideia', tipo: deVideo.formato, ideia: deVideo.fala, estilos: [deVideo.estilo || 'claro'] });
      vista = D.estilos[0];
    }
    if (D.ref && !S.refs.some((x) => x.id === D.ref)) D.ref = null;

    /* ---------- O que as escolhas significam ---------- */
    const gravs = () => [...(PR.meuVideo ? [PR.meuVideo] : []), ...PR.GRAVACOES];
    const grav = () => gravs().find((g) => g.id === D.gravacao);
    if (D.gravacao && !grav()) D.gravacao = null; /* o arquivo da pessoa não fica guardado */
    const ref = () => S.refs.find((x) => x.id === D.ref);
    const formato = () => (D.modo === 'ref' ? (ref() ? ref().formato || 'animacao' : 'dividida') : D.modo === 'bruto' ? D.formato : D.tipo);
    const pedeGravacao = () => D.modo === 'bruto' || (D.modo === 'ref' && !!ref() && COM_GRAVACAO.includes(ref().formato));
    /* "Das minhas referências" usa o estilo da primeira animação salva */
    const estiloDe = (x) => { const e = x && PR.ESTILOS.find((y) => y[3] === x.clipe); return e ? e[0] : 'claro'; };
    const real = (e) => (e === 'refs' ? estiloDe(S.refs.find((x) => x.formato === 'animacao')) : e);
    const estilo = () => (D.modo === 'ref' ? estiloDe(ref()) : D.modo === 'ideia' ? real(D.estilos[0]) : 'claro');
    const cores = () => (D.paleta === 'marca' ? S.marca.cores : D.paleta === 'outra' ? D.cores : PALETAS.find((p) => p[0] === D.paleta)[2]);

    /* ---------- Caixinha do passo a passo ---------- */
    r.append(el(`<div class="cr-guia"><button type="button" class="cr-ver" aria-expanded="false" aria-controls="cr-demo">${icone('play')}<span><strong>Visualizar passo a passo</strong><small>Veja a IA editando um vídeo de exemplo</small></span>${icone('avancar')}</button><section id="cr-demo" class="cr-demo" aria-label="Passo a passo de exemplo" hidden></section></div>`));
    const bVer = $('.cr-ver', r), cDemo = $('#cr-demo', r);
    let fDemo = 'dividida';
    const montarDemo = () => {
      demo && demo.parar();
      demo = PR.edicao(PR.projeto(fDemo, 'claro'), { fim: `<button type="button" class="bt bt-vai" data-fim="usar">Fazer o meu assim${icone('seta')}</button>`, aoFim: () => { abrirDemo(false); if (COM_GRAVACAO.includes(fDemo)) Object.assign(D, { modo: 'bruto', formato: fDemo }); else Object.assign(D, { modo: 'ideia', tipo: fDemo }); PR.salvar(); pintar(); $('.cr-modos input:checked', r).focus(); } });
      $('.cr-demo-ed', cDemo).replaceChildren(demo.el);
    };
    function abrirDemo(sim) {
      bVer.setAttribute('aria-expanded', sim); cDemo.hidden = !sim;
      $('strong', bVer).textContent = sim ? 'Fechar passo a passo' : 'Visualizar passo a passo';
      if (!sim) { demo && demo.parar(); demo = null; cDemo.innerHTML = ''; return; }
      cDemo.innerHTML = `<div class="abas">${PR.segmentos('demo', [['dividida', 'Tela dividida'], ['animacao', 'Animação'], ['novelinha', 'Novelinha'], ['noticia', 'Notícia'], ['lifestyle', 'Com música']], fDemo, 'Formato do exemplo')}</div><div class="cr-demo-ed"></div>`;
      $$('input', cDemo).forEach((i) => i.addEventListener('change', () => { fDemo = i.value; montarDemo(); }));
      montarDemo(); PR.nascer(cDemo);
    }
    bVer.addEventListener('click', () => abrirDemo(cDemo.hidden));

    /* ---------- Os três começos ---------- */
    const escolha = el(`<div class="cr-escolha"><header class="heroi heroi-c"><h1>Como quer <em>começar</em>?</h1></header>
      <fieldset class="cr-modos"><legend class="so-leitor">Como começar o vídeo</legend>${[['ref', 'salvar', 'De uma referência', 'Um vídeo parecido com um que você gostou'], ['bruto', 'filme', 'Do meu vídeo bruto', 'Mande a gravação e a IA edita'], ['ideia', 'varinha', 'De uma ideia', 'Conte ao Claude e ele anima em código']].map(([v, i, a, b]) => `<label class="cr-m"><input type="radio" name="modo" value="${v}">${icone(i)}<span><strong>${a}</strong><small>${b}</small></span></label>`).join('')}</fieldset>
      <form class="cr-monta" novalidate><div class="cr-passos"></div><aside class="cr-lado"><div class="cr-cel-l"></div><p class="cr-resumo" aria-live="polite"></p><button class="bt bt-vai" type="submit">${icone('criar')}Fazer o vídeo</button></aside></form></div>`);
    const mesa = el('<div class="cr-mesa" hidden></div>');
    r.append(escolha, mesa);
    const passos = $('.cr-passos', escolha), lado = $('.cr-cel-l', escolha);

    const op = (k, on, clipe, a, b, ic) => `<button type="button" class="cr-o" data-anima data-k="${k}" aria-pressed="${!!on}">${clipe ? `<span data-mini="${clipe}"></span>` : `<span class="mini mini-vazia">${icone(ic)}</span>`}<strong>${esc(a)}</strong>${b ? `<small>${esc(b)}</small>` : ''}</button>`;
    const fila = (id, itens) => `<div class="cr-fila" data-rolo="${id}">${itens.join('')}</div>`;
    const passo = (n, t, corpo, erro) => `<section class="cr-p" ${erro ? `data-erro="${erro}"` : ''}><h2>${n}. ${t}</h2>${corpo}${erro ? '<p class="msg-erro" role="alert"></p>' : ''}</section>`;
    const texto = (k, rot, dica, sug) => `<div class="campo"><label class="so-leitor" for="c-${k}">${rot}</label><textarea class="entrada" id="c-${k}" data-t="${k}" rows="4" placeholder="${dica}">${esc(D[k])}</textarea></div><div class="cr-sob"><small class="nums" data-conta></small>${sug ? `<button type="button" class="bt bt-mini" data-k="sugerir:${k}">${icone('varinha')}Me dá uma ideia</button>` : ''}</div>`;
    const dur = (g) => (g.dur ? `0:${String(g.dur).padStart(2, '0')}` : '');
    const pGrav = (n) => passo(n, D.modo === 'ref' ? 'Qual gravação sua entra?' : 'Mande seu vídeo bruto', `<label class="cr-solta"><input type="file" accept="video/*" id="c-arq">${icone('adicionar')}<span><strong>Escolher vídeo do computador</strong><small>Ou solte o arquivo aqui. No protótipo, ele não sai do seu navegador.</small></span></label>
      <p class="cr-sub">${S.pasta ? 'Ou use uma da pasta Vídeos brutos' : 'Ou use uma gravação de exemplo'}</p>${fila('grav', gravs().map((g) => op('grav:' + g.id, D.gravacao === g.id, g.clipe, g.nome, [dur(g), g.meu ? 'seu arquivo' : ''].filter(Boolean).join(', '), 'filme')))}`, 'grav');

    /* Só as pastas que têm vídeo; a escolhida some se for apagada */
    const pastasComVideo = () => ['', ...S.pastas].filter((p) => S.refs.some((x) => x.pasta === p));
    function filtroPasta() {
      const ps = pastasComVideo();
      if (!ps.includes(D.pasta)) D.pasta = null;
      return ps.length < 2 ? '' : `<div class="fichas cr-pastas" role="group" aria-label="Pasta">${[['*', 'Todas', D.pasta == null], ...ps.map((p) => [p, p || 'Sem pasta', D.pasta === p])].map(([k, t, on]) => `<button type="button" class="ficha" data-k="pasta:${esc(k)}" aria-pressed="${on}">${esc(t)}</button>`).join('')}</div>`;
    }

    function html() {
      if (D.modo === 'ref') {
        const x = ref();
        return passo(1, 'Quero parecido com', S.refs.length ? filtroPasta() + fila('refs', [...S.refs.filter((y) => D.pasta == null || y.pasta === D.pasta).map((y) => op('ref:' + y.id, D.ref === y.id, y.clipe, y.titulo, PR.rotuloRef(y))), `<a class="cr-o" href="#/referencias"><span class="mini mini-vazia">${icone('link')}</span><strong>Colar um link novo</strong></a>`]) : `<p class="vazio">Nenhuma referência salva ainda.</p><div class="bts"><a class="bt" href="#/referencias">${icone('link')}Colar o primeiro link</a></div>`, 'ref')
          + (!x ? '' : passo(2, 'O que seguir dela', `<div class="fichas">${PR.GOSTOS.map((g) => `<button type="button" class="ficha" data-k="seguir:${g}" aria-pressed="${D.seguir.includes(g)}">${g}</button>`).join('')}</div>`)
            + (pedeGravacao() ? pGrav(3) : passo(3, 'Sobre o que é o seu?', texto('assunto', 'Assunto do vídeo', 'Ex.: três erros de quem começa a usar IA', true), 'assunto')));
      }
      if (D.modo === 'bruto') return pGrav(1) + passo(2, 'Escolha o formato', `<div class="cr-formatos" role="group" aria-label="Formato do vídeo">${PR.FORMATOS.map((f) => `<label class="cr-f" data-anima><input type="radio" name="formato" value="${f[0]}" data-k="formato:${f[0]}" ${f[0] === D.formato ? 'checked' : ''}><span data-mini="${f[4]}"></span><span class="cr-ft"><strong>${f[1]}</strong><small>${f[2]}</small></span></label>`).join('')}</div>`)
        + (D.formato === 'lifestyle' ? passo(3, 'Música', PR.segmentos('musica', [['calma', 'Calma', 'musica'], ['batida', 'Eletrônica', 'musica']], D.musica, 'Música')) : D.formato === 'noticia' ? passo(3, 'Qual notícia? <small>(opcional)</small>', `<label class="so-leitor" for="c-noticia">Link ou assunto da notícia</label><input class="entrada" id="c-noticia" data-t="noticia" placeholder="Cole o link ou escreva o assunto" value="${esc(D.noticia)}">`) : '');
      const n = S.refs.filter((x) => x.formato === 'animacao').length;
      return passo(1, 'Conte sua ideia', texto('ideia', 'Sua ideia', 'Ex.: mostrar por que ligar para empresa aleatória não funciona, com um telefone tocando sem parar', true), 'ideia')
        + passo(2, 'Como contar', PR.segmentos('tipo', [['animacao', 'Animação em código', 'camada'], ['novelinha', 'Novelinha', 'comentario']], D.tipo, 'Tipo de vídeo'))
        + (D.tipo === 'animacao' ? passo(3, 'Estilos <small>(até 2, para misturar)</small>', fila('estilos', [...PR.ESTILOS.map((e) => op('estilo:' + e[0], D.estilos.includes(e[0]), e[3], e[1], e[2])), ...(n ? [op('estilo:refs', D.estilos.includes('refs'), '', 'Das minhas referências', `${n} ${n === 1 ? 'animação salva' : 'animações salvas'}`, 'salvar')] : [])])) : '')
        + passo(D.tipo === 'animacao' ? 4 : 3, 'Cores', `<div class="fichas">${[['marca', 'Da minha marca', S.marca.cores], ...PALETAS, ['outra', 'Outras cores', D.cores]].map(([k, t, c]) => `<button type="button" class="ficha cr-cor" data-k="paleta:${k}" aria-pressed="${D.paleta === k}"><i style="background:${c[0]}"></i><i style="background:${c[1]}"></i>${t}</button>`).join('')}</div>${D.paleta === 'outra' ? `<div class="cores cr-cores">${['Principal', 'Destaque'].map((nome, i) => `<label class="cor"><input type="color" data-c="${i}" value="${D.cores[i]}"><span>${nome}</span></label>`).join('')}</div>` : ''}`);
    }

    /* Redesenha os passos sem perder o foco nem a rolagem das fileiras */
    function pintar() {
      const foco = passos.contains(document.activeElement) && document.activeElement.dataset.k, rolos = Object.fromEntries($$('[data-rolo]', passos).map((x) => [x.dataset.rolo, x.scrollLeft]));
      $$('.cr-modos input', escolha).forEach((i) => { i.checked = i.value === D.modo; });
      passos.innerHTML = html();
      PR.miniaturas(passos, (c) => ({ clipe: c }));
      $$('[data-rolo]', passos).forEach((x) => { x.scrollLeft = rolos[x.dataset.rolo] || 0; });
      const f = foco && $(`[data-k="${foco}"]`, passos); f && f.focus({ preventScroll: true });
      contar(); previa();
    }
    function contar() {
      $$('[data-conta]', passos).forEach((c) => { const t = $('textarea', c.closest('.cr-p')).value.trim(), s = t ? Math.max(1, Math.round(t.split(/\s+/).length * 0.36)) : 0; c.textContent = !s ? 'Escreva do seu jeito. O Claude vira roteiro.' : s > 45 ? `Cerca de ${s} segundos. Está longo: tente cortar um pouco.` : `Cerca de ${s} segundos de vídeo.`; });
    }

    /* O celular ao lado mostra a escolha: a referência, o vídeo dela ou a animação em código */
    function previa() {
      const codigo = D.modo === 'ideia' && D.tipo === 'animacao';
      const v = D.modo === 'ref' ? ref() : D.modo === 'bruto' ? grav() && { clipe: grav().clipe, titulo: grav().nome } : { clipe: 'genia', titulo: 'Exemplo de novelinha' };
      if (codigo !== !!pv || !cel) {
        pv && pv.parar(); pv = codigo ? PR.previaCodigo() : null;
        cel = PR.celular({ video: null, largura: 194, conteudo: codigo ? ' ' : '', vazio: D.modo === 'ref' ? 'A referência aparece aqui' : 'Seu vídeo aparece aqui' });
        if (pv) $('.cel-conteudo', cel.el).replaceChildren(pv.el);
        lado.replaceChildren(cel.el);
      }
      if (pv) pv.definir({ texto: D.ideia, estilo: real(vista), cores: cores() }); else { $('.cel-vazia span', cel.el).textContent = D.modo === 'ref' ? 'A referência aparece aqui' : 'Seu vídeo aparece aqui'; cel.definir(v && v.clipe ? v : null); }
      const nomes = D.estilos.map((e) => (e === 'refs' ? 'minhas referências' : PR.ESTILOS.find((x) => x[0] === e)[1].replace(/^./, (l) => l.toLowerCase())));
      $('.cr-resumo', escolha).textContent = D.modo === 'ref' ? (ref() ? `${ref().formato ? PR.formato(ref().formato)[1] : 'Vídeo'}, no jeito de “${ref().titulo}”.` : 'Escolha a referência que a IA vai seguir.') : D.modo === 'bruto' ? (grav() ? `“${grav().nome}” vira ${PR.formato(D.formato)[1].toLowerCase()}.` : 'Escolha a gravação que a IA vai editar.') : codigo ? `Prévia ao vivo. Estilo ${nomes.join(' com ')}.` : 'A IA escreve a conversa e cria os personagens.';
    }

    const falhar = (qual, t) => { const p = $(`[data-erro=${qual}]`, passos), m = $('.msg-erro', p); m.innerHTML = icone('alerta') + `<span>${esc(t)}</span>`; const c = $('textarea, input[type=file], .cr-o, .bt', p); $('textarea', p) && $('textarea', p).setAttribute('aria-invalid', 'true'); p.scrollIntoView({ block: 'nearest', behavior: PR.mexe() ? 'smooth' : 'auto' }); c && c.focus({ preventScroll: true }); };

    $$('.cr-modos input', escolha).forEach((i) => i.addEventListener('change', () => { D.modo = i.value; PR.salvar(); pintar(); PR.nascer(passos); }));
    passos.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-k]'); if (!b) return;
      const [k, v] = b.dataset.k.split(':');
      if (k === 'pasta') D.pasta = v === '*' ? null : v;
      if (k === 'ref') usarRef(S.refs.find((x) => x.id === v));
      if (k === 'seguir') { const i = D.seguir.indexOf(v); i >= 0 ? D.seguir.splice(i, 1) : D.seguir.push(v); }
      if (k === 'grav') { D.gravacao = v; if (D.modo === 'bruto' && !grav().meu) D.formato = grav().formato; }
      if (k === 'paleta') { if (v === 'outra' && D.paleta !== 'outra') D.cores = [...cores()]; D.paleta = v; }
      if (k === 'estilo') {
        const i = D.estilos.indexOf(v);
        if (i >= 0 && D.estilos.length > 1) D.estilos.splice(i, 1); else if (i < 0) { if (D.estilos.length > 1) D.estilos.shift(); D.estilos.push(v); }
        vista = D.estilos.at(-1);
      }
      if (k === 'sugerir') {
        if (S.conexoes.claude !== 'ok') return pedirClaude('As ideias vêm dele.');
        PR.ocupar(b, 'Pensando…', () => PR.espera(650)).then(() => { if (!vivo) return; D[v] = IDEIAS[vez++ % IDEIAS.length]; PR.salvar(); pintar(); });
        return;
      }
      PR.salvar(); pintar();
    });
    passos.addEventListener('change', (e) => {
      const i = e.target;
      if (i.id === 'c-arq') return receber(i.files[0]);
      if (i.name === 'formato') D.formato = i.value;
      const seg = i.closest('[data-seg]'); if (seg) D[seg.dataset.seg] = i.value;
      if (i.name === 'formato' || seg) { PR.salvar(); pintar(); if (seg) $(`[data-seg=${seg.dataset.seg}] input:checked`, passos).focus(); }
    });
    passos.addEventListener('input', (e) => {
      const i = e.target;
      if (i.dataset.t) { D[i.dataset.t] = i.value; i.removeAttribute('aria-invalid'); const m = $('.msg-erro', i.closest('.cr-p')); if (m) m.innerHTML = ''; contar(); previa(); PR.salvar(); }
      if (i.dataset.c) { D.cores[+i.dataset.c] = i.value; $$('[data-k="paleta:outra"] i', passos)[+i.dataset.c].style.background = i.value; previa(); PR.salvar(); }
    });

    /* Arquivo da pessoa: só é lido aqui no navegador, para a prévia */
    async function receber(f) {
      if (!f) return;
      if (!/^video\//.test(f.type) && !/\.(mp4|mov|m4v|webm|mkv)$/i.test(f.name)) return falhar('grav', 'Esse arquivo não é um vídeo. Escolha um MP4 ou MOV.');
      const url = URL.createObjectURL(f), lido = await PR.lerVideo(url);
      if (!vivo) return URL.revokeObjectURL(url);
      if (PR.meuVideo) URL.revokeObjectURL(PR.locais[PR.meuVideo.clipe].mp4);
      const clipe = 'meu-' + Date.now();
      PR.locais[clipe] = { mp4: url, webp: lido.capa };
      PR.meuVideo = { id: 'meu', nome: f.name.replace(/\.[^.]+$/, '').slice(0, 60), clipe, dur: lido.dur && lido.dur < 60 ? Math.round(lido.dur) : 0, meu: true };
      D.gravacao = 'meu'; PR.salvar(); pintar();
      PR.avisar(lido.capa ? 'Vídeo escolhido.' : 'Vídeo escolhido. Este navegador não mostra a prévia desse tipo de arquivo.');
      $('[data-k="grav:meu"]', passos)?.focus({ preventScroll: true });
    }
    const zona = (e) => e.target.closest && e.target.closest('.cr-solta');
    ['dragover', 'dragleave', 'drop'].forEach((t) => passos.addEventListener(t, (e) => { const z = zona(e); if (!z) return; e.preventDefault(); z.classList.toggle('sobre', t === 'dragover'); if (t === 'drop') receber(e.dataTransfer.files[0]); }));

    /* ---------- Fazer o vídeo ---------- */
    function pedirClaude(motivo) {
      const caiu = S.conexoes.claude === 'erro';
      const d = PR.janela(`<h2>${caiu ? 'O Claude precisa ser reconectado' : 'Conecte seu Claude primeiro'}</h2><p class="apoio">${motivo} Suas escolhas ficam guardadas aqui.</p><div class="bts"><a class="bt bt-vai" href="#/conexoes?abrir=claude">Conectar meu Claude</a><button type="button" class="bt bt-nu" data-f>Agora não</button></div>`, { rotulo: 'Conectar Claude' });
      $('[data-f]', d).addEventListener('click', d.fechar);
    }
    $('.cr-monta', escolha).addEventListener('submit', (e) => {
      e.preventDefault();
      if (D.modo === 'ref' && !ref()) return falhar('ref', 'Escolha uma referência para a IA seguir.');
      if (pedeGravacao() && !grav()) return falhar('grav', 'Escolha um vídeo para a IA editar.');
      if (D.modo === 'ref' && !pedeGravacao() && !D.assunto.trim()) return falhar('assunto', 'Conte sobre o que é o seu vídeo.');
      if (D.modo === 'ideia' && !D.ideia.trim()) return falhar('ideia', 'Escreva sua ideia, mesmo que curta.');
      if (S.conexoes.claude !== 'ok') return pedirClaude('É ele que edita o vídeo.');
      const bt = $('[type=submit]', escolha);
      PR.ocupar(bt, 'Mandando para o Claude…', () => PR.espera(900)).then(() => { if (vivo) editar(); });
    });

    const clipeFinal = () => (formato() === 'animacao' ? PR.ESTILOS.find((e) => e[0] === estilo())[3] : PR.formato(formato())[5]);
    const TITULOS = { animacao: 'Animação nova', dividida: 'O que o Claude recomendou vestir', novelinha: 'Conversa com o cliente', noticia: 'Comentando a notícia do dia', lifestyle: 'Um dia no jet' };
    const falaDela = () => (D.modo === 'ideia' ? D.ideia : D.modo === 'ref' && !pedeGravacao() ? D.assunto : '').trim();
    const video = () => { const f = formato(), t = falaDela(); return { titulo: t ? t.split(/\s+/).slice(0, 6).join(' ').replace(/[.,;:!?]+$/, '') : grav() && grav().meu ? grav().nome : TITULOS[f], fala: t || (f === 'lifestyle' ? 'Sem fala, só música.' : ed.P.legendas.slice(0, 5).flatMap((l) => l.ps.map((p) => p.w)).join(' ')), formato: f, estilo: estilo(), clipe: clipeFinal() }; };

    function editar() {
      abrirDemo(false);
      const semVoz = !['eleven', 'voice'].some((k) => S.conexoes[k] === 'ok');
      ed = PR.edicao(PR.projeto(formato(), estilo()), { musica: D.modo === 'bruto' ? D.musica : 'calma', aoFim, avisoVoz: semVoz ? 'Sem voz conectada, o seu sai só com legenda. <a href="#/conexoes?abrir=eleven">Conectar uma voz</a>' : '' });
      mesa.innerHTML = `<button type="button" class="bt bt-mini cr-volta">${icone('voltar')}Mudar escolhas</button><header class="heroi heroi-c"><h1 tabindex="-1">A IA está <em>editando</em>.</h1><p class="apoio">${esc($('.cr-resumo', escolha).textContent.replace(/^Prévia ao vivo\. /, ''))}</p></header><div class="cr-palco"></div><p class="cr-nota">Protótipo: a edição mostrada é um exemplo pronto. No produto, ela roda com o que você escolheu.</p>`;
      $('.cr-palco', mesa).append(ed.el);
      $('.cr-volta', mesa).addEventListener('click', () => { ed.parar(); ed = null; mesa.hidden = true; mesa.innerHTML = ''; escolha.hidden = false; $('.cr-guia', r).hidden = false; pintar(); scrollTo(0, 0); $('.cr-modos input:checked', escolha).focus({ preventScroll: true }); });
      pv && pv.parar(); cel && cel.rep && cel.rep.pausar(); cel = pv = null;
      escolha.hidden = true; $('.cr-guia', r).hidden = true; mesa.hidden = false; scrollTo(0, 0); PR.nascer(mesa); $('h1', mesa).focus({ preventScroll: true });
    }
    function aoFim(a, bt) {
      if (a === 'celular') {
        const d = PR.janela('<div class="cr-cel"></div>', { rotulo: 'Como fica no celular', classe: 'janela-cel' });
        $('.cr-cel', d).append(PR.celular({ video: video(), largura: 290 }).el);
        return;
      }
      PR.ocupar(bt, 'Enviando…', () => PR.espera(600)).then(() => {
        const v = { ...video(), id: 'v' + Date.now(), estado: 'aprovar' };
        S.videos.unshift(v); S.rascunho = null; PR.mudou();
        PR.ir('#/videos?abrir=' + v.id);
      });
    }

    pintar();
    return () => { vivo = false; ed && ed.parar(); demo && demo.parar(); pv && pv.parar(); };
  }
};
