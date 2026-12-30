/* Instagram: com conta (métricas e comentários), sem conta (baixar da pasta e postar à mão) e, nos dois, as mensagens
   automáticas (js/telas/mensagens.js). No painel instalado só existem as mensagens (quem envia é instagram.py): o resto ainda é demonstração. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR;
  let visao = null, aba = 'resultados', filtro = 'novos', periodo = 14;

  /* Série fictícia e fixa: mesmos números sempre que a tela abre */
  const SERIE = Array.from({ length: 30 }, (_, i) => Math.round(2600 + i * 120 + Math.sin(i * 1.7) * 900 + Math.sin(i * 0.6 + 1) * 1300 + (i === 26 ? 5200 : 0)));

  function grafico(raiz) {
    const dados = SERIE.slice(-periodo).map((n, i) => ({ n, d: PR.dia(i - periodo + 1) }));
    const c = el(`<div class="graf"><div class="graf-tela" tabindex="0" role="img" aria-label="Alcance por dia nos últimos ${periodo} dias. Maior valor: ${PR.num(Math.max(...dados.map((x) => x.n)))} pessoas. Use as setas para ler cada dia."></div><div class="graf-dica" hidden></div><details><summary>Ver em tabela</summary><div class="graf-tab"><table><thead><tr><th scope="col">Dia</th><th scope="col">Alcance</th></tr></thead><tbody>${[...dados].reverse().map((x) => `<tr><td>${PR.dataCurta(x.d)}</td><td class="nums">${PR.num(x.n)}</td></tr>`).join('')}</tbody></table></div></details></div>`);
    raiz.append(c);
    const tela = $('.graf-tela', c), dica = $('.graf-dica', c);
    let xs = [], ys = [], sel = -1;
    const pintar = () => {
      const w = tela.clientWidth, h = 230, e = 56, d = 10, t = 14, b = 28;
      if (!w) return;
      const max = Math.ceil(Math.max(...dados.map((x) => x.n)) / 5000) * 5000;
      xs = dados.map((_, i) => e + (i / (dados.length - 1)) * (w - e - d)); ys = dados.map((x) => t + (1 - x.n / max) * (h - t - b));
      const linha = xs.map((x, i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${ys[i].toFixed(1)}`).join('');
      const salto = Math.ceil(dados.length / (w < 480 ? 3 : 5)), pico = dados.reduce((m, x, i) => (x.n > dados[m].n ? i : m), 0);
      tela.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true">${[0, 0.5, 1].map((k) => { const y = t + (1 - k) * (h - t - b); return `<line x1="${e}" x2="${w - d}" y1="${y}" y2="${y}" class="g-grade"/><text x="${e - 9}" y="${y + 4}" text-anchor="end">${PR.num(max * k)}</text>`; }).join('')}
        ${dados.map((x, i) => (i % salto === 0 && xs[i] < w - 40 ? `<text x="${xs[i]}" y="${h - 6}" text-anchor="${i ? 'middle' : 'start'}">${PR.data(x.d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')}</text>` : '')).join('')}
        <path d="${linha}L${xs.at(-1)} ${h - b}L${xs[0]} ${h - b}Z" class="g-area"/><path d="${linha}" class="g-linha" pathLength="1"/>
        <circle cx="${xs[pico]}" cy="${ys[pico]}" r="4.500" class="g-ponto"/><text x="${xs[pico] - 11}" y="${ys[pico] + 4}" text-anchor="end" class="g-pico">${PR.num(dados[pico].n)}</text>
        <g class="g-mira" visibility="hidden"><line y1="${t}" y2="${h - b}"/><circle r="5.500" class="g-ponto"/></g></svg>`;
    };
    const mostrar = (i) => {
      sel = PR.limitar(i, 0, dados.length - 1);
      const m = $('.g-mira', c); m.setAttribute('visibility', 'visible');
      $('line', m).setAttribute('x1', xs[sel]); $('line', m).setAttribute('x2', xs[sel]);
      $('circle', m).setAttribute('cx', xs[sel]); $('circle', m).setAttribute('cy', ys[sel]);
      dica.hidden = false; dica.innerHTML = `<b class="nums">${PR.num(dados[sel].n)}</b><span>${PR.dataCurta(dados[sel].d)}</span>`;
      dica.style.transform = `translate(${PR.limitar(xs[sel] - 55, 0, tela.clientWidth - 110)}px, ${Math.max(0, ys[sel] - 70)}px)`;
    };
    const sumir = () => { dica.hidden = true; const m = $('.g-mira', c); m && m.setAttribute('visibility', 'hidden'); };
    tela.addEventListener('pointermove', (e) => { const x = e.clientX - tela.getBoundingClientRect().left; mostrar(xs.reduce((m, v, i) => (Math.abs(v - x) < Math.abs(xs[m] - x) ? i : m), 0)); });
    tela.addEventListener('pointerleave', sumir); tela.addEventListener('blur', sumir);
    tela.addEventListener('keydown', (e) => { const p = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (p) { e.preventDefault(); mostrar(sel < 0 ? dados.length - 1 : sel + p); } });
    const ro = new ResizeObserver(() => { pintar(); }); ro.observe(tela); pintar();
    return () => ro.disconnect();
  }

  function resultados(r) {
    const S = PR.estado, vs = S.videos.filter((v) => v.m).sort((a, b) => b.m.alcance - a.m.alcance), max = Math.max(1, ...vs.map((v) => v.m.alcance));
    const soma = SERIE.slice(-periodo).reduce((a, b) => a + b, 0);
    r.append(el(`<div class="ig-kpis">${[['Pessoas alcançadas', PR.num(soma), '18%'], ['Seguidores novos', PR.num(periodo * 23), '9%'], ['Vídeos salvos', PR.num(periodo * 79), '31%'], ['Comentários', PR.num(periodo * 11), '12%']].map(([a, b, c]) => `<div><span>${a}</span><b class="nums">${b}</b><small>${c} a mais que no período anterior</small></div>`).join('')}</div>`));
    const c = el(`<section class="cartao ig-graf" aria-labelledby="t-alc"><div class="linha-t"><h2 id="t-alc">Alcance por dia</h2>${PR.segmentos('periodo', [['7', '7 dias'], ['14', '14 dias'], ['30', '30 dias']], String(periodo), 'Período')}</div></section>`);
    r.append(c);
    const fim = grafico(c);
    $$('[data-seg=periodo] input', c).forEach((i) => i.addEventListener('change', () => { periodo = +i.value; PR.redesenhar(); $(`[data-seg=periodo] input[value="${periodo}"]`).focus(); }));
    r.append(el(`<section class="ig-top" aria-labelledby="t-top"><h2 id="t-top">Resultado por vídeo</h2><div class="ig-tab"><table><thead><tr><th scope="col">Vídeo</th><th scope="col">Alcance</th><th scope="col">Curtidas</th><th scope="col">Salvos</th><th scope="col">Comentários</th><th scope="col"><span class="so-leitor">Ação</span></th></tr></thead><tbody>${vs.map((v) => `<tr data-anima><td><a href="#/videos?abrir=${v.id}"><span data-mini="${v.id}"></span><span><strong>${esc(v.titulo)}</strong><small>${PR.nomeJeito(v.formato)}</small></span></a></td><td class="ig-barra" data-r="Alcance"><b class="nums">${PR.num(v.m.alcance)}</b><i style="--k:${v.m.alcance / max}"></i></td><td class="nums" data-r="Curtidas">${PR.num(v.m.curtidas)}</td><td class="nums" data-r="Salvos">${PR.num(v.m.salvos)}</td><td class="nums" data-r="Comentários">${PR.num(v.m.comentarios)}</td><td><a class="bt bt-mini" href="#/criar?de=${v.id}">Fazer parecido</a></td></tr>`).join('')}</tbody></table></div></section>`));
    PR.miniaturas(r, (id) => S.videos.find((v) => v.id === id));
    return fim;
  }

  /* Quem responde é a pessoa. O Claude só sugere o texto. */
  const SUGERE = { c1: 'Tem sim! A parte dois sai esta semana.', c2: 'É o Ray-Ban Meta. Gravei o dia inteiro com ele.', c3: 'Que bom! Era esse o plano.' };
  function comentarios(r) {
    const S = PR.estado, novos = S.comentarios.filter((c) => c.novo).length, l = filtro === 'novos' ? S.comentarios.filter((c) => c.novo) : S.comentarios;
    const v = (c) => S.videos.find((x) => x.id === c.video) || { titulo: 'Vídeo excluído' };
    r.append(el(`<div class="linha-t"><h2>${novos ? `${novos} ${novos === 1 ? 'comentário novo' : 'comentários novos'}` : 'Tudo respondido'}</h2>${PR.segmentos('filtro', [['novos', 'Para responder'], ['todos', 'Todos']], filtro, 'Quais comentários')}</div>`));
    $$('[data-seg=filtro] input', r).forEach((i) => i.addEventListener('change', () => { filtro = i.value; PR.redesenhar(); $(`[data-seg=filtro] input[value=${filtro}]`).focus(); }));
    if (!l.length) { r.append(el('<p class="vazio">Nenhum comentário esperando resposta.</p>')); return; }
    const ul = el(`<ul class="co">${l.map((c) => `<li data-c="${c.id}" data-anima><span data-mini="${c.video}"></span><div class="co-t"><p><strong>${esc(c.arroba)}</strong> <small>em “${esc(v(c).titulo)}”</small></p><p class="co-f">${esc(c.texto)}</p>${c.respostas.map((x) => `<p class="co-r"><strong>Você</strong> ${esc(x)}</p>`).join('')}
      ${c.novo ? `<form><label class="so-leitor" for="co-${c.id}">Responder ${esc(c.nome)}</label><input class="entrada" id="co-${c.id}" placeholder="Escreva sua resposta" autocomplete="off"><button class="bt bt-mini">${icone('enviar')}Responder</button>${SUGERE[c.id] ? `<button type="button" class="bt bt-mini bt-nu" data-sug>${icone('varinha')}Sugerir</button>` : ''}</form>` : ''}</div></li>`).join('')}</ul>`);
    r.append(ul, el('<p class="dica co-n">Simulado: nenhuma resposta sai deste protótipo.</p>'));
    PR.miniaturas(ul, (id) => S.videos.find((x) => x.id === id) || {});
    ul.addEventListener('click', (e) => { const b = e.target.closest('[data-sug]'); if (!b) return; const li = b.closest('li'), i = $('input', li); i.value = SUGERE[li.dataset.c]; i.focus(); });
    ul.addEventListener('submit', (e) => {
      e.preventDefault();
      const li = e.target.closest('li'), i = $('input', li), t = i.value.trim(), c = S.comentarios.find((x) => x.id === li.dataset.c);
      if (!t) { i.focus(); return; }
      c.respostas.push(t); c.novo = false; PR.salvar(); PR.redesenhar();
      PR.avisar(`Resposta para ${c.nome} enviada.`, { acao: 'Desfazer', aoAgir: () => { c.respostas.pop(); c.novo = true; PR.salvar(); PR.redesenhar(); } });
      const n = $('.co input'); n && n.focus();
    });
  }

  function semConta(r) {
    const S = PR.estado, caiu = S.conexoes.instagram === 'erro';
    const l = S.videos.filter((v) => v.estado === 'agendado' && !PR.eYoutube(v)).sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
    r.append(el(`<div class="cartao ig-ligar"><div><h2>${caiu ? 'O Instagram desconectou' : 'Dá para usar tudo sem conectar'}</h2><p class="apoio">${caiu ? 'Entre de novo para voltar a postar sozinho. Enquanto isso, baixe e poste por aqui.' : 'Você aprova, o vídeo vai para a pasta Vídeos prontos, e você posta pelo celular. Se um dia conectar, o painel posta sozinho e mostra métricas e comentários.'}</p></div><a class="bt ${caiu ? 'bt-vai' : ''}" href="#/conexoes?abrir=instagram">${icone('instagram')}${caiu ? 'Reconectar' : 'Conectar o Instagram'}</a></div>`));
    r.append(el(`<ol class="ig-passos">${[['check', 'Você aprova', 'Em Meus vídeos'], ['pasta', 'Vai para o Drive', 'Pasta Vídeos prontos'], ['celular', 'Baixe no celular', 'Pelo app do Drive'], ['instagram', 'Poste', 'Na hora que quiser']].map(([i, a, b]) => `<li>${icone(i)}<strong>${a}</strong><small>${b}</small></li>`).join('')}</ol>`));
    r.append(el(`<div class="linha-t"><h2>Prontos para postar</h2><span class="dica">${l.length} ${l.length === 1 ? 'vídeo' : 'vídeos'}</span></div>`));
    if (!l.length) { r.append(el('<p class="vazio">Nenhum vídeo aprovado ainda. <a href="#/videos"><b>Ver meus vídeos</b></a></p>')); return; }
    const ul = el(`<ul class="ig-baixar">${l.map((v) => `<li class="cartao" data-anima><span data-mini="${v.id}"></span><div class="ig-b"><div><h3>${esc(v.titulo)}</h3><p class="dica">${v.falhou ? 'Era para' : 'Postar'} ${PR.dataCurta(v.dia)}, ${v.hora}</p></div><div class="bts"><button type="button" class="bt" data-b="${v.id}">${icone('baixar')}Baixar</button><button type="button" class="bt bt-nu" data-l="${v.id}">${icone('copiar')}Copiar legenda</button></div>
      <fieldset><legend>Já postei em</legend><div class="fichas">${['Instagram', 'TikTok', 'YouTube Shorts'].map((n) => `<button type="button" class="ficha ficha-p" data-p="${v.id}|${n}" aria-pressed="${!!S.postados[v.id + n]}">${n}</button>`).join('')}</div></fieldset></div></li>`).join('')}</ul>`);
    r.append(ul);
    PR.miniaturas(ul, (id) => S.videos.find((v) => v.id === id));
    $$('[data-b]', ul).forEach((b) => b.addEventListener('click', () => PR.baixarVideo(b, S.videos.find((v) => v.id === b.dataset.b))));
    $$('[data-l]', ul).forEach((b) => b.addEventListener('click', async () => { const v = S.videos.find((x) => x.id === b.dataset.l); try { await navigator.clipboard.writeText(`${v.fala}\n\n@${S.marca.arroba}`); PR.avisar('Legenda copiada.'); } catch (e) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); } }));
    $$('[data-p]', ul).forEach((b) => b.addEventListener('click', () => { const [id, n] = b.dataset.p.split('|'), k = id + n; S.postados[k] = !S.postados[k]; b.setAttribute('aria-pressed', S.postados[k]); PR.salvar(); }));
  }

  PR.telas.instagram = {
    titulo: 'Instagram',
    desenhar(r, q) {
      if (PR.nuvem.ativo) return PR.minhaConta(r, q);
      /* Painel instalado, mesmo ainda sem o Drive: nada de conta de exemplo. Isso é só da Demonstração */
      if (PR.acervo.real || (PR.acervo.servidor && PR.estado.cenario === 'novo')) {
        r.append(el(`<header class="tela-topo"><div><h1>Instagram</h1><p class="apoio">${PR.estado.ig.usuario ? `@${esc(PR.estado.ig.usuario)}` : 'Nenhuma conta conectada'}</p></div></header>`));
        PR.mensagens(r, PR.estado.conexoes.instagram === 'ok');
        return null;
      }
      if (q.get('aba')) { aba = ['resultados', 'comentarios', 'mensagens'].includes(q.get('aba')) ? q.get('aba') : 'resultados'; /* "ajustes" só existe com a nuvem */ history.replaceState(null, '', '#/instagram'); }
      const real = PR.estado.conexoes.instagram === 'ok' ? 'com' : 'sem';
      if (visao === null || visao.real !== real) visao = { real, v: real };
      const com = visao.v === 'com';
      r.append(el(`<header class="tela-topo"><div><h1>Instagram</h1><p class="apoio">${com ? `@${esc(PR.estado.marca.arroba || 'sua.marca')}${real === 'com' ? '' : ' (exemplo de conta conectada)'}` : 'Nenhuma conta conectada'}</p></div><div class="ig-visao"><span class="dica">Ver a tela</span>${PR.segmentos('visao', [['com', 'Com conta'], ['sem', 'Sem conta']], visao.v, 'Ver a tela com ou sem conta conectada')}</div></header>`));
      $$('[data-seg=visao] input', r).forEach((i) => i.addEventListener('change', () => { visao.v = i.value; PR.redesenhar(); $(`[data-seg=visao] input[value=${i.value}]`).focus(); }));
      const abaAqui = com ? (aba === 'postar' ? 'resultados' : aba) : aba === 'mensagens' ? aba : 'postar';
      const novos = PR.estado.comentarios.filter((c) => c.novo).length;
      const abas = el(`<div class="abas">${PR.segmentos('aba', [...(com ? [['resultados', 'Resultados'], ['comentarios', novos ? `Comentários (${novos})` : 'Comentários']] : [['postar', 'Para postar']]), ['mensagens', 'Mensagens automáticas']], abaAqui, 'Parte da tela')}</div>`);
      r.append(abas);
      $$('input', abas).forEach((i) => i.addEventListener('change', () => { aba = i.value; PR.redesenhar(); PR.nascer($('.tela-instagram')); $(`[data-seg=aba] input[value=${aba}]`).focus(); }));
      return { resultados, comentarios, postar: semConta, mensagens: (x) => { PR.mensagens(x, com); return null; } }[abaAqui](r) || null;
    }
  };
})();
