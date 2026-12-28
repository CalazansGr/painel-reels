/* Entrada: uma frase, um botão e o resultado logo embaixo. */
PR.desenharLogin = (r) => {
  'use strict';
  if (PR.nuvem.ativo) return PR.entrarNaNuvem(r);
  const { $ } = PR;
  document.title = 'Entrar · Painel de Reels';
  r.innerHTML = `
    <div class="login">
      <p class="logo">${PR.LOGO}Painel de Reels</p>
      <h1>Mostre a referência.<br>A IA <em>edita</em>.</h1>
      <p class="login-sub">Você grava, seu Claude edita, você aprova. Pagamento único, usando as suas próprias contas.</p>
      <button class="bt login-google" type="button">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.77c-.99.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.07H2.18a11 11 0 0 0 0 9.86z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.07L5.84 9.9C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
        <span>Entrar com Google</span>
      </button>
      <p class="login-nota">Protótipo: o login é simulado e não abre nenhuma conta.</p>
      <div class="login-cels" aria-hidden="true" inert></div>
    </div>`;
  ['bombar', 'dividida', 'jet', 'genia', 'noticia'].forEach((clipe) => $('.login-cels', r).append(PR.celular({ video: { titulo: '', clipe }, largura: 236, inclina: false, app: false }).el));
  PR.nascer($('.login', r));
  const bt = $('.login-google', r);
  bt.addEventListener('click', () => PR.ocupar(bt, 'Entrando…', async () => {
    await PR.espera(750);
    PR.estado.logado = true;
    PR.salvar();
    if (!location.hash) history.replaceState(null, '', '#/inicio');
    PR.mostrar();
  }));
};
