# Decisões de design

O painel é para quem nunca usou editor de vídeo. Cada tela tem uma ação principal, e quase tudo pode ser desfeito.

## Leis de UX e onde estão no código

| Lei | Onde |
|---|---|
| Jakob | Miniatura no formato do vídeo (em pé ou deitada), celular com a interface de Reels, tela larga para o YouTube, linha do tempo como a dos editores de vídeo (`js/edicao.js`, `js/celular.js`) |
| Hick | Um botão laranja por tela; Criar começa com duas escolhas (de uma referência ou do zero) e para onde vai o vídeo, e cada parte só aparece quando a anterior tem resposta (`js/telas/criar.js`) |
| Fitts | Botões de 40 a 50 px, barra de baixo no celular, lista inteira do dia aceita o vídeo arrastado (`css/base.css`, `js/arrastar.js`) |
| Miller | Quatro itens no menu; acima de 8 vídeos por dia a agenda agrupa por hora (`js/app.js`, `js/telas/videos.js`) |
| Von Restorff | Laranja só na próxima ação, na palavra-chave e na agulha; vermelho só em corte e erro (`css/base.css`) |
| Zeigarnik | Barra de configuração incompleta no menu e no Início (`js/telas/inicio.js`) |
| Gradiente da meta | A barra do pedido anda com o nome da etapa que o Claude está fazendo (`js/producao.js`) |
| Doherty | Toda ação responde na hora; as esperas dizem o que está acontecendo ("Ouvindo a fala…") (`js/telas/referencias.js`) |
| Pico e fim | O vídeo pronto toca grande, com o botão de aprovar e o próximo horário livre já escolhido (`js/telas/videos.js`) |
| Tesler | O painel sugere horário, estilo e resposta; a pessoa só confirma ou troca (`js/telas/videos.js`, `js/telas/instagram.js`) |
| Postel | Aceita link com ou sem `https`, `@` com ou sem arroba, busca sem acento (`js/telas/referencias.js`, `js/telas/docs.js`) |
| Proximidade e região comum | Trilhas alinhadas no mesmo tempo, colunas por dia, pastas separadas (`css/edicao.css`, `css/agenda.css`) |
| Similaridade | Selecionado é sempre pílula branca, em qualquer tela (`css/base.css`) |
| Posição serial | Início primeiro; Conexões e Ajuda por último e menores (`js/app.js`) |
| Estética e usabilidade | Fundo preto, uma família de letra, um acento (`css/base.css`) |
| Parkinson | A pessoa diz quantos quer, cada um tem a sua caixinha de assunto e o botão conta quantos são (`js/telas/criar.js`) |

Erros podem ser desfeitos: aprovar, mudar de dia, tirar referência e responder comentário mostram "Desfazer".

## Acessibilidade

- Tudo funciona pelo teclado. Arrastar tem alternativa: abra o vídeo e troque dia e hora.
- Contraste mínimo de 4,5:1 nos textos (3:1 nos grandes), medido na tela em 1400 e 390 px.
- Com `prefers-reduced-motion`, ou com Movimento desligado nos ajustes, a edição não anda sozinha: a pessoa passa os passos.
- Estado nunca depende só de cor: há sempre ícone ou texto.
