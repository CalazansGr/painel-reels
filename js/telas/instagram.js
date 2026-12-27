/* Instagram: com conta (resultados, conversas, respostas) e sem conta (baixar e postar à mão). */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR;
  let visao = null, aba = 'resultados', conversa = 'c1', regra = 'd1', periodo = 14;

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
    r.append(el(`<div class="ig-kpis">${[['Pessoas alcançadas', PR.num(soma), '18%'], ['Seguidores novos', PR.num(periodo * 23), '9%'], ['Vídeos salvos', PR.num(periodo * 79), '31%'], ['DMs respondidas sozinhas', PR.num(periodo * 6), 'de ' + PR.num(periodo * 7)]].map(([a, b, c]) => `<div><span>${a}</span><b class="nums">${b}</b><small>${c}${c.endsWith('%') ? ' a mais que no período anterior' : ' recebidas'}</small></div>`).join('')}</div>`));
    const c = el(`<section class="cartao ig-graf" aria-labelledby="t-alc"><div class="linha-t"><h2 id="t-alc">Alcance por dia</h2>${PR.segmentos('periodo', [['7', '7 dias'], ['14', '14 dias'], ['30', '30 dias']], String(periodo), 'Período')}</div></section>`);
    r.append(c);
    const fim = grafico(c);
    $$('[data-seg=periodo] input', c).forEach((i) => i.addEventListener('change', () => { periodo = +i.value; PR.redesenhar(); $(`[data-seg=periodo] input[value="${periodo}"]`).focus(); }));
    r.append(el(`<section class="ig-top" aria-labelledby="t-top"><h2 id="t-top">Resultado por vídeo</h2><div class="ig-tab"><table><thead><tr><th scope="col">Vídeo</th><th scope="col">Alcance</th><th scope="col">Curtidas</th><th scope="col">Salvos</th><th scope="col">DMs</th><th scope="col"><span class="so-leitor">Ação</span></th></tr></thead><tbody>${vs.map((v) => `<tr data-anima><td><a href="#/videos?abrir=${v.id}"><canvas data-mini="${v.id}"></canvas><span><strong>${esc(v.titulo)}</strong><small>${PR.nomeEstilo(v.estilo)}</small></span></a></td><td class="ig-barra" data-r="Alcance"><b class="nums">${PR.num(v.m.alcance)}</b><i style="--k:${v.m.alcance / max}"></i></td><td class="nums" data-r="Curtidas">${PR.num(v.m.curtidas)}</td><td class="nums" data-r="Salvos">${PR.num(v.m.salvos)}</td><td class="nums" data-r="DMs">${PR.num(v.m.dms)}</td><td><a class="bt bt-mini" href="#/criar?de=${v.id}">Fazer parecido</a></td></tr>`).join('')}</tbody></table></div></section>`));
    PR.miniaturas(r, (id) => S.videos.find((v) => v.id === id));
    return fim;
  }

  const balao = ([q, t]) => `<p class="balao ${q === 'ela' ? 'dela' : 'meu'}">${esc(t)}${q === 'auto' ? '<small>Resposta automática</small>' : ''}</p>`;
  const chat = (nome, falas) => `<div class="chat"><header><i>${esc(nome[0])}</i><b>${esc(nome)}</b></header><div class="chat-rolo">${falas.map(balao).join('')}</div></div>`;

  function conversas(r) {
    const S = PR.estado, c = S.conversas.find((x) => x.id === conversa) || S.conversas[0];
    if (c.nova) { c.nova = false; PR.salvar(); }
    const g = el(`<div class="ig-dm"><ul class="ig-lista">${S.conversas.map((x) => `<li><button type="button" class="conv" data-c="${x.id}" aria-pressed="${x === c}"><i>${x.nome[0]}</i><span><strong>${esc(x.nome)}</strong><small>${esc(x.falas.at(-1)[1])}</small></span>${x.nova ? '<em class="selo"><span>nova</span></em>' : ''}</button></li>`).join('')}</ul>
      <div class="ig-cel"></div>
      <form class="ig-resp"><div class="campo"><label for="dm-t">Responder ${esc(c.nome)}</label><textarea class="entrada" id="dm-t" rows="4" placeholder="Escreva sua resposta"></textarea></div><div class="fichas" role="group" aria-label="Respostas prontas">${['Oi! Já te respondo.', 'Sim, abrimos no domingo de manhã.', 'Anotado, obrigado!'].map((t) => `<button type="button" class="ficha ficha-p">${t}</button>`).join('')}</div><button class="bt bt-vai" data-ima>${icone('enviar')}Enviar</button><p class="dica">Simulado: nenhuma mensagem sai deste protótipo.</p></form></div>`);
    r.append(g);
    const cel = PR.celular({ largura: 290, conteudo: chat(c.nome, c.falas), flutua: false });
    $('.ig-cel', g).append(cel.el);
    const rolo = $('.chat-rolo', g); rolo.scrollTop = 1e5;
    $$('.conv', g).forEach((b) => b.addEventListener('click', () => { conversa = b.dataset.c; PR.redesenhar(); $(`.conv[data-c="${conversa}"]`).focus(); }));
    const t = $('#dm-t', g);
    $$('.ficha', g).forEach((b) => b.addEventListener('click', () => { t.value = b.textContent; t.focus(); }));
    $('.ig-resp', g).addEventListener('submit', (e) => {
      e.preventDefault();
      if (!t.value.trim()) { t.focus(); return; }
      c.falas.push(['eu', t.value.trim()]); PR.salvar();
      rolo.insertAdjacentHTML('beforeend', balao(['eu', t.value.trim()])); rolo.scrollTop = 1e5;
      $(`.conv[data-c="${c.id}"] small`, g).textContent = t.value.trim(); t.value = '';
      cel.ilha('Mensagem enviada', null, 1300);
    });
  }

  function respostas(r) {
    const S = PR.estado, x = S.regras.find((d) => d.id === regra) || S.regras[0];
    const g = el(`<div class="ig-dm"><div><ul class="ig-lista">${S.regras.map((d) => `<li><button type="button" class="conv" data-r="${d.id}" aria-pressed="${d === x}"><span><strong>${esc(d.palavra) || 'Sem palavra'}</strong><small>${d.ativa ? 'Ligada' : 'Desligada'}</small></span></button></li>`).join('')}</ul><button type="button" class="qd-mais" id="nova-r" style="width:100%">${icone('adicionar')}Nova resposta</button></div>
      <div class="ig-cel"></div>
      ${x ? `<form class="ig-resp"><label class="chaveta"><strong>Responder sozinho</strong><input type="checkbox" role="switch" id="r-on" ${x.ativa ? 'checked' : ''}></label>
        <div class="campo"><label for="r-p">Quando a pessoa mandar</label><input class="entrada" id="r-p" maxlength="20" value="${esc(x.palavra)}"><small>Uma palavra curta, fácil de pedir no vídeo.</small></div>
        <div class="campo"><label for="r-t">Responder com</label><textarea class="entrada" id="r-t" rows="4">${esc(x.resposta)}</textarea><small>{nome} vira o nome da pessoa.</small></div>
        <div class="bts"><button class="bt bt-vai">Salvar resposta</button><button type="button" class="bt bt-nu bt-perigo" id="r-x">${icone('lixo')}Excluir</button></div></form>` : '<p class="vazio">Crie sua primeira resposta automática.</p>'}</div>`);
    r.append(g);
    const falas = () => (x ? [['ela', $('#r-p', g).value || '…'], ...($('#r-on', g).checked ? [['auto', $('#r-t', g).value.replace(/\{nome\}/g, 'Bia')]] : [])] : [['ela', 'Oi!']]);
    const cel = PR.celular({ largura: 290, conteudo: chat('Bia', falas()), flutua: false });
    $('.ig-cel', g).append(cel.el);
    $$('.conv', g).forEach((b) => b.addEventListener('click', () => { regra = b.dataset.r; PR.redesenhar(); $(`.conv[data-r="${regra}"]`).focus(); }));
    $('#nova-r', g).addEventListener('click', () => { const n = { id: 'd' + Date.now(), palavra: 'QUERO', resposta: 'Oi, {nome}! Já te mando.', ativa: false }; S.regras.push(n); regra = n.id; PR.salvar(); PR.redesenhar(); $('#r-p').select(); });
    if (!x) return;
    g.addEventListener('input', () => { $('.chat-rolo', g).innerHTML = falas().map(balao).join(''); });
    $('.ig-resp', g).addEventListener('submit', (e) => { e.preventDefault(); const p = $('#r-p', g).value.trim(); if (!p) { $('#r-p', g).focus(); PR.avisar('Escreva a palavra que dispara a resposta.', { tipo: 'erro' }); return; } Object.assign(x, { palavra: p.toUpperCase(), resposta: $('#r-t', g).value.trim(), ativa: $('#r-on', g).checked }); PR.salvar(); PR.redesenhar(); PR.avisar(`Resposta para ${x.palavra} salva.`); });
    $('#r-x', g).addEventListener('click', () => { const i = S.regras.indexOf(x); S.regras.splice(i, 1); PR.salvar(); PR.redesenhar(); PR.avisar('Resposta excluída.', { acao: 'Desfazer', aoAgir: () => { S.regras.splice(i, 0, x); regra = x.id; PR.salvar(); PR.redesenhar(); } }); });
  }

  function semConta(r) {
    const S = PR.estado, caiu = S.conexoes.instagram === 'erro';
    const l = S.videos.filter((v) => v.estado === 'agendado').sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
    r.append(el(`<div class="cartao ig-ligar" data-luz><div><h2>${caiu ? 'O Instagram desconectou' : 'Poste você mesmo, ou conecte a conta'}</h2><p class="apoio">${caiu ? 'Entre de novo para voltar a postar sozinho. Enquanto isso, baixe e poste por aqui.' : 'Com o Instagram conectado, o painel posta no horário, mostra os resultados e responde DMs.'}</p></div><a class="bt bt-vai" data-ima href="#/conexoes?abrir=instagram">${icone('instagram')}${caiu ? 'Reconectar' : 'Conectar o Instagram'}</a></div>`));
    r.append(el(`<div class="linha-t"><h2>Aprovados para baixar</h2><span class="dica">${l.length} ${l.length === 1 ? 'vídeo' : 'vídeos'}</span></div>`));
    if (!l.length) { r.append(el('<p class="vazio">Nenhum vídeo aprovado ainda. <a href="#/videos"><b>Ver meus vídeos</b></a></p>')); return; }
    const ul = el(`<ul class="ig-baixar">${l.map((v) => `<li class="cartao" data-anima data-luz><canvas data-mini="${v.id}"></canvas><div class="ig-b"><div><h3>${esc(v.titulo)}</h3><p class="dica">${v.falhou ? 'Era para' : 'Postar'} ${PR.dataCurta(v.dia)}, ${v.hora}</p></div><div class="bts"><button type="button" class="bt" data-b="${v.id}">${icone('baixar')}Baixar</button><button type="button" class="bt bt-nu" data-l="${v.id}">${icone('copiar')}Copiar legenda</button></div>
      <fieldset><legend>Já postei em</legend><div class="fichas">${['Instagram', 'TikTok', 'YouTube Shorts'].map((n) => `<button type="button" class="ficha ficha-p" data-p="${v.id}|${n}" aria-pressed="${!!S.postados[v.id + n]}">${n}</button>`).join('')}</div></fieldset></div></li>`).join('')}</ul>`);
    r.append(ul);
    PR.miniaturas(ul, (id) => S.videos.find((v) => v.id === id));
    $$('[data-b]', ul).forEach((b) => b.addEventListener('click', () => PR.baixarVideo(b, S.videos.find((v) => v.id === b.dataset.b))));
    $$('[data-l]', ul).forEach((b) => b.addEventListener('click', async () => { const v = S.videos.find((x) => x.id === b.dataset.l); try { await navigator.clipboard.writeText(`${v.fala}\n\n@${S.marca.arroba}`); PR.avisar('Legenda copiada.'); } catch (e) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); } }));
    $$('[data-p]', ul).forEach((b) => b.addEventListener('click', () => { const [id, n] = b.dataset.p.split('|'), k = id + n; S.postados[k] = !S.postados[k]; b.setAttribute('aria-pressed', S.postados[k]); PR.salvar(); }));
  }

  PR.telas.instagram = {
    titulo: 'Instagram',
    desenhar(r) {
      const real = PR.estado.conexoes.instagram === 'ok' ? 'com' : 'sem';
      if (visao === null || visao.real !== real) visao = { real, v: real };
      const com = visao.v === 'com';
      r.append(el(`<header class="tela-topo"><div><h1>Instagram</h1><p class="apoio">${com ? `@${esc(PR.estado.marca.arroba || 'sua.marca')}${real === 'com' ? '' : ' (exemplo de conta conectada)'}` : 'Nenhuma conta conectada'}</p></div><div class="ig-visao"><span class="dica">Ver a tela</span>${PR.segmentos('visao', [['com', 'Com conta'], ['sem', 'Sem conta']], visao.v, 'Ver a tela com ou sem conta conectada')}</div></header>`));
      $$('[data-seg=visao] input', r).forEach((i) => i.addEventListener('change', () => { visao.v = i.value; PR.redesenhar(); $(`[data-seg=visao] input[value=${i.value}]`).focus(); }));
      if (!com) { semConta(r); return null; }
      const novas = PR.estado.conversas.filter((c) => c.nova).length;
      const abas = el(`<div class="abas">${PR.segmentos('aba', [['resultados', 'Resultados'], ['conversas', novas ? `Conversas (${novas})` : 'Conversas'], ['respostas', 'Respostas']], aba, 'Parte da tela')}</div>`);
      r.append(abas);
      $$('input', abas).forEach((i) => i.addEventListener('change', () => { aba = i.value; PR.redesenhar(); PR.nascer($('.tela-instagram')); $(`[data-seg=aba] input[value=${aba}]`).focus(); }));
      return { resultados, conversas, respostas }[aba](r);
    }
  };
})();
