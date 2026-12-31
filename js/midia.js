/* Vídeos do protótipo: miniaturas que tocam quando o mouse passa e o tocador usado no celular. */
(function () {
  'use strict';
  const prontos = {};
  /* endereços que não estão em midia/: vêm do Drive, da nuvem ou do computador. Carrossel tem slides: [{ src, video }] */
  PR.locais = { carrossel: { mp4: '', webp: 'midia/carrossel-1.webp', slides: [1, 2, 3, 4, 5, 6, 7].map((n) => ({ src: `midia/carrossel-${n}.${n === 4 ? 'mp4' : 'webp'}`, video: n === 4 })) } };
  PR.slides = (c) => (c && PR.locais[c] && PR.locais[c].slides) || null;
  const arq = (c, ext = 'mp4') => (PR.locais[c] ? PR.locais[c][ext] || '' : `midia/${c}.${ext}`);
  /* Com a nuvem ligada, o painel não mostra foto nem vídeo: a prévia gastava o tráfego grátis do Supabase (ver nuvem.js) */
  PR.semPrevia = () => PR.nuvem.ativo;
  PR.capa = (c) => (PR.semPrevia() ? '' : arq(c, 'webp'));

  /* Com duplo clique (file://) o vídeo abre direto. Num servidor simples ele vem inteiro para a memória,
     porque nem todo servidor permite pular para o meio do arquivo. */
  PR.midia = (c, ext) => PR.locais[c] ? Promise.resolve(PR.locais[c].mp4) : prontos[c] || (prontos[c] = location.protocol === 'file:' ? Promise.resolve(arq(c, ext))
    : fetch(arq(c, ext)).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => URL.createObjectURL(b)).catch(() => arq(c, ext)));

  /* <span data-mini="id"> vira capa. O elemento [data-anima] em volta toca o vídeo no mouse ou no foco. */
  PR.miniaturas = (raiz, achar) => PR.$$('[data-mini]', raiz).forEach((m) => {
    if (m.dataset.pronta) return;
    m.dataset.pronta = 1; m.classList.add('mini');
    const v = achar(m.dataset.mini), c = v && v.clipe;
    if (!c || !PR.capa(c)) { m.classList.add('mini-vazia'); m.innerHTML = PR.icone(c ? 'filme' : 'criar'); return; }
    m.innerHTML = `<img src="${PR.capa(c)}" alt="" loading="lazy" decoding="async" draggable="false">`;
    if (PR.slides(c)) { m.classList.add('mini-slides'); m.insertAdjacentHTML('beforeend', `<b class="nums">${PR.slides(c).length}</b>`); return; }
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

  /* Duração e uma capa tirada do próprio arquivo. Se o navegador não souber abrir, volta vazio. */
  PR.lerVideo = (url) => new Promise((ok) => {
    const v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', ...(/^https?:/.test(url) ? { crossOrigin: 'anonymous' } : {}) }), fim = (x) => { x.deitado = v.videoWidth > v.videoHeight; clearTimeout(limite); v.removeAttribute('src'); v.load(); ok(x); };
    const limite = setTimeout(() => fim({ dur: 0, capa: '' }), 8000);
    v.addEventListener('error', () => v.src && fim({ dur: 0, capa: '' }));
    v.addEventListener('loadeddata', () => { v.currentTime = Math.min(1, (v.duration || 2) / 2); }, { once: true });
    v.addEventListener('seeked', () => {
      const dur = isFinite(v.duration) ? v.duration : 0;
      try { const c = document.createElement('canvas'), k = 360 / Math.max(v.videoWidth, v.videoHeight, 1); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); fim({ dur, capa: c.toDataURL('image/jpeg', 0.8) }); } catch (e) { fim({ dur, capa: '' }); }
    }, { once: true });
    v.src = url;
  });

  /* Carrossel: passa com o dedo, com as setas da tela ou com as do teclado. Slide com movimento toca quando aparece */
  PR.carrossel = (slides, titulo = '') => {
    const n = slides.length, r = PR.el(`<div class="carro" role="group" aria-label="${PR.esc(titulo)}, carrossel de ${n} slides"><div class="carro-t" tabindex="0">${slides.map((s, i) => (s.video ? `<video src="${PR.esc(s.src)}" muted loop playsinline preload="metadata" aria-label="Slide ${i + 1}"></video>` : `<img src="${PR.esc(s.src)}" alt="Slide ${i + 1}" ${i > 1 ? 'loading="lazy"' : ''} decoding="async" draggable="false">`)).join('')}</div>
      <button type="button" class="carro-b" data-k="-1" aria-label="Slide anterior">${PR.icone('voltar')}</button><button type="button" class="carro-b" data-k="1" aria-label="Próximo slide">${PR.icone('avancar')}</button><span class="carro-n nums" role="status"></span></div>`);
    const t = PR.$('.carro-t', r), conta = PR.$('.carro-n', r), onde = () => Math.round(t.scrollLeft / Math.max(1, t.clientWidth));
    /* alvo: para onde a seta mandou, para dois toques rápidos andarem dois slides */
    let i = -1, alvo = 0, parou;
    const ir = (k) => { alvo = PR.limitar(k, 0, n - 1); t.scrollTo({ left: alvo * t.clientWidth, behavior: PR.mexe() ? 'smooth' : 'auto' }); };
    const pintar = () => {
      const a = onde(); if (a === i) return;
      i = a; conta.textContent = `${i + 1}/${n}`;
      PR.$$('.carro-b', r).forEach((b) => { b.hidden = b.dataset.k < 0 ? i === 0 : i === n - 1; });
      [...t.children].forEach((e, k) => { if (e.tagName === 'VIDEO') k === i && PR.mexe() ? e.play().catch(() => {}) : e.pause(); });
    };
    t.addEventListener('scroll', () => { pintar(); clearTimeout(parou); parou = setTimeout(() => { alvo = onde(); }, 160); }, { passive: true });
    r.addEventListener('click', (e) => { const b = e.target.closest('.carro-b'); if (b) ir(alvo + +b.dataset.k); });
    t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); ir(alvo + (e.key === 'ArrowRight' ? 1 : -1)); } });
    pintar();
    return r;
  };

  /* Imagem escolhida no computador vira JPEG de até 1440 de largura: é o que o Instagram aceita e o que cabe no Drive */
  PR.paraJpeg = async (f, maior = 1440, q = 0.9) => {
    const img = await createImageBitmap(f).catch(() => { throw new Error(/\.hei[cf]$/i.test(f.name) ? `“${f.name}” é uma foto no formato do iPhone, que este navegador não abre. Tire um print dela e mande o print.` : `“${f.name || 'A imagem'}” não abriu. Use JPG ou PNG.`); }), k = Math.min(1, maior / img.width), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); img.close();
    return new Promise((ok, nao) => c.toBlob((b) => (b ? ok(b) : nao(new Error('A imagem não abriu.'))), 'image/jpeg', q));
  };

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
  const nomeArq = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const trazer = (u) => fetch(u).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('O arquivo não abriu. Tente de novo.'))));
  PR.baixarVideo = async (bt, v) => {
    const s = PR.slides(v.clipe);
    if (s) {
      try {
        await PR.ocupar(bt, 'Baixando…', async () => {
          for (const [i, x] of s.entries()) { const b = await trazer(x.src), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${nomeArq(v.titulo)}-${String(i + 1).padStart(2, '0')}.${x.video ? 'mp4' : b.type === 'image/png' ? 'png' : b.type === 'image/webp' ? 'webp' : 'jpg'}`; a.click(); await PR.espera(350); }
        });
        PR.avisar(`${s.length} slides baixados, já na ordem.`);
      } catch (e) { PR.avisar(e.message, { tipo: 'erro' }); }
      return;
    }
    await PR.ocupar(bt, 'Baixando…', async () => {
      const a = document.createElement('a');
      a.href = await PR.midia(v.clipe);
      a.download = `${nomeArq(v.titulo)}.mp4`;
      await PR.espera(350);
      a.click();
    });
    PR.avisar('Vídeo baixado.');
  };
})();
