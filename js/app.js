/* Rotas, navegação, avisos de problema e demonstração. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR;

  /* O menu é a ordem do trabalho. O resto fica embaixo, menor. */
  const MENU = [['inicio', 'Início', 'inicio'], ['referencias', 'Referências', 'salvar'], ['criar', 'Criar', 'criar'], ['videos', 'Aprovar e agendar', 'calendario']];
  /* Quem produz fora do painel (só acompanhar) vê, aprova e olha os números: o que é de pedir vídeo some do menu. Só vale com a nuvem ligada, de onde vêm os posts. */
  PR.soVer = () => !!(PR.acervo.servidor && PR.acervo.servidor.acompanhar && PR.nuvem.ativo);
  const FORA = ['referencias', 'criar', 'estilo'];
  const menu = () => (PR.soVer() ? [MENU[0], MENU[3], ['instagram', 'Instagram', 'instagram']] : MENU);
  /* Telas extras deste computador (servidor.py, extras): cada arquivo registra a tela em PR.telas e o item do menu aqui */
  PR.extras = [];
  const RESTO = () => [...PR.extras, ...(PR.soVer() ? [['equipe', 'Equipe', 'equipe'], ['conexoes', 'Conexões', 'conexoes'], ['docs', 'Ajuda', 'docs']] : [['equipe', 'Equipe', 'equipe'], ['estilo', 'Meu jeito', 'legenda'], ['instagram', 'Instagram', 'instagram'], ['conexoes', 'Conexões', 'conexoes'], ['docs', 'Ajuda', 'docs']])];
  const CURTO = { inicio: 'Início', referencias: 'Referências', criar: 'Criar', videos: 'Aprovar', instagram: 'Instagram' };
  let atual = null, limpar = null;

  PR.rota = () => {
    const [cam, q] = location.hash.replace(/^#\/?/, '').split('?');
    const id = cam;
    return { id: PR.telas[id] && !(PR.soVer() && FORA.includes(id)) ? id : 'inicio', q: new URLSearchParams(q || '') };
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
    $('#nav').innerHTML = `<div class="nav-grupo">${menu().map(item).join('')}</div>`;
    $('#nav-resto').innerHTML = RESTO().map(item).join('');
    $('#nav-baixo').innerHTML = menu().map(([id, , ic]) => `<a href="#/${id}" class="${id === 'criar' ? 'destaque' : ''}" ${id === aqui ? 'aria-current="page"' : ''}>${icone(ic)}<span>${CURTO[id]}</span>${selo(id)}</a>`).join('') + `<button type="button" id="mais" ${RESTO().some((x) => x[0] === aqui) ? 'aria-current="page"' : ''}>${icone('mais')}<span>Mais</span>${selo('conexoes')}</button>`;
    $('#mais').addEventListener('click', () => {
      const d = PR.janela(`<h2>Mais</h2><div class="lista-mais">${RESTO().map(item).join('')}</div>${PR.luzClaude()}`, { rotulo: 'Mais telas', classe: 'folha' });
      $$('a', d).forEach((a) => a.addEventListener('click', () => PR.fecharJanelas()));
    });
    $('#nav-claude').innerHTML = PR.luzClaude();
    $$('[data-demo]').forEach((b) => { b.hidden = PR.acervo.real; });
  };
  /* A pessoa precisa saber, em qualquer tela, se tem alguém trabalhando */
  PR.luzClaude = () => {
    if (PR.soVer()) return '';
    const c = PR.producao.claude(), n = PR.estado.videos.filter((v) => v.estado === 'produzindo' && !v.erro && !v.nuvem).length; /* o que outra conversa do Claude está fazendo não é pedido daqui */
    const [t, s] = { ligado: ['Claude ligado', n ? 'Já vai começar' : 'Esperando seu pedido'], produzindo: ['Claude produzindo', n === 1 ? '1 vídeo na fila' : `${n} vídeos na fila`], desligado: ['Claude desligado', n ? `${n === 1 ? '1 pedido guardado' : `${n} pedidos guardados`}. Como ligar` : 'Como ligar'] }[c];
    return `<a class="luz luz-${c}" href="#/conexoes?abrir=claude"><i></i><span><strong>${t}</strong><small>${s}</small></span></a>`;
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
    limpar && limpar(); limpar = null;
    PR.producao.aoMudar = null;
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
    const ops = [...Object.entries(PR.PESSOAS).map(([id, p]) => [id, p.nome, p.quem]), ['novo', 'Acabou de comprar', 'Nada conectado e nenhum vídeo.'], ['problemas', 'Com problemas', 'O Claude parou e o crédito da voz acabou.']];
    const d = PR.janela(`<h2>Ver o painel como…</h2><p class="apoio">São dados de exemplo. Escolha uma pessoa e use à vontade: nada sai daqui.</p><div class="opcoes demo-ops">${ops.map(([id, t, s]) => `<button type="button" class="opcao" data-c="${id}" aria-pressed="${PR.estado.cenario === id}"><strong>${t}</strong><span>${s}</span></button>`).join('')}</div>`, { rotulo: 'Demonstração' });
    $$('.opcao', d).forEach((b) => b.addEventListener('click', () => {
      const { movimento } = PR.estado;
      PR.estado = Object.assign(PR.cenario(b.dataset.c), { movimento, real: false });
      PR.acervo.baixando = [];
      Object.values(PR.telas).forEach((t) => { delete t.pasta; delete t.para; });
      PR.salvar(); PR.fecharJanelas(); atual = null; PR.ir('#/inicio');
    }));
  }

  /* ---------- Entrar e sair ---------- */
  PR.mostrar = () => {
    const trava = PR.acesso.trava(), dentro = !trava && PR.estado.logado;
    $('#login').hidden = dentro;
    $('#app').hidden = !dentro;
    limpar && limpar(); limpar = null; atual = null;
    if (dentro) { $('#login').innerHTML = ''; desenhar(); } else (trava ? PR.acesso.desenhar : PR.desenharLogin)($('#login'));
  };

  const trazerExtras = () => Promise.all(((PR.acervo.servidor && PR.acervo.servidor.extra) || []).map((n) => new Promise((pronto) => {
    const s = document.createElement('script');
    s.src = '/api/extra?n=' + encodeURIComponent(n); s.async = false; s.onload = s.onerror = pronto; /* um extra com defeito não impede o painel de abrir */
    document.head.append(s);
  })));

  PR.carregar();
  PR.aplicarMovimento();
  $$('[data-demo]').forEach((b) => b.addEventListener('click', abrirDemo));
  addEventListener('hashchange', () => !PR.acesso.trava() && PR.estado.logado && desenhar());
  PR.acervo.iniciar().then(() => Promise.all([PR.acesso.conferir(), trazerExtras()])).finally(PR.mostrar); /* descobre antes se o Drive é de verdade, para a tela não piscar */
})();
