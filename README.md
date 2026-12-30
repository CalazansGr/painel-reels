# Painel de Reels

Um painel para quem posta muito e não quer mexer em editor. A pessoa guarda vídeos e carrosséis de que gostou, diz o assunto, e o **Claude dela** faz parecido. Ela aprova e escolhe o horário.

**[Ver a demonstração](https://calazansgr.github.io/painel-reels/)**. Tudo nela é exemplo, e nenhuma conta é necessária.

![Início do painel, com quatro vídeos esperando aprovação](docs/img/inicio.webp)

## O que ele faz

- **Referências:** guarda links do Instagram, TikTok e YouTube em pastas, e as imagens dos carrosséis, com o que copiar de cada um. Instagram e TikTok ficam numa aba, YouTube em outra.
- **Análise:** o Claude assiste cada referência e explica o gancho, o caminho e o ritmo.
- **Meu jeito:** o arquivo de estilo da pessoa (fonte, tamanho, cores, legenda), que ela muda na tela ou no bloco de notas e vale para todos os vídeos.
- **Equipe:** 13 skills de Instagram em português (roteiro, legenda, perfil, semana, stories, direct e outras). A pessoa põe todas no Claude dela com um clique, ou baixa cada uma. Adaptadas de [instagram-agent-skill](https://github.com/Jakeschincariol/instagram-agent-skill), de Jake Schincariol, licença MIT (em `equipe/LICENSE`).
- **Criar:** de uma referência (arraste, cole o link ou escolha uma salva, e marque o que copiar) ou do zero, para Instagram e TikTok (em pé) ou YouTube (deitado), a pessoa diz quantos quer e o assunto de cada um. Sai vídeo (animação 2D, animação 3D, tela dividida ou notícia) ou carrossel de 2 a 10 slides.
- **Aprovar e agendar:** um vídeo por vez ou todos juntos, de 1 a 60 por dia.
- **Instagram:** com a nuvem da pessoa, posta no horário, responde comentários e mostra os resultados com o computador desligado.

Cada pessoa usa as próprias contas: o Drive guarda os vídeos, o Claude produz e o Supabase, se ela quiser, posta.

## Abrir

1. Abra esta pasta no aplicativo do Claude, na aba Code.
2. Escreva **começar**, ou cole o [GUIA.md](GUIA.md) (no painel: **Ajuda > Copiar o guia**). O Claude vê o que falta e ensina: Drive, voz, Supabase, Instagram e o primeiro vídeo.

O painel instalado pede o e-mail da compra e a senha (`js/acesso.js`). Só isso é conferido: o trabalho fica nas contas da pessoa. A demonstração é aberta.

Para abrir só as telas, dê dois cliques em `Abrir painel.bat` (precisa do Python).

> **O motor de vídeo é a pasta `motor/`, entregue à parte.** Se ela não veio com o seu painel, as telas, o Drive e a fila funcionam, mas nenhum vídeo é produzido e o kit da nuvem não está disponível.

## Documentação

| Guia | Para quem |
|---|---|
| [Guia do Claude](GUIA.md) | O Claude de quem está começando: ensina, conecta e organiza tudo |
| [Como usar](docs/como-usar.md) | Quem vai pedir e aprovar vídeos |
| [A nuvem](docs/nuvem.md) | Quem quer postar e responder sozinho, com o Supabase |
| [Por dentro](docs/por-dentro.md) | Quem vai mexer no código |
| [Decisões de design](docs/design.md) | Por que as telas são assim |
| [CLAUDE.md](CLAUDE.md) | O guia que o Claude lê ao abrir a pasta |

## Em que pé está

| Parte | Situação |
|---|---|
| Referências, pedidos, aprovação e agenda no Drive | Funciona |
| Produção de vídeos e carrosséis | Funciona com o `motor/` |
| Tela da nuvem | Testada com uma nuvem simulada |
| Kit para montar uma nuvem nova | Banco montado do zero em um simulador. Falta testar em um Supabase novo de verdade |
| Mensagens automáticas sem a nuvem | Testadas com um Instagram simulado |
| Mac | Ainda não testado |

## Créditos

Os exemplos de obra, clínica e advocacia foram feitos com o motor e gravações do [Pexels](https://www.pexels.com). Os do criador são trechos de Reels do dono do projeto. As falas e os números da demonstração são ilustrativos. As letras são [Inter](https://rsms.me/inter/), Montserrat e uma versão reduzida da Playfair Display, todas com licença OFL (em `fontes/`).
