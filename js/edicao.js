/* A edição acontecendo: prévia de um lado, linha do tempo do outro, um passo por vez.
   Tudo que aparece por cima do vídeo é função do tempo, então dá para arrastar a agulha para qualquer ponto. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone, limitar } = PR;
  const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const total = (s) => relogio(Math.round(s));
  const seg = (n) => n.toFixed(1).replace('.', ',') + ' s';
  const suave = (x) => { x = limitar(x, 0, 1); return 1 - (1 - x) ** 3; };
  const mola = (x) => { x = limitar(x, 0, 1); return x === 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(9 * x); };

  /* ---------- Desenhos que entram em cima da pessoa ---------- */
  const TRACO = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  const CENAS = {
    soma: {
      html: `<div class="cn cn-soma">${[['M8 40c8 0 12-4 16-12l9 7c5 4 12 5 17 6 5 1 7 4 7 8v3H8z M8 47h49', 'tênis'], ['M20 10h24l5 44H37l-5-28-5 28H15z M20 17h24', 'linho'], ['M23 11 11 18l5 11 5-2v27h22V27l5 2 5-11-12-7c-3 5-15 5-18 0z M32 15v11', 'blusa']].map(([d, n], i) => `${i ? '<b>+</b>' : ''}<div><svg viewBox="0 0 64 64" ${TRACO}><path d="${d}"/></svg><span>${n}</span></div>`).join('')}</div>`,
      quadro(r, t) { $$('.cn > *', r).forEach((e, i) => { const k = mola((t - [0, 0.55, 0.65, 1.2, 1.35][i]) / 0.6); e.style.transform = `scale(${Math.max(0, k)})`; }); }
    },
    relogio: {
      html: `<div class="cn"><svg class="cn-g" viewBox="0 0 200 200"><path d="M72 58 78 6h44l6 52M72 142l6 52h44l6-52" fill="#2A2A2E" stroke="#55555C" stroke-width="3"/><circle cx="100" cy="100" r="54" fill="#17325C" stroke="#D9DAE0" stroke-width="7"/><g stroke="#fff" stroke-width="3" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path d="M100 54v7" transform="rotate(${i * 30} 100 100)"/>`).join('')}</g><circle class="an" cx="100" cy="100" r="66" fill="none" stroke="#FF6A1A" stroke-width="4" pathLength="1" stroke-dasharray="1" transform="rotate(-90 100 100)"/><path class="h" d="M100 100V74" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path class="m" d="M100 100V62" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="100" r="5" fill="#FF6A1A"/></svg></div>`,
      quadro(r, t) {
        $('svg', r).style.transform = `scale(${0.5 + 0.5 * mola(t / 0.7)}) rotate(${(1 - suave(t / 0.7)) * -24}deg)`;
        const k = suave(t / 2.2); $('.h', r).setAttribute('transform', `rotate(${k * 305} 100 100)`); $('.m', r).setAttribute('transform', `rotate(${k * 780 + t * 4} 100 100)`);
        $('.an', r).setAttribute('stroke-dashoffset', 1 - suave((t - 0.5) / 1.4));
      }
    },
    sol: {
      html: `<div class="cn"><svg class="cn-g" viewBox="0 0 200 200"><g class="ra" stroke="#FF6A1A" stroke-width="8" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path d="M100 26V12" transform="rotate(${i * 30} 100 100)"/>`).join('')}</g><circle cx="100" cy="100" r="58" fill="#FF6A1A"/><text x="100" y="92" text-anchor="middle" font-size="24" font-weight="600" fill="#160700">FPS</text><text class="n" x="100" y="136" text-anchor="middle" font-size="52" font-weight="600" fill="#160700">50</text></svg></div>`,
      quadro(r, t) {
        $('svg', r).style.transform = `scale(${0.4 + 0.6 * mola(t / 0.7)})`;
        $('.ra', r).setAttribute('transform', `rotate(${t * 22} 100 100)`);
        $('.n', r).textContent = Math.round(50 * suave(t / 1.1));
      }
    },
    perfume: {
      html: `<div class="cn"><svg class="cn-g" viewBox="0 0 200 200"><g class="gt" fill="#FF6A1A">${Array.from({ length: 18 }, () => '<circle r="3"/>').join('')}</g><rect x="72" y="84" width="72" height="92" rx="13" fill="#1E1E22" stroke="#F5F5F7" stroke-width="5"/><path d="M75 118h66v46a9 9 0 0 1-9 9H84a9 9 0 0 1-9-9z" fill="#FF6A1A" opacity=".9"/><rect class="tp" x="92" y="52" width="32" height="29" rx="6" fill="#F5F5F7"/></svg></div>`,
      quadro(r, t) {
        $('svg', r).style.transform = `scale(${0.5 + 0.5 * mola(t / 0.6)})`;
        const p = Math.max(0, Math.sin(limitar((t - 0.5) / 0.35, 0, 1) * Math.PI)); $('.tp', r).setAttribute('y', 52 + p * 9);
        $$('.gt circle', r).forEach((c, i) => { const a = 0.55 + (i % 6) * 0.05, k = limitar((t - a) / 1.1, 0, 1), v = ((i * 37) % 17) / 17 - 0.5; c.setAttribute('cx', 90 - 78 * suave(k) * (0.55 + ((i * 13) % 9) / 18)); c.setAttribute('cy', 62 + v * 76 * k); c.setAttribute('opacity', k <= 0 || k >= 1 ? 0 : 1 - k * k); });
      }
    }
  };

  /* Uma fatia da onda de som, desenhada como barras */
  const onda = (s, a, b) => {
    const n0 = Math.floor(a * s.length), n1 = Math.max(n0 + 1, Math.ceil(b * s.length)); let d = '';
    for (let i = n0; i < n1; i++) { const h = Math.max(4, ((s.charCodeAt(i) - 65) / 25) * 92); d += `M${i - n0 + 0.5} ${50 - h / 2}v${h}`; }
    return `<svg viewBox="0 0 ${n1 - n0} 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width=".56"/></svg>`;
  };

  /* Cada projeto é copiado: cortar ou devolver um trecho não mexe no original */
  PR.projeto = (formato, estilo) => {
    const P = JSON.parse(JSON.stringify(PR.PROJETOS[formato]));
    const e = formato === 'animacao' && PR.ESTILOS.find((x) => x[0] === estilo), v = e && PR.VARIANTES[e[3]];
    return v ? Object.assign(P, JSON.parse(JSON.stringify(v)), { clipe: e[3] }) : P;
  };

  PR.edicao = (P, { musica = 'calma', avisoVoz = '', aoFim, fim: botoesFim } = {}) => {
    const fim = P.passos.length - 1, cortes = P.cortes || [], N = `ed${Date.now() % 1e6}`;
    let passo = 0, bruto = false, auto = PR.mexe(), quer = auto, sel = null, vivo = true, relAuto, vistoUmaVez = false;

    /* A trilha mostra frases inteiras; na tela elas entram em pedaços curtos */
    const grupos = [];
    (P.legendas || []).forEach((l, i, a) => { const u = grupos.at(-1); if (u && !u.fechado && l.i - u.f < 0.6) { u.f = l.f; u.itens.push(l); } else grupos.push({ i: l.i, f: l.f, itens: [l] }); if (/[.?!]$/.test(l.ps.at(-1).w)) grupos.at(-1).fechado = true; });
    const texto = (g) => g.itens.flatMap((l) => l.ps.map((p) => p.w)).join(' ');

    const raiz = el(`<section class="ed" data-efeito="${P.efeito}" aria-label="Edição do vídeo">
      <div class="ed-previa"><button type="button" class="ed-tela" aria-label="Tocar ou pausar">
        <video muted loop playsinline preload="auto" tabindex="-1" poster="${PR.capa(P.clipe)}"></video>
        ${P.efeito === 'cortes' ? '<span class="ed-cima"></span>' : ''}${P.efeito === 'desenho' ? '<span class="ed-rot"><em></em><span></span></span>' : ''}${P.efeito === 'noticia' ? '<span class="ed-masc"><span>Sua gravação entra aqui</span></span><span class="ed-foco"></span>' : ''}
        <span class="ed-leg"></span><span class="ed-pausa">${icone('play')}</span></button></div>
      <div class="ed-dir">
        <div class="ed-topo"><p class="ed-n nums"></p><div class="ed-passos" role="group" aria-label="Passos da edição">${P.passos.map(([t], i) => `<button type="button" data-p="${i}" aria-label="Passo ${i + 1}: ${esc(t)}"><i></i></button>`).join('')}</div></div>
        <h2 class="ed-t"></h2><p class="ed-tempos nums"></p>
        <div class="ed-rola"><div class="ed-linha">
          <div class="ed-regua"><div class="ed-lane"><span class="ed-marcas nums" aria-hidden="true"></span><input type="range" min="0" max="1000" value="0" aria-label="Posição no vídeo"><b class="ed-tag" hidden></b></div></div>
          ${P.trilhas.map(([nome, ic, tipo, p, extra], k) => `<div class="ed-faixa ed-${tipo}" data-desde="${p - 1}"><span class="ed-nome">${icone(ic)}<em>${nome}</em></span><div class="ed-lane" data-k="${k}">${faixa(tipo, extra)}</div></div>`).join('')}
          <div class="ed-sobre"><div class="ed-lane"><i class="ed-varre"></i><i class="ed-agulha"></i></div></div>
        </div></div>
        <div class="ed-info"></div>
        <div class="ed-ctrl"><button type="button" class="bt bt-mini ed-play" aria-label="Tocar"></button>${PR.segmentos('versao', [['bruto', 'Bruto'], ['pronto', 'Pronto']], 'pronto', 'Versão mostrada')}<button type="button" class="bt bt-mini ed-som" aria-pressed="false">${icone('mudo')}Som</button><button type="button" class="bt bt-mini bt-nu ed-denovo">${icone('girar')}Ver de novo</button></div>
        <div class="ed-nav"></div>
      </div></section>`);
    const v = $('video', raiz), linha = $('.ed-linha', raiz), rola = $('.ed-rola', raiz), regua = $('.ed-regua input', raiz), agulha = $('.ed-agulha', raiz), leg = $('.ed-leg', raiz), info = $('.ed-info', raiz), tag = $('.ed-tag', raiz), rot = $('.ed-rot', raiz), cima = $('.ed-cima', raiz);
    const trilha = P.efeito === 'cor' ? new Audio() : null;

    function faixa(tipo, extra) {
      const pedacos = () => { const b = [0, ...cortes.flatMap((c) => [c.i, c.f]), P.dur]; return b.slice(1).map((f, i) => ({ i: b[i], f, c: cortes.findIndex((c) => c.i === b[i]) })).filter((x) => x.f - x.i > 0.01); };
      if (tipo === 'filme') return pedacos().map((x) => { const d = x.f - x.i, e = `style="background-image:url('${PR.capa(P.clipe + '-tira')}');background-size:${(P.dur / d) * 100}% 100%;background-position:${d < P.dur ? (x.i / (P.dur - d)) * 100 : 0}% 0"`; return x.c >= 0 ? `<button type="button" class="ed-x corte" data-i="${x.i}" data-f="${x.f}" data-c="${x.c}" ${e} aria-label="${cortes[x.c].n} de ${seg(d)}"></button>` : `<span class="ed-x" data-i="${x.i}" data-f="${x.f}" ${e}></span>`; }).join('');
      if (tipo === 'onda') { const o = PR.ONDAS[extra === 'musica-calma' ? 'musica-' + musica : extra === 'fone' ? P.clipe : extra]; return pedacos().map((x) => `<span class="ed-x ${x.c >= 0 ? 'corte' : ''}" data-i="${x.i}" data-f="${x.f}" ${x.c >= 0 ? `data-c="${x.c}"` : ''}>${onda(o, x.i / P.dur, x.f / P.dur)}</span>`).join(''); }
      if (tipo === 'legenda') return grupos.map((g, k) => `<button type="button" class="ed-x bloco" data-i="${g.i}" data-f="${g.f}" data-g="${k}"><span>${esc(texto(g))}</span></button>`).join('');
      if (tipo === 'batidas') return P.batidas.filter((b) => b < P.dur).map((b) => `<i class="ed-x bat" data-i="${b}"></i>`).join('');
      return (P[tipo] || []).map((x) => `<span class="ed-x bloco" data-i="${x.i}" data-f="${x.f}"><span>${esc(x.n)}</span></span>`).join('');
    }

    /* ---------- Tempo: com os cortes aplicados, o vídeo encurta e tudo anda para a esquerda ---------- */
    const nivel = () => (bruto ? 0 : passo);
    const junto = () => P.efeito === 'cortes' && nivel() >= 2;
    const ativos = () => (junto() ? cortes.filter((c) => !c.fica) : []);
    const tirado = () => cortes.filter((c) => !c.fica).reduce((a, c) => a + c.f - c.i, 0);
    const duracao = () => P.dur - (junto() ? tirado() : 0);
    const pos = (t) => (t - ativos().reduce((a, c) => a + limitar(t - c.i, 0, c.f - c.i), 0)) / duracao();
    const inverso = (k) => { let t = k * duracao(); for (const c of ativos()) if (t >= c.i) t += c.f - c.i; return limitar(t, 0, P.dur - 0.05); };

    function arrumar() {
      $$('.ed-x', linha).forEach((e) => {
        const a = pos(+e.dataset.i); e.style.left = a * 100 + '%';
        if (e.dataset.f) { const w = pos(+e.dataset.f) - a; e.style.width = `max(0px, calc(${w * 100}% - 2px))`; e.toggleAttribute('inert', w < 0.0005); }
        if (e.dataset.c) e.classList.toggle('fica', !!cortes[e.dataset.c].fica);
      });
      const d = duracao(), passoR = d > 16 ? 5 : 2;
      $('.ed-marcas', raiz).innerHTML = Array.from({ length: Math.floor((d - d * 0.12) / passoR) + 1 }, (_, i) => `<span style="left:${((i * passoR) / d) * 100}%">${relogio(i * passoR)}</span>`).join('') + `<span class="ult">${total(d)}</span>`;
    }

    /* ---------- O que aparece no quadro, no instante t ---------- */
    let cenaAtual = null, frase = null;
    function quadro(t) {
      const n = nivel();
      const k = pos(t) * 100; agulha.style.left = k + '%'; regua.value = k * 10; regua.setAttribute('aria-valuetext', `${relogio(t)} de ${total(P.dur)}`);
      $('.ed-play', raiz).innerHTML = `${icone(quer ? 'pause' : 'play')}<span class="nums">${relogio(pos(t) * duracao())} / ${total(duracao())}</span>`;
      const c = cortes.findIndex((x) => t >= x.i && t < x.f), mostra = sel && sel.c != null ? sel.c : c >= 0 && !junto() ? c : passo === 1 && !bruto && cortes.length ? cortes.indexOf([...cortes].sort((a, b) => b.f - b.i - a.f + a.i)[0]) : -1;
      tag.hidden = !(mostra >= 0 && passo >= 1 && !(junto() && !cortes[mostra].fica));
      if (!tag.hidden) { const x = cortes[mostra]; tag.textContent = `${x.n} de ${seg(x.f - x.i)}`; tag.style.left = limitar(pos((x.i + x.f) / 2) * 100, 12, 88) + '%'; }

      const l = (P.legendas || []).find((x) => t >= x.i - 0.03 && t < x.f + 0.05);
      const mostraLeg = l && (P.efeito === 'cortes' ? n >= 3 : l.nova && n === fim);
      if (l !== frase || !mostraLeg) { frase = mostraLeg ? l : null; leg.innerHTML = mostraLeg ? `<span>${l.ps.map((p) => `<b>${esc(p.w)}</b>`).join(' ')}</span>` : ''; }
      if (mostraLeg) $$('b', leg).forEach((b, i) => b.classList.toggle('on', t >= l.ps[i].t - 0.03 && (i === l.ps.length - 1 || t < l.ps[i + 1].t - 0.03)));

      if (cima) {
        const x = n >= 4 && P.cenas.find((s) => t >= s.i && t < s.f), a = x ? Math.min(suave((t - x.i) / 0.24), suave((x.f - t) / 0.16)) : 0;
        v.style.top = a * 50 + '%'; v.style.height = 100 - a * 50 + '%'; cima.style.transform = `translateY(${(a - 1) * 100}%)`; leg.style.top = 74 - a * 24 + '%';
        if (x !== cenaAtual) { cenaAtual = x; if (x) cima.innerHTML = CENAS[x.d].html; }
        if (x) CENAS[x.d].quadro(cima, t - x.i);
      }
      if (rot && n < 3) {
        const s = P.cenas ? P.cenas.findIndex((x) => t >= x.i && t < x.f) : -1, voz = P.vozA && (P.vozA.some((x) => t >= x.i && t < x.f) ? 'Pessoa' : 'Assistente');
        $('em', rot).textContent = n === 0 ? 'Sua fala' : voz || (s >= 0 ? `Cena ${s + 1}` : '');
        const g = grupos.find((x) => t < x.f + 0.1) || grupos.at(-1), chave = grupos.indexOf(g) + texto(g);
        if (rot.dataset.g !== chave) { rot.dataset.g = chave; $('span', rot).innerHTML = g.itens.flatMap((x) => x.ps).map((p) => `<b data-t="${p.t}">${esc(p.w)}</b>`).join(' '); }
        $$('b', rot).forEach((b) => b.classList.toggle('on', t >= +b.dataset.t - 0.03));
      }
      $$('.ed-cenas .ed-x, .ed-legenda .ed-x, .ed-vozA .ed-x, .ed-vozB .ed-x', linha).forEach((e) => e.classList.toggle('agora', t >= +e.dataset.i && t < +e.dataset.f));
    }

    /* ---------- Tocar ---------- */
    let t0 = 0;
    const levar = (t) => { t0 = t; v.currentTime = t; if (trilha) trilha.currentTime = t; quadro(t); };
    const tocar = (sim) => {
      quer = sim; raiz.classList.toggle('parado', !sim); $('.ed-play', raiz).setAttribute('aria-label', sim ? 'Pausar' : 'Tocar');
      sim ? v.play().catch(() => {}) : v.pause();
      if (trilha) sim && raiz.classList.contains('com-som') ? (trilha.currentTime = v.currentTime, trilha.play().catch(() => {})) : trilha.pause();
      quadro(v.readyState ? v.currentTime : t0);
    };
    (function anda() {
      if (!vivo) return;
      requestAnimationFrame(anda);
      if (!quer || v.seeking || v.readyState < 2) return;
      const t = v.currentTime, c = ativos().find((x) => t >= x.i - 0.02 && t < x.f - 0.03);
      if (c) { v.currentTime = c.f; return; }
      if (trilha && !trilha.paused && Math.abs(trilha.currentTime - t) > 0.25) trilha.currentTime = t;
      quadro(t);
      if (rola.scrollWidth > rola.clientWidth + 4 && !raiz.matches(':has(.ed-rola:hover)')) rola.scrollLeft += (agulha.offsetLeft + 90 - rola.clientWidth / 2 - rola.scrollLeft) * 0.08;
    })();
    v.addEventListener('seeked', () => quadro(v.currentTime));
    PR.midia(P.clipe).then((s) => { if (!vivo) return; v.src = s; if (quer) v.play().catch(() => {}); });
    if (trilha) PR.midia('musica-' + musica, 'm4a').then((s) => { trilha.src = s; trilha.loop = true; });

    /* ---------- Passos ---------- */
    function pintarInfo() {
      if (sel && sel.c != null) { const c = cortes[sel.c]; info.innerHTML = `<p><strong>${c.n} de ${seg(c.f - c.i)}</strong> ${c.fica ? 'Fica no vídeo.' : 'Sai do vídeo.'}</p><button type="button" class="bt bt-mini" data-troca>${c.fica ? icone('tesoura') + 'Cortar' : icone('adicionar') + 'Deixar no vídeo'}</button>`; return; }
      if (sel && sel.g != null) { info.innerHTML = `<form><label class="so-leitor" for="${N}">Corrigir a frase</label><input class="entrada" id="${N}" value="${esc(texto(grupos[sel.g]))}" autocomplete="off"><button class="bt bt-mini">Salvar</button></form>`; return; }
      const voz = avisoVoz && P.trilhas.some((x) => x[0] === 'Narração' || x[0] === 'Conversa') && passo === 2;
      info.innerHTML = `<p>${voz ? avisoVoz : esc(P.passos[passo][1])}</p>`;
    }
    function pintarNav() {
      const ult = passo === fim;
      $('.ed-nav', raiz).innerHTML = `${passo ? `<button type="button" class="bt bt-nu" data-ir="${passo - 1}">${icone('voltar')}Voltar</button>` : ''}${ult ? botoesFim || `<button type="button" class="bt bt-vai" data-fim="aprovar">${icone('check')}Mandar para aprovação</button><button type="button" class="bt" data-fim="celular">${icone('celular')}Ver no celular</button>` : `<button type="button" class="bt" data-ir="${passo + 1}">Próximo passo${icone('seta')}</button>`}`;
    }
    /* Segura o último quadro e só então devolve o controle ao CSS */
    const animar = (e, k, o) => { const a = e.animate(k, { ...o, fill: 'both' }); a.onfinish = () => a.cancel(); };
    function ir(n, { foco } = {}) {
      const antes = passo, mexe = PR.mexe() && raiz.isConnected, subiu = n > antes || (n === 0 && auto);
      passo = n; bruto = false; sel = null;
      raiz.dataset.passo = n; raiz.dataset.nivel = n;
      $('[data-seg=versao] input[value=pronto]', raiz).checked = true;
      $('.ed-n', raiz).textContent = `Passo ${n + 1} de ${fim + 1}`;
      $$('.ed-passos button', raiz).forEach((b, i) => { b.classList.toggle('foi', i <= n); i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
      const h = $('.ed-t', raiz); h.textContent = P.passos[n][0]; h.setAttribute('aria-live', auto ? 'off' : 'polite');
      $('.ed-tempos', raiz).innerHTML = P.efeito === 'cortes' ? (n >= 1 ? `bruto ${total(P.dur)} <span aria-label="para">→</span> <b>pronto ${total(P.dur - tirado())}</b>` : `bruto ${total(P.dur)}`) : P.efeito === 'cor' ? '8 cenas, <b>' + total(P.dur) + '</b> de vídeo' : `<b>${total(P.dur)}</b> de vídeo`;
      $$('.ed-faixa', linha).forEach((f) => { const on = +f.dataset.desde <= n; if (on && !f.classList.contains('on') && mexe) animar($('.ed-lane', f), [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 850, easing: 'cubic-bezier(.3,.6,.3,1)' }); f.classList.toggle('on', on); $('.ed-lane', f).toggleAttribute('inert', !on); });
      arrumar(); pintarInfo(); pintarNav();
      if (subiu && mexe) {
        animar(h, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' });
        animar($('.ed-varre', raiz), [{ left: 0, opacity: 1 }, { left: '100%', opacity: 1, offset: 0.96 }, { left: '100%', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.4,.2,.4,1)' });
        if (rot && n === 3) animar(rot, [{ clipPath: 'inset(0 0 0 0)', visibility: 'visible' }, { clipPath: 'inset(0 0 100% 0)', visibility: 'visible' }], { duration: 900, easing: 'cubic-bezier(.5,.1,.2,1)' });
        if ((P.efeito === 'cortes' && n !== 1) || (rot && n === 3)) levar(0);
      }
      quadro(v.readyState ? v.currentTime : t0);
      if (foco) { const b = $(`.ed-nav [data-ir="${n + 1}"], .ed-nav [data-fim]`, raiz); b && b.focus({ preventScroll: true }); }
    }
    const pararAuto = () => { auto = false; clearTimeout(relAuto); };
    const seguir = () => { clearTimeout(relAuto); if (auto && passo < fim) relAuto = setTimeout(() => { if (!vivo || !auto) return; ir(passo + 1); seguir(); }, passo === 1 && P.efeito === 'cortes' ? 3600 : 2700); };
    const comecar = () => { auto = PR.mexe(); sel = null; $$('.ed-faixa', linha).forEach((f) => f.classList.remove('on')); ir(0); levar(0); tocar(auto); seguir(); };

    /* ---------- Cliques, teclado e agulha ---------- */
    raiz.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if (b.matches('.ed-tela, .ed-play')) return tocar(!quer);
      if (b.matches('.ed-denovo')) return comecar();
      if (b.matches('.ed-som')) { const s = raiz.classList.toggle('com-som'); b.setAttribute('aria-pressed', s); b.innerHTML = icone(s ? 'som' : 'mudo') + 'Som'; if (!trilha) v.muted = !s; tocar(s ? true : quer); return; }
      pararAuto();
      if (d.p) return ir(+d.p);
      if (d.ir) return ir(+d.ir, { foco: true });
      if (d.fim) return aoFim && aoFim(d.fim, b);
      if (d.c) { sel = { c: +d.c }; pintarInfo(); levar(cortes[d.c].i + 0.05); return; }
      if (d.g) { sel = { g: +d.g }; pintarInfo(); tocar(false); levar(grupos[d.g].i + 0.1); $('input', info).select(); return; }
      if ('troca' in d) { const c = cortes[sel.c]; c.fica = !c.fica; arrumar(); pintarInfo(); $('.ed-tempos b', raiz).textContent = `pronto ${total(P.dur - tirado())}`; quadro(v.currentTime); $('[data-troca]', info).focus(); }
    });
    info.addEventListener('submit', (e) => {
      e.preventDefault();
      const g = grupos[sel.g], ws = $('input', info).value.trim().split(/\s+/).filter(Boolean);
      if (!ws.length) { $('input', info).focus(); return; }
      if (ws.join(' ') !== texto(g)) {
        const passoW = (g.f - g.i) / ws.length, novos = [];
        for (let i = 0; i < ws.length; i += 3) { const ps = ws.slice(i, i + 3).map((w, j) => ({ t: g.i + (i + j) * passoW, w })); novos.push({ i: ps[0].t, f: Math.min(g.f, g.i + (i + 3) * passoW) - 0.02, ps, nova: true }); }
        P.legendas.splice(P.legendas.indexOf(g.itens[0]), g.itens.length, ...novos); g.itens = novos;
        $(`[data-g="${sel.g}"] span`, linha).textContent = ws.join(' ');
        PR.avisar('Legenda corrigida.');
      }
      const b = $(`[data-g="${sel.g}"]`, linha); sel = null; frase = null; pintarInfo(); if (passo < fim) ir(fim); levar(g.i + 0.05); b.focus({ preventScroll: true });
    });
    $$('[data-seg=versao] input', raiz).forEach((i) => i.addEventListener('change', () => {
      pararAuto();
      if (i.value === 'pronto') { ir(fim); return; }
      bruto = true; raiz.dataset.nivel = 0; arrumar(); quadro(v.currentTime);
    }));
    regua.addEventListener('input', () => { pararAuto(); levar(inverso(regua.value / 1000)); });
    linha.addEventListener('pointerdown', (e) => {
      const lane = e.target.closest('.ed-faixa .ed-lane'); if (!lane || e.target.closest('button') || e.pointerType === 'touch') return;
      pararAuto(); const tocava = quer; v.pause();
      const vai = (x) => { const r = lane.getBoundingClientRect(); levar(inverso(limitar((x.clientX - r.left) / r.width, 0, 1))); };
      const solta = () => { removeEventListener('pointermove', vai); removeEventListener('pointerup', solta); tocar(tocava); };
      vai(e); addEventListener('pointermove', vai); addEventListener('pointerup', solta); e.preventDefault();
    });

    /* Começa sozinha quando aparece na tela */
    ir(0); tocar(false);
    const vigia = new IntersectionObserver(([e]) => { if (e.isIntersecting && !vistoUmaVez) { vistoUmaVez = true; if (auto) comecar(); } }, { threshold: 0.25 });
    vigia.observe(raiz);
    return { el: raiz, P, ir: (n) => { pararAuto(); ir(n); }, quadro, video: v, parar: () => { vivo = false; pararAuto(); vigia.disconnect(); v.pause(); trilha && trilha.pause(); }, get passo() { return passo; } };
  };
})();
