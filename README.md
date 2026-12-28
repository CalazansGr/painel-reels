# Painel de Reels

Protótipo navegável de um painel para produzir Reels com IA. A pessoa mostra vídeos que gostou, grava, vê a IA editar e aprova. HTML, CSS e JavaScript puros: não precisa instalar nem compilar nada.

**Para abrir com o Drive de verdade:** dois cliques em `Abrir painel.bat` (precisa do Python; para baixar links, `python -m pip install yt-dlp`; do Google Drive para computador, com a conta ligada). Depois, Conexões > Google Drive > Conectar.

**Só para ver a demonstração:** dois cliques em `index.html`, ou o site publicado.

O botão **Demonstração** (no menu) troca entre três situações: comprador novo, em uso e com problemas.

## Telas

| Tela | O que tem |
|---|---|
| Entrada | Login com Google, simulado |
| Início | Configuração em 4 passos, vídeo esperando aprovação, o dia de hoje e o perfil da marca |
| **Referências** | A tela principal. Cole quantos links quiser, separe em pastas com o nome que quiser, diga o que gostou e peça um parecido |
| **Criar vídeo** | Três começos: de uma referência, de um vídeo bruto (escolha o arquivo e o formato) ou de uma ideia (texto, estilos e cores, com prévia ao vivo). Depois a edição acontece na tela, na linha do tempo. A caixinha "Visualizar passo a passo", no topo, mostra um exemplo pronto de cada formato |
| Meus vídeos | Agenda por dia (arraste para outro dia e escolha a hora), quadro por etapa e as pastas do Drive |
| Instagram | Opcional. Com conta: métricas e comentários. Sem conta: baixar da pasta e postar pelo celular |
| Conexões e ajustes | Cabos ligando cada conta ao painel (os soltos ainda faltam) e preferências |
| Guia | Passo a passo com busca |

**Formatos:** animação (com seis estilos e as referências da própria pessoa), tela dividida, novelinha, tela dividida com notícia e vídeo com música.

## O Drive é o banco de dados das referências

```
Meu Drive/Painel de Reels/
  Referências/          vídeos sem pasta e _painel.json (origem, o que gostou, nota)
    Gancho/  3D/  ...   uma pasta de verdade para cada pasta do painel
  Vídeos brutos/
  Vídeos prontos/
```

- Criar, renomear, mover e apagar no painel faz o mesmo no Drive. O que muda direto no Drive aparece no painel em até 12 segundos.
- Apagar espera 30 segundos em `_temporario`, para o botão Desfazer. Depois vai para a Lixeira do Drive.
- Pasta com vídeos pergunta: apagar só a pasta ou tudo dentro.
- Drive fechado não apaga nada: o painel avisa e espera ele voltar.
- `servidor.py` só atende este computador e recusa pedidos de outros sites. Fila, capas e a ligação ficam em `~/.painel-reels`, fora do Drive.

**Pastas no Drive:** `Referências`, `Vídeos brutos` e `Vídeos prontos`. Quem não conecta o Instagram aprova o vídeo, baixa de `Vídeos prontos` no celular e posta.

**Sem mensagem automática:** o painel não responde nem manda DM sozinho, para não arriscar bloqueio da conta.

## O que é simulado

Com o painel aberto por `Abrir painel.bat` e o Drive ligado, as referências, as pastas e o download de links são reais. O resto continua simulado:

- Login, conexões (Claude, Instagram, ElevenLabs, Voice Studio, Vibi.pro) e teste de chave. Nada sai do navegador, e a chave digitada nunca é guardada.
- A edição: cada formato mostra um exemplo já pronto. A linha do tempo, os cortes, a troca de frase da legenda e a agulha funcionam de verdade em cima desse exemplo, mas a IA não edita um vídeo novo.
- Seu arquivo de vídeo: aparece na prévia, mas não sai do navegador nem é editado. A edição mostrada continua sendo o exemplo.
- Na demonstração, baixar um link: o painel responde com um vídeo de exemplo.
- As listas de Vídeos brutos e Vídeos prontos, postagem, métricas, comentários e a produção em andamento.
- As manchetes, os nomes e os números são inventados.

É real: a prévia da ideia (animação feita em código, com o seu texto e as suas cores), baixar o vídeo de exemplo (mp4), arrastar na agenda, e tudo que você muda fica salvo no navegador.

Os vídeos de exemplo são trechos comprimidos de Reels do dono do projeto.

## Leis de UX e onde estão

| Lei | Onde |
|---|---|
| Jakob | Miniatura vertical, celular com a interface de Reels, linha do tempo como a dos editores de vídeo (`js/edicao.js`, `js/celular.js`) |
| Hick | Um botão laranja por tela; Criar vídeo começa por três caminhos e só mostra os passos do escolhido (`js/telas/criar.js`) |
| Fitts | Botões de 40 a 50 px, barra de baixo no celular, lista inteira do dia aceita o vídeo arrastado (`css/base.css`, `js/arrastar.js`) |
| Miller | Menu em grupos, edição em 4 ou 5 passos (`js/app.js`, `js/projetos.js`) |
| Von Restorff | Laranja só na próxima ação, na palavra-chave e na agulha; vermelho só em corte e erro (`css/base.css`) |
| Zeigarnik | Barra de configuração incompleta no menu e no Início (`js/telas/inicio.js`) |
| Gradiente da meta | Os passos acendem conforme a edição avança (`js/edicao.js`) |
| Doherty | Toda ação responde na hora; as esperas dizem o que está acontecendo ("Ouvindo a fala…") (`js/telas/referencias.js`) |
| Pico e fim | A edição termina com o vídeo pronto tocando e o botão de aprovar (`js/edicao.js`) |
| Tesler | O painel sugere horário, estilo e resposta; a pessoa só confirma ou troca (`js/telas/videos.js`, `js/telas/instagram.js`) |
| Postel | Aceita link com ou sem `https`, `@` com ou sem arroba, busca sem acento (`js/telas/referencias.js`, `js/telas/docs.js`) |
| Proximidade e região comum | Trilhas alinhadas no mesmo tempo, colunas por dia, pastas separadas (`css/edicao.css`, `css/agenda.css`) |
| Similaridade | Selecionado é sempre pílula branca, em qualquer tela (`css/base.css`) |
| Posição serial | Início primeiro e Mais por último na barra do celular; Referências abre o grupo Produzir (`js/app.js`) |
| Estética e usabilidade | Fundo preto, uma família de letra, um acento (`css/base.css`) |
| Parkinson | Estimativa de duração enquanto a fala é escrita (`js/telas/criar.js`) |

Erros podem ser desfeitos: aprovar, mudar de dia, tirar referência e responder comentário mostram "Desfazer".

## Acessibilidade

- Tudo funciona pelo teclado. Arrastar tem alternativa: abra o vídeo e troque dia e hora.
- Contraste mínimo de 4,5:1 nos textos (3:1 nos grandes), medido na tela em 1400 e 390 px.
- Com `prefers-reduced-motion`, ou com Movimento desligado nos ajustes, a edição não anda sozinha: a pessoa passa os passos.
- Estado nunca depende só de cor: há sempre ícone ou texto.

## Arquivos

```
index.html
css/   base (cores, botões, menu) · celular · telas · agenda · edicao
servidor.py   abre o painel, mexe na pasta do Drive e baixa os links
js/    nucleo (estado e utilidades) · acervo (pastas e referências, real ou demonstração) · dados (exemplos) · projetos e ondas (linhas do tempo)
       edicao (o editor) · previa (animação da ideia) · midia (vídeos) · celular · arrastar · efeitos · app (rotas e menu)
js/telas/   uma por tela
midia/      vídeos, capas e tiras de quadros
fontes/     Inter (licença OFL em Inter-OFL.txt)
```

Para ver por um servidor local: `python -m http.server` dentro da pasta.
