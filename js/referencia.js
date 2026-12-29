/* O que Referências e Criar têm em comum: ler links colados e mostrar a análise de uma referência. */
(function () {
  'use strict';
  const { esc, icone } = PR, tipo = (x) => PR.palavra([x])[0];

  const SITES = { 'instagram.com': 'Instagram', 'tiktok.com': 'TikTok', 'youtube.com': 'YouTube', 'youtu.be': 'YouTube' };
  /* Perfil e stories não servem: tem de ser o link de um vídeo só (a mesma regra está em servidor.py) */
  const VIDEO = { 'instagram.com': /\/(reels?|p|tv|share)\/[^/]+/, 'tiktok.com': /\/(video|photo|v|t)\/[^/]+|^\/[A-Za-z0-9]{6,}\/?$/, 'youtube.com': /^\/watch$|^\/(shorts|live|embed)\/[^/]+/, 'youtu.be': /^\/[\w-]{11}\/?$/ };
  const origem = (u) => { try { const h = new URL(u).hostname; const s = Object.keys(SITES).find((k) => h === k || h.endsWith('.' + k)); return s && VIDEO[s].test(new URL(u).pathname) ? SITES[s] : null; } catch (e) { return null; } };
  PR.separarLinks = (t) => [...new Set(t.replace(/(https?:\/\/)/gi, ' $1').split(/[\s,;]+/).filter((x) => /\.\w+\//.test(x)).map((x) => (/^https?:/i.test(x) ? x : 'https://' + x)))].map((link) => ({ link, origem: origem(link) }));
  /* O mesmo vídeo com ou sem www, ? e barra no fim */
  PR.linkLimpo = (l) => { try { const u = new URL(l); return (u.hostname.replace(/^(www|m)\./, '') + u.pathname.replace(/\/+$/, '') + (u.searchParams.get('v') || '')); } catch (e) { return ''; } };
  PR.eVideo = (f) => /^video\//.test(f.type) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(f.name);

  /* ---------- O que o Claude entendeu do vídeo (skill analisar-referencia). Aceita também a análise antiga, com a abertura em texto ---------- */
  PR.analise = (x) => {
    const a = x.analise, t = (v) => esc(typeof v === 'string' || typeof v === 'number' ? v : ''), caixa = (h) => `<section class="an">${h}</section>`;
    const pedir = (n) => `<div class="bts"><button type="button" class="bt bt-mini" data-analisa>${icone('varinha')}${n}</button></div>`;
    if (x.analisar) return caixa(PR.producao.claude() === 'desligado' ? `<p class="cx-espera">${icone('relogio')}<span>O Claude vai analisar este ${tipo(x)} quando você ligar ele.</span></p>` : `<p class="cx-espera"><span class="giro" aria-hidden="true"></span><span>${x.analisando ? 'O Claude está analisando este ${tipo(x)}…' : 'Na fila para o Claude analisar…'}</span></p>`);
    if (x.analise_erro) return caixa(`<p>${esc(x.analise_erro)}</p>${pedir('Tentar de novo')}`);
    if (!a) return PR.acervo.real ? caixa(`<p>O Claude pode ver por que este ${tipo(x)} funciona: ${PR.eCarrossel(x) ? 'a capa, o caminho e o visual' : 'o gancho, o caminho e o ritmo'}.</p>${pedir(`Analisar este ${tipo(x)}`)}`) : '';
    const g = a.gancho && typeof a.gancho === 'object' ? a.gancho : { tipo: a.gancho || a.abertura }, l = (v) => (Array.isArray(v) ? v : v ? [v] : []);
    const fala = g.fala || String(x.fala || '').split(/(?<=[.?!])\s/)[0];
    const passos = l(a.estrutura).map((p) => (p && typeof p === 'object' ? `<li><b class="nums">${p.slide != null ? Math.round(+p.slide || 0) : p.de != null ? Math.round(+p.de || 0) + ' s' : ''}</b><span>${t(p.funcao)}<small>${t(p.como)}</small></span></li>` : `<li><b></b><span>${t(p)}</span></li>`)).join('');
    const resto = [['Na tela', g.tela], ['Encenação', a.encenacao], ['Visual', a.visual], ['Legenda', a.legenda], ['Som', a.som], ['Transição', a.transicao], ['Melhor não copiar', a.evitar]].filter(([, v]) => typeof v === 'string' && v);
    const copia = l(a.copiar || a.o_que_copiar).filter((v) => typeof v === 'string');
    return caixa(`<h3>Por que este ${tipo(x)} prende</h3><div>${fala ? `<p class="an-g">“${esc(String(fala).slice(0, 200))}”</p>` : ''}<p>${[g.tipo, g.por_que].filter((v) => typeof v === 'string' && v).map((v) => t(v.replace(/[.\s]+$/, '')) + '.').join(' ')}</p></div>${copia.length ? `<ul>${copia.map((v) => `<li style="display:list-item">${t(v)}</li>`).join('')}</ul>` : ''}
      ${passos || resto.length ? `<details><summary>Ver o passo a passo</summary>${passos ? `<ol>${passos}</ol>` : ''}${resto.length ? `<dl>${resto.map(([n, v]) => `<div><dt>${n}</dt><dd>${t(v)}</dd></div>`).join('')}</dl>` : ''}${PR.acervo.real ? pedir('Analisar de novo') : ''}</details>` : ''}`);
  };
})();
