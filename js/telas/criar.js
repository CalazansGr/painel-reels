/* Criar vídeo: escolha o formato e a edição acontece na sua frente. */
PR.telas.criar = {
  titulo: 'Criar vídeo',
  desenhar(r, q) {
    'use strict';
    const { $, $$, el, esc, icone } = PR, S = PR.estado;
    let ed = null;
    const D = S.rascunho = Object.assign({ formato: 'dividida', ref: null, estilo: 'claro', fala: '', musica: 'calma' }, S.rascunho);
    const usarRef = (x) => { D.ref = x.id; D.formato = x.formato; if (x.formato === 'animacao') D.estilo = 'refs'; };
    const deRef = S.refs.find((x) => x.id === q.get('ref')), deVideo = S.videos.find((v) => v.id === q.get('de'));
    if (deRef) usarRef(deRef);
    if (PR.PROJETOS[q.get('gravacao')]) Object.assign(D, { formato: q.get('gravacao'), ref: null });
    if (deVideo) Object.assign(D, { formato: deVideo.formato, ref: null, fala: /^Sem fala/.test(deVideo.fala) ? '' : deVideo.fala, estilo: deVideo.estilo || 'claro' });
    if (D.ref && !S.refs.some((x) => x.id === D.ref)) D.ref = null;
    const ref = () => S.refs.find((x) => x.id === D.ref);
    /* "Das minhas referências" usa o estilo da referência escolhida, ou da primeira animação salva */
    const estiloReal = () => { if (D.estilo !== 'refs') return D.estilo; const x = [ref(), ...S.refs].find((y) => y && y.formato === 'animacao'), e = x && PR.ESTILOS.find((y) => y[3] === x.clipe); return e ? e[0] : 'claro'; };

    r.append(el('<header class="heroi heroi-c"><h1>Veja a IA <em>editando</em>.</h1><p class="apoio">Escolha o formato. A edição acontece na sua frente, passo a passo.</p></header>'));
    r.append(el(`<fieldset class="cr-formatos"><legend class="so-leitor">Formato do vídeo</legend>${PR.FORMATOS.map((f) => `<label class="cr-f" data-anima><input type="radio" name="formato" value="${f[0]}"><span data-mini="${f[0]}"></span><span class="cr-ft"><strong>${f[1]}</strong><small>${f[2]}</small></span></label>`).join('')}</fieldset>`));
    PR.miniaturas(r, (id) => ({ clipe: PR.formato(id)[4] }));
    const barra = el('<div class="cr-barra" role="group" aria-label="Escolhas deste vídeo"></div>'), palco = el('<div class="cr-palco"></div>');
    r.append(barra, palco);
    if (S.conexoes.claude !== 'ok') r.append(el('<p class="cr-nota">Este é um exemplo. <a href="#/conexoes?abrir=claude">Conecte seu Claude</a> para editar os seus vídeos.</p>'));
    else r.append(el('<p class="cr-nota">Protótipo: a edição mostrada é um exemplo pronto. No produto, ela roda com a sua gravação.</p>'));

    const TEM = { animacao: ['ref', 'estilo', 'fala'], dividida: ['ref', 'gravacao'], novelinha: ['ref', 'fala'], noticia: ['ref', 'gravacao'], lifestyle: ['ref', 'gravacao', 'musica'] };
    const MUSICAS = [['calma', 'Calma', 'Batida lenta, para dia a dia'], ['batida', 'Eletrônica', 'Mais energia']];
    const rotulo = {
      ref: () => ['Parecido com', ref() ? ref().titulo : 'Escolher referência'],
      estilo: () => ['Estilo', D.estilo === 'refs' ? 'Das minhas referências' : PR.ESTILOS.find((e) => e[0] === D.estilo)[1]],
      gravacao: () => ['Gravação', PR.GRAVACOES.find((g) => g.formato === D.formato).nome],
      fala: () => ['Fala', D.fala || 'Escrever a fala'],
      musica: () => ['Música', MUSICAS.find((m) => m[0] === D.musica)[1]]
    };
    function pintarBarra() {
      $$('[name=formato]', r).forEach((i) => { i.checked = i.value === D.formato; });
      barra.innerHTML = TEM[D.formato].map((k) => { const [a, b] = rotulo[k](); return `<button type="button" class="cr-esc" data-e="${k}" aria-haspopup="dialog"><small>${a}</small><strong>${esc(b)}</strong>${icone('avancar')}</button>`; }).join('');
    }
    function montar() {
      ed && ed.parar();
      const semVoz = !['eleven', 'voice'].some((k) => S.conexoes[k] === 'ok');
      ed = PR.edicao(PR.projeto(D.formato, estiloReal()), { musica: D.musica, aoFim, avisoVoz: semVoz ? 'Sem voz conectada, o seu sai só com legenda. <a href="#/conexoes?abrir=eleven">Conectar uma voz</a>' : '' });
      palco.replaceChildren(ed.el);
    }
    const mudar = (foco) => { PR.salvar(); pintarBarra(); montar(); foco && $(`[data-e=${foco}]`, barra)?.focus(); };
    $$('[name=formato]', r).forEach((i) => i.addEventListener('change', () => { D.formato = i.value; if (ref() && ref().formato !== D.formato) D.ref = null; mudar(); }));

    /* ---------- Escolhas ---------- */
    const lista = (l, nome) => `<div class="cr-op">${l.map((o) => `<button type="button" class="cr-o" data-anima data-v="${o.v}" aria-pressed="${!!o.on}">${o.clipe ? `<span data-mini="${o.clipe}"></span>` : `<span class="mini mini-vazia">${icone(o.ic)}</span>`}<strong>${esc(o.t)}</strong><small>${esc(o.s)}</small></button>`).join('')}</div>${nome || ''}`;
    const escolher = (titulo, sub, html, pega) => {
      const d = PR.janela(`<h2>${titulo}</h2><p class="apoio">${sub}</p>${html}`, { rotulo: titulo, classe: 'janela-larga' });
      PR.miniaturas(d, (c) => ({ clipe: c }));
      $$('[data-v]', d).forEach((b) => b.addEventListener('click', () => { d.fechar(); pega(b.dataset.v); }));
      return d;
    };
    const ABRE = {
      ref() {
        const l = [...S.refs].sort((a, b) => (b.formato === D.formato) - (a.formato === D.formato));
        escolher('Parecido com qual?', 'A IA segue o ritmo e o jeito da referência, com o seu assunto.', lista([...l.map((x) => ({ v: x.id, t: x.titulo, s: PR.formato(x.formato)[1], clipe: x.clipe, on: D.ref === x.id })), { v: '', t: 'Sem referência', s: 'A IA escolhe o ritmo', ic: 'varinha', on: !D.ref }], `<div class="bts"><a class="bt" href="#/referencias">${icone('adicionar')}Colar um link novo</a></div>`),
          (v) => { v ? usarRef(S.refs.find((x) => x.id === v)) : (D.ref = null); mudar('ref'); });
      },
      estilo() {
        const n = S.refs.filter((x) => x.formato === 'animacao').length;
        escolher('Estilo da animação', 'Troque à vontade: a edição refaz na hora.', lista([...PR.ESTILOS.map((e) => ({ v: e[0], t: e[1], s: e[2], clipe: e[3], on: D.estilo === e[0] })), { v: 'refs', t: 'Das minhas referências', s: n ? `${n} ${n === 1 ? 'animação salva' : 'animações salvas'}` : 'Nenhuma animação salva ainda', ic: 'salvar', on: D.estilo === 'refs' }], `<div class="bts"><a class="bt" href="#/referencias">${icone('link')}Colar vídeo de um estilo que gostei</a></div>`),
          (v) => { D.estilo = v; mudar('estilo'); });
      },
      gravacao() {
        escolher('Qual gravação?', S.pasta ? 'Os vídeos da pasta Vídeos brutos do seu Drive.' : 'Exemplos. Conecte o Drive para ver a sua pasta Vídeos brutos.', lista(PR.GRAVACOES.map((g) => ({ v: g.formato, t: g.nome, s: `0:${String(g.dur).padStart(2, '0')}, ${PR.formato(g.formato)[1].toLowerCase()}`, clipe: g.clipe, on: g.formato === D.formato }))),
          (v) => { D.formato = v; if (ref() && ref().formato !== v) D.ref = null; mudar('gravacao'); });
      },
      musica() { escolher('Música', 'Os cortes seguem a batida da música escolhida.', lista(MUSICAS.map((m) => ({ v: m[0], t: m[1], s: m[2], ic: 'musica', on: D.musica === m[0] }))), (v) => { D.musica = v; mudar('musica'); }); },
      fala() {
        const d = PR.janela(`<h2>O que o vídeo fala</h2><p class="apoio">${D.formato === 'novelinha' ? 'Conte a situação. A IA divide em personagens.' : 'Escreva do seu jeito. A IA separa em cenas.'}</p><form class="cr-fala"><div class="campo"><label for="fala">Fala</label><textarea class="entrada" id="fala" rows="5" placeholder="Ex.: O Claude acabou de matar a ligação fria.">${esc(D.fala)}</textarea><small id="fala-info" class="nums" aria-live="polite"></small></div><div class="bts"><button class="bt bt-vai">Usar esta fala</button><button type="button" class="bt" id="sugerir">${icone('varinha')}Pedir ideia ao Claude</button></div></form>`, { rotulo: 'Fala do vídeo' });
        const t = $('#fala', d), info = $('#fala-info', d);
        const contar = () => { const s = t.value.trim() ? Math.max(1, Math.round(t.value.trim().split(/\s+/).length * 0.36)) : 0; info.textContent = !s ? 'Falas de 5 a 45 segundos funcionam bem.' : s > 45 ? `Cerca de ${s} segundos. Está longo: tente cortar um pouco.` : `Cerca de ${s} segundos de vídeo.`; };
        t.addEventListener('input', contar); contar();
        $('form', d).addEventListener('submit', (e) => { e.preventDefault(); D.fala = t.value.trim(); d.fechar(); PR.salvar(); pintarBarra(); });
        $('#sugerir', d).addEventListener('click', (e) => {
          if (S.conexoes.claude !== 'ok') { d.fechar(); return pedirClaude('As ideias de fala vêm dele.'); }
          PR.ocupar(e.currentTarget, 'Pensando…', async () => { await PR.espera(650); t.value = IDEIAS[vez++ % IDEIAS.length]; contar(); });
        });
      }
    };
    const IDEIAS = ['Todo mundo erra isso no primeiro dia. Quer ver se você também erra?', 'Fiz do jeito rápido e do jeito certo. Adivinha qual ficou melhor.', 'Se eu começasse hoje, faria só estas três coisas.'];
    let vez = 0;
    barra.addEventListener('click', (e) => { const b = e.target.closest('[data-e]'); b && ABRE[b.dataset.e](); });

    /* ---------- Fim da edição ---------- */
    function pedirClaude(motivo) {
      const caiu = S.conexoes.claude === 'erro';
      const d = PR.janela(`<h2>${caiu ? 'O Claude precisa ser reconectado' : 'Conecte seu Claude primeiro'}</h2><p class="apoio">${motivo} Suas escolhas ficam guardadas aqui.</p><div class="bts"><a class="bt bt-vai" href="#/conexoes?abrir=claude">Conectar meu Claude</a><button type="button" class="bt bt-nu" data-f>Agora não</button></div>`, { rotulo: 'Conectar Claude' });
      $('[data-f]', d).addEventListener('click', d.fechar);
    }
    const clipeFinal = () => (D.formato === 'animacao' ? PR.ESTILOS.find((e) => e[0] === estiloReal())[3] : PR.formato(D.formato)[5]);
    const TITULOS = { animacao: 'Animação nova', dividida: 'O que o Claude recomendou vestir', novelinha: 'Conversa com o cliente', noticia: 'Comentando a notícia do dia', lifestyle: 'Um dia no jet' };
    const video = () => ({ titulo: D.fala ? D.fala.split(/\s+/).slice(0, 6).join(' ').replace(/[.,;:!?]+$/, '') : TITULOS[D.formato], fala: D.fala || (D.formato === 'lifestyle' ? 'Sem fala, só música.' : ed.P.legendas.slice(0, 5).flatMap((l) => l.ps.map((p) => p.w)).join(' ')), formato: D.formato, estilo: estiloReal(), clipe: clipeFinal() });
    function aoFim(a, bt) {
      if (a === 'celular') {
        const d = PR.janela('<div class="cr-cel"></div>', { rotulo: 'Como fica no celular', classe: 'janela-cel' });
        $('.cr-cel', d).append(PR.celular({ video: video(), largura: 290 }).el);
        return;
      }
      if (S.conexoes.claude !== 'ok') return pedirClaude('É ele que edita o vídeo.');
      PR.ocupar(bt, 'Enviando…', () => PR.espera(600)).then(() => {
        const v = { ...video(), id: 'v' + Date.now(), estado: 'aprovar' };
        S.videos.unshift(v); S.rascunho = null; PR.mudou();
        PR.ir('#/videos?abrir=' + v.id);
      });
    }

    pintarBarra(); montar();
    return () => ed && ed.parar();
  }
};
