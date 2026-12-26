/* Miniestúdio: desenha os "vídeos" do protótipo em canvas, ao vivo.
   Cada personagem é uma lista de formas; cada estilo sabe pintar qualquer forma.
   Palco lógico de 270 x 480 (9:16). */
(function () {
  'use strict';

  const L = 270, A = 480, TAU = Math.PI * 2;

  PR.PALETAS = [
    { nome: 'Menta', ceu: '#BFEBD3', chao: '#86CFAA', a: '#F2643D', b: '#FFD166', c: '#FFF6E6', tinta: '#10231C' },
    { nome: 'Céu', ceu: '#9CCBFF', chao: '#5F9FEA', a: '#FFC52E', b: '#FF6B4A', c: '#FFFFFF', tinta: '#0E1F3A' },
    { nome: 'Pêssego', ceu: '#FFC9A8', chao: '#F2966A', a: '#2E6FDB', b: '#17A863', c: '#FFF4E8', tinta: '#2B130A' },
    { nome: 'Lilás', ceu: '#D5C7FF', chao: '#A98FF2', a: '#FF7A59', b: '#FFE066', c: '#FFFFFF', tinta: '#1D1240' },
    { nome: 'Noite', ceu: '#24306A', chao: '#121A40', a: '#FFB627', b: '#56C7FF', c: '#F4F1FF', tinta: '#0A0E22', noite: true },
    { nome: 'Sol', ceu: '#F9E489', chao: '#E3BC35', a: '#E4483B', b: '#2A9D6E', c: '#FFFDF0', tinta: '#2A2005' }
  ];

  /* ---------- Matemática miúda ---------- */
  const sorte = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const mistura = (a, b, k) => a + (b - a) * k;
  const macio = (k) => { k = Math.min(1, Math.max(0, k)); return 1 - Math.pow(1 - k, 3); };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const tom = (hex, k) => { // k<0 escurece, k>0 clareia
    const alvo = k < 0 ? 0 : 255, f = Math.abs(k);
    return `rgb(${rgb(hex).map((v) => Math.round(mistura(v, alvo, f))).join(',')})`;
  };

  /* ---------- Construtor de formas ---------- */
  function atelie() {
    const formas = [];
    let m = [1, 0, 0, 1, 0, 0];
    const ponto = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    const poe = (pts, cor, extra) => formas.push({ pts: pts.map((p) => ponto(p[0], p[1])), cor, ...extra });
    return {
      formas,
      grupo({ x = 0, y = 0, r = 0, sx = 1, sy = 1 }, faz) {
        const antes = m, c = Math.cos(r), s = Math.sin(r);
        const n = [c * sx, s * sx, -s * sy, c * sy, x, y];
        m = [antes[0] * n[0] + antes[2] * n[1], antes[1] * n[0] + antes[3] * n[1], antes[0] * n[2] + antes[2] * n[3], antes[1] * n[2] + antes[3] * n[3], antes[0] * x + antes[2] * y + antes[4], antes[1] * x + antes[3] * y + antes[5]];
        faz();
        m = antes;
      },
      oval(x, y, rx, ry, cor, extra) {
        const n = 34, p = [];
        for (let i = 0; i < n; i++) p.push([x + Math.cos((i / n) * TAU) * rx, y + Math.sin((i / n) * TAU) * ry]);
        poe(p, cor, extra);
      },
      caixa(x, y, w, h, r, cor, extra) {
        const p = [];
        [[x + w - r, y + r, -1], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1], [x + r, y + r, 2]].forEach(([cx, cy, q]) => {
          for (let i = 0; i <= 7; i++) { const a = (q + i / 7) * (Math.PI / 2); p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
        });
        poe(p, cor, extra);
      },
      poli(pts, cor, extra) {
        const p = [];
        pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (let k = 0; k < 5; k++) p.push([mistura(a[0], b[0], k / 5), mistura(a[1], b[1], k / 5)]); });
        poe(p, cor, extra);
      },
      arco(x, y, r, g, a0, a1, cor, extra) {
        const p = [], n = 16;
        for (let i = 0; i <= n; i++) { const a = mistura(a0, a1, i / n); p.push([x + Math.cos(a) * (r + g), y + Math.sin(a) * (r + g)]); }
        for (let i = n; i >= 0; i--) { const a = mistura(a0, a1, i / n); p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
        poe(p, cor, extra);
      }
    };
  }

  function rosto(D, x, y, e, t, boca, tinta) {
    const pisca = (t % 3.1) < 0.12 ? 0.12 : 1;
    const ol = { chapado: true };
    D.oval(x - 19 * e, y, 5.500 * e, 8 * e * pisca, tinta, ol);
    D.oval(x + 19 * e, y, 5.500 * e, 8 * e * pisca, tinta, ol);
    if (pisca === 1) {
      D.oval(x - 17 * e, y - 3 * e, 1.900 * e, 2.400 * e, '#FFFFFF', ol);
      D.oval(x + 21 * e, y - 3 * e, 1.900 * e, 2.400 * e, '#FFFFFF', ol);
    }
    D.oval(x, y + 14 * e, (7 + boca * 2) * e, (2 + boca * 8) * e, tinta, ol);
    if (boca > 0.35) D.oval(x, y + (15 + boca * 4) * e, 4.500 * e, 2.800 * e * boca, '#F0656B', ol);
  }

  /* ---------- Personagens: origem no pé, y para cima é negativo ---------- */
  const PERSONAGENS = {
    pao(D, t, p, boca) {
      D.oval(0, -58, 84, 56, '#D98B3F');
      D.oval(0, -64, 74, 46, '#EFAF62');
      for (let i = -1; i <= 1; i++) D.grupo({ x: i * 38, y: -96 + Math.abs(i) * 9, r: 0.45 }, () => D.oval(0, 0, 7, 17, '#FBE3B4', { chapado: true }));
      D.oval(-46, -44, 9, 6, '#F0826A', { chapado: true }); D.oval(46, -44, 9, 6, '#F0826A', { chapado: true });
      rosto(D, 0, -60, 1.15, t, boca, p.tinta);
      D.grupo({ x: -84, y: -56, r: 0.5 + Math.sin(t * 5) * 0.4 }, () => D.oval(-10, 0, 16, 8, '#D98B3F'));
      D.grupo({ x: 84, y: -56, r: -0.5 - Math.sin(t * 5 + 1) * 0.4 }, () => D.oval(10, 0, 16, 8, '#D98B3F'));
    },
    cafe(D, t, p, boca) {
      for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3) % 1; D.oval(Math.sin(t * 2 + i * 2) * 10 + (i - 1) * 22, -140 - k * 74, 11 * (1 - k * 0.5), 14 * (1 - k * 0.5), p.c, { alfa: 0.85 * (1 - k) }); }
      D.oval(0, -8, 92, 14, p.c);
      D.arco(62, -66, 20, 13, -1.6, 1.7, p.a);
      D.poli([[-66, -118], [66, -118], [54, -22], [38, -10], [-38, -10], [-54, -22]], p.a);
      D.oval(0, -118, 66, 16, tomHex(p.a, -0.18));
      D.oval(0, -116, 56, 11, '#5A3420', { chapado: true });
      rosto(D, 0, -68, 1.1, t, boca, p.tinta);
    },
    foguete(D, t, p, boca) {
      const voa = Math.sin(t * 2.4) * 9;
      D.grupo({ y: -34 + voa, r: Math.sin(t * 1.7) * 0.07 }, () => {
        const f = 1 + Math.sin(t * 26) * 0.2;
        D.poli([[-22, -8], [22, -8], [9, 26 * f], [0, 44 * f], [-9, 26 * f]], '#FF8A2A');
        D.poli([[-11, -8], [11, -8], [0, 24 * f]], '#FFE27A', { chapado: true });
        D.poli([[-38, -64], [-72, -12], [-34, -18]], p.a); D.poli([[38, -64], [72, -12], [34, -18]], p.a);
        D.poli([[-40, -106], [40, -106], [44, -56], [32, -8], [-32, -8], [-44, -56]], p.c);
        D.poli([[-40, -106], [-28, -144], [0, -178], [28, -144], [40, -106]], p.a);
        D.oval(0, -74, 34, 30, p.b);
        rosto(D, 0, -78, 0.85, t, boca, p.tinta);
      });
    },
    gato(D, t, p, boca) {
      D.grupo({ x: 54, y: -26, r: Math.sin(t * 3) * 0.35 }, () => { D.arco(26, -20, 20, 14, 1.6, 4.4, p.a); });
      D.oval(0, -40, 58, 42, p.a); D.oval(0, -32, 34, 28, p.c, { chapado: true });
      D.poli([[-58, -118], [-52, -172], [-14, -146]], p.a); D.poli([[58, -118], [52, -172], [14, -146]], p.a);
      D.poli([[-47, -132], [-45, -156], [-27, -144]], '#F7A3A0', { chapado: true }); D.poli([[47, -132], [45, -156], [27, -144]], '#F7A3A0', { chapado: true });
      D.oval(0, -108, 66, 50, p.a);
      rosto(D, 0, -112, 1.25, t, boca, p.tinta);
      D.poli([[-6, -106], [6, -106], [0, -99]], '#F0656B', { chapado: true });
      [-1, 1].forEach((l) => [0, 1].forEach((i) => D.poli([[l * 40, -101 + i * 9], [l * 82, -106 + i * 16], [l * 82, -103 + i * 16], [l * 40, -98 + i * 9]], p.tinta, { chapado: true })));
      D.oval(-28, -4, 20, 11, p.a); D.oval(28, -4, 20, 11, p.a);
    },
    planta(D, t, p, boca) {
      const v = Math.sin(t * 2) * 0.09;
      [[-0.95, 58], [0.95, 58], [-0.45, 78], [0.45, 78], [0, 92]].forEach(([r, h], i) => D.grupo({ x: 0, y: -92, r: r + v * (1 + i * 0.3) }, () => { D.oval(0, -h * 0.62, 19, h * 0.58, i % 2 ? '#3FAE5A' : '#2B8F49'); D.poli([[-1.5, -10], [1.5, -10], [1, -h], [-1, -h]], '#BFE8A6', { chapado: true }); }));
      D.poli([[-56, -92], [56, -92], [42, 0], [-42, 0]], p.a);
      D.caixa(-63, -106, 126, 25, 9, tomHex(p.a, 0.14));
      rosto(D, 0, -52, 1.05, t, boca, p.tinta);
    },
    peso(D, t, p, boca) {
      const s = Math.max(0, Math.sin(t * 3)) * 14;
      D.grupo({ y: -s }, () => {
        D.arco(0, -122, 30, 17, 2.75, 6.68, p.tinta === '#0A0E22' ? '#8291C7' : tomHex(p.a, -0.3));
        D.oval(0, -62, 74, 62, p.a);
        D.oval(0, -62, 50, 40, tomHex(p.a, 0.2), { chapado: true });
        rosto(D, 0, -66, 1.2, t, boca, p.tinta);
        D.grupo({ x: -70, y: -70, r: -0.7 - Math.sin(t * 3) * 0.4 }, () => D.oval(-14, 0, 20, 9, p.a));
        D.grupo({ x: 70, y: -70, r: 0.7 + Math.sin(t * 3) * 0.4 }, () => D.oval(14, 0, 20, 9, p.a));
      });
    },
    cofre(D, t, p, boca) {
      const k = (t * 0.8) % 1;
      D.oval(6, -160 + k * 44, 17 * Math.abs(Math.cos(t * 5)) + 3, 17, '#FFC93C', { alfa: k > 0.85 ? (1 - k) / 0.15 : 1 });
      [-42, -14, 22, 46].forEach((x) => D.caixa(x - 9, -26, 20, 26, 7, tomHex('#F58FA3', -0.12)));
      D.oval(0, -66, 82, 54, '#F58FA3');
      D.poli([[-58, -98], [-52, -134], [-24, -112]], '#E8748B'); D.poli([[58, -98], [52, -134], [24, -112]], '#E8748B');
      D.caixa(-16, -121, 42, 7, 3, p.tinta, { chapado: true });
      rosto(D, 0, -78, 1.15, t, boca * 0.7, p.tinta);
      D.oval(0, -56, 20, 13, '#E8748B'); D.oval(-7, -56, 3, 4.5, p.tinta, { chapado: true }); D.oval(7, -56, 3, 4.5, p.tinta, { chapado: true });
    },
    claquete(D, t, p, boca) {
      const bate = Math.pow(Math.max(0, Math.sin(t * 2.6)), 6);
      D.caixa(-76, -102, 152, 98, 12, p.a);
      D.caixa(-66, -92, 132, 78, 8, tomHex(p.a, 0.16), { chapado: true });
      const listra = () => { D.caixa(-76, -24, 152, 24, 6, p.tinta); for (let i = 0; i < 4; i++) D.poli([[-62 + i * 38, -23], [-44 + i * 38, -23], [-54 + i * 38, -1], [-72 + i * 38, -1]], p.c, { chapado: true }); };
      D.grupo({ y: -102 }, listra);
      D.grupo({ x: -72, y: -127, r: -0.42 * (1 - bate) }, () => D.grupo({ x: 72 }, listra));
      rosto(D, 0, -60, 1.2, t, boca, p.tinta);
    }
  };
  function tomHex(hex, k) {
    const a = k < 0 ? 0 : 255, f = Math.abs(k);
    return '#' + rgb(hex).map((v) => Math.round(mistura(v, a, f)).toString(16).padStart(2, '0')).join('');
  }
  PR.PERSONAGENS = Object.keys(PERSONAGENS);

  /* ---------- Pincéis ---------- */
  const trilha = (c, pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  const caixaDe = (pts) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; };

  const PINCEIS = {
    '3d'(c, f, i, t, p) {
      if (f.chapado) { trilha(c, f.pts); c.fillStyle = f.cor; c.fill(); return; }
      const b = caixaDe(f.pts), g = Math.max(b.w, b.h);
      c.save(); c.translate(2.5, 4); trilha(c, f.pts); c.fillStyle = tom(f.cor, -0.34); c.fill(); c.restore();
      const luz = c.createRadialGradient(b.x0 + b.w * 0.32, b.y0 + b.h * 0.22, g * 0.03, b.x0 + b.w * 0.45, b.y0 + b.h * 0.42, g * 0.85);
      luz.addColorStop(0, tom(f.cor, 0.5)); luz.addColorStop(0.32, tom(f.cor, 0.12)); luz.addColorStop(0.68, f.cor); luz.addColorStop(1, tom(f.cor, -0.34));
      trilha(c, f.pts); c.fillStyle = luz; c.fill();
      if (b.w > 40 && b.h > 34 && !f.fosco) {
        c.save(); c.clip(); c.globalAlpha *= 0.5; c.translate(b.x0 + b.w * 0.27, b.y0 + b.h * 0.17); c.rotate(-0.5); c.beginPath(); c.ellipse(0, 0, b.w * 0.11, b.h * 0.05, 0, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.restore();
      }
    },
    desenho(c, f, i, t, p) {
      const q = Math.floor(t * 6);
      c.save(); c.translate(3, 2.5); trilha(c, f.pts); c.globalAlpha *= 0.92; c.fillStyle = f.cor; c.fill(); c.restore();
      if (f.chapado) return;
      for (let v = 0; v < 2; v++) {
        trilha(c, f.pts.map(([x, y], k) => [x + (sorte(i * 31 + (k >> 1) * 7 + q * 3 + v * 91) - 0.5) * 3, y + (sorte(i * 17 + (k >> 1) * 13 + q * 5 + v * 53) - 0.5) * 3]));
        c.lineWidth = v ? 0.9 : 2.3; c.lineJoin = 'round'; c.strokeStyle = p.noite ? '#F4F1FF' : p.tinta; c.stroke();
      }
    },
    massinha(c, f, i, t, p) {
      const q = Math.floor(t * 8), n = f.pts.length;
      if (f.chapado) { trilha(c, f.pts); c.fillStyle = f.cor; c.fill(); return; }
      const pts = f.pts.map(([x, y], k) => { const a = (k / n) * TAU, d = Math.sin(a * 3 + i * 2 + sorte(q + i) * 2) * 1.5 + Math.sin(a * 5 + q) * 0.7; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });
      const b = caixaDe(pts);
      c.save(); c.translate(1.5, 5); trilha(c, pts); c.fillStyle = 'rgba(0,0,0,.24)'; c.fill(); c.restore();
      const g = c.createLinearGradient(b.x0, b.y0, b.x0 + b.w * 0.35, b.y1);
      g.addColorStop(0, tom(f.cor, 0.24)); g.addColorStop(0.45, f.cor); g.addColorStop(1, tom(f.cor, -0.24));
      trilha(c, pts); c.fillStyle = g; c.fill();
      if (b.w > 34) { // marcas de dedo
        c.save(); c.clip();
        for (let k = 0; k < 5; k++) { const x = b.x0 + sorte(i * 9 + k) * b.w, y = b.y0 + sorte(i * 5 + k * 3 + 1) * b.h; c.beginPath(); c.arc(x, y, 5 + sorte(k + i) * 6, 0.3, 2.5); c.lineWidth = 1.5; c.strokeStyle = 'rgba(0,0,0,.1)'; c.stroke(); c.beginPath(); c.arc(x, y + 1.5, 5 + sorte(k + i) * 6, 0.3, 2.5); c.strokeStyle = 'rgba(255,255,255,.2)'; c.stroke(); }
        c.restore();
      }
    },
    recorte(c, f, i, t, p) {
      if (f.chapado) { trilha(c, f.pts); c.fillStyle = f.cor; c.fill(); return; }
      c.save(); c.shadowColor = 'rgba(0,0,0,.36)'; c.shadowBlur = 9 * PR._escala; c.shadowOffsetY = 5 * PR._escala; c.shadowOffsetX = 2 * PR._escala;
      trilha(c, f.pts); c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = '#FFFDF6'; c.stroke(); c.restore();
      trilha(c, f.pts); c.fillStyle = f.cor; c.fill();
    },
    plano(c, f, i, t, p) {
      trilha(c, f.pts); if (!f.chapado) { c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = p.tinta; c.stroke(); } c.fillStyle = f.cor; c.fill();
    }
  };

  /* ---------- Cenário de fundo ---------- */
  function fundo(c, estilo, p, t, plano) {
    const g = c.createLinearGradient(0, 0, 0, A);
    if (estilo === 'desenho') {
      c.fillStyle = p.noite ? p.ceu : '#FBF6EA'; c.fillRect(-60, -200, L + 120, A + 400);
      c.strokeStyle = p.noite ? 'rgba(255,255,255,.09)' : 'rgba(40,90,160,.13)'; c.lineWidth = 1;
      for (let y = -146; y < A; y += 22) { c.beginPath(); c.moveTo(-60, y); c.lineTo(L + 60, y); c.stroke(); }
      c.fillStyle = p.ceu; c.globalAlpha = 0.55; c.beginPath(); c.arc(135, 215, 118, 0, TAU); c.fill(); c.globalAlpha = 1;
    } else {
      g.addColorStop(0, estilo === '3d' ? tom(p.ceu, p.noite ? 0.08 : 0.32) : p.ceu); g.addColorStop(1, p.ceu);
      c.fillStyle = g; c.fillRect(-60, -200, L + 120, A + 400);
    }
    if (p.noite) for (let i = 0; i < 26; i++) { c.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i)); c.fillStyle = '#fff'; c.fillRect(sorte(i) * L, sorte(i + 50) * 250, 2.4, 2.4); }
    c.globalAlpha = 1;
    const D = atelie();
    const deriva = Math.sin(t * 0.5) * 10;
    if (plano === 2) { // plano aberto: confete da paleta
      for (let i = 0; i < 9; i++) { const y = ((sorte(i + 3) * 300 + t * 46 * (0.6 + sorte(i))) % 330); D.grupo({ x: 18 + sorte(i + 8) * 234, y, r: t * 2 + i }, () => D.caixa(-6, -4, 12, 8, 2, i % 2 ? p.b : p.a)); }
    } else {
      D.oval(212 - deriva, 96, 30, 30, p.b);
      [[52, 122, 1], [190, 176, 0.7]].forEach(([x, y, e]) => { D.oval(x + deriva * 1.6, y, 30 * e, 13 * e, p.c); D.oval(x + 10 + deriva * 1.6, y - 10 * e, 17 * e, 14 * e, p.c); });
    }
    D.oval(40, 470, 190, 96, tomHex(p.chao, 0.12), { fosco: true }); D.oval(230, 486, 210, 104, p.chao, { fosco: true });
    return D.formas;
  }

  /* ---------- Legenda sincronizada ---------- */
  const FONTE = { '3d': ['"Big Shoulders"', 41], desenho: ['"Nothing You Could Do"', 27], massinha: ['"Big Shoulders"', 41], recorte: ['"Big Shoulders"', 39], pixel: ['"Pixelify Sans"', 30], texto: ['"Big Shoulders"', 112] };
  const POR_PALAVRA = 0.36;
  const palavras = (v) => (v.fala || '').trim().split(/\s+/).filter(Boolean);
  PR.duracao = (v) => Math.max(5, palavras(v).length * POR_PALAVRA + 0.8);

  function legenda(c, v, t, p) {
    const ps = palavras(v);
    if (!ps.length) return;
    const n = Math.floor(t / POR_PALAVRA);
    if (n >= ps.length + 1) return;
    const at = Math.min(n, ps.length - 1), porVez = v.estilo === 'texto' ? 1 : 3;
    const ini = Math.floor(at / porVez) * porVez, grupo = ps.slice(ini, ini + porVez);
    const [familia, base] = FONTE[v.estilo] || FONTE['3d'];
    const entra = macio((t - ini * POR_PALAVRA) / 0.16);
    c.save();
    c.textBaseline = 'middle'; c.lineJoin = 'round';
    let tam = base;
    const peso = familia.includes('Shoulders') ? '700 ' : '';
    c.font = `${peso}${tam}px ${familia}, sans-serif`;
    const larg = c.measureText(grupo.join(' ')).width, max = v.estilo === 'texto' ? 236 : 202;
    if (larg > max) { tam *= max / larg; c.font = `${peso}${tam}px ${familia}, sans-serif`; }
    const esp = c.measureText(' ').width, ls = grupo.map((w) => c.measureText(w).width);
    let x = -(ls.reduce((a, b) => a + b, 0) + esp * (grupo.length - 1)) / 2;
    c.translate(v.estilo === 'texto' ? L / 2 : 121, v.estilo === 'texto' ? 190 : 372);
    c.scale(mistura(0.82, 1, entra), mistura(0.82, 1, entra));
    if (v.estilo === 'desenho') { // etiqueta de papel: letra fina precisa de fundo limpo
      c.save(); c.rotate(-0.025); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 8; c.fillStyle = '#FFFDF6'; c.fillRect(x - 13, -tam * 0.95, -2 * x + 26, tam * 1.9); c.restore();
    }
    grupo.forEach((w, i) => {
      const ativa = ini + i === at;
      if (v.estilo === 'texto') { c.fillStyle = p.c; c.fillText(w, x, 0); } else if (v.estilo === 'desenho') {
        c.fillStyle = c.strokeStyle = ativa ? '#C2301F' : '#16211D'; c.lineWidth = 1; c.fillText(w, x, 0); c.strokeText(w, x, 0);
      } else {
        c.lineWidth = tam * 0.24; c.strokeStyle = p.tinta; c.strokeText(w, x, 0);
        c.fillStyle = ativa ? p.b : '#fff'; c.fillText(w, x, 0);
      }
      x += ls[i] + esp;
    });
    c.restore();
  }

  /* ---------- Quadro completo ---------- */
  let mini;
  /* Mantém a proporção em qualquer tela: sobra vira céu e chão, falta vira corte */
  const topo = (w, h) => (h - (A * w) / L) * 0.58;
  PR.desenharCena = (c, W, H, t, v, semLegenda) => {
    const base = PR.PALETAS[v.paleta] || PR.PALETAS[0];
    const p = v.cores ? { ...base, a: v.cores[0], b: v.cores[1] } : base;
    const estilo = v.estilo || '3d';
    const passo = estilo === 'massinha' ? 8 : estilo === 'recorte' ? 12 : estilo === 'pixel' ? 10 : 0;
    const tq = passo ? Math.floor(t * passo) / passo : t;
    const falando = t < palavras(v).length * POR_PALAVRA;
    const boca = falando ? Math.abs(Math.sin(tq * 10)) * (0.55 + 0.45 * Math.abs(Math.sin(tq * 3.3))) : 0;

    // Três planos que se alternam, como cortes de um Reel
    const TEMPO = 2.7, plano = Math.floor(t / TEMPO) % 3, k = (t % TEMPO) / TEMPO;
    const zoom = [1.02, 1.42, 0.86][plano] + k * 0.07;
    const quique = Math.sin(tq * 5.2) * 0.022;
    const chega = t < 0.5 ? macio(t / 0.5) : 1;

    const pintar = (cx, w, h, pincel) => {
      const e = w / L;
      PR._escala = e;
      cx.setTransform(e, 0, 0, e, 0, topo(w, h));
      if (estilo === 'texto') { cx.fillStyle = [p.a, tomHex(p.a, -0.2), p.tinta][plano]; cx.fillRect(0, -200, L, A + 400); } else {
        fundo(cx, estilo, p, tq, plano).forEach((f, i) => { cx.save(); PINCEIS[pincel](cx, f, i, tq, p); cx.restore(); });
      }
      const D = atelie();
      const menor = estilo === 'texto' ? 0.62 : 1;
      cx.save(); cx.globalAlpha = 0.2; cx.fillStyle = p.tinta; cx.beginPath(); cx.ellipse(135, 334, 80 * zoom * menor, 11 * zoom, 0, 0, TAU); if (estilo !== 'texto') cx.fill(); cx.restore();
      D.grupo({ x: L / 2, y: (estilo === 'texto' ? 408 : plano === 1 ? 356 : 332) + (1 - chega) * 160, sx: zoom * menor * (1 - quique), sy: zoom * menor * (1 + quique), r: Math.sin(tq * 1.6) * 0.03 }, () => (PERSONAGENS[v.assunto] || PERSONAGENS.claquete)(D, tq, p, boca));
      D.formas.forEach((f, i) => { cx.save(); if (f.alfa != null) cx.globalAlpha = Math.max(0, f.alfa); PINCEIS[pincel](cx, f, i + 40, tq, p); cx.restore(); });
    };

    if (estilo === 'pixel') {
      mini = mini || document.createElement('canvas');
      mini.width = 90; mini.height = Math.round((90 * H) / W);
      const m = mini.getContext('2d');
      pintar(m, 90, mini.height, 'plano');
      c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(mini, 0, 0, W, H); c.imageSmoothingEnabled = true;
    } else pintar(c, W, H, estilo === 'texto' ? 'plano' : estilo);

    c.setTransform(W / L, 0, 0, W / L, 0, topo(W, H));
    if (!semLegenda || estilo === 'texto') legenda(c, v, t, p);
    c.setTransform(1, 0, 0, 1, 0, 0);
  };

  /* Palavras do prompt que mudam a cena ao vivo */
  const PISTAS = [
    [/p[ãa]o|p[ãa]es|padaria|massa|bolo|forno|torrada/i, 'pao'], [/caf[ée]|x[íi]cara|ch[áa]\b|bebida|caneca/i, 'cafe'],
    [/foguete|espa[çc]o|r[áa]pid|lan[çc]a|nave/i, 'foguete'], [/gat[oa]|pet|bicho|animal|cachorr/i, 'gato'],
    [/planta|folha|jardim|natur|flor|horta/i, 'planta'], [/peso|academia|treino|for[çc]a|muscul|m[úu]sculo/i, 'peso'],
    [/dinheiro|cofr|porquinho|moeda|venda|pre[çc]o|econom/i, 'cofre'], [/claquete|filme|cinema|v[íi]deo|c[âa]mera/i, 'claquete']
  ];
  const CLIMAS = [[/noite|escuro|lua|estrela/i, 4], [/azul|c[ée]u|mar\b|praia/i, 1], [/verde|menta/i, 0], [/roxo|lil[áa]s|violeta/i, 3], [/laranja|p[êe]ssego|p[ôo]r do sol/i, 2], [/amarel|sol\b|ver[ãa]o/i, 5]];
  PR.lerPrompt = (texto, padrao = {}) => ({
    assunto: (PISTAS.find(([r]) => r.test(texto)) || [])[1] || padrao.assunto || 'claquete',
    paleta: (CLIMAS.find(([r]) => r.test(texto)) || [0, padrao.paleta ?? 0])[1]
  });

  /* ---------- Reprodutores: um único laço para todos os canvases ---------- */
  const vivos = new Set();
  let ligado = false, ultimo = 0;
  const olheiro = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { const r = e.target._rep; if (r) { r.visivel = e.isIntersecting; if (r.visivel) { r.pintar(); acordar(); } } })) : null;

  function laco(agora) {
    const dt = Math.min(0.1, (agora - ultimo) / 1000);
    if (dt < 0.03) { requestAnimationFrame(laco); return; }
    ultimo = agora;
    let algum = false;
    vivos.forEach((r) => {
      if (!r.canvas.isConnected) { r.fim(); return; }
      if (!r.tocando || !r.visivel) return;
      algum = true;
      r.t += dt;
      if (r.t >= r.dur) r.t = 0;
      r.pintar();
      r.aoAndar && r.aoAndar(r.t / r.dur);
    });
    if (algum && !document.hidden) requestAnimationFrame(laco); else ligado = false;
  }
  function acordar() { if (!ligado) { ligado = true; ultimo = performance.now(); requestAnimationFrame(laco); } }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) acordar(); });

  PR.reprodutor = (canvas, video, { tocar = false, semLegenda = false, pose = 1.1 } = {}) => {
    const c = canvas.getContext('2d');
    const r = {
      canvas, video, t: pose, dur: PR.duracao(video), tocando: false, visivel: true,
      medir() {
        const d = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
        if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
      },
      pintar() { r.medir(); if (canvas.width > 1) PR.desenharCena(c, canvas.width, canvas.height, r.t, r.video, semLegenda); },
      trocar(v, manter) { r.video = v; r.dur = PR.duracao(v); if (!manter || r.t >= r.dur) r.t = r.tocando ? 0 : pose; r.pintar(); },
      tocar() { r.tocando = true; acordar(); },
      pausar() { r.tocando = false; },
      ir(k) { r.t = k * r.dur * 0.999; r.pintar(); r.aoAndar && r.aoAndar(k); },
      fim() { vivos.delete(r); olheiro && olheiro.unobserve(canvas); }
    };
    canvas._rep = r;
    vivos.add(r);
    olheiro && olheiro.observe(canvas);
    requestAnimationFrame(r.pintar);
    if (tocar && PR.mexe()) r.tocar();
    return r;
  };
  /* Fontes chegam depois do primeiro quadro: repinta quem está parado */
  document.fonts && document.fonts.ready.then(() => vivos.forEach((r) => r.pintar()));

  /* Miniatura: parada, ganha vida quando o mouse ou o foco chega no cartão */
  PR.miniaturas = (raiz, achar) => PR.$$('canvas[data-mini]', raiz).forEach((cv) => {
    const v = achar(cv.dataset.mini);
    if (!v) return;
    const r = PR.reprodutor(cv, v, { semLegenda: cv.dataset.legenda == null, pose: 0.9 });
    const alvo = cv.closest('[data-anima]') || cv;
    const vai = () => PR.mexe() && r.tocar();
    const para = () => { r.pausar(); r.t = 0.9; r.pintar(); };
    alvo.addEventListener('pointerenter', vai); alvo.addEventListener('pointerleave', para);
    alvo.addEventListener('focusin', vai); alvo.addEventListener('focusout', para);
  });
})();
