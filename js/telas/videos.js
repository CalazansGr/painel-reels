/* Meus vídeos: agenda em colunas por dia, quadro por etapa, pastas do Drive e a janela de cada vídeo. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR;
  let ver = 'agenda', filtro = 'aprovar', semana = 0, rolX = 0, pousou = null;

  const achar = (id) => PR.estado.videos.find((v) => v.id === id);
  const quando = (v) => `${PR.dataCurta(v.dia)}, ${v.hora}`;
  const pct = (v) => `<span class="anda" data-pct="${v.id}" style="--p:${(v.pct || 0) / 100}"><i></i><b class="nums">${Math.round(v.pct || 0)}%</b></span>`;

  function agendar(v, dia, hora) {
    const antes = { estado: v.estado, dia: v.dia, hora: v.hora, falhou: v.falhou };
    pousou = v.id;
    Object.assign(v, { estado: 'agendado', dia, hora }); delete v.falhou;
    PR.mudou(); PR.redesenhar();
    PR.avisar(`“${v.titulo}” agendado para ${quando(v)}.`, { acao: 'Desfazer', aoAgir: () => { Object.assign(v, antes); PR.mudou(); PR.redesenhar(); } });
  }
  function tirarDaAgenda(v) {
    const antes = { estado: v.estado, dia: v.dia, hora: v.hora };
    v.estado = 'aprovar'; delete v.dia; delete v.hora; delete v.falhou; pousou = v.id;
    PR.mudou(); PR.redesenhar();
    PR.avisar(`“${v.titulo}” saiu da agenda.`, { acao: 'Desfazer', aoAgir: () => { Object.assign(v, antes); PR.mudou(); PR.redesenhar(); } });
  }
  function produzir(v) { v.estado = 'produzindo'; v.pct = 3; PR.mudou(); PR.redesenhar(); PR.avisar(`“${v.titulo}” entrou em produção.`); }
  function excluir(v) {
    const i = PR.estado.videos.indexOf(v);
    PR.estado.videos.splice(i, 1); PR.mudou(); PR.redesenhar();
    PR.avisar(`“${v.titulo}” excluído.`, { acao: 'Desfazer', ms: 7000, aoAgir: () => { PR.estado.videos.splice(i, 0, v); PR.mudou(); PR.redesenhar(); } });
  }

  /* ---------- Janela do vídeo ---------- */
  function abrir(v) {
    const pos = PR.ESTADOS.findIndex((e) => e[0] === v.estado), insta = PR.estado.conexoes.instagram;
    let acoes = '', meio = '';
    if (v.estado === 'ideia') acoes = `<button class="bt bt-vai" data-a="produzir">${icone('criar')}Produzir vídeo</button><a class="bt" href="#/criar?de=${v.id}">Editar</a>`;
    if (v.estado === 'produzindo') { meio = `<div class="jv-prod"><strong>Seu Claude está trabalhando</strong>${pct(v)}</div>`; acoes = '<button class="bt" data-a="parar">Parar e voltar para ideia</button>'; }
    if (v.estado === 'aprovar') {
      meio = `${HTML_HORA}<p class="dica">${insta === 'ok' ? 'O painel posta sozinho nesse horário.' : 'Sem Instagram conectado, o vídeo vai para a pasta Vídeos prontos e você posta. O horário serve de lembrete.'}</p>`;
      acoes = `<button class="bt bt-vai" data-a="aprovar">${icone('check')}Aprovar e agendar</button><button class="bt" data-a="ajuste">Pedir ajuste</button>`;
    }
    if (v.estado === 'agendado') {
      meio = `${v.falhou ? `<p class="msg-erro">${icone('alerta')}<span>Não foi postado ${quando(v)}. ${insta === 'ok' ? 'O Instagram não respondeu.' : 'O Instagram estava desconectado.'}</span></p>` : ''}${HTML_HORA}`;
      acoes = v.falhou ? (insta === 'ok' ? `<button class="bt bt-vai" data-a="postar">${icone('girar')}Postar agora</button><button class="bt" data-a="mudar">Usar novo horário</button>` : `<a class="bt bt-vai" href="#/conexoes?abrir=instagram">Reconectar o Instagram</a><button class="bt" data-a="baixar">${icone('baixar')}Baixar</button>`)
        : `<button class="bt" data-a="mudar">Salvar horário</button><button class="bt" data-a="baixar">${icone('baixar')}Baixar</button>`;
    }
    if (v.estado === 'publicado') {
      meio = v.m ? `<dl class="jv-num">${[['Alcance', v.m.alcance], ['Curtidas', v.m.curtidas], ['Salvos', v.m.salvos], ['Comentários', v.m.comentarios]].map(([a, b]) => `<div><dt>${a}</dt><dd>${PR.num(b)}</dd></div>`).join('')}</dl>` : '<p class="apoio">Os números aparecem algumas horas depois da postagem.</p>';
      acoes = `<a class="bt" href="#/criar?de=${v.id}">${icone('criar')}Fazer outro parecido</a><button class="bt" data-a="baixar">${icone('baixar')}Baixar</button>`;
    }
    const d = PR.janela(`<div class="jv"><div class="jv-cel"></div><div class="jv-info">
      <h2>${esc(v.titulo)}</h2><p class="apoio">${PR.nomeEstilo(v)}${v.dia ? `, ${quando(v)}` : ''}</p>
      <ol class="jv-trilho" aria-label="Etapa: ${PR.nomeEstado(v.estado)}">${PR.ESTADOS.map(([, n], i) => `<li class="${i < pos ? 'foi' : ''} ${i === pos ? 'aqui' : ''}"><i></i><span>${n}</span></li>`).join('')}</ol>
      <blockquote>“${esc(v.fala)}”</blockquote>${meio}<div class="jv-ajuste" hidden><div class="campo"><label for="jv-aj">O que mudar?</label><textarea class="entrada" id="jv-aj" rows="3" placeholder="Ex.: deixar a abertura mais rápida"></textarea></div><div class="bts"><button class="bt bt-vai" data-a="enviar-ajuste">Enviar ajuste</button><button class="bt bt-nu" data-a="cancelar-ajuste">Cancelar</button></div></div>
      <div class="bts jv-acoes">${acoes}${v.estado !== 'publicado' ? `<button class="bt bt-nu bt-perigo jv-exc" data-a="excluir">${icone('lixo')}Excluir</button>` : ''}</div></div></div>`,
    { rotulo: v.titulo, classe: 'janela-larga', aoFechar: () => { if (PR.rota().q.has('abrir')) history.replaceState(null, '', '#/videos'); } });
    $('.jv-cel', d).append(PR.celular({ video: v, largura: 252 }).el);
    const vaga = PR.vagasLivres(1)[0] || { dia: PR.dia(1) }, marcado = v.estado === 'agendado' && !v.falhou;
    const ler = $('.sh', d) && ligarHora(d, v, marcado ? v.dia : vaga.dia, marcado ? v.hora : vaga.hora);
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const a = b.dataset.a;
      const aj = (sim) => { $('.jv-ajuste', d).hidden = !sim; $('.jv-acoes', d).hidden = sim; if (sim) $('#jv-aj', d).focus(); };
      if (a === 'ajuste') return aj(true);
      if (a === 'cancelar-ajuste') return aj(false);
      if (a === 'baixar') return PR.baixarVideo(b, v);
      if (a === 'enviar-ajuste') { v.estado = 'produzindo'; v.pct = 40; d.fechar(); PR.mudou(); PR.redesenhar(); PR.avisar('Ajuste enviado. O vídeo voltou para a produção.'); return; }
      if (a === 'postar') { PR.ocupar(b, 'Postando…', async () => { await PR.espera(1100); v.estado = 'publicado'; v.dia = PR.dia(); v.hora = new Date().toTimeString().slice(0, 5); delete v.falhou; }).then(() => { d.fechar(); PR.mudou(); PR.redesenhar(); PR.avisar('Postado no Instagram.'); }); return; }
      let q = null;
      if (a === 'aprovar' || a === 'mudar') { q = ler(); if (!q) return; }
      d.fechar();
      if (a === 'produzir') produzir(v);
      if (a === 'parar') { v.estado = 'ideia'; delete v.pct; PR.mudou(); PR.redesenhar(); }
      if (a === 'excluir') excluir(v);
      if (q) { agendar(v, q.dia, q.hora); }
    });
  }

  /* ---------- Quadro ---------- */
  const cartao = (v) => `<li><button type="button" class="vid ${v.falhou ? 'falhou' : ''}" data-v="${v.id}" data-anima ${v.estado === 'publicado' || v.estado === 'produzindo' ? '' : 'draggable="true"'}><span data-mini="${v.id}"></span><span class="vid-t"><strong>${esc(v.titulo)}</strong>${v.estado === 'produzindo' ? pct(v) : `<small>${v.falhou ? icone('alerta') + 'Não foi postado' : v.dia ? quando(v) : PR.nomeEstilo(v)}</small>`}</span></button></li>`;
  const DICAS = { ideia: 'Anote ideias e produza quando quiser.', produzindo: 'Nada em produção agora.', aprovar: 'Nenhum vídeo esperando você.', agendado: 'Aprove um vídeo para agendar.', publicado: 'Os vídeos postados aparecem aqui.' };

  function quadro(raiz) {
    const S = PR.estado;
    raiz.append(el(`<div class="qd-filtro" role="group" aria-label="Etapa">${PR.ESTADOS.map(([id, n]) => `<button type="button" class="ficha" data-f="${id}" aria-pressed="${filtro === id}">${n} <b class="nums">${S.videos.filter((v) => v.estado === id).length}</b></button>`).join('')}</div>`));
    const q = el(`<div class="qd" data-filtro="${filtro}">${PR.ESTADOS.map(([id, n]) => {
      const l = S.videos.filter((v) => v.estado === id);
      if (id === 'agendado') l.sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
      return `<section class="qd-col" data-col="${id}" aria-label="${n}, ${l.length} vídeos"><h2>${n}<span class="nums">${l.length}</span></h2><ul>${l.map(cartao).join('')}</ul>${l.length ? '' : `<p class="qd-vazio">${DICAS[id]}</p>`}${id === 'ideia' ? `<a class="qd-mais" href="#/criar?modo=ideia">${icone('adicionar')}Nova ideia</a>` : ''}</section>`;
    }).join('')}</div>`);
    raiz.append(q);
    PR.miniaturas(q, achar);
    $$('[data-f]', raiz).forEach((b) => b.addEventListener('click', () => { filtro = b.dataset.f; q.dataset.filtro = filtro; $$('[data-f]', raiz).forEach((x) => x.setAttribute('aria-pressed', x === b)); }));

    /* Arrastar é atalho; as mesmas ações existem na janela do vídeo para teclado e toque */
    let leva = null;
    const pode = (v, col) => (v.estado === 'ideia' && col === 'produzindo') || (v.estado === 'aprovar' && col === 'agendado') || (v.estado === 'agendado' && col === 'aprovar');
    $$('.vid', q).forEach((b) => {
      const v = achar(b.dataset.v);
      b.addEventListener('click', () => abrir(v));
      b.addEventListener('dragstart', (e) => { leva = v; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', v.id); requestAnimationFrame(() => { b.classList.add('voando'); $$('.qd-col', q).forEach((c) => c.classList.toggle('aceita', pode(v, c.dataset.col))); }); });
      b.addEventListener('dragend', () => { leva = null; b.classList.remove('voando'); $$('.qd-col', q).forEach((c) => c.classList.remove('aceita', 'sobre')); });
    });
    $$('.qd-col', q).forEach((c) => {
      c.addEventListener('dragover', (e) => { if (leva && pode(leva, c.dataset.col)) { e.preventDefault(); c.classList.add('sobre'); } });
      c.addEventListener('dragleave', (e) => { if (!c.contains(e.relatedTarget)) c.classList.remove('sobre'); });
      c.addEventListener('drop', (e) => {
        e.preventDefault();
        const v = leva;
        if (!v) return;
        if (c.dataset.col === 'produzindo') { if (PR.estado.conexoes.claude !== 'ok') return PR.avisar('Conecte seu Claude para produzir.', { tipo: 'erro', acao: 'Conectar', aoAgir: () => PR.ir('#/conexoes?abrir=claude') }); produzir(v); }
        if (c.dataset.col === 'agendado') { const o = PR.vagasLivres(1)[0]; escolherHora(v, o ? o.dia : PR.dia(1), { x: e.clientX, y: e.clientY }); }
        if (c.dataset.col === 'aprovar') tirarDaAgenda(v);
      });
    });
  }

  /* ---------- Escolha de dia e horário ---------- */
  const agoraH = () => new Date().toTimeString().slice(0, 5);
  const HTML_HORA = `<div class="sh"><fieldset class="campo"><legend class="rotulo">Horário</legend><div class="fichas" style="margin-top:7px"></div></fieldset>
    <div class="sh-l"><div class="campo"><label for="sh-dia">Dia</label><select class="entrada" id="sh-dia"></select></div><div class="campo"><label for="sh-h">Outra hora</label><input class="entrada" type="time" id="sh-h"></div></div><p class="msg-erro" id="sh-erro" role="alert"></p></div>`;
  function ligarHora(d, v, dia, hora) {
    const sel = $('#sh-dia', d), campo = $('#sh-h', d), erro = $('#sh-erro', d);
    const ocupado = (h) => PR.estado.videos.find((x) => x !== v && x.dia === dia && x.hora === h);
    const passou = (h) => dia < PR.dia() || (dia === PR.dia() && h <= agoraH());
    const dias = Array.from({ length: 28 }, (_, i) => PR.dia(i));
    if (!dias.includes(dia)) dias.push(dia), dias.sort();
    sel.innerHTML = dias.map((x) => `<option value="${x}">${PR.dataCurta(x)}</option>`).join('');
    const pintar = () => {
      sel.value = dia; campo.value = hora || '';
      $('.fichas', d).innerHTML = PR.horarios(PR.estado.porDia).map((h) => `<button type="button" class="ficha" data-h="${h}" aria-pressed="${h === hora}" ${ocupado(h) || passou(h) ? `disabled title="${passou(h) ? 'Já passou' : 'Ocupado'}"` : ''}>${h}</button>`).join('');
    };
    const livre = () => PR.horarios(PR.estado.porDia).find((h) => !ocupado(h) && !passou(h)) || '';
    const limpa = () => { erro.innerHTML = ''; campo.removeAttribute('aria-invalid'); };
    if (!hora || ocupado(hora) || passou(hora)) hora = livre();
    pintar();
    sel.addEventListener('change', () => { dia = sel.value; if (!hora || ocupado(hora) || passou(hora)) hora = livre(); limpa(); pintar(); });
    campo.addEventListener('input', () => { hora = campo.value; limpa(); $$('[data-h]', d).forEach((b) => b.setAttribute('aria-pressed', b.dataset.h === hora)); });
    $('.fichas', d).addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (b) { hora = b.dataset.h; limpa(); pintar(); $(`[data-h="${hora}"]`, d).focus(); } });
    return () => {
      const o = ocupado(hora), t = !hora ? 'Escolha um horário ou digite outra hora.' : passou(hora) ? 'Esse horário já passou. Escolha outro.' : o ? `Já tem “${esc(o.titulo)}” às ${hora}. Escolha outro.` : '';
      if (!t) return { dia, hora };
      erro.innerHTML = icone('alerta') + `<span>${t}</span>`; campo.setAttribute('aria-invalid', 'true'); campo.focus();
      return null;
    };
  }
  /* Abre junto do dia em que o vídeo foi solto */
  function escolherHora(v, dia, pt) {
    const d = PR.janela(`<h2>Escolha o horário</h2><p class="apoio">“${esc(v.titulo)}”, ${PR.dataCurta(dia)}</p>${HTML_HORA}<div class="bts"><button type="button" class="bt bt-vai" data-ok>${icone('calendario')}Agendar</button><button type="button" class="bt bt-nu" data-nao>Cancelar</button></div>`, { rotulo: 'Escolher horário', classe: 'janela-hora' });
    const ler = ligarHora(d, v, dia, v.hora);
    if (pt && innerWidth > 900) { const w = d.offsetWidth, h = d.offsetHeight; Object.assign(d.style, { margin: 0, left: PR.limitar(pt.x - w / 2, 14, innerWidth - w - 14) + 'px', top: PR.limitar(pt.y - 90, 14, Math.max(14, innerHeight - h - 14)) + 'px' }); }
    $('[data-nao]', d).addEventListener('click', d.fechar);
    $('[data-ok]', d).addEventListener('click', () => { const q = ler(); if (q) { d.fechar(); agendar(v, q.dia, q.hora); } });
    const p = $('[aria-pressed=true]', d); p && p.focus();
  }

  /* ---------- Agenda: cada coluna é um dia ---------- */
  const DICA = `${matchMedia('(pointer: coarse)').matches ? 'Segure um vídeo e arraste' : 'Arraste um vídeo'} para outro dia. Solte em cima de um horário, ou em qualquer parte do dia para escolher a hora.`;
  function agenda(raiz) {
    const S = PR.estado, hoje = PR.dia(), agora = agoraH(), hs = PR.horarios(S.porDia);
    const dias = Array.from({ length: 7 }, (_, i) => PR.dia(semana * 7 + i));
    const f = (x, o) => PR.data(x).toLocaleDateString('pt-BR', o).replace('.', '');
    const fila = S.videos.filter((v) => v.falhou || v.estado === 'aprovar').sort((a, b) => !!b.falhou - !!a.falhou), prod = S.videos.filter((v) => v.estado === 'produzindo');
    const card = (v, naFila) => `<li><button type="button" class="ag-c ${v.falhou ? 'falhou' : ''}" data-v="${v.id}" ${v.estado === 'publicado' ? '' : 'data-leva'} data-anima><span data-mini="${v.id}"></span><span>${naFila ? '' : `<b class="nums">${v.hora}</b>`}<strong>${esc(v.titulo)}</strong>${v.falhou ? `<small>${icone('alerta')}Não postado</small>` : v.estado === 'publicado' ? `<small>${icone('check')}Postado</small>` : ''}</span></button></li>`;
    raiz.append(el(`<div class="ag-topo"><p>${DICA}</p><div class="bts">${semana ? '<button type="button" class="bt bt-mini" data-s="0">Hoje</button>' : ''}<button type="button" class="bt bt-mini" data-s="-1" aria-label="7 dias antes">${icone('voltar')}</button><button type="button" class="bt bt-mini" data-s="1" aria-label="Próximos 7 dias">${icone('avancar')}</button></div></div>`));
    const c = el(`<div class="ag"><section class="ag-fila" aria-label="Sem horário, ${fila.length} vídeos"><h2>Sem horário<span class="nums">${fila.length}</span></h2>
      ${fila.length ? `<ul>${fila.map((v) => card(v, true)).join('')}</ul>` : '<p class="ag-vazio">Tudo agendado. Vídeos prontos aparecem aqui.</p>'}
      ${prod.length ? `<div class="ag-prod"><h3>Em produção</h3>${prod.map((v) => `<button type="button" data-v="${v.id}"><strong>${esc(v.titulo)}</strong>${pct(v)}</button>`).join('')}</div>` : ''}</section>
      <div class="ag-dias" tabindex="0" role="region" aria-label="Agenda por dia">${dias.map((d) => {
        const vs = S.videos.filter((v) => v.dia === d && !v.falhou), horas = [...new Set([...hs, ...vs.map((v) => v.hora)])].sort();
        const linhas = horas.map((h) => { const v = vs.find((x) => x.hora === h);
          return v ? card(v) : d < hoje || (d === hoje && h <= agora) ? '' : `<li><button type="button" class="ag-livre nums" data-livre="${d}|${h}" aria-label="Horário livre: ${PR.dataCurta(d)}, ${h}"><span>${h}</span>${icone('adicionar')}</button></li>`; }).join('');
        return `<section class="ag-dia ${d === hoje ? 'hoje' : ''} ${d < hoje ? 'passado' : ''}" data-d="${d}" aria-label="${f(d, { weekday: 'long', day: 'numeric', month: 'long' })}, ${vs.length} de ${S.porDia} vídeos"><h2><span><b>${f(d, { day: 'numeric' })}</b>${d === hoje ? 'hoje' : f(d, { weekday: 'short' })}</span><em class="nums">${vs.length}/${S.porDia}</em></h2>${linhas ? `<ul>${linhas}</ul>` : `<p class="ag-vazio">${d < hoje ? 'Nada postado.' : 'Os horários de hoje já passaram.'}</p>`}</section>`; }).join('')}</div></div>`);
    raiz.append(c);
    PR.miniaturas(c, achar);
    const trilho = $('.ag-dias', c);
    trilho.scrollLeft = rolX;
    trilho.addEventListener('scroll', () => { rolX = trilho.scrollLeft; }, { passive: true });
    if (pousou) { const p = $(`[data-v="${pousou}"]`, c); pousou = null; if (p) { p.classList.add('pousou'); p.focus({ preventScroll: true }); setTimeout(() => p.classList.remove('pousou'), 700); } }

    $$('[data-s]', raiz).forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.s; semana = k ? semana + k : 0; rolX = 0; PR.redesenhar(); PR.nascer($('.ag')); const n = $(`[data-s="${k || 1}"]`); n && n.focus(); }));
    $$('[data-v]', c).forEach((b) => b.addEventListener('click', () => abrir(achar(b.dataset.v))));
    $$('[data-livre]', c).forEach((b) => b.addEventListener('click', () => {
      const [dia, hora] = b.dataset.livre.split('|'), prontos = S.videos.filter((v) => v.estado === 'aprovar');
      const d = PR.janela(`<h2>O que postar ${PR.dataCurta(dia)}, ${hora}?</h2>${prontos.length ? `<div class="opcoes">${prontos.map((v) => `<button type="button" class="opcao opcao-v" data-v="${v.id}" data-anima><span data-mini="${v.id}"></span><div><strong>${esc(v.titulo)}</strong><span>${PR.nomeEstilo(v)}</span></div></button>`).join('')}</div><p class="dica">Escolher aqui já aprova o vídeo.</p>` : '<p class="apoio">Nenhum vídeo pronto para aprovar agora.</p>'}<div class="bts"><a class="bt" href="#/criar">${icone('criar')}Criar um novo</a></div>`, { rotulo: 'Escolher vídeo' });
      PR.miniaturas(d, achar);
      $$('[data-v]', d).forEach((x) => x.addEventListener('click', () => { d.fechar(); agendar(achar(x.dataset.v), dia, hora); }));
    }));
    PR.arrastavel(c, {
      itens: '[data-leva]', trilho: '.ag-dias',
      alvo: (e, id) => e.closest('[data-livre]') || e.closest('.ag-dia:not(.passado)') || (achar(id).estado === 'agendado' ? e.closest('.ag-fila') : null),
      rotulo: (o) => o.dataset.livre ? o.dataset.livre.replace(/(.*)\|(.*)/, (_, d, h) => `${PR.dataCurta(d)}, ${h}`) : o.dataset.d ? `${PR.dataCurta(o.dataset.d)}, escolher hora` : 'Tirar da agenda',
      soltar(id, onde, pt) {
        const v = achar(id);
        if (onde.dataset.livre) return agendar(v, ...onde.dataset.livre.split('|'));
        if (onde.dataset.d) return escolherHora(v, onde.dataset.d, pt);
        if (!v.falhou) tirarDaAgenda(v);
      }
    });
  }

  /* ---------- Pastas: o que está no Drive ---------- */
  const PRONTO = { agendado: 'Aprovado', publicado: 'Postado' };
  function pastas(raiz) {
    const S = PR.estado, ligado = S.conexoes.drive === 'ok', prontos = S.videos.filter((v) => PRONTO[v.estado] && v.clipe), brutos = S.videos.length ? PR.GRAVACOES : [];
    const vazio = (t) => `<p class="ag-vazio">${t}</p>`;
    raiz.append(el(`<div class="ps">${ligado ? '' : '<p class="ps-aviso">Seu Drive ainda não está ligado, então estas pastas estão só neste computador. <a href="#/conexoes?abrir=drive">Conectar o Drive</a></p>'}
      <section aria-labelledby="t-br"><div class="linha-t"><h2 id="t-br">${icone('pasta')}Vídeos brutos</h2><span class="dica">Grave no celular e mande para esta pasta. A IA pega daqui.</span></div>
        ${brutos.length ? `<ul class="ps-l">${brutos.map((g) => `<li data-anima><span data-mini="${g.id}"></span><div><strong>${esc(g.nome)}</strong><small class="nums">0:${String(g.dur).padStart(2, '0')}</small></div><a class="bt bt-mini" href="#/criar?gravacao=${g.formato}">Editar</a></li>`).join('')}</ul>` : vazio('Nenhuma gravação ainda.')}</section>
      <section aria-labelledby="t-pr"><div class="linha-t"><h2 id="t-pr">${icone('pasta')}Vídeos prontos</h2><span class="dica">${S.conexoes.instagram === 'ok' ? 'Cópia de tudo que você aprovou.' : 'Abra esta pasta no celular, baixe e poste.'}</span></div>
        ${prontos.length ? `<ul class="ps-l">${prontos.map((v) => `<li data-anima><span data-mini="${v.id}"></span><div><strong>${esc(v.titulo)}</strong><small>${PRONTO[v.estado]}, ${quando(v)}</small></div><button type="button" class="bt bt-mini" data-b="${v.id}">${icone('baixar')}Baixar</button></li>`).join('')}</ul>` : vazio('Os vídeos que você aprovar aparecem aqui.')}</section></div>`));
    PR.miniaturas(raiz, (id) => achar(id) || PR.GRAVACOES.find((g) => g.id === id));
    $$('[data-b]', raiz).forEach((b) => b.addEventListener('click', () => PR.baixarVideo(b, achar(b.dataset.b))));
  }

  PR.telas.videos = {
    titulo: 'Meus vídeos',
    desenhar(r, q) {
      const S = PR.estado;
      if (['agenda', 'etapas', 'pastas'].includes(q.get('ver'))) { ver = q.get('ver'); history.replaceState(null, '', '#/videos'); }
      r.append(el(`<header class="tela-topo"><div><h1>Meus vídeos <em>${new Date().toLocaleDateString('pt-BR', { month: 'long' })}</em></h1></div><div class="vd-ctrl"><div class="vd-dia"><span id="rot-dia">Vídeos por dia</span><div class="passo-n" role="group" aria-labelledby="rot-dia"><button type="button" data-n="-1" aria-label="Menos um por dia" ${S.porDia <= 1 ? 'disabled' : ''}>${icone('menos')}</button><output aria-live="polite">${S.porDia}</output><button type="button" data-n="1" aria-label="Mais um por dia" ${S.porDia >= 8 ? 'disabled' : ''}>${icone('adicionar')}</button></div></div>${PR.segmentos('ver', [['agenda', 'Agenda', 'calendario'], ['etapas', 'Etapas', 'videos'], ['pastas', 'Pastas', 'pasta']], ver, 'Como ver')}</div></header>`));
      const corpo = el('<div></div>');
      r.append(corpo);
      ({ agenda, etapas: quadro, pastas })[ver](corpo);
      $$('[data-seg=ver] input', r).forEach((i) => i.addEventListener('change', () => { ver = i.value; PR.redesenhar(); PR.nascer($('.ag, .qd, .ps')); $(`[data-seg=ver] input[value=${ver}]`).focus(); }));
      $$('[data-n]', r).forEach((b) => b.addEventListener('click', () => { S.porDia = PR.limitar(S.porDia + +b.dataset.n, 1, 8); PR.salvar(); PR.redesenhar(); const n = $(`[data-n="${b.dataset.n}"]`); n && !n.disabled && n.focus(); if (ver === 'etapas') PR.avisar(`${S.porDia} ${S.porDia === 1 ? 'horário' : 'horários'} por dia: ${PR.horarios(S.porDia).join(', ')}.`); }));
      const alvo = q.get('abrir') && achar(q.get('abrir'));
      if (alvo) setTimeout(() => { if (!$('dialog[open]')) abrir(alvo); }, 80);
    }
  };
})();
