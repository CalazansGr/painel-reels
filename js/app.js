/* Rotas, navegação, avisos de problema, demonstração e o relógio que faz a produção andar. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR;

  /* Navegação em grupos pequenos (Miller) e na ordem do trabalho */
  const MENU = [
    ['', [['inicio', 'Início', 'inicio']]],
    ['Produzir', [['referencias', 'Referências', 'salvar'], ['criar', 'Criar vídeo', 'criar'], ['videos', 'Meus vídeos', 'videos']]],
    ['Publicar', [['instagram', 'Instagram', 'instagram']]],
    ['Configurar', [['conexoes', 'Conexões e ajustes', 'conexoes'], ['docs', 'Guia', 'docs']]]
  ];
  const CURTO = { inicio: 'Início', referencias: 'Referências', criar: 'Criar', videos: 'Vídeos' };
  let atual = null, limpar = null;

  PR.rota = () => {
    const [cam, q] = location.hash.replace(/^#\/?/, '').split('?');
    const id = cam === 'baixar' ? 'referencias' : cam; /* endereço antigo */
    return { id: PR.telas[id] ? id : 'inicio', q: new URLSearchParams(q || '') };
  };
  PR.ir = (hash) => { if (location.hash === hash) desenhar(); else location.hash = hash; };

  function selo(id) {
    if (id === 'videos') { const n = PR.estado.videos.filter((v) => v.estado === 'aprovar').length; return n ? `<span class="selo" title="${n} para aprovar"><span class="so-leitor">, </span>${n}<span class="so-leitor"> para aprovar</span></span>` : ''; }
    if (id === 'conexoes') { const n = Object.values(PR.estado.conexoes).filter((x) => x === 'erro').length; return n ? `<span class="selo selo-erro">${n}<span class="so-leitor"> com erro</span></span>` : ''; }
    return '';
  }
  PR.desenharMenu = () => {
    const aqui = PR.rota().id;
    const item = ([id, nome, ic]) => `<a href="#/${id}" class="nav-item" ${id === aqui ? 'aria-current="page"' : ''}>${icone(ic)}<span>${nome}</span>${selo(id)}</a>`;
    $('#nav').innerHTML = MENU.map(([g, is]) => `<div class="nav-grupo">${g ? `<p>${g}</p>` : ''}${is.map(item).join('')}</div>`).join('');
    const extra = ['instagram', 'conexoes', 'docs'].includes(aqui);
    $('#nav-baixo').innerHTML = ['inicio', 'referencias', 'criar', 'videos'].map((id) => { const i = MENU.flatMap((g) => g[1]).find((x) => x[0] === id); return `<a href="#/${id}" class="${id === 'criar' ? 'destaque' : ''}" ${id === aqui ? 'aria-current="page"' : ''}>${icone(i[2])}<span>${CURTO[id]}</span>${selo(id)}</a>`; }).join('') + `<button type="button" id="mais" ${extra ? 'aria-current="page"' : ''}>${icone('mais')}<span>Mais</span>${selo('conexoes')}</button>`;
    $('#mais').addEventListener('click', () => {
      const d = PR.janela(`<h2>Mais</h2><div class="lista-mais">${[...MENU[2][1], ...MENU[3][1]].map(item).join('')}</div>`, { rotulo: 'Mais telas', classe: 'folha' });
      $$('a', d).forEach((a) => a.addEventListener('click', () => PR.fecharJanelas()));
    });
    const ps = PR.passos(), f = ps.filter((p) => p.feito).length;
    $('#nav-setup').innerHTML = f < ps.length ? `<a href="#/inicio" class="nav-setup"><span class="fita" style="--n:${ps.length}">${ps.map((p) => `<i class="${p.feito ? 'on' : ''}"></i>`).join('')}</span><span>Configuração: ${f} de ${ps.length}</span></a>` : '';
  };

  /* Aviso fixo no topo: diz o que houve e já traz o conserto */
  let abertos = false;
  PR.desenharProblemas = () => {
    const ps = PR.problemas(), caixa = $('#problemas');
    if (!ps.length) { caixa.innerHTML = ''; abertos = false; return; }
    const linha = (p) => `<div class="problema"><span class="problema-ic">${icone('alerta')}</span><p><strong>${esc(p.titulo)}</strong> ${esc(p.texto)}</p><a class="bt bt-mini" href="${p.rota}">${esc(p.acao)}</a></div>`;
    caixa.innerHTML = (abertos ? ps : ps.slice(0, 1)).map(linha).join('') + (ps.length > 1 ? `<button type="button" class="problema-mais" aria-expanded="${abertos}">${abertos ? 'Mostrar só o mais urgente' : `Ver mais ${ps.length - 1} ${ps.length === 2 ? 'aviso' : 'avisos'}`}</button>` : '');
    const m = $('.problema-mais', caixa);
    m && m.addEventListener('click', () => { abertos = !abertos; PR.desenharProblemas(); $('.problema-mais', caixa).focus(); });
  };
  PR.mudou = () => { PR.salvar(); PR.desenharMenu(); PR.desenharProblemas(); };

  function desenhar() {
    const { id, q } = PR.rota(), tela = PR.telas[id], main = $('#conteudo');
    const troca = id !== atual;
    if (troca) { PR.fecharJanelas(); }
    limpar && limpar();
    const rolou = scrollY;
    main.innerHTML = '';
    const raiz = el(`<div class="tela tela-${id}"></div>`);
    main.append(raiz);
    limpar = tela.desenhar(raiz, q) || null;
    document.title = `${tela.titulo} · Painel de Reels`;
    PR.desenharMenu();
    PR.desenharProblemas();
    if (troca) PR.nascer(raiz);
    if (troca) { scrollTo(0, 0); if (atual !== null) main.focus({ preventScroll: true }); } else scrollTo(0, rolou);
    atual = id;
  }
  /* Redesenha a tela aberta sem perder a rolagem */
  PR.redesenhar = () => desenhar();

  /* ---------- Demonstração: deixa ver qualquer estado sem depender de serviço real ---------- */
  function abrirDemo() {
    const ops = [['novo', 'Comprador novo', 'Acabou de instalar, nada conectado e nenhum vídeo.'], ['configurando', 'No meio da configuração', 'Claude e Drive ligados, falta a voz. Instagram não conectado.'], ['pronto', 'Tudo funcionando', 'Tudo ligado, com o Instagram também.'], ['problemas', 'Com problemas', 'Crédito acabou, Instagram caiu e um vídeo não saiu.']];
    const d = PR.janela(`<h2>Demonstração</h2><p class="apoio">Este painel é um protótipo. Escolha uma situação para ver como ele se comporta. Isso troca os dados de exemplo.</p><div class="opcoes">${ops.map(([id, t, s]) => `<button type="button" class="opcao" data-c="${id}" aria-pressed="${PR.estado.cenario === id}"><strong>${t}</strong><span>${s}</span></button>`).join('')}</div>`, { rotulo: 'Demonstração' });
    $$('.opcao', d).forEach((b) => b.addEventListener('click', () => {
      const { movimento } = PR.estado;
      PR.estado = Object.assign(PR.cenario(b.dataset.c), { movimento });
      PR.acervo.baixando = [];
      PR.acervo.acertar().then(() => PR.acervo.servidor && !$('dialog[open]') && PR.redesenhar());
      PR.salvar(); PR.fecharJanelas(); PR.ir('#/inicio');
      PR.avisar(`Situação: ${b.querySelector('strong').textContent}.`);
    }));
  }

  /* ---------- Produção andando ---------- */
  setInterval(() => {
    if (!PR.estado.logado || document.hidden) return;
    let mexeu = false;
    PR.estado.videos.forEach((v) => {
      if (v.estado !== 'produzindo') return;
      mexeu = true;
      v.pct = Math.min(100, (v.pct || 0) + 1 + Math.random() * 2.2);
      if (v.pct >= 100) {
        v.estado = 'aprovar'; delete v.pct;
        PR.mudou();
        PR.avisar(`“${v.titulo}” ficou pronto.`, { acao: 'Ver', aoAgir: () => PR.ir(`#/videos?abrir=${v.id}`) });
        if (['videos', 'inicio'].includes(PR.rota().id) && !$('dialog[open]')) PR.redesenhar();
      } else $$(`[data-pct="${v.id}"]`).forEach((n) => { n.style.setProperty('--p', v.pct / 100); const b = $('b', n); if (b) b.textContent = Math.round(v.pct) + '%'; });
    });
    if (mexeu) PR.salvar();
  }, 1200);

  /* ---------- Entrar e sair ---------- */
  PR.mostrar = () => {
    const dentro = PR.estado.logado;
    $('#login').hidden = dentro;
    $('#app').hidden = !dentro;
    limpar && limpar(); limpar = null; atual = null;
    if (dentro) { $('#login').innerHTML = ''; desenhar(); } else PR.desenharLogin($('#login'));
  };

  PR.carregar();
  PR.aplicarMovimento();
  $$('[data-demo]').forEach((b) => b.addEventListener('click', abrirDemo));
  addEventListener('hashchange', () => PR.estado.logado && desenhar());
  PR.acervo.iniciar().finally(PR.mostrar); /* descobre antes se o Drive é de verdade, para a tela não piscar */
})();
