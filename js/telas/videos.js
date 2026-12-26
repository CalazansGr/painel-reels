/* Meus vídeos: quadro por etapa, calendário por horário e a janela de cada vídeo. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR;
  let ver = 'quadro', filtro = 'aprovar', semana = 0, diaSel = null;

  const achar = (id) => PR.estado.videos.find((v) => v.id === id);
  const quando = (v) => `${PR.dataCurta(v.dia)}, ${v.hora}`;
  const pct = (v) => `<span class="anda" data-pct="${v.id}" style="--p:${(v.pct || 0) / 100}"><i></i><b class="nums">${Math.round(v.pct || 0)}%</b></span>`;

  function agendar(v, dia, hora) {
    const antes = { estado: v.estado, dia: v.dia, hora: v.hora };
    Object.assign(v, { estado: 'agendado', dia, hora }); delete v.falhou;
    PR.mudou(); PR.redesenhar();
    PR.avisar(`“${v.titulo}” agendado para ${quando(v)}.`, { acao: 'Desfazer', aoAgir: () => { Object.assign(v, antes); PR.mudou(); PR.redesenhar(); } });
  }
  function produzir(v) { v.estado = 'produzindo'; v.pct = 3; PR.mudou(); PR.redesenhar(); PR.avisar(`“${v.titulo}” entrou em produção.`); }
  function excluir(v) {
    const i = PR.estado.videos.indexOf(v);
    PR.estado.videos.splice(i, 1); PR.mudou(); PR.redesenhar();
    PR.avisar(`“${v.titulo}” excluído.`, { acao: 'Desfazer', ms: 7000, aoAgir: () => { PR.estado.videos.splice(i, 0, v); PR.mudou(); PR.redesenhar(); } });
  }
  /* Baixa de verdade a capa desenhada na prévia; o vídeo em si é simulado */
  PR.baixarVideo = async (bt, v) => {
    await PR.ocupar(bt, 'Baixando…', async () => {
      const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
      PR.desenharCena(c.getContext('2d'), 1080, 1920, 1.1, v);
      await PR.espera(600);
      const a = document.createElement('a');
      a.download = `capa-${v.titulo.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.png`;
      a.href = c.toDataURL('image/png'); a.click();
    });
    PR.avisar('Capa baixada. No produto final, vem o vídeo completo.');
  };
  const opcoesHora = (v) => {
    const l = PR.vagasLivres(6);
    if (v.dia && v.hora && v.estado === 'agendado' && !v.falhou) l.unshift({ dia: v.dia, hora: v.hora });
    return l.map((o) => `<option value="${o.dia}|${o.hora}">${PR.dataCurta(o.dia)}, ${o.hora}</option>`).join('');
  };

  /* ---------- Janela do vídeo ---------- */
  function abrir(v) {
    const pos = PR.ESTADOS.findIndex((e) => e[0] === v.estado), insta = PR.estado.conexoes.instagram;
    let acoes = '', meio = '';
    if (v.estado === 'ideia') acoes = `<button class="bt bt-vai" data-a="produzir">${icone('criar')}Produzir vídeo</button><a class="bt" href="#/criar?de=${v.id}">Editar</a>`;
    if (v.estado === 'produzindo') { meio = `<div class="jv-prod"><strong>Seu Claude está trabalhando</strong>${pct(v)}</div>`; acoes = '<button class="bt" data-a="parar">Parar e voltar para ideia</button>'; }
    if (v.estado === 'aprovar') {
      meio = `<div class="campo"><label for="jv-hora">Quando postar</label><select class="entrada" id="jv-hora">${opcoesHora(v)}</select><small>${insta === 'ok' ? 'O painel posta sozinho nesse horário.' : 'Sem Instagram conectado, você baixa e posta. O horário serve de lembrete.'}</small></div>`;
      acoes = `<button class="bt bt-vai" data-a="aprovar">${icone('check')}Aprovar e agendar</button><button class="bt" data-a="ajuste">Pedir ajuste</button>`;
    }
    if (v.estado === 'agendado') {
      meio = `${v.falhou ? `<p class="msg-erro">${icone('alerta')}<span>Não foi postado ${quando(v)}. ${insta === 'ok' ? 'O Instagram não respondeu.' : 'O Instagram estava desconectado.'}</span></p>` : ''}<div class="campo"><label for="jv-hora">${v.falhou ? 'Novo horário' : 'Horário'}</label><select class="entrada" id="jv-hora">${opcoesHora(v)}</select></div>`;
      acoes = v.falhou ? (insta === 'ok' ? `<button class="bt bt-vai" data-a="postar">${icone('girar')}Postar agora</button><button class="bt" data-a="mudar">Usar novo horário</button>` : `<a class="bt bt-vai" href="#/conexoes?abrir=instagram">Reconectar o Instagram</a><button class="bt" data-a="baixar">${icone('baixar')}Baixar</button>`)
        : `<button class="bt" data-a="mudar">Mudar horário</button><button class="bt" data-a="baixar">${icone('baixar')}Baixar</button>`;
    }
    if (v.estado === 'publicado') {
      meio = v.m ? `<dl class="jv-num">${[['Alcance', v.m.alcance], ['Curtidas', v.m.curtidas], ['Salvos', v.m.salvos], ['DMs', v.m.dms]].map(([a, b]) => `<div><dt>${a}</dt><dd>${PR.num(b)}</dd></div>`).join('')}</dl>` : '<p class="apoio">Os números aparecem algumas horas depois da postagem.</p>';
      acoes = `<a class="bt" href="#/criar?de=${v.id}">${icone('criar')}Fazer outro parecido</a><button class="bt" data-a="baixar">${icone('baixar')}Baixar</button>`;
    }
    const d = PR.janela(`<div class="jv"><div class="jv-cel"></div><div class="jv-info">
      <h2>${esc(v.titulo)}</h2><p class="apoio">${PR.nomeEstilo(v.estilo)}${v.dia ? `, ${quando(v)}` : ''}</p>
      <ol class="jv-trilho" aria-label="Etapa: ${PR.nomeEstado(v.estado)}">${PR.ESTADOS.map(([, n], i) => `<li class="${i < pos ? 'foi' : ''} ${i === pos ? 'aqui' : ''}"><i></i><span>${n}</span></li>`).join('')}</ol>
      <blockquote>“${esc(v.fala)}”</blockquote>${meio}<div class="jv-ajuste" hidden><div class="campo"><label for="jv-aj">O que mudar?</label><textarea class="entrada" id="jv-aj" rows="3" placeholder="Ex.: deixar a abertura mais rápida"></textarea></div><div class="bts"><button class="bt bt-vai" data-a="enviar-ajuste">Enviar ajuste</button><button class="bt bt-nu" data-a="cancelar-ajuste">Cancelar</button></div></div>
      <div class="bts jv-acoes">${acoes}${v.estado !== 'publicado' ? `<button class="bt bt-nu bt-perigo jv-exc" data-a="excluir">${icone('lixo')}Excluir</button>` : ''}</div></div></div>`,
    { rotulo: v.titulo, classe: 'janela-larga', aoFechar: () => { if (PR.rota().q.has('abrir')) history.replaceState(null, '', '#/videos'); } });
    $('.jv-cel', d).append(PR.celular({ video: v, largura: 252 }).el);
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const a = b.dataset.a, h = $('#jv-hora', d);
      const aj = (sim) => { $('.jv-ajuste', d).hidden = !sim; $('.jv-acoes', d).hidden = sim; if (sim) $('#jv-aj', d).focus(); };
      if (a === 'ajuste') return aj(true);
      if (a === 'cancelar-ajuste') return aj(false);
      if (a === 'baixar') return PR.baixarVideo(b, v);
      if (a === 'enviar-ajuste') { v.estado = 'produzindo'; v.pct = 40; d.fechar(); PR.mudou(); PR.redesenhar(); PR.avisar('Ajuste enviado. O vídeo voltou para a produção.'); return; }
      if (a === 'postar') { PR.ocupar(b, 'Postando…', async () => { await PR.espera(1100); v.estado = 'publicado'; v.dia = PR.dia(); v.hora = new Date().toTimeString().slice(0, 5); delete v.falhou; }).then(() => { d.fechar(); PR.mudou(); PR.redesenhar(); PR.avisar('Postado no Instagram.'); }); return; }
      d.fechar();
      if (a === 'produzir') produzir(v);
      if (a === 'parar') { v.estado = 'ideia'; delete v.pct; PR.mudou(); PR.redesenhar(); }
      if (a === 'excluir') excluir(v);
      if ((a === 'aprovar' || a === 'mudar') && h.value) { const [dia, hora] = h.value.split('|'); const r = b.getBoundingClientRect(); agendar(v, dia, hora); if (a === 'aprovar') PR.confete(r.left + r.width / 2, r.top); }
    });
  }

  /* ---------- Quadro ---------- */
  const cartao = (v) => `<li><button type="button" class="vid ${v.falhou ? 'falhou' : ''}" data-v="${v.id}" data-anima ${v.estado === 'publicado' || v.estado === 'produzindo' ? '' : 'draggable="true"'}><canvas data-mini="${v.id}"></canvas><span class="vid-t"><strong>${esc(v.titulo)}</strong>${v.estado === 'produzindo' ? pct(v) : `<small>${v.falhou ? icone('alerta') + 'Não foi postado' : v.dia ? quando(v) : PR.nomeEstilo(v.estilo)}</small>`}</span></button></li>`;
  const DICAS = { ideia: 'Anote ideias e produza quando quiser.', produzindo: 'Nada em produção agora.', aprovar: 'Nenhum vídeo esperando você.', agendado: 'Aprove um vídeo para agendar.', publicado: 'Os vídeos postados aparecem aqui.' };

  function quadro(raiz) {
    const S = PR.estado;
    raiz.append(el(`<div class="qd-filtro" role="group" aria-label="Etapa">${PR.ESTADOS.map(([id, n]) => `<button type="button" class="ficha" data-f="${id}" aria-pressed="${filtro === id}">${n} <b class="nums">${S.videos.filter((v) => v.estado === id).length}</b></button>`).join('')}</div>`));
    const q = el(`<div class="qd" data-filtro="${filtro}">${PR.ESTADOS.map(([id, n]) => {
      const l = S.videos.filter((v) => v.estado === id);
      if (id === 'agendado') l.sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
      return `<section class="qd-col" data-col="${id}" aria-label="${n}, ${l.length} vídeos"><h2>${n}<span class="nums">${l.length}</span></h2><ul>${l.map(cartao).join('')}</ul>${l.length ? '' : `<p class="qd-vazio">${DICAS[id]}</p>`}${id === 'ideia' ? `<a class="qd-mais" href="#/criar">${icone('adicionar')}Nova ideia</a>` : ''}</section>`;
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
        if (c.dataset.col === 'agendado') { const o = PR.vagasLivres(1)[0]; if (o) agendar(v, o.dia, o.hora); }
        if (c.dataset.col === 'aprovar') { v.estado = 'aprovar'; delete v.dia; delete v.hora; delete v.falhou; PR.mudou(); PR.redesenhar(); }
      });
    });
  }

  /* ---------- Calendário ---------- */
  function calendario(raiz) {
    const S = PR.estado, hoje = PR.dia(), agora = new Date().toTimeString().slice(0, 5);
    const ini = -((new Date().getDay() + 6) % 7) + semana * 7;
    const dias = Array.from({ length: 7 }, (_, i) => PR.dia(ini + i));
    if (!dias.includes(diaSel)) diaSel = dias.includes(hoje) ? hoje : dias[0];
    const f = (d, o) => PR.data(d).toLocaleDateString('pt-BR', o).replace('.', '');
    const nome = `${f(dias[0], { day: 'numeric', month: 'long' })} a ${f(dias[6], { day: 'numeric', month: 'long' })}`;
    const hs = PR.horarios(S.porDia);
    const c = el(`<div class="cal"><div class="cal-topo"><h2>${nome}</h2><div class="bts">${semana ? '<button type="button" class="bt bt-mini bt-nu" data-s="0">Esta semana</button>' : ''}<button type="button" class="bt-ico" data-s="-1" aria-label="Semana anterior">${icone('voltar')}</button><button type="button" class="bt-ico" data-s="1" aria-label="Próxima semana">${icone('avancar')}</button></div></div>
      <div class="cal-dias">${dias.map((d) => {
        const vs = S.videos.filter((v) => v.dia === d), todas = [...new Set([...hs, ...vs.map((v) => v.hora)])].sort();
        return `<section class="cal-dia ${d === hoje ? 'hoje' : ''} ${d === diaSel ? 'sel' : ''}" data-d="${d}"><button type="button" class="cal-cab" data-dia="${d}" aria-label="${f(d, { weekday: 'long', day: 'numeric' })}, ${vs.length} de ${S.porDia} vídeos"><span>${f(d, { weekday: 'short' })}</span><b>${f(d, { day: 'numeric' })}</b><em class="nums">${vs.length}/${S.porDia}</em></button>
        <ul>${todas.map((h) => { const v = vs.find((x) => x.hora === h), foi = d < hoje || (d === hoje && h <= agora);
          return v ? `<li><button type="button" class="vaga cheia ${v.falhou ? 'falhou' : ''} ${v.estado}" data-v="${v.id}" data-anima><canvas data-mini="${v.id}"></canvas><span><b class="nums">${h}</b><small>${esc(v.titulo)}</small>${v.falhou ? '<small class="ruim">Não postado</small>' : v.estado === 'publicado' ? `<small class="foi">${icone('check')}Postado</small>` : ''}</span></button></li>`
            : foi ? `<li><span class="vaga passou nums">${h}</span></li>` : `<li><button type="button" class="vaga livre" data-livre="${d}|${h}" aria-label="Horário livre: ${PR.dataCurta(d)}, ${h}"><b class="nums">${h}</b>${icone('adicionar')}</button></li>`; }).join('')}</ul></section>`; }).join('')}</div></div>`);
    raiz.append(c);
    PR.miniaturas(c, achar);
    $$('[data-s]', c).forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.s; semana = k ? semana + k : 0; PR.redesenhar(); }));
    $$('[data-dia]', c).forEach((b) => b.addEventListener('click', () => { diaSel = b.dataset.dia; $$('.cal-dia', c).forEach((x) => x.classList.toggle('sel', x.dataset.d === diaSel)); }));
    $$('[data-v]', c).forEach((b) => b.addEventListener('click', () => abrir(achar(b.dataset.v))));
    $$('[data-livre]', c).forEach((b) => b.addEventListener('click', () => {
      const [dia, hora] = b.dataset.livre.split('|'), prontos = S.videos.filter((v) => v.estado === 'aprovar');
      const d = PR.janela(`<h2>O que postar ${PR.dataCurta(dia)}, ${hora}?</h2>${prontos.length ? `<div class="opcoes">${prontos.map((v) => `<button type="button" class="opcao opcao-v" data-v="${v.id}" data-anima><canvas data-mini="${v.id}"></canvas><div><strong>${esc(v.titulo)}</strong><span>${PR.nomeEstilo(v.estilo)}</span></div></button>`).join('')}</div><p class="dica">Escolher aqui já aprova o vídeo.</p>` : '<p class="apoio">Nenhum vídeo pronto para aprovar agora.</p>'}<div class="bts"><a class="bt" href="#/criar">${icone('criar')}Criar um novo</a></div>`, { rotulo: 'Escolher vídeo' });
      PR.miniaturas(d, achar);
      $$('[data-v]', d).forEach((x) => x.addEventListener('click', () => { d.fechar(); agendar(achar(x.dataset.v), dia, hora); }));
    }));
  }

  PR.telas.videos = {
    titulo: 'Meus vídeos',
    desenhar(r, q) {
      const S = PR.estado;
      if (q.get('ver') === 'calendario') { ver = 'calendario'; history.replaceState(null, '', '#/videos'); }
      r.append(el(`<header class="tela-topo"><div><h1>Meus vídeos</h1></div><div class="vd-ctrl"><div class="vd-dia"><span id="rot-dia">Vídeos por dia</span><div class="passo-n" role="group" aria-labelledby="rot-dia"><button type="button" data-n="-1" aria-label="Menos um por dia" ${S.porDia <= 1 ? 'disabled' : ''}>${icone('menos')}</button><output aria-live="polite">${S.porDia}</output><button type="button" data-n="1" aria-label="Mais um por dia" ${S.porDia >= 8 ? 'disabled' : ''}>${icone('adicionar')}</button></div></div>${PR.segmentos('ver', [['quadro', 'Quadro', 'videos'], ['calendario', 'Calendário', 'calendario']], ver, 'Como ver')}</div></header>`));
      const corpo = el('<div></div>');
      r.append(corpo);
      ver === 'quadro' ? quadro(corpo) : calendario(corpo);
      $$('[data-seg=ver] input', r).forEach((i) => i.addEventListener('change', () => { ver = i.value; PR.redesenhar(); $(`[data-seg=ver] input[value=${ver}]`).focus(); }));
      $$('[data-n]', r).forEach((b) => b.addEventListener('click', () => { S.porDia = PR.limitar(S.porDia + +b.dataset.n, 1, 8); PR.salvar(); PR.redesenhar(); const n = $(`[data-n="${b.dataset.n}"]`); n && !n.disabled && n.focus(); if (ver === 'quadro') PR.avisar(`${S.porDia} ${S.porDia === 1 ? 'horário' : 'horários'} por dia: ${PR.horarios(S.porDia).join(', ')}.`); }));
      const alvo = q.get('abrir') && achar(q.get('abrir'));
      if (alvo) setTimeout(() => { if (!$('dialog[open]')) abrir(alvo); }, 80);
    }
  };
})();
