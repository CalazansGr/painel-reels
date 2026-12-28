/* O guia que a pessoa entrega ao Claude dela: o GUIA.md inteiro, com o endereço da pasta na frente. */
PR.copiarGuia = async () => {
  'use strict';
  const pasta = PR.acervo.servidor && PR.acervo.servidor.pasta;
  const pedido = `Este é o guia do meu Painel de Reels${pasta ? `, que está em: ${pasta}` : ''}. Leia inteiro, veja o que já está pronto e faça você tudo o que der. No que depender de mim, me diga um clique por vez: eu mando um print a cada passo. Pode começar.`;
  const guia = fetch('GUIA.md').then((r) => (r.ok ? r.text() : '')).catch(() => '').then((t) => (t ? `${pedido}\n\n---\n\n${t}` : `${pedido}\n\nO guia é o arquivo GUIA.md, nessa pasta.`));
  try {
    /* A cópia começa dentro do clique: alguns navegadores recusam depois de esperar o arquivo */
    if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': guia.then((t) => new Blob([t], { type: 'text/plain' })) })]);
    else await navigator.clipboard.writeText(await guia);
    PR.avisar('Guia copiado. Agora cole na conversa do seu Claude.');
  } catch (e) { PR.avisar('O navegador não deixou copiar. Use Baixar o arquivo e arraste para o Claude.', { tipo: 'erro', acao: 'Abrir o guia', aoAgir: () => PR.ir('#/docs?g=guia') }); }
};
