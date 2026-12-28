# Painel de Reels

Um painel para quem posta muito e não quer mexer em editor. A pessoa guarda vídeos que gostou, diz o assunto, e o **Claude dela** faz parecido. Ela aprova e escolhe o horário.

HTML, CSS e JavaScript puros, mais um servidor pequeno em Python que só atende o próprio computador.

## Abrir

- **De verdade:** abra esta pasta no aplicativo do Claude (aba Code) e escreva **começar**. Ele confere o computador, liga o Drive e fica esperando os pedidos. Sem o Claude, dois cliques em `Abrir painel.bat` abrem só as telas.
- **Demonstração:** dois cliques em `index.html`, ou o site publicado. O botão Demonstração mostra o painel como Obra, Clínica de estética, Advocacia, Criador de animação, recém-comprado e com problemas. Tudo ali é exemplo.

## Como funciona

```
painel (navegador)  ->  servidor.py  ->  fila de pedidos em ~/.painel-reels/pedidos
                                              ^
Claude da pessoa  ->  motor/painel.py  -------+   busca o pedido, produz, entrega
                                              v
                              Meu Drive/Painel de Reels/Vídeos prontos
```

O painel nunca chama o Claude nem pede a senha dele: é o Claude, com esta pasta aberta, que busca os pedidos. O guia que ele lê é o `CLAUDE.md` e as habilidades em `.claude/skills/`.

**O motor de vídeo (`motor/`) não está neste repositório.** Sem ele, as telas, o Drive e a fila funcionam, mas nenhum vídeo é produzido.

| Tela | O que tem |
|---|---|
| Início | A próxima coisa a fazer, uma só |
| Referências | Colar links, separar em pastas, dizer o que copiar de cada vídeo e de que assunto a pasta fala |
| Criar vídeo | Parecido com qual? Sobre o quê? Cada linha vira um vídeo |
| Aprovar e agendar | Um vídeo grande por vez: aprovar, mudar ou descartar. De 1 a 60 por dia |
| Conexões e Ajuda | Drive, Claude, voz e a marca |
| Instagram: postar, números, stories e mensagens | De verdade, com a **nuvem** da pessoa: um Supabase dela posta e responde com o computador desligado, e o painel só mostra e ajusta (`js/nuvem.js`, skill `conectar-nuvem`). Sem a nuvem, ela posta pelo celular |
| Instagram: mensagens automáticas, sem nuvem | De verdade, com um app da Meta criado pela própria pessoa. `instagram.py` confere comentários e conversas a cada 30 segundos, sem servidor na internet, e só com o computador ligado |

**Formatos:** animação 2D, animação 3D, tela dividida e notícia.

## O Drive é o banco de dados

```
Meu Drive/Painel de Reels/
  _marca.json           @, assunto, público, tom, cores e ritmo
  _mensagens.json       respostas automáticas do Instagram
  Referências/          vídeos, uma pasta para cada pasta do painel, e _painel.json
  Vídeos brutos/        gravações da pessoa
  Vídeos prontos/       Para aprovar, Aprovados (2027-01-05 09h00 - Título.mp4) e Postados
```

- Criar, renomear, mover e apagar no painel faz o mesmo no Drive. O que muda direto no Drive aparece no painel em até 12 segundos.
- Apagar espera 30 segundos em `_temporario`, para o botão Desfazer. Depois vai para a Lixeira do Drive.
- Pasta com vídeos pergunta: apagar só a pasta ou tudo dentro.
- Drive fechado não apaga nada: o painel avisa e espera ele voltar.
- `servidor.py` só atende este computador e recusa pedidos de outros sites. Pedidos, capas, a chave de voz e a ligação ficam em `~/.painel-reels`, fora do Drive.

## O que é de verdade e o que não é

Com o Drive ligado, só aparece o que existe: referências, gravações, pedidos, andamento, vídeos prontos e agenda. A agenda organiza os arquivos e os horários; **o painel não posta sozinho**.

Na demonstração tudo é exemplo, inclusive o login, as métricas e os comentários. As falas dos exemplos são ilustrativas. Os vídeos de obra, clínica e advocacia foram feitos com o motor, com gravações do Pexels; os do criador são trechos de Reels do dono do projeto.

## Leis de UX e onde estão

| Lei | Onde |
|---|---|
| Jakob | Miniatura vertical, celular com a interface de Reels, linha do tempo como a dos editores de vídeo (`js/edicao.js`, `js/celular.js`) |
| Hick | Um botão laranja por tela; Criar vídeo tem um caminho só: parecido com qual, sobre o quê, pronto (`js/telas/criar.js`) |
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
| Parkinson | Cada linha escrita vira um vídeo e o botão conta quantos são (`js/telas/criar.js`) |

Erros podem ser desfeitos: aprovar, mudar de dia, tirar referência e responder comentário mostram "Desfazer".

## Acessibilidade

- Tudo funciona pelo teclado. Arrastar tem alternativa: abra o vídeo e troque dia e hora.
- Contraste mínimo de 4,5:1 nos textos (3:1 nos grandes), medido na tela em 1400 e 390 px.
- Com `prefers-reduced-motion`, ou com Movimento desligado nos ajustes, a edição não anda sozinha: a pessoa passa os passos.
- Estado nunca depende só de cor: há sempre ícone ou texto.

## Arquivos

```
CLAUDE.md, .claude/skills/   o guia do Claude
servidor.py                  abre o painel, cuida das referências e baixa links
producao.py                  pedidos, vídeos prontos, agenda, marca e voz
instagram.py                 responde comentário e direct sozinho, com as travas de ritmo
js/     nucleo · acervo (referências) · producao (pedidos), os dois com modo real e demonstração · dados (exemplos) · app
js/nuvem.js                  fala direto com o Supabase da pessoa, com o login dela
js/telas/   uma por tela
css/ · midia/ · fontes/ (Inter, licença OFL em Inter-OFL.txt)
```
