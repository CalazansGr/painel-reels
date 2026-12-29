---
name: tela-dividida
description: Como montar vídeo de tela dividida, com a pessoa falando embaixo e a explicação em cima. Use ao produzir um pedido no formato dividida.
---

# Tela dividida

Embaixo, a pessoa. Em cima, o que ela está explicando. Precisa de gravação.

**Sem gravação no pedido** (acontece quando ela escolheu só a referência e você descobriu que é tela dividida): escreva o texto para ela gravar e mande com `painel.py roteiro`, como em "Só o texto" na skill `produzir`. O pedido volta sozinho com a gravação. Só faça em 2D se ela tiver pedido.

`python motor/fala.py gravacao P "<gravacao>"` e depois `python motor/filme.py novo P dividida`. As peças são as da skill `animacao-2d` (leia-a): elas se encaixam sozinhas no painel de cima.

```js
FILME({
  tema: 'escuro', fundo: 'luz',
  gravacao: { topo: 900, corte: 'fumaca', fy: 0.15 },
  legenda: 'limpa', destaque: ['laje', 'ferro'],
  cenas: [
    { de: 0, desenho: (s) => laje({ escora: true, cai: fala('tira') }) },
    { de: 'Por isso', troca: 'empurra', desenho: () => P.lista({ itens: [...] }) },
  ],
});
```

## A emenda é o que a pessoa nota

`corte`: `fumaca` (névoa que se mexe), `reto`, `redondo`, `diagonal`, `rasgado`. Use a da referência (`analise.divisao.emenda`). `topo` é a altura da divisão em pixels: 1920 vezes `divisao.altura`. **No YouTube** a divisão fica de pé: a animação à esquerda, a pessoa à direita, e `topo` é a largura da animação (o comum é 1160).

- `fy` (0 a 1): que parte da gravação aparece. Rosto cortado em cima, diminua; muito fundo acima da cabeça, aumente. `fx` move para os lados, `zoom` aproxima.
- **A legenda fica na emenda, nunca no rosto.** Se o rosto ocupa quase todo o quadro, use `corte: 'reto'` e `topo: 860` a 900: a legenda vai para o painel de cima.
- Com fumaça, o tema escuro ou um vídeo em tela cheia em cima fica melhor que o claro.

## O painel de cima

- Mostre a coisa funcionando, sincronizada com a fala: a escora sai quando ela diz "tira". Faça um desenho que continua de uma cena para a outra; corte seco em cima costuma ser o melhor.
- Vídeo real em cima: só arquivo da pessoa ou de banco livre (o Pexels libera uso comercial). `P.video({arquivo:'ceu.mp4', sangra:true})`, com o nome em `USAR_VIDEOS`. Nunca um pedaço da referência.
- `cheia: true` numa cena mostra só a pessoa, na tela toda. Bom para a primeira frase ou o fecho; no máximo uma ou duas vezes.
- O enquadramento da pessoa já muda um pouco em cada corte da fala. Não some zoom.

## Exemplo de adaptação

Referência: homem explica por que o avião não cai sem motor, avião em cima, emenda esfumaçada. Pedido: obra.

1. Pergunta absurda → "Por que a laje não cai quando você tira a escora?"
2. Resposta em uma frase → "Porque quem segura a laje é o ferro lá dentro."
3. Sem isso → "Sem ferro, o concreto trinca no meio."
4. Fecho → "Por isso a escora só sai no prazo do engenheiro."

Em cima, a laje em corte: escoras caem, o ferro acende, a trinca abre. Mesma emenda, mesma legenda, mesmo ritmo. Nada do vídeo do avião.
