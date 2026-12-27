/* Arrastar com mouse ou dedo (no toque, segure um instante).
   itens   seletor do que pode ser pego (precisa de data-v)
   alvo    (elemento sob o ponteiro, id) => destino válido ou null
   soltar  (id, destino, {x, y})
   rotulo  (destino) => texto mostrado no cartão enquanto ele voa
   trilho  seletor da área que rola de lado quando se chega na borda */
PR.arrastavel = (raiz, { itens, alvo, soltar, rotulo, trilho }) => {
  let s = null;

  const destino = () => { const e = document.elementFromPoint(s.x, s.y); return e && raiz.contains(e) ? alvo(e, s.id) : null; };
  const mirar = (d) => { if (d === s.mira) return; s.mira && s.mira.classList.remove('mira'); d && d.classList.add('mira'); s.mira = d; s.dica.textContent = d ? rotulo(d) : ''; };

  function pegar() {
    const r = s.it.getBoundingClientRect(), g = s.it.cloneNode(true);
    PR.$$('canvas', g).forEach((c, i) => { const o = PR.$$('canvas', s.it)[i]; c.width = o.width; c.height = o.height; o.width && c.getContext('2d').drawImage(o, 0, 0); });
    g.removeAttribute('data-v'); g.setAttribute('aria-hidden', 'true'); g.classList.add('fantasma'); g.style.width = r.width + 'px';
    const dica = PR.el('<em class="fantasma-d"></em>');
    g.append(dica); document.body.append(g);
    Object.assign(s, { ativo: true, g, dica, dx: s.x - r.left, dy: s.y - r.top, r, giro: 0, xa: s.x });
    s.it.classList.add('voando');
    document.documentElement.classList.add('arrastando');
    navigator.vibrate && s.toque && navigator.vibrate(12);
    s.quadro = requestAnimationFrame(voo);
  }
  function voo() {
    if (!s || !s.ativo) return;
    s.giro += (PR.limitar((s.x - s.xa) * 0.9, -11, 11) - s.giro) * 0.16; s.xa = s.x;
    s.g.style.transform = `translate(${s.x - s.dx}px, ${s.y - s.dy}px) rotate(${PR.mexe() ? s.giro + 1.5 : 0}deg) scale(1.04)`;
    const t = PR.$(trilho, raiz);
    if (t) {
      const r = t.getBoundingClientRect(), b = 56, dentro = s.y > r.top - 40 && s.y < r.bottom + 40;
      if (dentro && s.x > r.right - b) t.scrollLeft += 11; else if (dentro && s.x < r.left + b && s.x > r.left - 90) t.scrollLeft -= 11;
    }
    if (s.y > innerHeight - 70) scrollBy(0, 9); else if (s.y < 70) scrollBy(0, -9);
    mirar(destino());
    s.quadro = requestAnimationFrame(voo);
  }
  function mover(e) {
    if (e.pointerId !== s.pid) return;
    s.x = e.clientX; s.y = e.clientY;
    if (s.ativo) return;
    const andou = Math.hypot(s.x - s.x0, s.y - s.y0);
    if (s.toque) { if (andou > 9) fim(); } else if (andou > 5) pegar();
  }
  function fim(largar) {
    clearTimeout(s.espera);
    removeEventListener('pointermove', mover); removeEventListener('pointerup', solta); removeEventListener('pointercancel', cancela); removeEventListener('keydown', tecla, true);
    const f = s; s = null;
    if (!f.ativo) return;
    cancelAnimationFrame(f.quadro);
    document.documentElement.classList.remove('arrastando');
    f.it.classList.remove('voando'); f.mira && f.mira.classList.remove('mira');
    /* o clique que vem logo depois de soltar não abre o vídeo */
    const engole = (e) => { e.stopPropagation(); e.preventDefault(); };
    addEventListener('click', engole, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', engole, true), 60);
    if (!PR.mexe()) f.g.remove();
    else f.g.animate(largar ? [{ opacity: 1 }, { opacity: 0, transform: `translate(${f.x - f.dx}px, ${f.y - f.dy + 12}px) scale(.86)` }] : [{}, { transform: `translate(${f.r.left}px, ${f.r.top}px)`, opacity: 0.6 }], { duration: largar ? 170 : 260, easing: 'cubic-bezier(.2,.7,.2,1)' }).finished.finally(() => f.g.remove());
    if (largar) soltar(f.id, largar, { x: f.x, y: f.y });
  }
  const solta = (e) => { if (e.pointerId !== s.pid) return; s.x = e.clientX; s.y = e.clientY; fim(s.ativo ? destino() : null); };
  const cancela = () => fim();
  const tecla = (e) => { if (e.key === 'Escape' && s.ativo) { e.preventDefault(); e.stopPropagation(); fim(); } };

  raiz.addEventListener('pointerdown', (e) => {
    const it = e.target.closest(itens);
    if (!it || e.button || s) return;
    s = { it, id: it.dataset.v, pid: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, toque: e.pointerType !== 'mouse' };
    if (s.toque) s.espera = setTimeout(pegar, 280);
    addEventListener('pointermove', mover); addEventListener('pointerup', solta); addEventListener('pointercancel', cancela); addEventListener('keydown', tecla, true);
  });
  raiz.addEventListener('touchmove', (e) => { if (s && s.ativo) e.preventDefault(); }, { passive: false });
  raiz.addEventListener('contextmenu', (e) => { if (s && s.toque) e.preventDefault(); });
};
