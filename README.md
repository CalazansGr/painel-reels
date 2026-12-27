# Painel de Reels (protótipo)

Protótipo navegável de um painel de produção de Reels. HTML, CSS e JavaScript puros, sem instalação.

**Para abrir:** baixe a pasta e dê dois cliques em `index.html`. Clique em "Entrar com Google" (é simulado).

**Para ver cada situação:** use o botão **Demonstração** (no menu lateral; no celular, no topo). Ele troca os dados de exemplo entre comprador novo, no meio da configuração, tudo funcionando e com problemas.

## Telas

| Tela | O que dá para fazer |
|---|---|
| Entrar | Login com Google simulado |
| Início | Ver o que falta configurar, o que espera aprovação, o dia de hoje e o perfil da marca |
| Baixar referência | Colar um link, acompanhar o download dentro do celular e refazer |
| Criar vídeo | Do zero ou a partir de uma referência, com prévia ao vivo e 6 estilos |
| Meus vídeos | Agenda em colunas por dia: arraste o vídeo para outro dia e escolha a hora. Também tem o quadro por etapa, aprovar e pedir ajuste |
| Instagram | Com conta: resultados, conversas e respostas automáticas. Sem conta: aprovados para baixar |
| Conexões e ajustes | Ligar cada serviço, testar chaves, escolher a pasta do Drive, preferências |
| Guia | Passo a passo com itens para riscar, busca e pedido pronto para o Claude Code |

## O que é simulado

- Login, download, produção, postagem, DMs, métricas e testes de conexão. Nada sai do navegador.
- Os vídeos são desenhos animados feitos em canvas por `js/cenas.js`. A prévia reage à fala, ao estilo e a algumas palavras (pão, café, gato, foguete, planta, noite, azul...).
- O botão Baixar entrega só a capa em PNG.
- Chaves digitadas não são guardadas. Use as chaves de exemplo da própria tela.
- O texto do Guia é um rascunho: os menus de cada serviço precisam ser conferidos antes da venda.

O estado fica no `localStorage` do navegador. Trocar de situação em Demonstração restaura os dados.

## Leis de UX e onde estão

| Lei | Onde foi usada |
|---|---|
| **Fitts** | Ação principal com 56 px de altura, alvos de toque com 44 px, navegação do celular ao alcance do polegar. O botão magnético vai ao encontro do cursor |
| **Hick** | Um próximo passo em destaque no Início. Janela de vídeo só com as ações da etapa atual. Problemas mostram primeiro o mais urgente |
| **Miller** | Menu com 7 itens em 4 grupos, 5 passos de configuração, 5 etapas no quadro, 6 estilos |
| **Jakob** | Menu lateral, agenda em colunas por dia, arrastar e soltar, conversa em balões. Na prévia, um toque pausa e dois curtem |
| **Gestalt** | Proximidade nos grupos do menu e formulários. Região comum nos cartões. Continuidade nos cabos que ligam cada serviço ao painel. Semelhança nos selos de estado |
| **Von Restorff** | O branco cheio fica reservado para a próxima ação e para onde você está |
| **Zeigarnik** | Fita de progresso da configuração, visível no menu até completar. Contador de passos no Guia |
| **Limiar de Doherty** | Prévia atualiza a cada tecla. O vídeo arrastado já mostra o dia e a hora de destino. Todo botão com espera muda na hora, e o andamento aparece na "ilha" do celular |

Também: desfazer em vez de confirmar (excluir, agendar, desconectar) e erro sempre com causa e conserto no mesmo lugar.

## Acessibilidade e movimento

- Teclado em tudo: arrastar tem equivalente na janela do vídeo (dia e horário). No toque, segure um instante para arrastar, e o gráfico responde às setas e tem tabela.
- Estados com ícone e texto, nunca só cor. Céu de dia e de noite, com contraste medido nos dois.
- Respeita `prefers-reduced-motion`, e há um botão para desligar o movimento em Ajustes.

## Arquivos

```
index.html
css/base.css      cores, tipografia, botões, menu, avisos, janelas
css/celular.css   mockup do celular
css/telas.css     cada tela
css/ceu.css       céu, vidro, animação de entrada e agenda
js/nucleo.js      estado, ícones, avisos, janelas
js/dados.js       dados fictícios, cenários e regras
js/cenas.js       personagens, estilos e reprodutor
js/celular.js     componente do celular
js/efeitos.js     estrelas, entrada das telas, reação ao mouse, confete, dia e noite
js/arrastar.js    arrastar e soltar com mouse e toque
js/telas/         um arquivo por tela
js/app.js         rotas, menu, demonstração
imagens/          nuvens geradas para este projeto
fontes/           Big Shoulders, Instrument Sans, Pixelify Sans, Nothing You Could Do (licença OFL)
```
