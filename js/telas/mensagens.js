/* Mensagens automáticas do Instagram: quem comenta uma palavra ou chama no direct recebe a resposta.
   Dois caminhos: a pessoa monta em três passos, ou o Claude monta e ela revisa.
   A regra da Meta é responder só quem chamou primeiro, por isso não existe "mandar para uma lista". */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR, P = PR.producao;

  const QUANDO = [['comentario', 'Comenta', 'comentario'], ['direct', 'Chama no direct', 'enviar'], ['story', 'Responde um story', 'instagram']];
  const FRASE = { comentario: 'comenta', direct: 'manda no direct', story: 'responde um story com' };
  const FRASE_TUDO = { comentario: 'comenta qualquer coisa', direct: 'chama no direct', story: 'responde um story' };
  const novo = () => ({ id: '', quando: 'comentario', palavras: [], onde: '', texto: '', botao: '', link: '', publica: '', ligada: false });

  /* ---------- Regras ---------- */
  const norma = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  /* Palavra inteira: "ata" não dispara com "data" */
  const tem = (t, p) => { const n = norma(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return !!n && new RegExp(`(^|[^\\p{L}\\p{N}])${n}($|[^\\p{L}\\p{N}])`, 'u').test(norma(t)); };
  const dispara = (d, t) => !!t.trim() && (!d.palavras.length || d.palavras.some((p) => tem(t, p)));
  const separar = (t) => t.split(/[,;\n]/).map((x) => x.trim().slice(0, 40)).filter((x, i, l) => x && l.findIndex((y) => norma(y) === norma(x)) === i).slice(0, 12);
  /* O que sai de verdade: texto e link, juntos. O Instagram conta em bytes, e letra com acento vale dois */
  const mensagem = (d) => { const t = d.texto.trim(), l = d.link.trim(); return !l || t.includes(l) ? t : `${t}\n\n${d.botao.trim() ? `${d.botao.trim()}: ` : ''}${l}`; };
  const cabe = (d) => new TextEncoder().encode(mensagem(d)).length <= 1000;
  /* O que falta para poder ligar. Devolve [campo, recado] ou null */
  function falta(d, todas) {
    if (!d.texto.trim()) return ['texto', 'Escreva a mensagem que a pessoa vai receber.'];
    for (const [k, v] of [['texto', d.texto], ['publica', d.publica], ['botao', d.botao], ['link', d.link]]) { const m = /\[[^\]]+\]/.exec(v); if (m) return [k, `Troque ${m[0]} pela informação de verdade.`]; }
    if (!cabe(d)) return ['texto', 'A mensagem passou do tamanho que o Instagram aceita. Corte um pouco.'];
    if (d.botao.trim() && !d.link.trim()) return ['link', 'Falta colar o link.'];
    if (d.link.trim() && !/^https?:\/\/[^\s.]+\.\S+$/i.test(d.link.trim())) return ['link', 'O link precisa começar com https://'];
    const igual = todas.find((x) => x.id !== d.id && x.ligada && x.quando === d.quando && x.onde === d.onde && (d.palavras.length ? d.palavras.some((p) => x.palavras.some((y) => norma(y) === norma(p))) : !x.palavras.length));
    if (igual) return ['palavras', `“${resumo(igual, true)}” já responde isso. Mude a palavra.`];
    return null;
  }
  const resumo = (d, curto) => (d.palavras.length ? (curto ? d.palavras.join(', ') : `Quem ${FRASE[d.quando]} <b>${d.palavras.map(esc).join('</b> ou <b>')}</b>`) : curto ? 'Qualquer mensagem' : `Quem ${FRASE_TUDO[d.quando]}`);
  /* Onde a resposta vale. De verdade, são os posts que estão no Instagram; na demonstração, os vídeos do painel */
  const lugares = () => (PR.acervo.real ? PR.estado.ig.posts || [] : PR.estado.videos.filter((v) => ['publicado', 'agendado'].includes(v.estado)).slice(-60).reverse().map((v) => ({ id: v.id, nome: v.titulo })));
  const lugar = (id) => lugares().find((v) => v.id === id);

  /* ---------- Prévia: a conversa do jeito que o cliente vê ---------- */
  function conversa(d, fala) {
    const S = PR.estado, nome = (S.ig || {}).usuario || S.marca.arroba || 'sua.marca', arroba = esc(nome), disse = fala || d.palavras[0] || 'Oi!', vai = dispara(d, disse);
    const dela = d.quando === 'comentario' ? `<div class="dm-com"><p><b>cliente</b> ${esc(disse)}</p>${vai && d.publica.trim() ? `<p class="dm-pub"><b>${arroba}</b> @cliente ${esc(d.publica)}</p>` : ''}</div>` : `${d.quando === 'story' ? '<small class="dm-nota">Respondeu ao seu story</small>' : ''}<p class="dm-b dm-ela">${esc(disse)}</p>`;
    const sua = !vai ? `<small class="dm-nota">Sem resposta. Falta a palavra ${d.palavras.map((p) => `“${esc(p)}”`).join(' ou ')}.</small>` : !d.texto.trim() ? '<small class="dm-nota">Sua mensagem aparece aqui</small>'
      : `${d.quando === 'comentario' ? '<small class="dm-nota">No direct</small>' : ''}<div class="dm-b dm-sua"><p>${esc(mensagem(d))}</p></div>`;
    return `<div class="dm-tela"><header><i>${esc(nome[0].toUpperCase())}</i><b>${arroba}</b></header><div class="dm-conv">${dela}${sua}</div></div>`;
  }

  /* ---------- Montar do seu jeito ---------- */
  function editar(orig, com) {
    const S = PR.estado, d = { ...novo(), ...orig, palavras: [...(orig.palavras || [])] }, ja = !!d.id;
    const vs = lugares();
    if (d.onde && !vs.some((v) => v.id === d.onde)) vs.unshift({ id: d.onde, nome: 'O vídeo escolhido antes' }); /* nunca vira "todos" calado */
    const j = PR.janela(`<form class="dm-ed" novalidate><div class="dm-f"><h2>${ja ? 'Mudar a resposta' : 'Nova resposta automática'}</h2>
      ${ja ? '' : `<div class="campo"><span class="rotulo" id="dm-m">Comece por um modelo <small>(opcional)</small></span><div class="fichas" role="group" aria-labelledby="dm-m">${PR.DM_MODELOS.map((m) => `<button type="button" class="ficha ficha-p" data-m="${m.id}">${m.nome}</button>`).join('')}</div></div>`}
      <div class="campo"><span class="rotulo">Quando alguém…</span>${PR.segmentos('quando', QUANDO.map(([a, b]) => [a, b]), d.quando, 'Quando alguém')}</div>
      <div class="campo"><label for="dm-p">Com qual palavra?</label><input class="entrada" id="dm-p" autocomplete="off" placeholder="Ex.: quero, link" value="${esc(d.palavras.join(', '))}" aria-describedby="dm-pd"><small id="dm-pd">Separe com vírgula. Vazio responde qualquer mensagem.</small></div>
      <div class="campo" ${vs.length ? 'data-so="comentario"' : 'hidden'}><label for="dm-o">Em qual vídeo?</label><select class="entrada" id="dm-o"><option value="">Em todos</option>${vs.map((v) => `<option value="${esc(v.id)}" ${v.id === d.onde ? 'selected' : ''}>${esc(v.nome)}</option>`).join('')}</select></div>
      <div class="campo"><label for="dm-t">A pessoa recebe no direct</label><textarea class="entrada" id="dm-t" maxlength="900" placeholder="Ex.: Oi! Aqui está o link que você pediu.">${esc(d.texto)}</textarea></div>
      <div class="dm-dois"><div class="campo"><label for="dm-b">Nome do link</label><input class="entrada" id="dm-b" maxlength="20" autocomplete="off" placeholder="Ex.: Abrir" value="${esc(d.botao)}"></div><div class="campo"><label for="dm-l">Link <small>(opcional)</small></label><input class="entrada" id="dm-l" type="url" inputmode="url" maxlength="500" autocomplete="off" placeholder="https://" value="${esc(d.link)}"></div></div>
      <div class="campo" data-so="comentario"><label for="dm-c">Resposta no comentário <small>(opcional)</small></label><input class="entrada" id="dm-c" maxlength="200" autocomplete="off" placeholder="Ex.: Te mandei no direct!" value="${esc(d.publica)}"></div>
      <p class="msg-erro" id="dm-e" role="alert"></p>
      <div class="bts">${com ? `<button type="submit" class="bt bt-vai" data-v="ligar">${d.ligada ? 'Salvar' : 'Salvar e ligar'}</button>${d.ligada ? '' : '<button type="submit" class="bt bt-nu" data-v="so">Só salvar</button>'}` : '<button type="submit" class="bt bt-vai" data-v="so">Salvar</button>'}${ja ? `<button type="button" class="bt bt-nu bt-perigo" data-x>${icone('lixo')}Apagar</button>` : ''}</div></div>
      <aside class="dm-lado" aria-label="Prévia"><div data-cel></div><div class="campo"><label for="dm-teste">Teste como se fosse um cliente</label><input class="entrada" id="dm-teste" autocomplete="off" placeholder="Escreva um comentário"></div></aside></form>`, { rotulo: 'Resposta automática', classe: 'janela-larga' });
    const cel = PR.celular({ conteudo: '<i></i>', largura: 250, app: false, inclina: false }), tela = $('.cel-conteudo', cel.el), teste = $('#dm-teste', j);
    $('[data-cel]', j).append(cel.el);
    const pintar = () => {
      $$('[data-so]', j).forEach((n) => { n.hidden = n.dataset.so !== d.quando; });
      teste.placeholder = d.quando === 'comentario' ? 'Escreva um comentário' : 'Escreva uma mensagem';
      tela.innerHTML = conversa(d, teste.value.trim());
    };
    const CAMPO = { palavras: '#dm-p', texto: '#dm-t', publica: '#dm-c', botao: '#dm-b', link: '#dm-l' };
    const ler = () => Object.assign(d, { palavras: separar($('#dm-p', j).value), onde: d.quando === 'comentario' ? $('#dm-o', j).value : '', texto: $('#dm-t', j).value, botao: $('#dm-b', j).value, link: $('#dm-l', j).value, publica: d.quando === 'comentario' ? $('#dm-c', j).value : '' });
    const limpo = () => { $('#dm-e', j).textContent = ''; $$('[aria-invalid]', j).forEach((n) => n.removeAttribute('aria-invalid')); };
    j.addEventListener('input', () => { limpo(); ler(); pintar(); });
    $$('[data-seg=quando] input', j).forEach((i) => i.addEventListener('change', () => { d.quando = i.value; ler(); pintar(); }));
    $$('[data-m]', j).forEach((b) => b.addEventListener('click', () => {
      const m = PR.DM_MODELOS.find((x) => x.id === b.dataset.m);
      d.quando = m.quando; $(`[data-seg=quando] input[value=${m.quando}]`, j).checked = true;
      [['#dm-p', m.palavras.join(', ')], ['#dm-t', m.texto], ['#dm-b', m.botao], ['#dm-l', m.link], ['#dm-c', m.publica]].forEach(([s, v]) => { $(s, j).value = v || ''; });
      $$('[data-m]', j).forEach((x) => x.setAttribute('aria-pressed', x === b));
      limpo(); ler(); pintar();
    }));
    teste.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); }); /* testar não é salvar */
    pintar();

    let ocupado = false;
    $('form', j).addEventListener('submit', async (e) => {
      e.preventDefault();
      if (ocupado) return;
      ler();
      const b = e.submitter || $('[type=submit]', j), ligar = b.dataset.v === 'ligar', f = ligar ? falta(d, S.dms) : d.texto.trim() && cabe(d) ? null : falta(d, []);
      if (f) { $('#dm-e', j).innerHTML = icone('alerta') + `<span>${esc(f[1])}</span>`; const c = $(CAMPO[f[0]], j); c.setAttribute('aria-invalid', 'true'); c.focus(); return; }
      ocupado = true;
      try { await PR.ocupar(b, 'Salvando…', () => P.salvarDm({ ...d, ligada: ligar, nova: false })); j.fechar(); PR.redesenhar(); PR.avisar(ligar ? 'Resposta ligada.' : 'Resposta salva.'); } catch (x) { PR.avisar(x.message, { tipo: 'erro' }); } finally { ocupado = false; }
    });
    const x = $('[data-x]', j);
    x && x.addEventListener('click', async () => {
      try { const { volta } = await P.apagarDm(d.id); j.fechar(); PR.redesenhar(); PR.avisar('Resposta apagada.', { acao: 'Desfazer', aoAgir: async () => { try { await volta(); PR.redesenhar(); } catch (y) { PR.avisar(y.message, { tipo: 'erro' }); } } }); } catch (y) { PR.avisar(y.message, { tipo: 'erro' }); }
    });
  }

  /* ---------- Claude monta: um pedido só, com o que ele não tem como adivinhar ---------- */
  function pedir(antes = {}) {
    const quer = new Set(antes.quer || []);
    const j = PR.janela(`<form class="dm-pede" novalidate><h2>O que as mensagens precisam fazer?</h2><div class="fichas">${PR.DM_MODELOS.map((m) => `<button type="button" class="ficha" data-q="${m.id}" aria-pressed="${quer.has(m.id)}">${m.nome}</button>`).join('')}</div>
      <div class="campo"><label for="dq-t">Conte o que ele precisa saber <small>(opcional)</small></label><textarea class="entrada" id="dq-t" maxlength="1500" placeholder="Ex.: atendo em Campinas, de segunda a sexta. Orçamento é pelo WhatsApp.">${esc(antes.texto || '')}</textarea></div>
      <div class="campo"><label for="dq-l">Link para mandar <small>(opcional)</small></label><input class="entrada" id="dq-l" type="url" inputmode="url" maxlength="500" autocomplete="off" placeholder="https://" value="${esc(antes.link || '')}"></div>
      <p class="msg-erro" id="dq-e" role="alert"></p><button class="bt bt-vai">${icone('varinha')}Montar para mim</button><p class="dica">Ele usa a sua marca e os seus vídeos. Você revisa antes de ligar.</p></form>`, { rotulo: 'O Claude monta' });
    const erro = (t, c) => { $('#dq-e', j).innerHTML = icone('alerta') + `<span>${t}</span>`; if (c) { c.setAttribute('aria-invalid', 'true'); c.focus(); } };
    $$('[data-q]', j).forEach((b) => b.addEventListener('click', () => { const q = b.dataset.q; quer.has(q) ? quer.delete(q) : quer.add(q); b.setAttribute('aria-pressed', quer.has(q)); $('#dq-e', j).textContent = ''; }));
    $('form', j).addEventListener('submit', async (e) => {
      e.preventDefault();
      const texto = $('#dq-t', j).value.trim(), link = $('#dq-l', j).value.trim();
      if (!quer.size && !texto) return erro('Escolha pelo menos uma opção, ou escreva o que você quer.');
      if (link && !/^https?:\/\/[^\s.]+\.\S+$/i.test(link)) return erro('O link precisa começar com https://', $('#dq-l', j));
      try { await PR.ocupar($('.bt-vai', j), 'Pedindo…', () => P.montarDms({ quer: [...quer], texto, link })); j.fechar(); PR.redesenhar(); } catch (x) { PR.avisar(x.message, { tipo: 'erro' }); }
    });
  }

  /* ---------- A aba ---------- */
  PR.mensagens = (r, com) => {
    const S = PR.estado, l = S.dms, ped = S.dmPedido, real = PR.acervo.real;
    const bClaude = (c) => `<button type="button" class="bt ${c}" data-claude ${ped && !ped.erro ? 'disabled' : ''}>${icone('varinha')}O Claude monta</button>`;
    r.append(el(`<div class="linha-t dm-topo"><div><h2>Mensagens automáticas</h2><p class="apoio">A pessoa comenta ou chama, e recebe a resposta sozinha.</p></div>${l.length || ped ? `<div class="bts">${bClaude('bt-vai')}<button type="button" class="bt" data-novo>${icone('adicionar')}Eu monto</button></div>` : ''}</div>`));
    const aviso = (t, bt = '') => r.append(el(`<div class="dm-aviso">${icone('alerta')}<span>${esc(t)}</span>${bt}</div>`));
    const ig = S.ig || {};
    if (!com && S.conexoes.instagram !== 'erro' && (real || l.length)) aviso('Falta conectar o Instagram para enviar. Enquanto isso, suas respostas ficam prontas.', '<a class="bt bt-mini" href="#/conexoes?abrir=instagram">Conectar</a>');
    if (com && real) {
      if (ig.pausado) aviso('O Instagram bloqueou as respostas, e eu parei tudo. Espere pelo menos um dia antes de religar. Volto mais devagar.', '<button type="button" class="bt bt-mini" data-religa>Religar</button>');
      else if (ig.descanso) aviso(`O Instagram pediu uma pausa. Volto a responder sozinho em ${ig.descanso}.`);
      else if (ig.avisos.length) ig.avisos.forEach((a) => aviso(a));
      else if (l.some((d) => d.ligada)) r.append(el(`<p class="dm-vivo" role="status"><i></i><span><strong>Respondendo.</strong> Deixe este computador ligado.</span><small class="nums">${ig.hoje} hoje${ig.fila ? ` · ${ig.fila} na fila` : ''}</small></p>`));
    }
    if (ped) {
      const desl = P.claude() === 'desligado';
      r.append(el(ped.erro ? `<div class="cartao dm-ped"><p class="msg-erro">${icone('alerta')}<span>${esc(ped.erro)}</span></p><div class="bts"><button type="button" class="bt bt-mini" data-outra>Pedir de novo</button><button type="button" class="bt bt-mini bt-nu" data-cancela>Fechar</button></div></div>`
        : `<div class="cartao dm-ped" role="status"><p class="cx-espera">${desl ? icone('relogio') : '<span class="giro" aria-hidden="true"></span>'}<span>${desl ? 'Pedido guardado. O Claude monta quando você ligar ele.' : 'O Claude está montando suas mensagens…'}</span></p><div class="bts">${desl ? '<a class="bt bt-mini" href="#/conexoes?abrir=claude">Como ligar</a>' : ''}<button type="button" class="bt bt-mini bt-nu" data-cancela>Cancelar</button></div></div>`));
    }
    if (!l.length && !ped) r.append(el(`<div class="dm-ini"><button type="button" class="cartao" data-claude>${icone('varinha')}<strong>O Claude monta</strong><span>Você diz o que quer e revisa o que ele fez.</span></button><button type="button" class="cartao" data-novo>${icone('adicionar')}<strong>Eu monto</strong><span>Escolha a palavra e escreva a resposta.</span></button></div>`));
    else if (l.length) {
      r.append(el(`<ul class="dm-l">${l.map((d) => {
        const f = falta(d, l), v = d.onde && lugar(d.onde);
        const pe = [d.quando === 'comentario' ? (v ? `Só em “${esc(v.nome)}”` : '') : '', com && d.enviadas ? `${PR.num(d.enviadas)} ${d.enviadas === 1 ? 'enviada' : 'enviadas'}` : ''].filter(Boolean).join(' · ');
        return `<li class="cartao" data-d="${esc(d.id)}" data-anima><button type="button" class="dm-abre" aria-label="Mudar: ${esc(resumo(d, true))}"><span class="dm-ic">${icone(QUANDO.find((q) => q[0] === d.quando)[2])}</span><span class="dm-x"><strong>${resumo(d)}</strong><span>${esc(d.texto)}</span><small>${d.nova ? '<em>Feita pelo Claude, falta revisar</em>' : ''}${pe}</small></span></button>
          <div class="dm-a">${f && !d.ligada && f[0] !== 'palavras' ? '<button type="button" class="bt bt-mini" data-abre>Completar</button>' : com ? `<label class="chaveta"><span class="so-leitor">Ligar: ${esc(resumo(d, true))}</span><input type="checkbox" role="switch" ${d.ligada ? 'checked' : ''}></label>` : `<button type="button" class="bt bt-mini" data-copia>${icone('copiar')}Copiar</button>`}</div></li>`;
      }).join('')}</ul>`));
    }
    r.append(el(`<p class="dica dm-regra">Vale para quem chamar depois de você ligar. Sai no máximo uma mensagem por minuto, para o Instagram não bloquear a conta.${com && !real ? ' Aqui é simulado: nenhuma mensagem sai.' : ''}</p>`));

    const achar = (n) => l.find((d) => d.id === n.closest('[data-d]').dataset.d);
    $$('[data-claude]', r).forEach((b) => b.addEventListener('click', () => pedir()));
    $$('[data-novo]', r).forEach((b) => b.addEventListener('click', () => editar(novo(), com)));
    $$('.dm-abre, [data-abre]', r).forEach((b) => b.addEventListener('click', () => editar(achar(b), com)));
    $$('[data-copia]', r).forEach((b) => b.addEventListener('click', async () => { const d = achar(b); try { await navigator.clipboard.writeText(mensagem(d)); PR.avisar('Mensagem copiada.'); } catch (e) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); } }));
    $$('.dm-a [role=switch]', r).forEach((i) => i.addEventListener('change', async () => {
      const d = achar(i), f = i.checked && falta(d, l);
      if (f) { i.checked = false; PR.avisar(f[1], { tipo: 'erro' }); return; }
      try { await P.salvarDm({ ...d, ligada: i.checked, nova: false }); PR.avisar(i.checked ? 'Resposta ligada.' : 'Resposta desligada.'); } catch (x) { i.checked = !i.checked; PR.avisar(x.message, { tipo: 'erro' }); }
    }));
    const c = $('[data-cancela]', r), o = $('[data-outra]', r);
    c && c.addEventListener('click', async () => { try { await P.cancelarDms(); PR.redesenhar(); } catch (x) { PR.avisar(x.message, { tipo: 'erro' }); } });
    o && o.addEventListener('click', () => pedir(ped.pedido));
    const g = $('[data-religa]', r);
    g && g.addEventListener('click', async () => { try { await PR.ocupar(g, 'Religando…', P.religarDms); PR.redesenhar(); } catch (x) { PR.avisar(x.message, { tipo: 'erro' }); } });

    /* Chegou resposta do Claude? A lista se atualiza, menos com uma janela aberta */
    const cara = () => JSON.stringify([S.dms.map((d) => [d.id, d.texto, d.ligada, d.enviadas]), { ...S.ig, posts: 0 }, S.dmPedido, P.claude() === 'desligado']);
    let antes = cara();
    P.aoMudar = () => { const n = cara(); if (n !== antes && !$('dialog[open]')) { antes = n; PR.redesenhar(); } };
  };
})();
