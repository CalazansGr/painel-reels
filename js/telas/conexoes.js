/* Conexões: cada serviço é um cabo. Ligado, passa luz; solto, balança; com defeito, falha.
   Embaixo, a marca da pessoa. Com o painel instalado de verdade, cada teste daqui é um teste de verdade. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR, A = PR.acervo, P = PR.producao;
  /* No meio, o Claude da pessoa. Em volta, o que está ligado nele */
  const LADOS = () => [['drive', 'nuvem', 'instagram'], ['eleven', 'vibi']];
  /* O que o próprio Claude contou que usa (painel.py conexoes). Vale para o que o painel não tem como ver sozinho, como um conector */
  const NOME = { nuvem: 'supabase' }, DELE = ['drive', 'supabase', 'instagram', 'eleven', 'vibi'];
  const dele = () => ((A.servidor && A.servidor.claude) || {}).servicos || {};
  const contou = (k) => dele()[NOME[k] || k];
  const quandoViu = () => { const q = ((A.servidor && A.servidor.claude) || {}).quando; if (!q) return ''; const d = new Date(q * 1000); return `${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}, ${d.toTimeString().slice(0, 5)}`; };
  const IC = { ok: 'check', falta: 'conexoes', erro: 'alerta' };
  /* A nuvem não guarda estado: ou o painel está falando com ela, ou não. Na demonstração, vem junto com o Instagram */
  const daqui = (k) => { const c = PR.estado.conexoes, N = PR.nuvem; return k !== 'nuvem' ? c[k] : N.ativo ? (N.fora ? 'erro' : 'ok') : A.servidor ? 'falta' : c.nuvem || c.instagram; };
  /* Ligado aqui ou no Claude é ligado. Defeito de um dos lados só aparece se o outro não estiver funcionando */
  const situacao = (k) => { const a = daqui(k), b = contou(k); return a === 'ok' || !b || (a === 'erro' && b === 'falta') ? a : b; };
  const soNele = (k) => daqui(k) !== 'ok' && !!contou(k) && contou(k) !== 'falta';
  PR.ligado = (k) => situacao(k) === 'ok';
  const estado = (k) => { const s = situacao(k); return `<span class="estado estado-${s}">${icone(IC[s])}${k === 'claude' ? { ok: 'Ligado', falta: 'Desligado', erro: 'Parou' }[s] : PR.ROTULO_CONEXAO[s]}</span>`; };
  const ERROS = { eleven: 'O crédito da sua conta acabou. Recarregue por lá e teste de novo.', vibi: 'O crédito da sua conta acabou. Recarregue por lá e teste de novo.', instagram: 'A chave venceu ou foi cancelada. Gere outra e cole aqui.', nuvem: 'Não consegui falar com a sua nuvem. Confira a internet. O que está agendado continua saindo.', claude: 'O Claude parou de responder. Volte à conversa dele e escreva “começar”.', drive: 'O Drive não respondeu. Conecte de novo.' };
  const PASSOS = {
    drive: ['Instale o Google Drive para computador e entre na sua conta.', 'Clique em Conectar aqui embaixo.', 'Pronto: três pastas aparecem no seu Drive.']
  };
  let acendeu = null;
  function definir(k, s, motivo) {
    PR.estado.conexoes[k] = s; PR.estado.motivos[k] = motivo;
    if (k === 'drive') PR.estado.pasta = s === 'ok' ? 'Painel de Reels' : null;
    PR.mudou();
  }

  /* ---------- Janela de cada serviço ---------- */
  function abrir(k, aoSair) {
    if (k === 'instagram' && PR.nuvem.ativo) return PR.ir('#/instagram?aba=ajustes');
    const sv = PR.SERVICOS[k];
    let relogio;
    const d = PR.janela('<div class="cx"></div>', { rotulo: `Conexão: ${sv.nome}`, aoFechar: () => { clearInterval(relogio); aoSair && aoSair(); } });
    const c = $('.cx', d);
    let ocupado = false;

    const USO = ['Os vídeos que você gostou.', 'Mande suas gravações para cá.', 'O que o Claude fez, para aprovar e baixar.'];
    const pastas = () => `<p class="apoio">Estas pastas estão em “Painel de Reels”, no seu Drive:</p><ul class="cx-pastas">${PR.PASTAS.map((p, i) => `<li>${icone('pasta')}<div><strong>${p}</strong><small>${USO[i]}</small></div></li>`).join('')}</ul>${A.real && A.servidor.drive ? `<p class="dica">Neste computador: ${esc(A.servidor.drive)}</p>` : ''}`;
    const pastaClaude = () => (A.servidor && A.servidor.pasta) || 'a pasta do painel, a que você baixou';
    const claudeHtml = () => {
      const lig = P.claude() !== 'desligado';
      return `${lig ? '<p class="apoio">Seu Claude está ligado e pega seus pedidos sozinho. Deixe a conversa dele aberta enquanto quiser vídeos.</p>' : ''}<ol class="cx-passos ${lig ? 'cx-lig' : ''}">
        <li><b>1</b><span>Abra o aplicativo do Claude neste computador e entre na aba <strong>Code</strong>.</span></li>
        <li><b>2</b><div><span>Escolha esta pasta:</span><code class="cx-caminho">${esc(pastaClaude())}</code>${A.servidor ? `<button type="button" class="bt bt-mini" data-a="caminho">${icone('copiar')}Copiar o caminho</button>` : ''}</div></li>
        <li><b>3</b><div><span>Escreva <strong>começar</strong>. Ele confere tudo e vai dizendo o que falta.</span></div></li></ol>
        <p class="dica">O painel nunca pede a sua senha do Claude. O uso sai do plano que você já tem.</p>${lig || A.servidor ? (lig ? '' : '<p class="cx-espera"><span class="giro" aria-hidden="true"></span>Esperando o Claude aparecer…</p>') : '<button type="button" class="bt bt-vai" data-a="claude">Já escrevi “começar”</button>'}`;
    };

    const nuvemHtml = (s) => (s !== 'falta' ? `<p class="apoio">Seus posts saem no horário e as mensagens são respondidas, mesmo com o computador desligado.</p><div class="bts"><a class="bt bt-vai" href="#/instagram?aba=mensagens">Ver mensagens</a><a class="bt" href="#/instagram?aba=ajustes">Ajustes</a></div>`
      : `<p class="apoio">É opcional. Com ele, os vídeos aprovados saem sozinhos e quem comenta recebe a sua mensagem no direct, mesmo com o computador desligado.</p><ol class="cx-passos">
        <li><b>1</b><div><span>Crie sua conta no Supabase e um projeto novo. Dá para começar no plano grátis.</span><a class="bt bt-mini" href="${sv.site}" target="_blank" rel="noopener noreferrer">${icone('nuvem')}Abrir o Supabase</a></div></li>
        <li><b>2</b><span>No Claude, clique no <strong>+</strong> da mensagem, em <strong>Conectores</strong>, e conecte o Supabase.</span></li>
        <li><b>3</b><span>Na conversa do painel, escreva <strong>conectar a nuvem</strong>. O Claude monta tudo e mostra cada clique.</span></li></ol>
        <p class="dica">Reserve uma hora. Sua senha e suas chaves não passam pela conversa.</p>${A.servidor ? '<p class="cx-espera"><span class="giro" aria-hidden="true"></span>Esperando o Claude terminar…</p>' : '<button type="button" class="bt bt-vai" data-a="conta">Conectar</button><p class="dica">Exemplo: nenhuma conta é aberta aqui.</p>'}`);

    function pintar(foco) {
      const s = situacao(k);
      const topo = `<div class="cx-topo"><span class="cx-ic">${icone(sv.icone)}</span><div><h2>${sv.nome}</h2>${estado(k)}</div></div>${s === 'erro' ? `<p class="msg-erro cx-erro">${icone('alerta')}<span>${soNele(k) ? 'Deu erro na última vez que o Claude conferiu.' : PR.estado.motivos[k] === 'chave' ? 'Essa chave não funcionou. Confira se copiou inteira, ou crie outra.' : ERROS[k]}</span></p>` : ''}`;
      if (soNele(k)) c.innerHTML = `${topo}<p class="apoio">${s === 'ok' ? `Está ligado no seu Claude, e é por lá que ele usa.` : 'O Claude tentou usar e não conseguiu. Peça para ele explicar na conversa.'}</p><p class="dica">Conferido pelo Claude em ${quandoViu()}.</p><button type="button" class="bt bt-vai" data-a="fechar">Entendi</button>`;
      else if (k === 'claude') c.innerHTML = topo + claudeHtml();
      else if (k === 'nuvem') c.innerHTML = topo + nuvemHtml(s);
      else if (s === 'ok') c.innerHTML = `${topo}${k === 'drive' ? pastas() : `<p class="apoio">${k === 'instagram' ? `Conta @${esc((A.servidor && PR.estado.ig.usuario) || PR.estado.marca.arroba || 'sua.marca')} conectada. ${A.servidor ? 'Agora escolha as respostas em Instagram.' : 'Postagem, números e mensagens.'}` : 'A chave funcionou. As animações saem com voz.'}</p>`}<div class="bts"><button type="button" class="bt bt-vai" data-a="fechar">Pronto</button><button type="button" class="bt bt-nu bt-perigo" data-a="desligar">Desconectar</button></div>`;
      else if (sv.tipo === 'conta') c.innerHTML = `${topo}<ol class="cx-passos">${PASSOS[k].map((p, i) => `<li><b>${i + 1}</b><span>${p}</span></li>`).join('')}</ol><button type="button" class="bt bt-vai" data-a="conta">${s === 'erro' ? 'Reconectar' : 'Conectar'}</button><p class="dica">${k === 'drive' && A.servidor ? (A.servidor.drive ? `O painel vai usar ${esc(A.servidor.drive)}` : 'O Google Drive ainda não apareceu neste computador.') : 'Exemplo: nenhuma conta é aberta aqui.'}</p>`;
      else c.innerHTML = `${topo}<ol class="cx-passos">
          ${k === 'instagram' ? `<li><b>1</b><div><span>Na conversa com o seu Claude, escreva <strong>conectar Instagram</strong>. Ele mostra cada clique para criar o seu app na Meta. É grátis e se faz uma vez só.</span><a class="bt bt-mini" href="${sv.site}" target="_blank" rel="noopener noreferrer">${icone('instagram')}Abrir o site da Meta</a></div></li>`
    : `<li><b>1</b><div><span>Abra a página de chaves do ${sv.nome} e crie uma chave.</span><a class="bt bt-mini" href="${sv.site}" target="_blank" rel="noopener noreferrer">${icone('chave')}Pegar minha chave</a></div></li>`}
          <li><b>2</b><div class="campo"><label for="cx-chave">Cole a chave aqui</label><div class="cx-campo"><input class="entrada" id="cx-chave" type="password" autocomplete="off" spellcheck="false" aria-describedby="cx-msg"><button type="button" class="bt-ico" data-a="olho" aria-label="Mostrar a chave" aria-pressed="false">${icone('olho')}</button></div><p class="msg-erro" id="cx-msg" role="alert"></p>${A.servidor ? '<small>Fica só neste computador. Não mande essa chave na conversa com o Claude.</small>' : ''}</div></li></ol>
          <button type="button" class="bt bt-vai" data-a="testar">Testar e conectar</button>
          ${A.servidor ? '' : `<div class="cx-demo"><p><strong>Isto é uma demonstração: não cole uma chave de verdade.</strong></p><div class="bts"><button type="button" class="ficha ficha-p" data-ex="exemplo-que-funciona">Chave que funciona</button><button type="button" class="ficha ficha-p" data-ex="exemplo-com-erro">Chave com erro</button></div></div>`}`;
      if (foco) { const f = $('.bt-vai', c) || $('.bt', c); f && f.focus(); }
    }
    pintar();
    /* Ligou o Claude do outro lado? A janela percebe sozinha */
    if (k === 'claude' && A.servidor) { let antes = P.claude(); relogio = setInterval(async () => { await P.atualizar(); const n = P.claude(); if ((n === 'desligado') !== (antes === 'desligado')) { if (n !== 'desligado') ligou(); pintar(); } antes = n; }, 2000); }

    /* O Claude terminou de montar? Recarrega e já pede a entrada */
    if (k === 'nuvem' && A.servidor && !PR.nuvem.ativo) relogio = setInterval(async () => { try { const x = await (await fetch('/api/nuvem')).json(); if (x.url) location.reload(); } catch (x) { /* tenta de novo na próxima volta */ } }, 4000);

    d.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (e.target.closest('a[href^="#/"]')) return d.fechar();
      if (!b || ocupado) return;
      const campo = $('#cx-chave', c), a = b.dataset.a;
      if (b.dataset.ex) { campo.value = b.dataset.ex; $('#cx-msg', c).innerHTML = ''; $('[data-a=testar]', c).focus(); return; }
      if (a === 'fechar') return d.fechar();
      if (a === 'caminho') { try { await navigator.clipboard.writeText(pastaClaude()); PR.avisar('Caminho copiado.'); } catch (x) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); } return; }
      if (a === 'olho') { const v = campo.type === 'password'; campo.type = v ? 'text' : 'password'; b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'Esconder a chave' : 'Mostrar a chave'); return; }
      if (a === 'claude') { definir(k, 'ok'); ligou(); d.fechar(); return; }
      ocupado = true;
      try {
        if (k === 'drive' && A.servidor && ['conta', 'desligar'].includes(a)) {
          await PR.ocupar(b, a === 'conta' ? 'Criando as pastas…' : 'Desconectando…', () => (a === 'conta' ? A.ligar() : A.desligar()));
          PR.mudou();
          if (a === 'conta') ligou(); else PR.avisar('Google Drive desconectado. As pastas continuam lá.');
          if (d.isConnected) pintar(true);
        } else if (a === 'desligar') {
          if (A.servidor) { if (k === 'instagram') { await PR.api('instagram/sair', {}); await P.atualizar(); } else await PR.api('voz/tirar', { qual: k }); definir(k, 'falta'); PR.avisar(`${sv.nome} desconectado. A chave foi apagada deste computador.`); } else { definir(k, 'falta'); PR.avisar(`${sv.nome} desconectado.`, { acao: 'Desfazer', aoAgir: () => { definir(k, 'ok'); PR.rota().id === 'conexoes' && !$('dialog[open]') && PR.redesenhar(); } }); }
          pintar(true);
        } else if (a === 'conta') {
          await PR.ocupar(b, 'Conectando…', async () => { for (const li of $$('.cx-passos li', c)) { li.classList.add('feito'); await PR.espera(380); } });
          definir(k, 'ok'); ligou();
          if (d.isConnected) k === 'drive' ? pintar(true) : d.fechar();
        } else if (a === 'testar') {
          const msg = $('#cx-msg', c), erro = (t) => { msg.innerHTML = icone('alerta') + `<span>${esc(t)}</span>`; campo.setAttribute('aria-invalid', 'true'); campo.focus(); };
          const v = campo.value.trim();
          if (!v) return erro('Cole a chave antes de testar.');
          if (A.servidor) {
            if (!A.servidor.ligado) return erro('Ligue o Google Drive primeiro.');
            try { await PR.ocupar(b, 'Testando…', async () => { if (k !== 'instagram') return PR.api('voz/testar', { qual: k, chave: v }); await PR.api('instagram/ligar', { chave: v }); campo.value = ''; await P.atualizar(); }); } catch (x) { return erro(x.message); }
          } else {
            await PR.ocupar(b, 'Testando…', () => PR.espera(900));
            campo.value = ''; /* a demonstração nunca guarda o que foi colado */
            if (/erro/i.test(v) || v.length < 8) { definir(k, 'erro', 'chave'); pintar(); $('#cx-chave', c).focus(); return; }
          }
          definir(k, 'ok'); ligou(); d.fechar();
        }
      } catch (x) { PR.avisar(x.message, { tipo: 'erro' }); } finally { ocupado = false; }
    });
    d.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'cx-chave') { e.preventDefault(); $('[data-a=testar]', c).click(); } });
    function ligou() { PR.avisar(k === 'claude' ? 'Claude ligado.' : `${sv.nome} conectado.`); acendeu = k; }
  }

  /* ---------- Cabos ---------- */
  function cabos(mapa) {
    const svg = $('svg.cabos', mapa), m = { width: mapa.offsetWidth, height: mapa.offsetHeight };
    /* offset em vez de getBoundingClientRect: ignora a animação de entrada e a inclinação dos cartões */
    const caixa = (e) => { let left = 0, top = 0; const width = e.offsetWidth, height = e.offsetHeight; for (let n = e; n && n !== mapa; n = n.offsetParent) { left += n.offsetLeft; top += n.offsetTop; } return { left, top, width, height, right: left + width }; };
    const hub = caixa($('.cx-hub', mapa));
    if (getComputedStyle(svg).display === 'none') return;
    svg.setAttribute('viewBox', `0 0 ${m.width} ${m.height}`);
    let h = '';
    LADOS().forEach((lado, l) => lado.forEach((k, i) => {
      const b = caixa($(`[data-k=${k}]`, mapa)), s = situacao(k), dir = l ? 1 : -1;
      const x0 = l ? hub.right : hub.left, y0 = hub.top + hub.height * (0.5 + (i - (lado.length - 1) / 2) * 0.24);
      const x1 = l ? b.left : b.right, y1 = b.top + b.height / 2, meio = Math.abs(x1 - x0) * 0.55;
      if (s === 'falta') {
        const c = 40 + i * 12;
        h += `<g class="cabo solto" style="transform-origin:${x0}px ${y0}px;animation-delay:${-i * 0.9 - l}s"><path d="M${x0} ${y0}C${x0 + dir * 26} ${y0} ${x0 + dir * 34} ${y0 + 8} ${x0 + dir * 34} ${y0 + c}"/><rect x="${x0 + dir * 34 - 6}" y="${y0 + c}" width="12" height="15" rx="3"/><path class="pino" d="M${x0 + dir * 34 - 3} ${y0 + c + 15}v6M${x0 + dir * 34 + 3} ${y0 + c + 15}v6"/></g>`;
      } else {
        const p = `M${x0} ${y0}C${x0 + dir * meio} ${y0} ${x1 - dir * meio} ${y1 + 14} ${x1} ${y1}`;
        h += `<g class="cabo ${s} ${acendeu === k ? 'novo' : ''}"><path d="${p}" pathLength="100"/><path class="luz" d="${p}" pathLength="100" style="animation-delay:${-i * 0.7}s"/><circle cx="${x1}" cy="${y1}" r="7"/></g>`;
      }
    }));
    svg.innerHTML = h;
    acendeu = null;
  }

  /* ---------- Sua marca: o Claude lê antes de escrever qualquer coisa ---------- */
  function marca(r, foco) {
    const m = PR.estado.marca;
    const f = el(`<form class="cartao ini-marca" id="marca" novalidate><div class="ini-marca-form"><div><h2>Sua marca</h2><p class="apoio">O Claude usa isto em todo vídeo. A legenda, o ritmo e o jeito de falar ficam em <a class="elo" href="#/estilo">Meu jeito</a>.</p></div>
      <div class="dupla"><div class="campo"><label for="m-arroba">Seu @</label><div class="com-prefixo"><span>@</span><input class="entrada" id="m-arroba" name="arroba" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(m.arroba)}"></div></div>
        <div class="campo"><label for="m-nicho">O que você faz</label><input class="entrada" id="m-nicho" name="nicho" maxlength="120" placeholder="Ex.: construção civil" value="${esc(m.nicho)}"></div></div>
      <div class="campo"><label for="m-publico">Para quem você fala?</label><input class="entrada" id="m-publico" name="publico" maxlength="200" placeholder="Ex.: quem vai construir ou reformar" value="${esc(m.publico)}"></div>
      <fieldset class="campo"><legend class="rotulo">Suas cores</legend><div class="cores" style="margin-top:7px">${['Destaque', 'Texto'].map((nome, i) => `<label class="cor"><input type="color" data-cor="${i}" value="${esc(m.cores[i])}"><span>${nome}</span></label>`).join('')}</div></fieldset></div>
      <div class="ini-marca-previa"><div id="previa-marca"></div><p class="dica">Prévia com as suas cores e o seu @</p></div></form>`);
    r.append(f);
    const pc = PR.celular({ video: { titulo: m.nicho || 'Sua marca', clipe: 'oculos' }, largura: 190 }), leg = el('<p class="marca-leg">Sua <b>legenda</b> sai assim</p>');
    $('.cel-tela', pc.el).append(leg); $('#previa-marca', f).append(pc.el);
    const pintar = () => { leg.style.setProperty('--c1', m.cores[0]); leg.style.setProperty('--c2', m.cores[1]); $('.cel-pe strong', pc.el).textContent = '@' + (m.arroba || 'sua.marca'); $('.cel-pe em', pc.el).textContent = m.nicho || 'Sua marca'; };
    pintar();
    const guardar = () => { P.ajustes(); pintar(); };
    f.addEventListener('submit', (e) => e.preventDefault());
    f.addEventListener('input', (e) => { const t = e.target; if (t.name) m[t.name] = t.name === 'arroba' ? t.value.replace(/^@+/, '').trim() : t.value; if (t.dataset.cor) m.cores[+t.dataset.cor] = t.value; guardar(); });
    if (foco) setTimeout(() => { f.scrollIntoView({ behavior: PR.mexe() ? 'smooth' : 'auto', block: 'start' }); $('#m-arroba', f).focus({ preventScroll: true }); }, 60);
  }

  PR.telas.conexoes = {
    titulo: 'Conexões',
    desenhar(r, q) {
      const S = PR.estado, lados = LADOS(), todos = lados.flat(), n = todos.filter((k) => situacao(k) === 'ok').length;
      r.append(el(`<header class="tela-topo"><div><h1>Conexões</h1><p class="apoio">O que está ligado ao seu Claude.${PR.soVer() ? '' : ' Só o Drive é obrigatório.'}${quandoViu() ? ` Conferido por ele em ${quandoViu()}.` : ''}</p></div></header>`));
      const no = (k) => { const sv = PR.SERVICOS[k]; return `<button type="button" class="cartao no" data-k="${k}" data-tilt="5"><span class="cx-ic">${icone(sv.icone)}</span><span class="no-t"><strong>${sv.nome}</strong><small>${k === 'instagram' && A.servidor ? PR.nuvem.ativo ? 'Sua conta e a chave da Meta' : 'Responde DMs com o computador ligado' : sv.papel}</small></span>${estado(k)}</button>`; };
      const mapa = el(`<section class="cx-mapa" aria-label="Serviços"><svg class="cabos" aria-hidden="true"></svg>
        <div class="cx-lado"><h2>Guardar e publicar</h2>${lados[0].map((k) => `<div class="no-c">${no(k)}</div>`).join('')}</div>
        <${PR.soVer() ? 'div' : 'button type="button" data-hub'} class="cx-hub">${icone('criar')}<b>Seu Claude</b><span class="nums">${n} de ${todos.length} ligados</span>${PR.soVer() ? '' : estado('claude')}</${PR.soVer() ? 'div' : 'button'}>
        <div class="cx-lado"><h2>Voz</h2>${lados[1].map((k) => `<div class="no-c">${no(k)}</div>`).join('')}</div></section>`);
      r.append(mapa);
      const sair = () => { if (PR.rota().id !== 'conexoes') return; if (PR.rota().q.has('abrir')) history.replaceState(null, '', '#/conexoes'); PR.redesenhar(); };
      $$('.no', mapa).forEach((b) => b.addEventListener('click', () => { const k = b.dataset.k; abrir(k, () => { sair(); const v = $(`[data-k=${k}]`); v && v.focus({ preventScroll: true }); }); }));

      if (n < todos.length || (!PR.soVer() && S.conexoes.claude !== 'ok')) {
        const g = el(`<section class="cx-guia"><div><h2>Não sabe como ligar?</h2><p class="apoio">Cole o guia no seu Claude. Ele vê o que falta e ensina você, um clique por vez.</p></div><button type="button" class="bt bt-vai">${icone('copiar')}Copiar o guia</button></section>`);
        $('button', g).addEventListener('click', PR.copiarGuia); r.append(g);
      }
      /* Outros conectores que o Claude contou que tem */
      const outros = Object.entries(dele()).filter(([k]) => !DELE.includes(k));
      if (outros.length) r.append(el(`<section class="cx-outros"><h2>Também no seu Claude</h2><ul>${outros.map(([k, v]) => `<li><strong>${esc(k)}</strong><span class="estado estado-${v}">${icone(IC[v])}${PR.ROTULO_CONEXAO[v]}</span></li>`).join('')}</ul></section>`));
      if (!PR.soVer()) marca(r, q.get('foco') === 'marca');
      const pe = el(`<div class="cx-pe"><label class="chaveta"><span><strong>Movimento</strong><small>Prévias tocando e transições</small></span><input type="checkbox" role="switch" id="aj-mov" ${S.movimento ? 'checked' : ''}></label>${A.servidor && PR.nuvem.ativo ? `<label class="chaveta"><span><strong>Só acompanhar</strong><small>Esconde o que é de pedir vídeo. Nada é apagado</small></span><input type="checkbox" role="switch" id="aj-ver" ${PR.soVer() ? 'checked' : ''}></label>` : ''}${A.servidor && !PR.nuvem.ativo ? '' : `<button type="button" class="bt bt-nu" id="aj-sair">${icone('sair')}Sair da conta</button>`}</div>`);
      r.append(pe);
      $('#aj-mov', pe).addEventListener('change', (e) => { S.movimento = e.target.checked; PR.aplicarMovimento(); PR.salvar(); });
      const ver = $('#aj-ver', pe);
      ver && ver.addEventListener('change', async () => { try { A.servidor = await PR.api('modo', { acompanhar: ver.checked }); PR.redesenhar(); PR.avisar(PR.soVer() ? 'Agora o painel só mostra, aprova e traz os números.' : 'Criar, Referências e Meu jeito voltaram.'); } catch (e) { ver.checked = !ver.checked; PR.avisar(e.message, { tipo: 'erro' }); } });
      const s = $('#aj-sair', pe); s && s.addEventListener('click', () => { PR.nuvem.sair(); S.logado = false; PR.salvar(); history.replaceState(null, '', location.pathname); PR.mostrar(); });

      const ro = new ResizeObserver(() => cabos(mapa)); ro.observe(mapa);
      document.fonts && document.fonts.ready.then(() => mapa.isConnected && cabos(mapa));
      const hub = $('[data-hub]', mapa); hub && hub.addEventListener('click', () => abrir('claude', sair));
      /* O Claude pode ter contado algo novo depois que o painel abriu */
      if (A.servidor) PR.perguntar('/api/estado').then((x) => { if (x && JSON.stringify(x.claude) !== JSON.stringify(A.servidor.claude)) { A.servidor = x; if (mapa.isConnected && !$('dialog[open]') && !r.contains(document.activeElement)) PR.redesenhar(); } });
      let antes = S.conexoes.claude;
      P.aoMudar = () => { const x = PR.estado.conexoes.claude; if (x !== antes && !$('dialog[open]') && !r.contains(document.activeElement)) { antes = x; PR.redesenhar(); } };
      const k = q.get('abrir');
      if ([...todos, 'claude'].includes(k)) setTimeout(() => { if (!$('dialog[open]') && mapa.isConnected) abrir(k, sair); }, 120);
      return () => ro.disconnect();
    }
  };
})();
