# Painel de Reels

Um painel para quem posta muito e não quer mexer em editor. A pessoa guarda vídeos de que gostou, diz o assunto, e o **Claude dela** faz parecido. Ela aprova e escolhe o horário.

**[Ver a demonstração](https://calazansgr.github.io/painel-reels/)**. Tudo nela é exemplo, e nenhuma conta é necessária.

![Início do painel, com quatro vídeos esperando aprovação](docs/img/inicio.webp)

## O que ele faz

- **Referências:** guarda links do Instagram, TikTok e YouTube em pastas, com o que copiar de cada um.
- **Criar:** cada linha escrita vira um vídeo, em animação 2D, animação 3D, tela dividida ou notícia.
- **Aprovar e agendar:** um vídeo por vez ou todos juntos, de 1 a 60 por dia.
- **Instagram:** com a nuvem da pessoa, posta no horário, responde comentários e mostra os resultados com o computador desligado.

Cada pessoa usa as próprias contas: o Drive guarda os vídeos, o Claude produz e o Supabase, se ela quiser, posta.

## Abrir

1. Abra esta pasta no aplicativo do Claude, na aba Code.
2. Escreva **começar**. Ele confere o computador, liga o Drive e espera os pedidos.

Para abrir só as telas, dê dois cliques em `Abrir painel.bat` (precisa do Python).

> **O motor de vídeo (`motor/`) não está neste repositório.** Sem ele, as telas, o Drive e a fila funcionam, mas nenhum vídeo é produzido e o kit da nuvem não está disponível.

## Documentação

| Guia | Para quem |
|---|---|
| [Como usar](docs/como-usar.md) | Quem vai pedir e aprovar vídeos |
| [A nuvem](docs/nuvem.md) | Quem quer postar e responder sozinho, com o Supabase |
| [Por dentro](docs/por-dentro.md) | Quem vai mexer no código |
| [Decisões de design](docs/design.md) | Por que as telas são assim |
| [CLAUDE.md](CLAUDE.md) | O guia que o Claude lê ao abrir a pasta |

## Em que pé está

| Parte | Situação |
|---|---|
| Referências, pedidos, aprovação e agenda no Drive | Funciona |
| Produção de vídeos | Funciona com o `motor/` |
| Tela da nuvem | Testada com uma nuvem simulada |
| Kit para montar uma nuvem nova | Conferido, ainda não testado em um projeto novo |
| Mensagens automáticas sem a nuvem | Testadas com um Instagram simulado |
| Mac | Ainda não testado |

## Créditos

Os exemplos de obra, clínica e advocacia foram feitos com o motor e gravações do [Pexels](https://www.pexels.com). Os do criador são trechos de Reels do dono do projeto. As falas e os números da demonstração são ilustrativos. A letra é a [Inter](https://rsms.me/inter/), com licença OFL.
