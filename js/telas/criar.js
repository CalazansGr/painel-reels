/* Criar: um caminho só, para qualquer pessoa.
   1. Parecido com qual?   uma referência, uma pasta inteira ou um jeito pronto
   2. Sobre o quê?         cada linha vira um vídeo
   3. Sua gravação         só quando ela aparece no vídeo
   O que já dá para saber (veio de uma referência, a pasta tem assunto) chega preenchido. */
PR.telas.criar = {
  titulo: 'Criar',
  desenhar(r, q) {
    'use strict';
    const { $, $$, el, esc, icone } = PR, S = PR.estado, P = PR.producao, MAX = PR.MAX_DIA;
    const TIPOS = () => (R.que === 'carrossel' ? [['ref', 'Um carrossel'], ['pasta', 'Uma pasta'], ['jeito', 'Sem referência']] : [['ref', 'Uma referência'], ['pasta', 'Uma pasta'], ['jeito', 'Um jeito pronto']]);
    const APARECE = (j) => !!(PR.jeito(j) || [])[5];
    let vivo = true, sugerindo = false;

    /* ---------- Rascunho: sair e voltar não perde nada ---------- */
    const novo = () => ({ que: 'video', tipo: 'ref', id: '', texto: '', jeito: '', gravei: null, gravs: {}, musica: 'sim', voz: 'sim' });
    const R = S.rascunho = Object.assign(novo(), S.rascunho);
    /* que: vídeo ou carrossel. Cada um só mostra as referências do tipo dele; o "Fazer em" troca um pelo outro */
    const minhas = () => S.refs.filter((x) => PR.eCarrossel(x) === (R.que === 'carrossel'));
    const ref = (id) => S.refs.find((x) => x.id === id), daPasta = (p) => minhas().filter((x) => x.pasta === p);
    const seguir = (x) => { if (x) R.que = PR.eCarrossel(x) ? 'carrossel' : 'video'; };
    const base = (tipo, id) => { if (R.tipo !== tipo || R.id !== id) Object.assign(R, { tipo, id, jeito: '', gravei: null, gravs: {} }); };
    if (q.get('ref') && ref(q.get('ref'))) seguir(ref(q.get('ref'))), base('ref', q.get('ref'));
    if (q.get('pasta') && S.pastas.includes(q.get('pasta'))) (daPasta(q.get('pasta')).length || seguir(S.refs.find((x) => x.pasta === q.get('pasta')))), base('pasta', q.get('pasta'));
    if (PR.jeito(q.get('jeito'))) seguir({ formato: q.get('jeito') }), base('jeito', q.get('jeito'));
    const de = q.get('de') && S.videos.find((v) => v.id === q.get('de'));
    if (de) { const p = de.pedido || {}; seguir(ref(p.ref) || de); ref(p.ref) ? base('ref', p.ref) : base('jeito', R.que === 'carrossel' ? 'carrossel' : PR.jeito(de.formato) ? de.formato : '2d'); }
    if (location.hash.includes('?')) history.replaceState(null, '', '#/criar');
    /* A referência ou a pasta pode ter sido apagada desde a última vez */
    if ((R.tipo === 'ref' && !minhas().some((x) => x.id === R.id)) || (R.tipo === 'pasta' && !daPasta(R.id).length)) R.id = '';
    /* Sem referência daquele tipo, só resta o jeito pronto. Carrossel tem um só: já vem escolhido */
    const semNada = () => { if (!R.id && !minhas().length) { R.tipo = 'jeito'; if (R.que === 'carrossel') R.id = 'carrossel'; } };
    semNada();
    let escolhendo = !R.id;
    const palavra = () => { if (!R.id) return PR.palavra([{ formato: R.que }]); const n = Math.max(1, linhas().length); return PR.palavra(Array.from({ length: n }, (_, i) => ({ formato: jeitoDe(i) }))); };
    const slidesSo = () => palavra()[0] === 'carrossel';

    const linhas = () => R.texto.split('\n').map((l) => l.trim()).filter(Boolean);
    /* Que jeito vai sair: o que ela escolheu, ou o da referência */
    const jeitoDe = (i) => { if (R.jeito) return R.jeito; if (R.tipo === 'jeito') return R.id; const x = refDe(i); return x && PR.jeito(x.formato) ? x.formato : 'auto'; };
    const refDe = (i) => (R.tipo === 'ref' ? ref(R.id) : R.tipo === 'pasta' ? daPasta(R.id)[i % daPasta(R.id).length] : null);
    const comRosto = () => (linhas().length ? linhas() : ['']).some((_, i) => APARECE(jeitoDe(i)));
    const assuntoPasta = () => { const x = ref(R.id), p = R.tipo === 'pasta' ? R.id : x ? x.pasta : ''; return (S.sobre[p] || '').trim(); };
    const guardar = () => PR.salvar();

    r.append(el(`<header class="tela-topo cr2-topo"><div><h1>O que vamos criar?</h1></div>${PR.segmentos('que', [['video', 'Vídeo'], ['carrossel', 'Carrossel']], R.que, 'O que criar')}</header>`));
    $('.cr2-topo', r).addEventListener('change', (e) => {
      R.que = e.target.value; Object.assign(R, { tipo: 'ref', id: '', jeito: '', gravei: null, gravs: {} });
      semNada(); escolhendo = !R.id; um(); dois(); tres(); resumo(); guardar();
    });
    const f = el('<form class="cr2" novalidate><section class="cr2-p" data-p="1" aria-labelledby="cr-1"></section><section class="cr2-p" data-p="2" aria-labelledby="cr-2"></section><section class="cr2-p" data-p="3" aria-labelledby="cr-3" hidden></section><footer class="cr2-fim"></footer></form>');
    r.append(f);
    const [p1, p2, p3] = $$('.cr2-p', f), fim = $('.cr2-fim', f);

    /* ---------- 1. Parecido com qual? ---------- */
    const midiaDe = () => { const x = R.tipo === 'jeito' ? null : refDe(0), j = PR.jeito(R.id); return x || (j && { clipe: j[4] }); };
    function um(foco) {
      /* apagada enquanto a tela estava aberta */
      if (!escolhendo && R.tipo !== 'jeito' && !refDe(0)) { R.id = ''; semNada(); escolhendo = !R.id; }
      if (!escolhendo) {
        const x = refDe(0), j = PR.jeito(R.id), n = R.tipo === 'pasta' ? daPasta(R.id).length : 0;
        const nome = R.tipo === 'ref' ? x.titulo : R.tipo === 'pasta' ? `Pasta ${R.id}` : j[1];
        const copia = x && R.tipo === 'ref' ? (x.gostei.length ? x.gostei : PR.padraoDe(x)).join(', ').toLowerCase() : '';
        const sub = R.tipo === 'ref' ? `Vai copiar: ${copia}${x.nota ? `. “${x.nota}”` : ''}` : R.tipo === 'pasta' ? `${n} ${n === 1 ? 'referência' : 'referências'}, uma para cada ${R.que === 'carrossel' ? 'carrossel' : 'vídeo'}` : R.id === 'carrossel' ? 'O Claude escolhe o visual, com as suas cores' : j[2];
        p1.innerHTML = `<h2 id="cr-1">Parecido com</h2><div class="cr2-base" data-anima><span data-mini="base"></span><div><strong>${esc(nome)}</strong><small>${esc(sub)}</small>${R.tipo === 'jeito' ? '' : `<label class="cr2-em">Fazer em <select id="cr-jeito"><option value="">${R.tipo === 'pasta' ? 'O mesmo jeito de cada uma' : PR.jeito(x.formato) ? `${PR.nomeJeito(x.formato)}, igual` : 'O mesmo jeito'}</option>${PR.JEITOS.filter((y) => R.tipo === 'pasta' || y[0] !== x.formato).map((y) => `<option value="${y[0]}" ${R.jeito === y[0] ? 'selected' : ''}>${y[1]}</option>`).join('')}</select></label>`}</div>${R.id === 'carrossel' && !minhas().length ? '<a class="bt bt-mini" href="#/referencias">Guardar uma referência</a>' : '<button type="button" class="bt bt-mini" data-trocar>Trocar</button>'}</div>`;
        PR.miniaturas(p1, midiaDe);
        if (foco) { const t = $('[data-trocar]', p1); t && t.focus(); }
        return;
      }
      const lista = R.tipo === 'ref' ? minhas().map((x) => [x.id, x.titulo, PR.rotuloRef(x), x])
        : R.tipo === 'pasta' ? S.pastas.filter((p) => daPasta(p).length).map((p) => [p, p, PR.contar(daPasta(p)), daPasta(p)[0]])
          : PR.JEITOS.filter((j) => PR.eCarrossel({ formato: j[0] }) === (R.que === 'carrossel')).map((j) => [j[0], j[1], j[2], { clipe: j[4] }]);
      p1.innerHTML = `<h2 id="cr-1">Parecido com qual?</h2>${minhas().length ? PR.segmentos('tipo', TIPOS(), R.tipo, 'De onde vem o jeito') : ''}
        ${lista.length ? `<ul class="cr2-escolha">${lista.map(([id, t, s], i) => `<li><button type="button" class="cr2-c" data-anima data-b="${esc(id)}"><span data-mini="${i}"></span><strong>${esc(t)}</strong><small>${esc(s)}</small></button></li>`).join('')}</ul>` : `<p class="vazio">Nenhuma pasta com ${R.que === 'carrossel' ? 'carrossel' : 'vídeo'} ainda. Separe suas referências em pastas e volte aqui.</p>`}
        ${minhas().length ? '' : '<p class="dica">Tem um vídeo que você gostou? <a class="elo" href="#/referencias">Cole o link em Referências</a> e peça um parecido.</p>'}`;
      PR.miniaturas(p1, (i) => lista[+i][3]);
      if (foco) { const n = $('.cr2-c', p1); n && n.focus(); }
    }
    p1.addEventListener('change', (e) => {
      if (e.target.type === 'radio') { R.tipo = e.target.value; R.id = ''; um(); $('input:checked', p1).focus(); resumo(); }
      if (e.target.id === 'cr-jeito') { R.jeito = e.target.value; dois(); tres(); resumo(); }
      guardar();
    });
    p1.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if ('trocar' in b.dataset) { escolhendo = true; um(true); }
      if (b.dataset.b) { const t = R.tipo, id = b.dataset.b; R.id = ''; base(t, id); escolhendo = false; um(); dois(); tres(); resumo(); guardar(); $('#cr-texto', p2).focus({ preventScroll: innerWidth > 900 }); }
    });

    /* ---------- 2. Sobre o quê? ---------- */
    function dois() {
      const noticia = R.tipo === 'jeito' ? R.id === 'noticia' : (R.jeito || (ref(R.id) || {}).formato) === 'noticia', sobre = assuntoPasta();
      const ex = noticia ? 'Cole o link da notícia\nou escreva a manchete' : `${sobre ? sobre[0].toUpperCase() + sobre.slice(1) : 'Um assunto por linha'}\nCada linha vira um ${palavra()[0]}`;
      p2.innerHTML = `<h2 id="cr-2">Sobre o quê?</h2><div class="campo"><label class="so-leitor" for="cr-texto">Assuntos. Cada linha vira um ${palavra()[0]}.</label><textarea class="entrada" id="cr-texto" rows="4" placeholder="${esc(ex)}" aria-describedby="cr-conta cr-erro">${esc(R.texto)}</textarea><p class="msg-erro" id="cr-erro" role="alert"></p></div>
        <div class="cr2-atalhos"><div class="fichas">${R.tipo === 'ref' && R.id ? '<button type="button" class="ficha" data-at="mesmo">Mesmo assunto, do meu jeito</button>' : ''}<button type="button" class="ficha" data-at="dez">${icone('varinha')}Me dá 10 assuntos</button>${noticia || slidesSo() ? '' : '<button type="button" class="ficha" data-at="noticia">Colar uma notícia</button>'}</div><span class="dica nums" id="cr-conta"></span></div>`;
      crescer();
    }
    const crescer = () => { const t = $('#cr-texto', p2); t.style.height = 'auto'; t.style.height = Math.min(Math.max(t.scrollHeight + 2, 118), 420) + 'px'; };
    const falhar = (t) => { const e = $('#cr-erro', p2), c = $('#cr-texto', p2); e.innerHTML = t ? icone('alerta') + `<span>${esc(t)}</span>` : ''; t ? c.setAttribute('aria-invalid', 'true') : c.removeAttribute('aria-invalid'); if (t) c.focus(); };
    const juntar = (ls) => { const t = $('#cr-texto', p2), ja = linhas(); R.texto = [...ja, ...ls.filter((l) => !ja.includes(l))].join('\n'); t.value = R.texto; falhar(''); crescer(); tres(); resumo(); guardar(); t.focus(); };
    p2.addEventListener('input', () => { R.texto = $('#cr-texto', p2).value; falhar(''); crescer(); tres(); resumo(); guardar(); });
    p2.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-at]'); if (!b) return;
      const a = b.dataset.at;
      if (a === 'mesmo') return juntar([`O mesmo assunto de “${ref(R.id).titulo}”, do meu jeito`]);
      if (a === 'noticia') { if (R.tipo === 'jeito') { R.id = 'noticia'; } else R.jeito = 'noticia'; if (!R.id) { R.tipo = 'jeito'; R.id = 'noticia'; } escolhendo = false; um(); dois(); tres(); resumo(); guardar(); $('#cr-texto', p2).focus(); return; }
      if (sugerindo) { sugerindo = false; return; }
      if (PR.acervo.real && P.claude() === 'desligado') return PR.avisar('Quem pensa nos assuntos é o Claude, e ele está desligado.', { tipo: 'erro', acao: 'Como ligar', aoAgir: () => PR.ir('#/conexoes?abrir=claude') });
      sugerindo = true;
      const antes = b.innerHTML; b.innerHTML = '<span class="giro" aria-hidden="true"></span>Pensando… Cancelar';
      try {
        const x = refDe(0), ls = await P.sugerir({ n: 10, sobre: assuntoPasta(), ref: x ? x.id : '', jeito: jeitoDe(0), menos: linhas() }, () => vivo && sugerindo);
        if (vivo && ls) juntar(ls);
      } catch (err) { PR.avisar(err.message, { tipo: 'erro' }); }
      sugerindo = false; b.innerHTML = antes;
    });

    /* ---------- 3. Sua gravação ---------- */
    function tres() {
      const ls = linhas(), quais = (ls.length ? ls : ['']).map((l, i) => [l, i]).filter(([, i]) => APARECE(jeitoDe(i)));
      p3.hidden = !R.id || !comRosto();
      if (p3.hidden) return;
      const gravei = R.gravei === null ? S.brutos.length >= quais.length && S.brutos.length > 0 : R.gravei;
      const usado = (k) => R.gravs[k] && S.brutos.some((b) => b.id === R.gravs[k]) ? R.gravs[k] : '';
      p3.innerHTML = `<h2 id="cr-3">Sua gravação</h2>${PR.segmentos('gravei', [['sim', 'Já gravei'], ['nao', 'Ainda não gravei']], gravei ? 'sim' : 'nao', 'Você já gravou?')}
        ${gravei ? `<ul class="cr2-grav">${quais.map(([l, i]) => `<li><span class="cr2-grav-t">${ls.length > 1 ? esc(l) : 'Use esta gravação'}</span><select class="entrada" data-g="${i}" aria-label="Gravação para ${esc(l || 'o vídeo')}"><option value="">${S.brutos.length ? 'Escolher gravação' : 'Nenhuma gravação ainda'}</option>${S.brutos.map((b) => `<option value="${esc(b.id)}" ${usado(i) === b.id ? 'selected' : ''}>${esc(b.nome)}${b.dur ? ` (${b.dur} s)` : ''}</option>`).join('')}</select></li>`).join('')}</ul>
          <p class="msg-erro" id="cr-g-erro" role="alert"></p><label class="elo rf-arq"><input type="file" accept="video/*,.mkv" multiple class="so-leitor">Enviar gravação deste computador</label>${PR.acervo.real ? '<p class="dica">Do celular: mande para a pasta Vídeos brutos, no seu Drive. Ela aparece aqui.</p>' : ''}`
          : '<p class="apoio">O Claude escreve o que falar. Quando o texto estiver pronto, você grava e manda a gravação pelo painel.</p>'}`;
    }
    p3.addEventListener('change', async (e) => {
      const t = e.target;
      if (t.type === 'radio') { R.gravei = t.value === 'sim'; tres(); resumo(); $('input:checked', p3).focus(); }
      if (t.dataset.g) { R.gravs[t.dataset.g] = t.value; if (R.gravei === null) R.gravei = true; $('#cr-g-erro', p3).innerHTML = ''; }
      if (t.type === 'file' && t.files.length) {
        const fs = [...t.files].filter((x) => /^video\//.test(x.type) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(x.name));
        if (!fs.length) PR.avisar('Isso não é um vídeo. Use MP4, MOV ou WEBM.', { tipo: 'erro' });
        for (const x of fs) try {
          PR.avisar(`Guardando “${x.name}”…`);
          const id = await P.guardarBruto(x), vaga = (linhas().length ? linhas() : ['']).findIndex((_, i) => APARECE(jeitoDe(i)) && !R.gravs[i]);
          if (vaga >= 0) R.gravs[vaga] = id;
        } catch (err) { PR.avisar(err.message, { tipo: 'erro' }); }
        R.gravei = true; vivo && tres();
      }
      guardar();
    });

    /* ---------- Resumo e envio ---------- */
    function frase() {
      const ls = linhas(), n = Math.max(1, ls.length), js = [...new Set(Array.from({ length: n }, (_, i) => jeitoDe(i)))];
      const j = js.length === 1 && PR.jeito(js[0]) && js[0] !== 'carrossel' ? ` de ${PR.nomeJeito(js[0]).toLowerCase().replace('2d', '2D').replace('3d', '3D')}` : '';
      const como = R.tipo === 'ref' ? `, no jeito de “${ref(R.id).titulo}”` : R.tipo === 'pasta' ? `, no jeito da pasta “${R.id}”` : '';
      return `<b>${n} ${palavra()[n === 1 ? 0 : 1]}</b>${j}${esc(como)}`;
    }
    function resumo() {
      const ls = linhas(), n = ls.length, tempo = P.previsao && n ? P.previsao * n : 0;
      const conta = $('#cr-conta', p2); if (conta) conta.textContent = n ? `${n} ${palavra()[n === 1 ? 0 : 1]}` : '';
      const aberto = $('details', fim) && $('details', fim).open;
      const so = slidesSo(), animado = !comRosto() && !so;
      fim.innerHTML = `${R.id && n ? `<p class="cr2-frase">${frase()}.${tempo ? ` <span>Leva mais ou menos ${tempo < 90 ? `${Math.round(tempo)} min` : `${Math.round(tempo / 60)} h`}.</span>` : ''}</p>` : ''}
        <button type="submit" class="bt bt-vai">${icone('criar')}${n > 1 ? `Fazer ${n} ${palavra()[1]}` : `Fazer o ${palavra()[0]}`}</button>
        <details class="cr2-mais" ${aberto ? 'open' : ''}><summary>Mais opções</summary><div>
          ${so ? '' : `<div class="aj-l"><span><strong>Música de fundo</strong></span>${PR.segmentos('musica', [['sim', 'Com'], ['nao', 'Sem']], R.musica, 'Música de fundo')}</div>`}
          ${animado ? `<div class="aj-l"><span><strong>Voz</strong><small>${PR.temVoz() ? 'Lida pela voz que você conectou.' : 'Sem voz conectada, sai só com texto na tela.'}</small></span>${PR.segmentos('voz', [['sim', 'Com'], ['nao', 'Só texto']], PR.temVoz() ? R.voz : 'nao', 'Voz')}</div>` : ''}
          <div class="aj-l"><span><strong>Cores e @</strong><small>@${esc(S.marca.arroba || 'sua.marca')}</small></span><span class="cr2-cores">${S.marca.cores.map((c) => `<i style="background:${esc(c)}"></i>`).join('')}<a class="elo" href="#/conexoes?foco=marca">Mudar</a></span></div></div></details>`;
    }
    fim.addEventListener('change', (e) => { const s = e.target.closest('[data-seg]'); if (s) { R[s.dataset.seg] = e.target.value; guardar(); } });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ls = linhas(), bt = $('[type=submit]', fim);
      if (bt.disabled) return;
      if (!R.id) { PR.avisar('Escolha primeiro com o que ele vai parecer.', { tipo: 'erro' }); p1.scrollIntoView({ block: 'center' }); const n = $('.cr2-c', p1); n && n.focus(); return; }
      if (!ls.length) return falhar('Escreva pelo menos um assunto. Cada linha vira um post.');
      if (ls.length > MAX) return falhar(`São ${ls.length} linhas. Peça até ${MAX} por vez.`);
      const gravei = !p3.hidden && $('input[value=sim]', p3) && $('input[value=sim]', p3).checked;
      if (gravei) {
        const falta = $$('[data-g]', p3).find((s) => !s.value);
        if (falta) { $('#cr-g-erro', p3).innerHTML = icone('alerta') + '<span>Escolha uma gravação para cada vídeo, ou marque “Ainda não gravei”.</span>'; falta.focus(); return; }
      }
      const pedidos = ls.map((assunto, i) => {
        const x = refDe(i), j = jeitoDe(i), cara = APARECE(j);
        return { titulo: P.titulo(assunto), assunto, jeito: j, ref: x ? x.id : '', copiar: x ? (x.gostei.length ? x.gostei : PR.padraoDe(x)) : [], escolhi: !!(x && x.gostei.length), nota: x ? x.nota : '', gravacao: cara && gravei ? R.gravs[i] : '', roteiro: cara && !gravei, musica: j !== 'carrossel' && R.musica === 'sim', voz: j !== 'carrossel' && !cara && R.voz === 'sim' && PR.temVoz() };
      });
      try { await PR.ocupar(bt, 'Enviando…', () => P.pedir(pedidos)); } catch (err) { return PR.avisar(err.message, { tipo: 'erro' }); }
      S.rascunho = null; PR.salvar();
      PR.ir('#/videos');
      const off = P.claude() === 'desligado', n = pedidos.length;
      PR.avisar(off ? `${n === 1 ? 'Pedido guardado' : `${n} pedidos guardados`}. O Claude começa assim que você ligar.` : `${n === 1 ? 'Pedido enviado' : `${n} pedidos enviados`}. O Claude já vai começar.`, off ? { ms: 8000, acao: 'Como ligar', aoAgir: () => PR.ir('#/conexoes?abrir=claude') } : {});
    });

    um(); dois(); tres(); resumo();
    const pos = () => JSON.stringify([S.brutos.map((b) => b.id), P.claude()]);
    let antes = pos();
    P.aoMudar = () => { const n = pos(); if (vivo && n !== antes && !f.contains(document.activeElement)) { tres(); resumo(); } antes = n; };
    return () => { vivo = false; };
  }
};
