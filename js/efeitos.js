/* Reação ao mouse, curta e com motivo: o celular inclina porque é um objeto, e a tela nova entra uma vez só.
   data-tilt inclina em 3D (valor = graus) */
(function () {
  'use strict';
  let ev = null, pedido = 0, tilt = null;
  const zera = () => { if (tilt) { tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--ry', '0deg'); tilt = null; } };
  function quadro() {
    pedido = 0;
    if (!ev || !PR.mexe()) return;
    const { clientX: x, clientY: y, target } = ev, t = target instanceof Element ? target.closest('[data-tilt]') : null;
    if (tilt !== t) zera();
    tilt = t;
    if (!t) return;
    const r = (t.parentElement || t).getBoundingClientRect(), g = +t.dataset.tilt || 6;
    t.style.setProperty('--ry', (PR.limitar((x - r.left) / r.width, 0, 1) - 0.5) * 2 * g + 'deg');
    t.style.setProperty('--rx', (0.5 - PR.limitar((y - r.top) / r.height, 0, 1)) * 2 * g + 'deg');
  }
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', (e) => { ev = e; if (!pedido) pedido = requestAnimationFrame(quadro); }, { passive: true });
    document.addEventListener('pointerleave', zera);
  }
  PR.nascer = (raiz) => { if (raiz && PR.mexe()) raiz.animate([{ opacity: 0, transform: 'translateY(10px)' }, {}], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' }); };
})();
