/* Início: o que falta configurar, o que espera sua decisão e o dia de hoje. */
PR.telas.inicio = {
  titulo: 'Início',
  desenhar(r, q) {
    'use strict';
    const { $, $$, el, esc, icone } = PR, S = PR.estado;
    const passos = PR.passos(), feitos = passos.filter((p) => p.feito).length, prox = passos.find((p) => !p.feito), falta = passos.length - feitos;
    const paraVer = S.videos.filter((v) => v.estado === 'aprovar');

    r.append(el(`<header class="tela-topo"><div><h1>${falta ? (feitos ? `${falta === 1 ? 'Falta 1 passo' : `Faltam ${falta} passos`} para ligar tudo` : 'Vamos montar seu estúdio') : 'Tudo ligado. O que vamos criar?'}</h1>
      <p class="apoio">${falta ? 'Você já pode ir usando. O que não estiver ligado fica avisado na hora.' : 'Suas contas estão conectadas e a agenda está rodando.'}</p></div></header>`));

    /* Configuração: progresso visível puxa para terminar (Zeigarnik) e só o próximo passo tem botão forte (Hick, Von Restorff) */
    const grade = el('<div class="ini-grade"></div>');
    const setup = el(`<section class="cartao ini-setup" data-luz aria-labelledby="t-setup">
      <div class="ini-setup-topo"><h2 id="t-setup">${falta ? 'Sua configuração' : 'Configuração completa'}</h2><span class="ini-conta nums">${feitos}<small> de ${passos.length}</small></span></div>
      <span class="fita fita-g" style="--n:${passos.length}" role="img" aria-label="${feitos} de ${passos.length} passos prontos">${passos.map((p) => `<i class="${p.feito ? 'on' : ''}"></i>`).join('')}</span>
      <ol class="ini-passos">${passos.map((p) => `<li class="${p.feito ? 'feito' : ''} ${p === prox ? 'agora' : ''}">
        <span class="ini-bola">${p.feito ? icone('check') : ''}</span>
        <div><strong>${p.nome}</strong><span>${p.feito ? 'Pronto' : p.porque}</span></div>
        ${p === prox ? `<a class="bt bt-vai" data-ima href="${p.rota}">${p.acao}</a>` : `<a class="bt bt-mini bt-nu" href="${p.rota}" aria-label="${p.feito ? 'Rever' : 'Fazer agora'}: ${p.nome}">${p.feito ? 'Rever' : 'Fazer agora'}</a>`}
      </li>`).join('')}</ol>
      ${falta ? '' : `<a class="bt bt-vai" data-ima href="#/criar">${icone('criar')}Criar vídeo</a>`}
    </section>`);
    grade.append(setup);

    const lado = el('<section class="ini-lado" aria-labelledby="t-ver"></section>');
    const cel = PR.celular({ video: paraVer[0] || null, largura: 236, vazio: 'Seu primeiro vídeo aparece aqui' });
    lado.append(cel.el);
    lado.append(el(paraVer.length ? `<div class="ini-ver"><h2 id="t-ver">${paraVer.length === 1 ? 'Um vídeo espera' : `${paraVer.length} vídeos esperam`} seu ok</h2><p class="apoio">“${esc(paraVer[0].titulo)}”</p><a class="bt" href="#/videos?abrir=${paraVer[0].id}">Ver e aprovar</a></div>`
      : `<div class="ini-ver"><h2 id="t-ver">Nada esperando você</h2><p class="apoio">Quando um vídeo ficar pronto, ele aparece aqui para você aprovar.</p><a class="bt" href="#/criar">Criar um vídeo</a></div>`));
    grade.append(lado);
    r.append(grade);

    /* Hoje */
    const h = PR.horarios(S.porDia), hoje = PR.dia(), agora = new Date().toTimeString().slice(0, 5);
    const doDia = h.map((hora) => ({ hora, v: S.videos.find((v) => v.dia === hoje && v.hora === hora) }));
    S.videos.filter((v) => v.dia === hoje && !h.includes(v.hora)).forEach((v) => doDia.push({ hora: v.hora, v }));
    doDia.sort((a, b) => a.hora.localeCompare(b.hora));
    const n = doDia.filter((x) => x.v).length;
    r.append(el(`<section class="ini-hoje" aria-labelledby="t-hoje"><div class="linha-t"><h2 id="t-hoje">Hoje: ${n} de ${S.porDia} vídeos</h2><a href="#/videos?ver=calendario" class="bt bt-mini bt-nu">${icone('calendario')}Abrir calendário</a></div>
      <ul class="rolo">${doDia.map(({ hora, v }) => v ? `<li><a data-anima class="quadro-f ${v.falhou ? 'falhou' : ''}" href="#/videos?abrir=${v.id}"><canvas data-mini="${v.id}"></canvas><b class="nums">${hora}</b><span>${esc(v.titulo)}</span><em>${v.falhou ? 'Não foi postado' : PR.nomeEstado(v.estado)}</em></a></li>`
        : hora <= agora ? `<li><div class="quadro-f vago passou"><b class="nums">${hora}</b><i>${icone('relogio')}</i><span>Já passou</span><em>Sem vídeo</em></div></li>`
        : `<li><a class="quadro-f vago" href="#/criar"><b class="nums">${hora}</b><i>${icone('adicionar')}</i><span>Horário livre</span><em>Criar vídeo</em></a></li>`).join('')}</ul></section>`));
    PR.miniaturas(r, (id) => S.videos.find((v) => v.id === id));

    /* Perfil da marca */
    const m = S.marca, TONS = ['Divertido', 'Próximo', 'Direto', 'Sério', 'Inspirador', 'Técnico'];
    const f = el(`<form class="cartao ini-marca" id="marca" novalidate>
      <div class="ini-marca-form">
        <div><h2>Perfil da marca</h2><p class="apoio">O Claude lê isto antes de escrever qualquer fala.</p></div>
        <div class="dupla">
          <div class="campo"><label for="m-arroba">Seu @</label><div class="com-prefixo"><span>@</span><input class="entrada" id="m-arroba" name="arroba" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(m.arroba)}"></div></div>
          <div class="campo"><label for="m-nicho">Nicho</label><input class="entrada" id="m-nicho" name="nicho" placeholder="Ex.: padaria de bairro" value="${esc(m.nicho)}"></div>
        </div>
        <div class="campo"><label for="m-publico">Para quem você fala?</label><input class="entrada" id="m-publico" name="publico" placeholder="Ex.: quem mora perto e gosta de pão" value="${esc(m.publico)}"></div>
        <fieldset class="campo"><legend class="rotulo">Tom da fala <small>(até 3)</small></legend><div class="fichas" style="margin-top:7px">${TONS.map((t) => `<button type="button" class="ficha" data-tom="${t}" aria-pressed="${m.tom.includes(t)}">${t}</button>`).join('')}</div></fieldset>
        <fieldset class="campo"><legend class="rotulo">Cores da marca</legend><div class="cores" style="margin-top:7px">${['Principal', 'Destaque'].map((nome, i) => `<label class="cor"><input type="color" data-cor="${i}" value="${m.cores[i]}"><span>${nome}</span></label>`).join('')}</div></fieldset>
      </div>
      <div class="ini-marca-previa"><div id="previa-marca"></div><p class="dica">Prévia com as suas cores e o seu @</p></div>
    </form>`);
    r.append(f);
    const falaMarca = () => S.marca.nicho ? `Oi! Aqui é ${S.marca.nicho.toLowerCase().startsWith('a ') ? '' : 'da '}${S.marca.nicho.toLowerCase()}. Vem ver o que tem hoje.` : 'Conte seu nicho e veja sua marca aqui.';
    const vid = () => ({ titulo: S.marca.nicho || 'Sua marca', fala: falaMarca(), estilo: '3d', assunto: PR.lerPrompt(S.marca.nicho, { assunto: 'claquete' }).assunto, paleta: 0, cores: [...S.marca.cores] });
    const pc = PR.celular({ video: vid(), largura: 190 });
    $('#previa-marca', f).append(pc.el);
    let tarde;
    const guardar = () => {
      const antes = PR.passos()[0].feito;
      PR.salvar(); pc.definir(vid(), { reiniciar: false });
      clearTimeout(tarde);
      tarde = setTimeout(() => {
        PR.desenharMenu();
        if (!antes && PR.passos()[0].feito) { PR.avisar('Perfil da marca pronto.'); }
      }, 500);
    };
    f.addEventListener('submit', (e) => e.preventDefault());
    f.addEventListener('input', (e) => {
      const t = e.target;
      if (t.name) S.marca[t.name] = t.name === 'arroba' ? t.value.replace(/^@+/, '').trim() : t.value;
      if (t.dataset.cor) S.marca.cores[+t.dataset.cor] = t.value;
      guardar();
    });
    $$('[data-tom]', f).forEach((b) => b.addEventListener('click', () => {
      const i = S.marca.tom.indexOf(b.dataset.tom);
      if (i >= 0) S.marca.tom.splice(i, 1);
      else if (S.marca.tom.length >= 3) { PR.avisar('Escolha até 3 tons. Tire um para trocar.', { tipo: 'erro' }); return; } else S.marca.tom.push(b.dataset.tom);
      b.setAttribute('aria-pressed', S.marca.tom.includes(b.dataset.tom));
      guardar();
    }));

    if (q.get('foco') === 'marca') setTimeout(() => { f.scrollIntoView({ behavior: PR.mexe() ? 'smooth' : 'auto', block: 'start' }); $('#m-arroba', f).focus({ preventScroll: true }); }, 60);
    if (!falta && !S.festa) { S.festa = true; PR.salvar(); setTimeout(() => { PR.confete(); PR.avisar('Tudo conectado. Seu estúdio está completo!'); }, 350); }
  }
};
