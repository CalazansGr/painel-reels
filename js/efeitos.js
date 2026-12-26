/* Reação ao mouse. Um só ouvinte e um só quadro por movimento, sempre em transform/variáveis.
   data-luz   brilho que segue o cursor
   data-tilt  inclina em 3D (valor = graus)
   data-ima   botão magnético
   data-camada elemento em paralaxe dentro de [data-cenario] */
(function () {
  'use strict';
  const fino = matchMedia('(hover: hover) and (pointer: fine)');
  let ev = null, pedido = 0, tilt = null, imas = [], imaAtivo = new Set();

  PR.lerImas = () => { imas = PR.$$('[data-ima]'); };

  function quadro() {
    pedido = 0;
    if (!ev || !PR.mexe()) return;
    const { clientX: x, clientY: y, target } = ev;
    const alvo = target instanceof Element ? target : null;
    document.documentElement.style.setProperty('--px', x + 'px');
    document.documentElement.style.setProperty('--py', y + 'px');

    const luz = alvo && alvo.closest('[data-luz]');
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

  /* Confete de papel, só em conquistas de verdade */
  PR.confete = (x = innerWidth / 2, y = innerHeight / 3) => {
    if (!PR.mexe()) return;
    const cv = PR.el('<canvas class="confete" aria-hidden="true"></canvas>');
    document.body.append(cv);
    cv.width = innerWidth; cv.height = innerHeight;
    const c = cv.getContext('2d'), cores = ['#17D867', '#F2643D', '#FFD166', '#2E6FDB', '#FFFFFF'];
    const ps = Array.from({ length: 90 }, (_, i) => { const a = Math.random() * Math.PI * 2, f = 5 + Math.random() * 11; return { x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f - 6, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 8, cor: cores[i % 5] }; });
    const ini = performance.now();
    (function anda(t) {
      c.clearRect(0, 0, cv.width, cv.height);
      const k = (t - ini) / 1900;
      ps.forEach((p) => { p.vy += 0.36; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.globalAlpha = Math.max(0, 1 - k * k); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, Math.cos(p.r * 2)); c.fillStyle = p.cor; c.fillRect(-p.w / 2, -3, p.w, 7); c.restore(); });
      if (k < 1) requestAnimationFrame(anda); else cv.remove();
    })(ini);
  };

  /* Apagar as luzes do estúdio: a troca de tema nasce do botão clicado */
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
