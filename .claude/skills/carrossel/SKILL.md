---
name: carrossel
description: Cria um carrossel do Instagram (de 2 a 10 slides, parados ou com movimento) no jeito da referência e com o assunto da pessoa. Use quando o pedido trouxer fazer carrossel, ou quando ela pedir slides, post de arrastar ou carrossel.
---

# Carrossel

Um carrossel é uma história contada com o dedo: cada slide dá um motivo para passar para o próximo. Trabalhe em `pasta_de_trabalho` (`P`).

| pct | Etapa | O que fazer |
|---|---|---|
| 10 | Olhando a referência | leia a `analise`; sem ela, skill `analisar-referencia`. **Olhe os slides de novo** com `python motor/painel.py olhar "<referencia.arquivo>"`: o visual sai do que você vê, não do que está escrito |
| 30 | Escrevendo os slides | o texto inteiro em `P/roteiro.txt`, um slide por linha, antes de desenhar |
| 50 | Desenhando | `python motor/carrossel.py novo P` e escreva `P/carrossel.html` |
| 70 | Conferindo | `python motor/carrossel.py testar P`, **olhe** `P/teste.jpg`, corrija os AVISOS e o que estiver feio |
| 85 | Gravando | `python motor/carrossel.py gravar P` e **olhe** `P/conferir.jpg`. Com referência, `python motor/painel.py comparar P` e **olhe** `P/lado.jpg`: ela em cima, o nosso embaixo. Corrija as três maiores diferenças e grave de novo |
| | Legenda do post | `P/legenda.txt`: a primeira linha segura, corpo curto, um pedido só. O que o slide prometeu e não coube vai aqui |
| | Entregar | `python motor/painel.py entregar <id> --titulo "..." --formato carrossel` |

## A referência manda no visual

Antes de desenhar, anote dela: quantos slides, o que faz passar da capa, o tipo de letra e o peso, as cores e quando mudam, onde o texto fica, quanto texto tem, o que é desenho e o que é foto, como é o último. **Refaça essa estrutura com o assunto novo.** Dois carrosséis de referências diferentes não podem sair com a mesma cara.

- Nunca copie foto, rosto, logo, @, nome ou frase de quem fez.
- `pedido.copiar` e `pedido.nota` são o que ela mais gostou: têm de aparecer.
- A referência é um **vídeo**? Fica o caminho dele: cada trecho da `estrutura` vira um slide. O visual, se der para trazer.
- Sem referência: escolha uma direção só (letra gigante em fundo chapado, papel com anotação, foto cheia com uma frase, desenho com contorno) e siga até o fim.
- `estilo` (a folha dela) vale mais que a referência em letra, fundo, final e em cada linha de `regras`. O que é só de vídeo (ritmo, sons, palavras por vez), ignore.

## O texto

1. **Capa: a primeira frase é tudo.** Um problema, uma perda ou uma promessa que se enxerga, em até 9 palavras. A prova do gancho é a da skill `produzir`. Nunca "5 dicas de tal coisa" sem dizer o que se perde.
2. **Slide 2: a virada.** Quem passou da capa ainda pode sair. Contrarie o que ela espera ou aumente a aposta. O Instagram também mostra este slide para quem não passou da capa.
3. **Miolo: um ponto por slide**, até 25 palavras. Cada um termina deixando falta do próximo.
4. **Um slide para salvar:** a lista, a ordem, a conta. É o que faz alguém guardar o post.
5. **Final: volta à capa e pede uma coisa só**, a de `estilo.fim`. Pergunta boa se responde com um número ou uma palavra. `nenhum` é terminar sem pedir.

De 6 a 9 slides, ou o tamanho da referência (o máximo é 10). Fala do dia a dia. **Número, prazo, preço e depoimento só com fonte**; sem fonte, escreva sem.

## O desenho

`carrossel.html` é HTML e CSS comuns: um `<section class="s">` de 1080x1350 por slide. `motor/render/carrossel.css` traz o básico: leia, tem 40 linhas.

- Cores da marca: `var(--cor)`, `var(--cor2)`; `var(--sobre-cor)` é a cor de texto que se lê em cima. `<span data-arroba></span>` vira o @ dela.
- Letras: `Inter` (500 e 800), `Montserrat` 800, `Playfair` 900. **Uma ou duas por carrossel.** Título de 100 a 220 px, texto de 40 px para cima, nada abaixo de 30.
- Ícone: `<i data-icone="hammer" style="font-size:300px"></i>`, nomes do Lucide em inglês. Ícone sozinho no meio é preguiça: prefira **desenhar a ideia** em SVG (o muro pela metade, a régua, a conta que cresce).
- Imagem: só arquivo que está em `P`. Foto dela sai das gravações: `ffmpeg -ss 3 -i "<gravação>" -frames:v 1 P/foto.jpg`. `class="cheia"` ocupa o slide inteiro.
- **Mude o desenho de slide para slide**: posição do texto, cor do fundo, tamanho. A mesma letra e as mesmas cores seguram a unidade.
- Algo que continua no slide seguinte (uma linha, um muro, uma seta cortada na borda) faz passar.

**Tem cara de feito por IA, e afasta:** cartão branco arredondado com sombra, etiqueta em pílula, degradê roxo, tela de aplicativo imitada, emoji como ilustração, todo slide com título, texto e ícone no mesmo lugar.

## Movimento

Parado é o normal. **No máximo 2 slides com movimento**, e só quando ele explica: número subindo, linha se desenhando, antes virando depois. Slide de texto fica parado.

- `<section class="s" data-dura="5">` (3 a 8 segundos) e animação em CSS com `forwards`. Sai em MP4, sem som.
- Número: `<b data-conta="38564" data-em="0.3" data-dura="3.5" data-antes="R$ "></b>`: sobe rápido e freia. Deixe o valor final parado por 1 segundo e meio.
- Na capa, o título já aparece inteiro no primeiro instante.

## Conferir

Os AVISOS medem borda, tamanho de letra, texto por cima de texto e excesso de palavras. O resto é com você, olhando a folha inteira:

- Só com a capa, eu passaria? Dá para entender em um segundo, pequena, no meio de outros posts?
- Tapando o texto, os desenhos ainda dizem algo?
- Algum slide parece modelo pronto? Dois seguidos são iguais?
- Lembra a referência no que ela gostou, sem ser cópia?
- Alguma palavra sozinha na última linha, texto cortado, buraco vazio sem querer?

## Mudança (`mudar`)

`P/carrossel.html` continua lá: mude só o que ela pediu e rode `gravar`. Um slide só: `gravar P --so 3`.

- "Outra capa": três frases novas, escolha uma, e outro desenho.
- "Menos texto": corte pela metade, não diminua a letra.
- "Outro visual": outra direção, com o mesmo texto.
- "Tudo parado": tire os `data-dura`.
