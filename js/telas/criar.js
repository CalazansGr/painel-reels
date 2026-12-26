/* Criar vídeo: tudo que a pessoa digita muda o celular na hora. */
PR.telas.criar = {
  titulo: 'Criar vídeo',
  desenhar(r, q) {
    'use strict';
    const { $, $$, el, esc, icone } = PR, S = PR.estado;
    let vivo = true;
    const novo = () => ({ caminho: 'zero', ref: null, titulo: '', fala: '', prompt: '', estilo: '3d', voz: null });
    const D = S.rascunho = Object.assign(novo(), S.rascunho);
    const doId = q.get('de') && S.videos.find((v) => v.id === q.get('de'));
    if (doId) Object.assign(D, { caminho: 'zero', titulo: doId.titulo, fala: doId.fala, estilo: doId.estilo, prompt: doId.prompt || '', base: { assunto: doId.assunto, paleta: doId.paleta } });
    if (q.get('ref')) Object.assign(D, { caminho: 'refazer', ref: q.get('ref') });
    if (D.ref && !S.refs.some((x) => x.id === D.ref)) D.ref = null;
    if (D.caminho === 'refazer' && !D.ref && S.refs[0]) D.ref = S.refs[0].id;

    const ref = () => D.caminho === 'refazer' && S.refs.find((x) => x.id === D.ref);
    const base = () => ref() || D.base || { assunto: PR.lerPrompt(S.marca.nicho).assunto, paleta: 0 };
    const video = () => ({ titulo: D.titulo || 'Prévia do seu Reel', fala: D.fala || (ref() ? ref().fala : 'Escreva a fala e ela aparece aqui'), estilo: D.estilo, ...PR.lerPrompt(D.prompt, base()) });
    const vozes = () => ['eleven', 'voice'].filter((k) => S.conexoes[k] === 'ok');

    r.append(el(`<header class="tela-topo"><div><h1>Crie um vídeo</h1><p class="apoio">Escreva de um lado e veja do outro. A prévia é uma ilustração: o vídeo final é feito pelo seu Claude.</p></div>${PR.segmentos('caminho', [['zero', 'Do zero', 'varinha'], ['refazer', 'Refazer uma referência', 'girar']], D.caminho, 'Como você quer começar')}</header>`));
    const grade = el(`<div class="cr">
      <form class="cr-form" novalidate>
        <div class="cr-ref"></div>
        <div class="campo"><div class="cr-rot"><label for="fala">O que o vídeo fala</label><button type="button" class="bt bt-mini bt-nu" id="sugerir">${icone('varinha')}Pedir ideia ao Claude</button></div>
          <textarea class="entrada" id="fala" rows="4" aria-describedby="fala-info fala-erro" placeholder="Ex.: Sabe por que a casquinha estala? É o vapor no começo do forno.">${esc(D.fala)}</textarea>
          <div class="medidor" aria-hidden="true"><i></i><span></span></div>
          <small id="fala-info" class="nums" aria-live="polite"></small><p class="msg-erro" id="fala-erro" role="alert"></p></div>
        <div class="campo"><label for="prompt">O que aparece na tela</label>
          <textarea class="entrada" id="prompt" rows="2" placeholder="Ex.: uma xícara de café falando, de noite">${esc(D.prompt)}</textarea>
          <div class="cr-lido" aria-live="polite"></div>
          <div class="fichas" role="group" aria-label="Ideias de cena">${['um gato na praia', 'foguete de noite', 'planta com fundo lilás'].map((t) => `<button type="button" class="ficha ficha-p" data-ideia="${t}">${icone('adicionar')}${t}</button>`).join('')}</div></div>
        <fieldset class="campo"><legend class="rotulo">Estilo</legend><div class="estilos">${PR.ESTILOS.map(([id, n, s]) => `<label class="estilo" data-anima><input type="radio" name="estilo" value="${id}" ${D.estilo === id ? 'checked' : ''}><canvas data-estilo="${id}"></canvas><span><strong>${n}</strong><small>${s}</small></span></label>`).join('')}</div></fieldset>
        <div class="cr-voz"></div>
      </form>
      <div class="cr-dir"><div class="cr-cel"></div>
        <div class="cr-ver">${PR.segmentos('app', [['sim', 'Como no app'], ['nao', 'Só o vídeo']], 'sim', 'Como ver a prévia')}</div>
        <button type="button" class="bt bt-vai cr-produzir" data-ima>${icone('criar')}Produzir vídeo</button>
      </div>
    </div>`);
    r.append(grade);
    const cel = PR.celular({ video: video(), largura: 292 });
    $('.cr-cel', grade).append(cel.el);

    /* No telefone o celular fica embaixo do formulário: uma miniatura acompanha a digitação */
    const mini = el(`<button type="button" class="cr-mini" aria-label="Ver a prévia grande"><canvas></canvas></button>`);
    r.append(mini);
    const repMini = PR.reprodutor($('canvas', mini), video(), { tocar: true });
    mini.addEventListener('click', () => cel.el.scrollIntoView({ behavior: PR.mexe() ? 'smooth' : 'auto', block: 'center' }));
    const vigia = new IntersectionObserver(([e]) => mini.classList.toggle('some', e.isIntersecting), { threshold: 0.25 });
    vigia.observe(cel.el);

    const NOMES = { pao: 'pão', cafe: 'café', foguete: 'foguete', gato: 'gato', planta: 'planta', peso: 'peso de academia', cofre: 'cofrinho', claquete: 'claquete' };
    const minis = $$('canvas[data-estilo]', grade).map((cv) => {
      const m = PR.reprodutor(cv, { ...video(), fala: cv.dataset.estilo === 'texto' ? 'Oi! Olha só' : '', estilo: cv.dataset.estilo }, { semLegenda: true, pose: 0.9 });
      const l = cv.closest('label');
      l.addEventListener('pointerenter', () => PR.mexe() && m.tocar());
      l.addEventListener('pointerleave', () => { m.pausar(); m.t = 0.9; m.pintar(); });
      return m;
    });
    let cena = '';
    function atualizar(reiniciar) {
      const v = video(), n = D.fala.trim() ? D.fala.trim().split(/\s+/).length : 0, seg = Math.round(n * 0.36);
      cel.definir(v, { reiniciar: !!reiniciar }); repMini.trocar(v, !reiniciar);
      const k = PR.limitar(seg / 45, 0, 1), md = $('.medidor', grade);
      $('i', md).style.transform = `scaleX(${k})`;
      md.classList.toggle('longo', seg > 45);
      $('#fala-info', grade).textContent = !n ? 'Falas de 5 a 45 segundos funcionam bem.' : seg > 45 ? `Cerca de ${seg} segundos. Está longo: tente cortar um pouco.` : `Cerca de ${Math.max(1, seg)} segundos de vídeo.`;
      $('.cr-lido', grade).innerHTML = `<small>Na prévia: <b>${NOMES[v.assunto]}</b>, cores <b>${PR.PALETAS[v.paleta].nome.toLowerCase()}</b>.</small>`;
      const agora = v.assunto + v.paleta;
      if (agora !== cena) { cena = agora; minis.forEach((m) => m.trocar({ ...v, fala: m.video.fala, estilo: m.video.estilo })); }
      PR.salvar();
    }
    function desenharRef() {
      const c = $('.cr-ref', grade);
      if (D.caminho !== 'refazer') { c.innerHTML = ''; return; }
      c.innerHTML = S.refs.length ? `<fieldset class="campo"><legend class="rotulo">Qual referência?</legend><div class="cr-refs">${S.refs.slice(0, 5).map((x) => `<label class="cr-refi" data-anima><input type="radio" name="ref" value="${x.id}" ${D.ref === x.id ? 'checked' : ''}><canvas data-mini="${x.id}"></canvas><span>${esc(x.titulo)}</span></label>`).join('')}</div><small>O Claude mantém o ritmo da referência e troca o assunto pelo seu.</small></fieldset>`
        : `<div class="vazio">Você ainda não baixou nenhuma referência. <a href="#/baixar"><b>Baixar a primeira</b></a></div>`;
      PR.miniaturas(c, (id) => S.refs.find((x) => x.id === id));
      $$('input', c).forEach((i) => i.addEventListener('change', () => { D.ref = i.value; atualizar(true); }));
    }
    function desenharVoz() {
      const v = vozes(), c = $('.cr-voz', grade);
      if (v.length) {
        if (!D.voz || (D.voz !== 'sem' && !v.includes(D.voz))) D.voz = v[0];
        c.innerHTML = `<div class="campo"><span class="rotulo">Voz</span>${PR.segmentos('voz', [...v.map((k) => [k, PR.SERVICOS[k].nome, 'microfone']), ['sem', 'Só legenda']], D.voz, 'Voz do vídeo')}</div>`;
        $$('input', c).forEach((i) => i.addEventListener('change', () => { D.voz = i.value; PR.salvar(); }));
      } else {
        D.voz = 'sem';
        c.innerHTML = `<p class="cr-semvoz">${icone('microfone')}<span>${S.conexoes.eleven === 'erro' ? 'A ElevenLabs está com erro. Este vídeo vai sair só com legenda.' : 'Sem voz conectada, este vídeo vai sair só com legenda.'} <a href="#/conexoes?abrir=eleven">Conectar uma voz</a></span></p>`;
      }
    }
    desenharRef(); desenharVoz(); atualizar(true);

    $$('[data-seg=caminho] input', r).forEach((i) => i.addEventListener('change', () => { D.caminho = i.value; if (i.value === 'refazer' && !D.ref && S.refs[0]) D.ref = S.refs[0].id; desenharRef(); atualizar(true); }));
    $$('[data-seg=app] input', grade).forEach((i) => i.addEventListener('change', () => cel.app(i.value === 'sim')));
    $$('[name=estilo]', grade).forEach((i) => i.addEventListener('change', () => { D.estilo = i.value; atualizar(true); cel.ilha(PR.nomeEstilo(i.value), null, 1100); }));
    const fala = $('#fala', grade), prompt = $('#prompt', grade), erro = $('#fala-erro', grade);
    fala.addEventListener('input', () => { D.fala = fala.value; erro.innerHTML = ''; fala.removeAttribute('aria-invalid'); atualizar(); });
    prompt.addEventListener('input', () => { D.prompt = prompt.value; atualizar(); });
    $$('[data-ideia]', grade).forEach((b) => b.addEventListener('click', () => { prompt.value = D.prompt = b.dataset.ideia; atualizar(true); }));
    $('.cr-form', grade).addEventListener('submit', (e) => e.preventDefault());

    const pedirClaude = (motivo) => {
      const erroC = S.conexoes.claude === 'erro';
      const d = PR.janela(`<h2>${erroC ? 'O Claude precisa ser reconectado' : 'Conecte seu Claude primeiro'}</h2><p class="apoio">${motivo} Sua fala fica guardada aqui enquanto isso.</p><div class="bts"><a class="bt bt-vai" href="#/conexoes?abrir=claude">Conectar meu Claude</a><button type="button" class="bt bt-nu" data-f>Agora não</button></div>`, { rotulo: 'Conectar Claude' });
      $('[data-f]', d).addEventListener('click', d.fechar);
    };
    const IDEIAS = ['Todo mundo erra isso no primeiro dia. Quer ver se você também erra?', 'Fiz do jeito rápido e do jeito certo. Adivinha qual ficou melhor.', 'Se eu começasse hoje, faria só estas três coisas.', 'Guarda este vídeo. Você vai precisar dele no fim de semana.'];
    let vez = 0;
    $('#sugerir', grade).addEventListener('click', (e) => {
      if (S.conexoes.claude !== 'ok') return pedirClaude('As ideias de fala vêm dele.');
      const antes = fala.value;
      PR.ocupar(e.currentTarget, 'Pensando…', async () => {
        await PR.espera(650);
        const t = IDEIAS[vez++ % IDEIAS.length];
        if (PR.mexe()) for (let i = 1; i <= t.length; i += 2) { if (!vivo) return; fala.value = t.slice(0, i); await PR.espera(14); }
        fala.value = D.fala = t; erro.innerHTML = ''; fala.removeAttribute('aria-invalid'); atualizar(true);
        if (antes.trim()) PR.avisar('Fala trocada pela ideia do Claude.', { acao: 'Desfazer', aoAgir: () => { fala.value = D.fala = antes; atualizar(true); } });
      });
    });

    const bt = $('.cr-produzir', grade);
    bt.addEventListener('click', () => {
      if (!D.fala.trim()) {
        erro.innerHTML = icone('alerta') + '<span>Escreva o que o vídeo vai falar.</span>';
        fala.setAttribute('aria-invalid', 'true'); fala.focus();
        return;
      }
      if (S.conexoes.claude !== 'ok') return pedirClaude('É ele que produz o vídeo.');
      PR.ocupar(bt, 'Enviando…', async () => {
        const v = video();
        for (const [t, p] of [['Lendo a fala', 20], ['Montando cenas', 60], ['Na produção', 100]]) { cel.ilha(t, p); await PR.espera(480); }
        cel.ilha(null);
        const titulo = D.titulo || D.fala.trim().split(/\s+/).slice(0, 5).join(' ').replace(/[.,;:!?]+$/, '');
        const novoV = { ...v, id: 'v' + Date.now(), titulo, fala: D.fala.trim(), prompt: D.prompt, estado: 'produzindo', pct: 4, voz: D.voz };
        S.videos.unshift(novoV);
        S.rascunho = null;
        PR.mudou();
        PR.avisar('Vídeo em produção. Aviso quando ficar pronto.');
        if (vivo) PR.ir('#/videos');
      });
    });
    return () => { vivo = false; vigia.disconnect(); };
  }
};
