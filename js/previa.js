/* Prévia da ideia: animação feita em código, na hora, com o texto e as cores que a pessoa escolheu.
   Cada estilo é um fundo e um jeito de o texto entrar (css/edicao.css, .pv-*). */
(function () {
  'use strict';
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  /* Se a cor escolhida some no fundo do estilo, usa a tinta que dá para ler */
  const legivel = (cor, fundo, tinta) => (razao(cor, fundo) >= 3 ? cor : tinta);
  const FUNDO = { claro: ['#FFFFFF', '#111113'], '3d': ['#17171C', '#FFFFFF'], neon: ['#050507', '#FFFFFF'], quadrinho: ['#F3EAD7', '#111113'], camera: ['#0D1A33', '#FFFFFF'] };

  /* Pedaços curtos: três palavras por vez é o que dá para ler num Reel */
  const pedacos = (t) => { const w = t.trim().split(/\s+/).filter(Boolean).slice(0, 60), f = []; let a = []; w.forEach((x) => { a.push(x); if (a.length === 3 || /[.?!,]$/.test(x) || a.join(' ').length > 15) { f.push(a); a = []; } }); if (a.length) f.push(a); return f; };

  PR.previaCodigo = () => {
    const el = PR.el('<div class="pv" data-estilo="claro"><i class="pv-f"><u></u><u></u><u></u><u></u><u></u><u></u></i><i class="pv-f"></i><i class="pv-f"></i><p class="pv-t"></p><span class="pv-b"><i></i></span></div>');
    const t = PR.$('.pv-t', el), b = PR.$('.pv-b i', el);
    let f = [['Conte', 'sua', 'ideia']], n = 0, rel;
    const mostrar = () => {
      const p = f[n % f.length], forte = p.reduce((m, x, i) => (x.length >= p[m].length ? i : m), 0);
      t.replaceChildren(...p.map((x, i) => { const s = document.createElement(i === forte ? 'b' : 'span'); s.textContent = x; s.style.setProperty('--i', i); return s; }));
      b.style.transform = `scaleX(${((n % f.length) + 1) / f.length})`;
    };
    const anda = () => { clearTimeout(rel); if (!PR.mexe()) return; rel = setTimeout(() => { if (!el.isConnected) return; n++; mostrar(); anda(); }, 1250); };
    return {
      el,
      definir({ texto, estilo, cores: [c1, c2] }) {
        const [fundo, tinta] = estilo === 'vetor' ? [c1, lum(c1) > 0.3 ? '#111113' : '#FFFFFF'] : FUNDO[estilo] || FUNDO.claro;
        el.dataset.estilo = estilo;
        const cor = estilo === 'vetor' ? c2 : c1;
        Object.entries({ '--fundo-p': fundo, '--tinta-p': tinta, '--cor': c1, '--cor2': c2, '--forte': legivel(cor, fundo, tinta), '--sobre': lum(c1) > 0.2 ? '#111113' : '#FFFFFF' }).forEach(([k, v]) => el.style.setProperty(k, v));
        f = pedacos(texto || 'Conte sua ideia e veja ela ganhar vida aqui.'); n = Math.min(n, f.length - 1); mostrar(); anda();
      },
      parar: () => clearTimeout(rel)
    };
  };
})();
