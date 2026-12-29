/* Núcleo: estado, ajudantes, ícones, avisos rápidos e janelas.
   Scripts clássicos de propósito: módulos ES não abrem com duplo clique (file://). */
window.PR = { telas: {} };

(function () {
  'use strict';

  /* ---------- Ajudantes ---------- */
  PR.$ = (s, r = document) => r.querySelector(s);
  PR.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  PR.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  PR.el = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  PR.num = (n) => Number(n).toLocaleString('pt-BR');
  PR.limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  /* Pergunta ao servidor deste computador e insiste: uma falha ao abrir faria a pessoa ver a demonstração no lugar dos dados dela */
  PR.perguntar = async (rota) => {
    for (let i = 0; i < 6; i++) {
      if (i) await PR.espera(300 * i);
      try { const r = await fetch(rota); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch (e) { /* tenta de novo */ }
    }
    return null;
  };
  PR.espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

  const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
  PR.mexe = () => !!PR.estado && PR.estado.movimento && !reduzir.matches; /* o mouse pode se mexer antes de o estado carregar */
  PR.aplicarMovimento = () => document.documentElement.classList.toggle('sem-mov', !PR.mexe());
  reduzir.addEventListener('change', PR.aplicarMovimento);

  /* ---------- Ícones (traço único de 1.75) ---------- */
  const I = {
    inicio: '<path d="M3 11 12 4l9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
    baixar: '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/>',
    criar: '<path d="M4 10h16v10H4z"/><path d="m4 10-.8-3.6 15.6-3.5.8 3.6z"/><path d="m8 5.4 2.2 3.6M13 4.2l2.200 3.700"/>',
    videos: '<rect x="3.500" y="4" width="7" height="16" rx="1.500"/><rect x="13.500" y="4" width="7" height="9" rx="1.500"/><path d="M13.500 17h7M13.500 20h4"/>',
    instagram: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><circle cx="12" cy="12" r="3.600"/><path d="M16.600 7.400h.01"/>',
    nuvem: '<path d="M7 18.500h10a4 4 0 0 0 .800-7.920A6 6 0 0 0 6.300 9.700 4.450 4.450 0 0 0 7 18.500z"/>',
    conexoes: '<path d="M9 3v5M15 3v5"/><path d="M6.500 8h11v3.500a5.500 5.500 0 0 1-11 0z"/><path d="M12 17v4"/>',
    docs: '<path d="M5 4.500A1.500 1.500 0 0 1 6.500 3H19v15H6.500A1.500 1.500 0 0 0 5 19.500z"/><path d="M5 19.500A1.500 1.500 0 0 0 6.500 21H19v-3"/><path d="M9 7.500h6M9 11h4"/>',
    mais: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
    check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    play: '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>',
    pause: '<path d="M8.500 5.500v13M15.500 5.500v13" stroke-width="3"/>',
    seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    voltar: '<path d="m14.500 6-6 6 6 6"/>',
    avancar: '<path d="m9.500 6 6 6-6 6"/>',
    coracao: '<path d="M12 20s-7.500-4.600-7.500-10A4.200 4.200 0 0 1 12 7.300 4.200 4.200 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/>',
    comentario: '<path d="M20 11.500a8 8 0 0 1-11.600 7.100L4 20l1.400-4.200A8 8 0 1 1 20 11.500z"/>',
    enviar: '<path d="M20.500 4 10 14.500M20.500 4 14 20.500l-4-6-6.500-3.500z"/>',
    calendario: '<rect x="4" y="5.500" width="16" height="15" rx="2"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/>',
    adicionar: '<path d="M12 5v14M5 12h14"/>',
    menos: '<path d="M5 12h14"/>',
    copiar: '<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2"/><path d="M15.500 5.500A1.500 1.500 0 0 0 14 4H5.500A1.500 1.500 0 0 0 4 5.500V14a1.500 1.500 0 0 0 1.500 1.500"/>',
    chave: '<circle cx="8" cy="15.500" r="4"/><path d="m11 12.500 8.500-8.500M16 7.500l2.500 2.500"/>',
    pasta: '<path d="M3.500 18.500v-12A1.500 1.500 0 0 1 5 5h4.500l2 2.500H19A1.500 1.500 0 0 1 20.500 9v9.500A1.500 1.500 0 0 1 19 20H5a1.500 1.500 0 0 1-1.500-1.500z"/>',
    olho: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
    alerta: '<path d="M12 4 2.800 19.500h18.400z"/><path d="M12 10v4.500M12 17h.01"/>',
    girar: '<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300L19.500 9"/><path d="M19.500 4v5h-5"/>',
    microfone: '<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
    busca: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
    sair: '<path d="M14 4H6v16h8M10.500 12H21M17 8l4 4-4 4"/>',
    demo: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    relogio: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.500l3.500 2"/>',
    lixo: '<path d="M4.500 7h15M9 7V4h6v3M6.500 7l1 13h9l1-13"/>',
    marca: '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
    som: '<path d="M4 9.5v5h3.5l4.500 4v-13l-4.500 4z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>',
    mudo: '<path d="M4 9.5v5h3.5l4.500 4v-13l-4.500 4z"/><path d="m16 9.500 5 5M21 9.500l-5 5"/>',
    onda: '<path d="M4 10v4M8 6.500v11M12 9v6M16 4.500v15M20 10v4"/>',
    legenda: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M7 14.500h4M14 14.500h3M7 11h2M12 11h5"/>',
    filme: '<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><path d="M10 9.500v5l4.500-2.500z"/>',
    musica: '<circle cx="7" cy="17.500" r="2.500"/><circle cx="17" cy="15.500" r="2.500"/><path d="M9.500 17.500V6.500l10-2v11"/>',
    camada: '<path d="m12 4 8.500 4.500L12 13 3.500 8.500z"/><path d="m3.500 13 8.500 4.500 8.500-4.500"/>',
    jornal: '<path d="M4 5h13v14H5.500A1.500 1.500 0 0 1 4 17.500z"/><path d="M17 9h3v8.500a1.500 1.500 0 0 1-3 0M7 8.500h7M7 12h7M7 15.500h4"/>',
    tesoura: '<circle cx="6.500" cy="7" r="2.500"/><circle cx="6.500" cy="17" r="2.500"/><path d="M8.700 8.300 20 16M8.700 15.700 20 8"/>',
    tela: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    celular: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>',
    salvar: '<path d="M6.500 4h11v16.500L12 16l-5.500 4.500z"/>',
    equipe: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 19.500c.500-3.500 3-5.500 6.500-5.500s6 2 6.500 5.500"/><path d="M15.500 5.300a3.500 3.500 0 0 1 0 6.400M18 14.600c2 .800 3.200 2.500 3.500 4.900"/>',
    varinha: '<path d="m4 20 11-11M13 7l4 4"/><path d="M18.500 3v4M16.500 5h4M7 4v3M5.500 5.500h3M19 14v3M17.500 15.500h3"/>'
  };
  PR.icone = (n, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;

  PR.LOGO = '<svg class="marca-l" viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="9" fill="#FF6A1A"/><path d="M8 11h9M8 16h16M8 21h12" stroke="#160700" stroke-width="2.600" stroke-linecap="round"/><path d="M21 7.500v6" stroke="#160700" stroke-width="2.600" stroke-linecap="round"/></svg>';

  /* ---------- Estado (guardado no navegador, sem nenhuma chave) ---------- */
  const GAVETA = 'painel-reels:v3';
  let agendado;
  PR.salvar = () => {
    clearTimeout(agendado);
    agendado = setTimeout(() => {
      try { localStorage.setItem(GAVETA, JSON.stringify(PR.estado)); } catch (e) { /* navegação privada: segue sem guardar */ }
    }, 150);
  };
  PR.carregar = () => {
    let salvo = null;
    try { salvo = JSON.parse(localStorage.getItem(GAVETA)); } catch (e) { /* ignora estado corrompido */ }
    PR.estado = Object.assign(PR.cenario((salvo && salvo.cenario) || 'obra'), { logado: false }, salvo || {});
  };

  /* ---------- Aviso rápido (toast) ---------- */
  PR.SEM_DRIVE = 'Ligue o Google Drive primeiro. É nele que tudo fica guardado.';
  PR.avisar = (texto, { tipo = 'ok', acao, aoAgir, ms = 4600 } = {}) => {
    if (texto === PR.SEM_DRIVE) { acao = 'Ligar'; ms = 8000; aoAgir = () => { PR.fecharJanelas(); PR.ir('#/conexoes?abrir=drive'); }; }
    /* erro do próprio código nunca aparece cru para a pessoa */
    if (tipo === 'erro' && /^(Cannot |Failed to|NetworkError|Unexpected )|is not (a|defined|iterable)|undefined/.test(texto)) { console.error(texto); texto = 'Algo falhou aqui. Atualize a página e tente de novo.'; }
    const caixa = PR.$('#avisos'), casa = PR.$$('dialog[open]').at(-1) || document.body;
    if (caixa.parentElement !== casa) casa.append(caixa); /* com janela aberta, só o que está dentro dela recebe clique */
    const n = PR.el(`<div class="aviso aviso-${tipo}">${PR.icone(tipo === 'erro' ? 'alerta' : 'check')}<span>${PR.esc(texto)}</span>${acao ? `<button class="aviso-acao" type="button">${PR.esc(acao)}</button>` : ''}</div>`);
    const fechar = () => { n.classList.add('saindo'); setTimeout(() => n.remove(), 180); };
    let relogio = setTimeout(fechar, ms);
    n.addEventListener('pointerenter', () => clearTimeout(relogio));
    n.addEventListener('pointerleave', () => { relogio = setTimeout(fechar, 1800); });
    if (acao) PR.$('.aviso-acao', n).addEventListener('click', () => { fechar(); aoAgir && aoAgir(); });
    caixa.append(n);
    while (caixa.children.length > 3) caixa.firstElementChild.remove();
  };

  /* ---------- Janela (dialog nativo: Esc e foco preso já vêm prontos) ---------- */
  PR.janela = (html, { classe = '', rotulo = 'Janela', aoFechar } = {}) => {
    const d = PR.el(`<dialog class="janela ${classe}" aria-label="${PR.esc(rotulo)}"><button class="janela-x" type="button" aria-label="Fechar">${PR.icone('x')}</button><div class="janela-corpo">${html}</div></dialog>`);
    document.body.append(d);
    let fechando = false;
    d.fechar = () => {
      if (fechando) return;
      fechando = true;
      d.classList.add('saindo');
      setTimeout(() => { devolver(d); d.close(); d.remove(); aoFechar && aoFechar(); }, PR.mexe() ? 160 : 0);
    };
    d.addEventListener('cancel', (e) => { e.preventDefault(); d.fechar(); });
    d.addEventListener('mousedown', (e) => { if (e.target === d) d.fechar(); });
    PR.$('.janela-x', d).addEventListener('click', d.fechar);
    d.showModal();
    return d;
  };
  const devolver = (d) => { const a = PR.$('#avisos', d); a && document.body.append(a); };
  PR.fecharJanelas = () => PR.$$('dialog.janela').forEach((d) => { devolver(d); d.close(); d.remove(); });

  /* Botão ocupado: resposta visual imediata em qualquer espera (Doherty) */
  PR.ocupar = async (botao, texto, tarefa) => {
    const antes = botao.innerHTML;
    botao.disabled = true;
    botao.setAttribute('aria-busy', 'true');
    botao.innerHTML = `<span class="giro" aria-hidden="true"></span>${PR.esc(texto)}`;
    try { return await tarefa(); } finally {
      botao.disabled = false;
      botao.removeAttribute('aria-busy');
      botao.innerHTML = antes;
    }
  };

  /* Grupo de opções com uma escolha: setas do teclado funcionam porque são radios de verdade */
  let ids = 0;
  /* Letra que se lê em cima de uma cor escolhida pela pessoa. A mesma conta do motor (F.sobre, em base.js) */
  PR.sobreCor = (hex) => {
    const n = parseInt(String(hex).slice(1), 16), [a, b, c] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 1.05 / (0.2126 * a + 0.7152 * b + 0.0722 * c + 0.05) >= 3 ? '#ffffff' : '#14110f';
  };
  PR.segmentos = (nome, opcoes, atual, rotulo) => {
    const g = `${nome}-${++ids}`;
    return `<fieldset class="segmentos" data-seg="${nome}"><legend class="so-leitor">${PR.esc(rotulo)}</legend>${opcoes.map(([v, t, ic]) => `<label><input type="radio" name="${g}" value="${v}" ${v === atual ? 'checked' : ''}><span>${ic ? PR.icone(ic) : ''}${PR.esc(t)}</span></label>`).join('')}</fieldset>`;
  };
})();
