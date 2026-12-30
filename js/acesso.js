/* Acesso: só quem comprou entra. Confere o e-mail da compra e nada mais: nenhum dado do trabalho da pessoa sai daqui.
   Vale no painel instalado; a demonstração publicada continua aberta. Quem decide é o servidor (projeto painel-reels-acesso). */
(function () {
  'use strict';
  const LIGADO = true;
  const URL_ = 'https://zspjpcjrrzxxsfilvdbr.supabase.co', CHAVE = 'sb_publishable__JLEF2GnkgWXgIw5k3hsUg_QtnlZ3Uc'; /* chave pública */
  const GAVETA = 'pr-acesso', SEM_INTERNET = 7 * 86400000; /* sem internet, vale a última conferência por 7 dias */
  const { $, esc, icone } = PR;
  let ok = false, bloqueado = false, aviso = '';

  const ler = () => { try { return JSON.parse(localStorage.getItem(GAVETA)); } catch (e) { return null; } };
  const guardar = (s) => { try { s ? localStorage.setItem(GAVETA, JSON.stringify(s)) : localStorage.removeItem(GAVETA); } catch (e) { /* navegação privada */ } };
  const falha = (texto, tipo) => Object.assign(new Error(texto), { tipo });
  const TEXTOS = {
    invalid_credentials: 'E-mail ou senha não conferem. Se é a primeira vez, crie a sua senha.',
    otp_expired: 'Código errado ou vencido. Confira ou peça outro.',
    weak_password: 'Senha fraca. Use pelo menos 8 letras e números.',
    same_password: 'Essa já é a sua senha. Entre com ela ou escolha outra.'
  };
  async function falar(caminho, corpo, { token, metodo = 'POST' } = {}) {
    let r;
    try { r = await fetch(URL_ + caminho, { method: metodo, headers: { apikey: CHAVE, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(corpo) }); } catch (e) { throw falha('Sem internet. Confira a conexão e tente de novo.', 'rede'); }
    const d = await r.json().catch(() => null);
    if (r.ok) return d;
    if (r.status === 429) throw falha('Muitas tentativas. Espere alguns minutos.', 'rede');
    if (r.status >= 500) throw falha('O serviço não respondeu. Tente de novo em instantes.', 'rede');
    const cod = d && (d.error_code || d.code);
    throw falha(TEXTOS[cod] || 'Não deu certo. Tente de novo.', cod);
  }
  const sessao = (d) => ({ token: d.access_token, renova: d.refresh_token, vence: Date.now() + (d.expires_in || 3600) * 1000 });

  /* Pergunta ao servidor se a compra está valendo */
  async function liberar(s) {
    ok = await falar('/rest/v1/rpc/pr_entrar', {}, { token: s.token }) === true;
    bloqueado = !ok;
    guardar(ok ? { ...s, em: Date.now() } : null);
  }
  async function emDia(s, folga = 60000) {
    if (s.vence < Date.now() + folga) { s = { ...s, ...sessao(await falar('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.renova })) }; guardar(s); }
    return s;
  }
  const X = PR.acesso = {};
  /* Para tela extra que fala com o mesmo servidor: quem decide o que cada conta vê é ele */
  X.credencial = async (folga) => {
    const s = ler();
    if (!s) throw falha('Entre de novo no painel para continuar.');
    return { url: URL_, headers: { apikey: CHAVE, Authorization: 'Bearer ' + (await emDia(s, folga)).token } };
  };
  X.trava = () => LIGADO && !!PR.acervo.servidor && !ok;
  X.conferir = async () => {
    const s = LIGADO && PR.acervo.servidor && ler();
    if (!s) return;
    try {
      await liberar(await emDia(s));
    } catch (e) {
      if (e.tipo === 'rede') { ok = Date.now() - (s.em || 0) < SEM_INTERNET; aviso = ok ? '' : e.message; } else { guardar(null); aviso = 'Entre de novo para continuar.'; }
    }
  };

  /* ---------- Telas ---------- */
  const campo = (id, nome, tipo, extra) => `<div class="campo"><label for="${id}">${nome}</label><input class="entrada" id="${id}" type="${tipo}" ${extra}></div>`;
  X.desenhar = (r, passo = 'entrar', email = '') => {
    if (bloqueado) passo = 'bloqueado';
    const T = {
      entrar: ['Entre no seu painel', 'Use o e-mail da compra.', campo('ac-e', 'E-mail', 'email', 'autocomplete="username"') + campo('ac-s', 'Senha', 'password', 'autocomplete="current-password"'), 'Entrar', 'Primeiro acesso ou esqueci a senha', 'email'],
      email: ['Crie a sua senha', 'Mandamos um código para o e-mail da compra.', campo('ac-e', 'E-mail da compra', 'email', 'autocomplete="username"'), 'Mandar o código', 'Já tenho senha', 'entrar'],
      codigo: ['Confira o seu e-mail', `Se ${esc(email)} comprou o painel, o código chega em instantes. Veja também o spam.`, campo('ac-c', 'Código', 'text', 'inputmode="numeric" autocomplete="one-time-code"') + campo('ac-s', 'Senha nova', 'password', 'autocomplete="new-password" minlength="8"'), 'Salvar e entrar', 'Não chegou? Pedir outro', 'email'],
      bloqueado: ['Sem acesso', 'Não achamos uma compra ativa para este e-mail. Se você comprou com outro, entre com ele. Se acha que é engano, fale com quem vendeu o painel.', '', 'Entrar com outro e-mail', '', '']
    }[passo];
    document.title = `${T[0]} · Painel de Reels`;
    r.innerHTML = `<div class="login login-n"><p class="logo">${PR.LOGO}Painel de Reels</p><h1>${T[0]}</h1><p class="login-sub">${T[1]}</p>
      <form class="cartao" novalidate>${T[2]}<p class="msg-erro" role="alert"></p><button class="bt bt-vai">${T[3]}</button></form>${T[4] ? `<button type="button" class="bt bt-nu" data-troca>${T[4]}</button>` : ''}</div>`;
    const f = $('form', r), v = (id) => { const c = $('#' + id, r); return c ? c.value.trim() : ''; }, msg = $('.msg-erro', r);
    const erro = (t) => { msg.innerHTML = t ? icone('alerta') + `<span>${esc(t)}</span>` : ''; };
    const ir = (p, m) => X.desenhar(r, p, m);
    erro(aviso); aviso = '';
    if ($('#ac-e', r)) $('#ac-e', r).value = email;
    const troca = $('[data-troca]', r); troca && troca.addEventListener('click', () => ir(T[5], v('ac-e') || email));
    const primeiro = [...r.querySelectorAll('input')].find((c) => !c.value); (primeiro || $('button', f)).focus();
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); erro('');
      if (passo === 'bloqueado') { bloqueado = false; return ir('entrar'); }
      const senha = $('#ac-s', r) ? $('#ac-s', r).value : '', m = v('ac-e') || email;
      if (!/^\S+@\S+$/.test(m)) return erro('Escreva o e-mail da compra.');
      if (passo === 'entrar' && !senha) return erro('Escreva a senha.');
      if (passo === 'codigo' && !v('ac-c')) return erro('Escreva o código que chegou no e-mail.');
      if (passo === 'codigo' && senha.length < 8) return erro('A senha precisa de pelo menos 8 caracteres.');
      try {
        await PR.ocupar($('button', f), 'Um instante…', async () => {
          if (passo === 'email') { await falar('/auth/v1/recover', { email: m }); return; }
          if (passo === 'entrar') return liberar(sessao(await falar('/auth/v1/token?grant_type=password', { email: m, password: senha })));
          /* O código vale uma vez: se só a senha for recusada, a segunda tentativa usa a mesma entrada */
          f.sessao = f.sessao || sessao(await falar('/auth/v1/verify', { type: 'recovery', email: m, token: v('ac-c').replace(/\s/g, '') }));
          await falar('/auth/v1/user', { password: senha }, { token: f.sessao.token, metodo: 'PUT' });
          await liberar(f.sessao);
        });
        if (passo === 'email') return ir('codigo', m);
        PR.mostrar();
      } catch (e) { erro(e.message); }
    });
  };
})();
