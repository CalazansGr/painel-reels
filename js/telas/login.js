/* Entrada: a parede inteira é o fundo verde e os vídeos flutuam na frente dela. */
PR.desenharLogin = (r) => {
  'use strict';
  const { $, icone } = PR;
  document.title = 'Entrar · Painel de Reels';
  r.innerHTML = `
    <div class="login" data-cenario>
      <div class="login-marcas" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="login-txt">
        <p class="logo login-logo"><svg viewBox="0 0 34 34" aria-hidden="true"><rect x="3" y="14" width="28" height="17" rx="3" fill="#FBFCFC" stroke="#04210F" stroke-width="2"/><g class="braco"><rect x="3" y="7" width="28" height="7" rx="1.5" fill="#04210F"/><path d="m9 7-3 7M17 7l-3 7M25 7l-3 7" stroke="#FBFCFC" stroke-width="2.6"/></g></svg>Painel de Reels</p>
        <h1>Escreva a fala.<br>Veja o Reel.</h1>
        <p class="login-sub">Seu Claude produz, você aprova e o vídeo sai no horário. Pagamento único, usando as suas próprias contas.</p>
        <button class="bt login-google" type="button" data-ima>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.77c-.99.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.07H2.18a11 11 0 0 0 0 9.86z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.07L5.84 9.9C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
          <span>Entrar com Google</span>
        </button>
        <p class="login-nota">Protótipo: o login é simulado e não abre nenhuma conta.</p>
      </div>
      <div class="login-cels" aria-hidden="true" inert></div>
    </div>`;
  const vs = [
    { titulo: 'Farinha, o supervisor', fala: 'Farinha passou para conferir a fornada. Aprovado.', estilo: 'recorte', assunto: 'gato', paleta: 4 },
    { titulo: 'O segredo da casquinha', fala: 'Sabe por que a casquinha estala? É o vapor no começo do forno.', estilo: '3d', assunto: 'pao', paleta: 2 },
    { titulo: 'Café coado sem amargar', fala: 'Seu café amarga? A água está quente demais. Espere trinta segundos.', estilo: 'desenho', assunto: 'cafe', paleta: 1 }
  ];
  [[-34, 'esq'], [20, 'meio'], [-52, 'dir']].forEach(([camada, lado], i) => {
    const c = PR.celular({ video: vs[i], largura: 250, inclina: false });
    const d = PR.el(`<div class="login-cel login-${lado}" data-camada="${camada}"></div>`);
    d.append(c.el);
    c.rep.t = i * 1.3;
    $('.login-cels', r).append(d);
  });
  const bt = $('.login-google', r);
  bt.addEventListener('click', () => PR.ocupar(bt, 'Entrando…', async () => {
    await PR.espera(750);
    PR.estado.logado = true;
    PR.salvar();
    if (!location.hash) history.replaceState(null, '', '#/inicio');
    PR.mostrar();
  }));
};
