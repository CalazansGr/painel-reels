/* Conexões e ajustes: cada serviço é um cabo. Ligado, passa luz; solto, balança; com defeito, falha. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR;
  const LADOS = [['claude', 'drive', 'instagram'], ['eleven', 'voice', 'vibi']];
  const IC = { ok: 'check', falta: 'conexoes', erro: 'alerta' };
  const estado = (k) => { const s = PR.estado.conexoes[k]; return `<span class="estado estado-${s}">${icone(IC[s])}${PR.ROTULO_CONEXAO[s]}</span>`; };
  const ERROS = { eleven: 'O crédito da sua conta acabou. Recarregue por lá e teste de novo, ou conecte outra voz.', instagram: 'O Instagram encerrou a sessão. Entre de novo para as postagens voltarem.', claude: 'O Claude não respondeu ao teste. Abra o Claude Code neste PC e tente de novo.', drive: 'O Drive não respondeu. Conecte de novo.' };
  const PASSOS = {
    claude: ['Abra o Claude Code neste computador, com a sua conta.', 'Clique em Conectar meu Claude aqui embaixo.', 'Volte ao Claude Code e confirme o pedido.'],
    drive: ['Instale o Google Drive para computador e entre na sua conta.', 'Clique em Conectar Google Drive aqui embaixo.', 'Pronto: três pastas aparecem no seu Drive.'],
    instagram: ['Deixe sua conta como profissional nas configurações do Instagram.', 'Clique em Conectar e entre na conta.', 'Autorize a postagem, as métricas e os comentários.']
  };
  
  function definir(k, s, motivo) {
    PR.estado.conexoes[k] = s; PR.estado.motivos[k] = motivo;
    if (k === 'drive') { PR.estado.guardar = s === 'ok' ? 'drive' : 'pc'; PR.estado.pasta = s === 'ok' ? 'Painel de Reels' : null; }
    PR.mudou();
  }

  /* ---------- Janela de cada serviço ---------- */
  function abrir(k, aoSair) {
    const sv = PR.SERVICOS[k];
    const d = PR.janela('<div class="cx"></div>', { rotulo: `Conexão: ${sv.nome}`, aoFechar: aoSair });
    const c = $('.cx', d);
    let ocupado = false;

    const USO = ['Solte aqui vídeos que você gostou.', 'Mande suas gravações para cá.', 'O que você aprova aparece aqui para baixar.'];
    const pastas = () => `<p class="apoio">O painel criou estas pastas em “Painel de Reels”, no seu Drive:</p><ul class="cx-pastas">${PR.PASTAS.map((p, i) => `<li>${icone('pasta')}<div><strong>${p}</strong><small>${i || !PR.estado.pastas.length ? USO[i] : `Suas pastas: ${PR.estado.pastas.map(esc).join(', ')}.`}</small></div></li>`).join('')}</ul>${PR.acervo.real ? `<p class="dica">Neste computador: ${esc(PR.acervo.servidor.drive)}</p>` : ''}`;

    function pintar(foco) {
      const s = PR.estado.conexoes[k];
      const topo = `<div class="cx-topo"><span class="cx-ic">${icone(sv.icone)}</span><div><h2>${sv.nome}</h2>${estado(k)}</div></div>${s === 'erro' ? `<p class="msg-erro cx-erro">${icone('alerta')}<span>${PR.estado.motivos[k] === 'chave' ? 'Essa chave não funcionou. Confira se copiou inteira, ou crie outra.' : ERROS[k]}</span></p>` : ''}`;
      if (s === 'ok') {
        c.innerHTML = `${topo}${k === 'drive' ? pastas() : `<p class="apoio">${k === 'claude' ? 'Seu Claude está pronto para escrever e montar vídeos.' : k === 'instagram' ? `Conta @${esc(PR.estado.marca.arroba || 'sua.marca')} conectada: postagem, métricas e comentários. O painel nunca manda mensagem sozinho.` : 'A chave passou no teste e está pronta para uso.'}</p>`}<div class="bts">${k === 'drive' ? '<button type="button" class="bt bt-vai" data-a="fechar">Pronto</button>' : ''}<button type="button" class="bt" data-a="retestar">Testar</button><button type="button" class="bt bt-nu bt-perigo" data-a="desligar">Desconectar</button></div>`;
      } else if (sv.tipo === 'conta') {
        c.innerHTML = `${topo}<ol class="cx-passos">${PASSOS[k].map((p, i) => `<li><b>${i + 1}</b><span>${p}</span></li>`).join('')}</ol><button type="button" class="bt bt-vai" data-a="conta">${k === 'claude' ? 'Conectar meu Claude' : `${s === 'erro' ? 'Reconectar' : 'Conectar'} ${sv.nome}`}</button><p class="dica">${k === 'drive' && PR.acervo.servidor ? (PR.acervo.servidor.drive ? `O painel vai usar ${esc(PR.acervo.servidor.drive)}` : 'O Google Drive ainda não apareceu neste computador.') : 'Simulado: nenhuma conta é aberta neste protótipo.'}</p>`;
      } else {
        c.innerHTML = `${topo}<ol class="cx-passos">
          <li><b>1</b><div><span>Abra a página de chaves do ${sv.nome} e crie uma chave.</span><button type="button" class="bt bt-mini" data-a="pegar">${icone('chave')}Pegar minha chave</button></div></li>
          <li><b>2</b><div class="campo"><label for="cx-chave">Cole a chave aqui</label><div class="cx-campo"><input class="entrada" id="cx-chave" type="password" autocomplete="off" spellcheck="false" aria-describedby="cx-msg cx-obs"><button type="button" class="bt-ico" data-a="olho" aria-label="Mostrar a chave" aria-pressed="false">${icone('olho')}</button></div><p class="msg-erro" id="cx-msg" role="alert"></p></div></li>
          <li><b>3</b><div><button type="button" class="bt bt-vai" data-a="testar">Testar</button></div></li></ol>
          <div class="cx-demo" id="cx-obs"><p><strong>Não cole uma chave real neste protótipo.</strong> Use um exemplo:</p><div class="bts"><button type="button" class="ficha ficha-p" data-ex="exemplo-que-funciona">Chave que funciona</button><button type="button" class="ficha ficha-p" data-ex="exemplo-com-erro">Chave com erro</button></div></div>`;
      }
      if (foco) { const f = $('.bt-vai', c) || $('.bt', c); f && f.focus(); }
    }
    pintar();

    d.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b || ocupado) return;
      const campo = $('#cx-chave', c), a = b.dataset.a;
      if (b.dataset.ex) { campo.value = b.dataset.ex; $('#cx-msg', c).innerHTML = ''; campo.removeAttribute('aria-invalid'); $('[data-a=testar]', c).focus(); return; }
      if (a === 'fechar') return d.fechar();
      if (a === 'olho') { const v = campo.type === 'password'; campo.type = v ? 'text' : 'password'; b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', v ? 'Esconder a chave' : 'Mostrar a chave'); return; }
      if (a === 'pegar') { PR.avisar(`No produto final, isto abre a página de chaves do ${sv.nome}.`); b.innerHTML = icone('check') + 'Página aberta'; campo.focus(); return; }
      /* Drive de verdade: quem responde é o servidor deste computador */
      if (k === 'drive' && PR.acervo.servidor && ['conta', 'desligar', 'retestar'].includes(a)) {
        ocupado = true;
        try {
          await PR.ocupar(b, a === 'conta' ? 'Criando as pastas…' : a === 'desligar' ? 'Desconectando…' : 'Testando…', () => (a === 'conta' ? PR.acervo.ligar() : a === 'desligar' ? PR.acervo.desligar() : PR.acervo.atualizar()));
          PR.mudou();
          if (a === 'conta') ligou(b); else if (a === 'desligar') PR.avisar('Google Drive desconectado. As pastas continuam lá.'); else PR.avisar(PR.acervo.fora || 'Google Drive respondeu. Tudo certo.', PR.acervo.fora ? { tipo: 'erro' } : {});
          if (d.isConnected && a !== 'retestar') pintar(true);
        } catch (err) { PR.avisar(err.message, { tipo: 'erro' }); } finally { ocupado = false; }
        return;
      }
      if (a === 'desligar') { definir(k, 'falta'); pintar(true); PR.avisar(`${sv.nome} desconectado.`, { acao: 'Desfazer', aoAgir: () => { definir(k, 'ok'); if (d.isConnected) pintar(); PR.rota().id === 'conexoes' && !d.isConnected && PR.redesenhar(); } }); return; }
      if (a === 'retestar') { ocupado = true; await PR.ocupar(b, 'Testando…', () => PR.espera(700)); ocupado = false; PR.avisar(`${sv.nome} respondeu. Tudo certo.`); return; }
      if (a === 'conta') {
        ocupado = true;
        await PR.ocupar(b, k === 'claude' ? 'Esperando sua confirmação…' : 'Conectando…', async () => { for (const li of $$('.cx-passos li', c)) { li.classList.add('feito'); await PR.espera(430); } });
        ocupado = false; definir(k, 'ok'); ligou(b);
        if (d.isConnected) k === 'drive' ? pintar(true) : d.fechar();
        return;
      }
      if (a === 'testar') {
        const msg = $('#cx-msg', c), erro = (t) => { msg.innerHTML = icone('alerta') + `<span>${t}</span>`; campo.setAttribute('aria-invalid', 'true'); campo.focus(); };
        const v = campo.value.trim();
        if (!v) return erro('Cole a chave antes de testar.');
        ocupado = true;
        await PR.ocupar(b, 'Testando…', () => PR.espera(900));
        ocupado = false; campo.value = ''; // a chave nunca é guardada pelo protótipo
        if (/erro/i.test(v) || v.length < 8) { definir(k, 'erro', 'chave'); pintar(); $('#cx-chave', c).focus(); return; }
        definir(k, 'ok'); ligou(b); d.fechar();
      }
    });
    d.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'cx-chave') { e.preventDefault(); $('[data-a=testar]', c).click(); } });
    function ligou() { PR.avisar(`${sv.nome} conectado.`); acendeu = k; }
  }
  let acendeu = null;

  /* ---------- Cabos ---------- */
  function cabos(mapa) {
    const svg = $('svg.cabos', mapa), m = { left: 0, top: 0, width: mapa.offsetWidth, height: mapa.offsetHeight };
    /* offset em vez de getBoundingClientRect: ignora a animação de entrada e a inclinação dos cartões */
    const caixa = (e) => { let left = 0, top = 0; const width = e.offsetWidth, height = e.offsetHeight; for (let n = e; n && n !== mapa; n = n.offsetParent) { left += n.offsetLeft; top += n.offsetTop; } return { left, top, width, height, right: left + width }; };
    const hub = caixa($('.cx-hub', mapa));
    if (getComputedStyle(svg).display === 'none') return;
    svg.setAttribute('viewBox', `0 0 ${m.width} ${m.height}`);
    let h = '';
    LADOS.forEach((lado, l) => lado.forEach((k, i) => {
      const b = caixa($(`[data-k=${k}]`, mapa)), s = PR.estado.conexoes[k], dir = l ? 1 : -1;
      const x0 = (l ? hub.right : hub.left) - m.left, y0 = hub.top - m.top + hub.height * (0.26 + i * 0.24);
      const x1 = (l ? b.left : b.right) - m.left, y1 = b.top - m.top + b.height / 2, meio = Math.abs(x1 - x0) * 0.55;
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

  PR.telas.conexoes = {
    titulo: 'Conexões e ajustes',
    desenhar(r, q) {
      const S = PR.estado, n = Object.values(S.conexoes).filter((x) => x === 'ok').length;
      r.append(el('<header class="tela-topo"><div><h1>Conexões</h1><p class="apoio">Ligue suas próprias contas. Só o Claude é obrigatório. O Instagram é opcional.</p></div></header>'));
      const no = (k) => { const sv = PR.SERVICOS[k]; return `<button type="button" class="cartao no" data-k="${k}" data-tilt="5"><span class="cx-ic">${icone(sv.icone)}</span><span class="no-t"><strong>${sv.nome}</strong><small>${k === 'drive' && S.pasta ? '3 pastas criadas' : sv.papel}</small></span>${estado(k)}</button>`; };
      const mapa = el(`<section class="cx-mapa" aria-label="Serviços"><svg class="cabos" aria-hidden="true"></svg>
        <div class="cx-lado"><h2>Contas</h2>${LADOS[0].map((k) => `<div class="no-c">${no(k)}</div>`).join('')}</div>
        <div class="cx-hub">${PR.LOGO}<b class="nums">${n} de 6</b><span>ligados</span></div>
        <div class="cx-lado"><h2>Chaves</h2>${LADOS[1].map((k) => `<div class="no-c">${no(k)}</div>`).join('')}</div></section>`);
      r.append(mapa);
      const sair = () => { if (PR.rota().id !== 'conexoes') return; if (PR.rota().q.has('abrir')) history.replaceState(null, '', '#/conexoes'); PR.redesenhar(); };
      $$('.no', mapa).forEach((b) => b.addEventListener('click', () => { const k = b.dataset.k; abrir(k, () => { sair(); const v = $(`[data-k=${k}]`); v && v.focus({ preventScroll: true }); }); }));

      const aj = el(`<section class="aj" aria-labelledby="t-aj"><h2 id="t-aj">Ajustes</h2><div class="aj-g">
        <div class="cartao aj-c"><h3>Produção</h3>
          <div class="aj-l"><span><strong>Vídeos por dia</strong><small id="aj-h">${PR.horarios(S.porDia).join(', ')}</small></span><input type="range" min="1" max="8" value="${S.porDia}" aria-label="Vídeos por dia" id="aj-dia"><output>${S.porDia}</output></div>
          <div class="aj-l"><span><strong>Vídeos prontos vão para</strong><small>${S.conexoes.drive === 'ok' ? 'No Drive, ficam na pasta Vídeos prontos.' : 'Conecte o Drive para baixar no celular.'}</small></span>${PR.segmentos('guardar', [['pc', 'Neste PC'], ['drive', 'Google Drive']], S.guardar, 'Guardar vídeos em')}</div></div>
        <div class="cartao aj-c"><h3>Aparência</h3>
          <label class="chaveta"><span><strong>Movimento</strong><small>Prévias tocando e transições</small></span><input type="checkbox" role="switch" id="aj-mov" ${S.movimento ? 'checked' : ''}></label></div>
        <div class="cartao aj-c aj-lic"><div><h3>Sua licença</h3><p><span class="estado estado-ok">${icone('check')}Ativa</span></p><p class="apoio">Compra única, sem mensalidade. Os serviços que você conecta cobram à parte, na sua conta.</p></div><button type="button" class="bt" id="aj-sair">${icone('sair')}Sair da conta</button></div>
      </div></section>`);
      r.append(aj);
      $('#aj-dia', aj).addEventListener('input', (e) => { S.porDia = +e.target.value; $('output', aj).textContent = S.porDia; $('#aj-h', aj).textContent = PR.horarios(S.porDia).join(', '); PR.salvar(); });
      $$('[data-seg=guardar] input', aj).forEach((i) => i.addEventListener('change', () => { if (i.value === 'drive' && S.conexoes.drive !== 'ok') { $('[data-seg=guardar] input[value=pc]', aj).checked = true; PR.avisar('Conecte o Google Drive primeiro.', { tipo: 'erro', acao: 'Conectar', aoAgir: () => abrir('drive', sair) }); return; } S.guardar = i.value; PR.salvar(); }));
      $('#aj-mov', aj).addEventListener('change', (e) => { S.movimento = e.target.checked; PR.aplicarMovimento(); PR.salvar(); });
      $('#aj-sair', aj).addEventListener('click', () => { S.logado = false; PR.salvar(); history.replaceState(null, '', location.pathname); PR.mostrar(); });

      const ro = new ResizeObserver(() => cabos(mapa)); ro.observe(mapa);
      document.fonts && document.fonts.ready.then(() => mapa.isConnected && cabos(mapa));
      const k = q.get('abrir');
      if (PR.SERVICOS[k]) setTimeout(() => { if (!$('dialog[open]') && mapa.isConnected) abrir(k, sair); }, 120);
      return () => ro.disconnect();
    }
  };
})();
