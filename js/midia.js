/* Vídeos do protótipo: miniaturas que tocam quando o mouse passa e o tocador usado no celular. */
(function () {
  'use strict';
  const arq = (c, ext = 'mp4') => `midia/${c}.${ext}`, prontos = {};
  PR.capa = (c) => arq(c, 'webp');

  /* Com duplo clique (file://) o vídeo abre direto. Num servidor simples ele vem inteiro para a memória,
     porque nem todo servidor permite pular para o meio do arquivo. */
  PR.midia = (c, ext) => prontos[c] || (prontos[c] = location.protocol === 'file:' ? Promise.resolve(arq(c, ext))
    : fetch(arq(c, ext)).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => URL.createObjectURL(b)).catch(() => arq(c, ext)));

  /* <span data-mini="id"> vira capa. O elemento [data-anima] em volta toca o vídeo no mouse ou no foco. */
  PR.miniaturas = (raiz, achar) => PR.$$('[data-mini]', raiz).forEach((m) => {
    if (m.dataset.pronta) return;
    m.dataset.pronta = 1; m.classList.add('mini');
    const v = achar(m.dataset.mini), c = v && v.clipe;
    if (!c) { m.classList.add('mini-vazia'); m.innerHTML = PR.icone('criar'); return; }
    m.innerHTML = `<img src="${PR.capa(c)}" alt="" loading="lazy" decoding="async" draggable="false">`;
    const dono = m.closest('[data-anima]');
    if (!dono || v.estado === 'produzindo') return;
    let f = null, dentro = false, espera;
    const sair = () => { dentro = false; clearTimeout(espera); if (f) { f.pause(); f.remove(); f = null; } };
    const entrar = () => {
      if (dentro || !PR.mexe()) return;
      dentro = true;
      espera = setTimeout(async () => {
        const src = await PR.midia(c);
        if (!dentro || !m.isConnected) return;
        f = Object.assign(document.createElement('video'), { src, muted: true, loop: true, playsInline: true });
        f.addEventListener('playing', () => f && f.classList.add('toca'), { once: true });
        m.append(f); f.play().catch(() => {});
      }, 90);
    };
    dono.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && entrar());
    dono.addEventListener('pointerleave', sair);
    dono.addEventListener('focusin', (e) => e.target.matches(':focus-visible') && entrar());
    dono.addEventListener('focusout', sair);
  });

  /* Tocador simples em cima de um <video> */
  PR.reprodutor = (el, v, { tocar = true } = {}) => {
    const rep = {
      video: v, quer: tocar && PR.mexe(), aoAndar: null,
      get tocando() { return rep.quer; }, get dur() { return el.duration || 9; }, get t() { return el.currentTime; }, set t(x) { el.currentTime = x; },
      ir(k) { el.currentTime = k * rep.dur; },
      tocar() { rep.quer = true; el.play().catch(() => {}); },
      pausar() { rep.quer = false; el.pause(); },
      trocar(n) { const igual = rep.video.clipe === n.clipe; rep.video = n; if (!igual) carregar(); }
    };
    const carregar = async () => {
      const c = rep.video.clipe;
      el.poster = PR.capa(c);
      const src = await PR.midia(c);
      if (rep.video.clipe !== c) return;
      el.src = src;
      if (rep.quer) el.play().catch(() => {});
    };
    Object.assign(el, { muted: true, loop: true, playsInline: true, preload: 'metadata' });
    const anda = () => { rep.aoAndar && rep.aoAndar(el.currentTime / rep.dur); if (el.isConnected && !el.paused) requestAnimationFrame(anda); };
    el.addEventListener('play', () => requestAnimationFrame(anda));
    carregar();
    return rep;
  };

  /* Baixa o arquivo de verdade: é o mesmo clipe que aparece na prévia */
  PR.baixarVideo = async (bt, v) => {
    await PR.ocupar(bt, 'Baixando…', async () => {
      const a = document.createElement('a');
      a.href = await PR.midia(v.clipe);
      a.download = `${v.titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.mp4`;
      await PR.espera(350);
      a.click();
    });
    PR.avisar('Vídeo baixado.');
  };
})();
