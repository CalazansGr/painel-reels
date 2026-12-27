/* Reação ao mouse. Um só ouvinte e um só quadro por movimento, sempre em transform/variáveis.
   BRILHA     cartões que clareiam onde o cursor passa
   data-tilt  inclina em 3D (valor = graus)
   data-ima   botão magnético
   data-camada elemento em paralaxe dentro de [data-cenario] */
(function () {
  'use strict';
  const fino = matchMedia('(hover: hover) and (pointer: fine)');
  const BRILHA = '.vid, .quadro-f, .estilo, .ref, .conv, .opcao, .ini-ver, .ag-c, .ig-kpis > div, .cartao';
  const raizCss = document.documentElement.style, ceu = PR.$('.ceu');
  let ev = null, pedido = 0, tilt = null, imas = [], imaAtivo = new Set();

  PR.lerImas = () => { imas = PR.$$('[data-ima]'); };

  function quadro() {
    pedido = 0;
    if (!ev || !PR.mexe()) return;
    const { clientX: x, clientY: y, target } = ev;
    const alvo = target instanceof Element ? target : null;
    raizCss.setProperty('--px', x + 'px'); raizCss.setProperty('--py', y + 'px');
    ceu.style.setProperty('--vx', (x / innerWidth - 0.5).toFixed(3)); ceu.style.setProperty('--vy', (y / innerHeight - 0.5).toFixed(3));

    const luz = alvo && alvo.closest(BRILHA);
    if (luz) { const r = luz.getBoundingClientRect(); luz.style.setProperty('--mx', x - r.left + 'px'); luz.style.setProperty('--my', y - r.top + 'px'); }

    const t = alvo && alvo.closest('[data-tilt]');
    if (tilt && tilt !== t) { tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--ry', '0deg'); }
    tilt = t;
    if (t) {
      const r = (t.parentElement || t).getBoundingClientRect(), g = +t.dataset.tilt || 6;
      const kx = PR.limitar((x - r.left) / r.width, 0, 1), ky = PR.limitar((y - r.top) / r.height, 0, 1);
      t.style.setProperty('--ry', (kx - 0.5) * 2 * g + 'deg');
      t.style.setProperty('--rx', (0.5 - ky) * 2 * g + 'deg');
      t.style.setProperty('--gx', kx * 100 + '%');
      t.style.setProperty('--gy', ky * 100 + '%');
    }

    imas.forEach((b) => {
      if (!b.isConnected || b.disabled) return;
      const r = b.getBoundingClientRect(), dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
      const perto = Math.abs(dx) < r.width / 2 + 28 && Math.abs(dy) < r.height / 2 + 28;
      if (perto) { b.style.translate = `${PR.limitar(dx * 0.14, -9, 9)}px ${PR.limitar(dy * 0.24, -7, 7)}px`; imaAtivo.add(b); } else if (imaAtivo.delete(b)) b.style.translate = '';
    });

    const cen = PR.$('[data-cenario]');
    if (cen && cen.offsetParent !== null) {
      const kx = x / innerWidth - 0.5, ky = y / innerHeight - 0.5;
      PR.$$('[data-camada]', cen).forEach((c) => { const f = +c.dataset.camada; c.style.translate = `${kx * f}px ${ky * f}px`; });
    }
  }
  if (fino.matches) {
    addEventListener('pointermove', (e) => { ev = e; if (!pedido) pedido = requestAnimationFrame(quadro); }, { passive: true });
    document.addEventListener('pointerleave', () => { if (tilt) { tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--ry', '0deg'); } });
  }

  /* ---------- Céu ---------- */
  for (let i = 0; i < 30; i++) {
    const g = i % 6 === 0, b = document.createElement('b'), az = (n) => (Math.sin(i * 12.9898 + n * 78.233) * 43758.5453 % 1 + 1) % 1;
    if (g) b.className = 'brilho';
    b.style.cssText = `left:${(az(1) * 100).toFixed(1)}%;top:${(az(2) * 100).toFixed(1)}%;--t:${g ? 12 + az(3) * 7 : 1.5 + az(3) * 2}px;--d:${(2.6 + az(4) * 4).toFixed(1)}s;--a:${(-az(5) * 6).toFixed(1)}s`;
    ceu.append(b);
  }
  addEventListener('scroll', () => ceu.style.setProperty('--rola', PR.mexe() ? Math.min(scrollY, 1600) : 0), { passive: true });
  setTimeout(() => ceu.classList.remove('chegando'), 2200);

  /* ---------- Entrada das telas ----------
     Título letra a letra, blocos subindo em cascata e números contando. Nada trava o uso: é só animação. */
  const BLOCOS = '.tela-topo .apoio, .vd-ctrl, .ig-visao, .cartao, .ini-ver, .ini-lado .cel, .cr-form, .cr-dir, .bx-dir, .refs li, .rolo li, .ig-kpis > div, .ig-graf, .ig-top, .ig-lista, .ig-resp, .ig-cel, .abas, .cx-hub, .cabos, .gd-nav, .gd-busca, .ag-topo, .ag-fila, .ag-dia, .qd-col, .login-sub, .login-google, .login-nota, .login-cel';
  const PECAS = '.ini-passos li, .fita-g, .ag-c, .ag-livre, .vid, .conv, .estilo, .gd-passos li, .ig-tab tr';
  const NUMEROS = '.ini-conta, .ig-kpis b, .cx-hub b, .qd-col h2 span, .ag-fila h2 span, .jv-num dd';

  function letras(h) {
    const antes = h.innerHTML; let n = 0;
    const anda = (no) => [...no.childNodes].forEach((x) => {
      if (x.nodeType === 1) return anda(x);
      if (x.nodeType !== 3) return;
      const f = document.createDocumentFragment();
      x.textContent.split(/(\s+)/).forEach((p) => {
        if (!p.trim()) { f.append(p); return; }
        const w = PR.el('<span class="palavra"></span>');
        [...p].forEach((c) => { const l = PR.el('<span class="letra"></span>'); l.textContent = c; l.style.setProperty('--at', n++ * 17 + 'ms'); w.append(l); });
        f.append(w);
      });
      x.replaceWith(f);
    });
    anda(h);
    const montado = h.innerHTML;
    setTimeout(() => { if (h.innerHTML === montado) h.innerHTML = antes; }, n * 17 + 560);
  }
  PR.contar = (raiz) => {
    if (!PR.mexe()) return;
    PR.$$(NUMEROS, raiz).forEach((e) => {
      const t = [...e.childNodes].find((x) => x.nodeType === 3 && /\d/.test(x.textContent));
      const m = t && t.textContent.match(/^(\D*)([\d.]+)(.*)$/s);
      if (!m) return;
      const fim = +m[2].replace(/\./g, ''), texto = t.textContent, ini = performance.now();
      if (!fim) return;
      (function passo(agora) {
        const k = PR.limitar((agora - ini) / 1000, 0, 1);
        t.textContent = k < 1 ? m[1] + PR.num(Math.round(fim * (1 - (1 - k) ** 3))) + m[3] : texto;
        if (k < 1 && e.isConnected) requestAnimationFrame(passo);
      })(ini);
    });
  };
  PR.nascer = (raiz) => {
    if (!PR.mexe()) return;
    const h = PR.$('h1', raiz);
    h && letras(h);
    const l = PR.$$(BLOCOS + ',' + PECAS, raiz).filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight && r.left < innerWidth; });
    l.forEach((e, i) => { e.classList.add('nasce'); if (e.matches(PECAS)) e.classList.add('nasce-p'); e.style.setProperty('--at', Math.min(110 + i * 38, 880) + 'ms'); });
    setTimeout(() => l.forEach((e) => { e.classList.remove('nasce', 'nasce-p'); e.style.removeProperty('--at'); }), 1700);
    PR.contar(raiz);
  };

  /* Confete de papel, só em conquistas de verdade */
  PR.confete = (x = innerWidth / 2, y = innerHeight / 3) => {
    if (!PR.mexe()) return;
    const cv = PR.el('<canvas class="confete" aria-hidden="true"></canvas>');
    document.body.append(cv);
    cv.width = innerWidth; cv.height = innerHeight;
    const c = cv.getContext('2d'), cores = ['#FFFFFF', '#FFC9B4', '#F9B9CE', '#C9B4F2', '#FFE9B8'];
    const ps = Array.from({ length: 90 }, (_, i) => { const a = Math.random() * Math.PI * 2, f = 5 + Math.random() * 11; return { x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f - 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 8, cor: cores[i % 5] }; });
    const ini = performance.now();
    (function anda(t) {
      c.clearRect(0, 0, cv.width, cv.height);
      const k = (t - ini) / 1900;
      ps.forEach((p) => { p.vy += 0.36; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.globalAlpha = Math.max(0, 1 - k * k); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, Math.cos(p.r * 2)); c.fillStyle = p.cor; c.fillRect(-p.w / 2, -3, p.w, 7); c.restore(); });
      if (k < 1) requestAnimationFrame(anda); else cv.remove();
    })(ini);
  };

  /* Anoitecer e amanhecer: a troca de tema nasce do botão clicado */
  PR.trocarTema = (e) => {
    const novo = PR.estado.tema === 'claro' ? 'escuro' : 'claro';
    const aplica = () => { PR.estado.tema = novo; document.documentElement.dataset.tema = novo; PR.salvar(); PR.desenharTema && PR.desenharTema(); };
    if (!document.startViewTransition || !PR.mexe()) { aplica(); return; }
    const r = e.currentTarget.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.classList.add('trocando-tema');
    const tr = document.startViewTransition(aplica);
    tr.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] }, { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    tr.finished.finally(() => document.documentElement.classList.remove('trocando-tema'));
  };
})();
