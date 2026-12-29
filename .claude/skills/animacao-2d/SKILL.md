---
name: animacao-2d
description: Como escrever as cenas de um vídeo de animação 2D no motor, com as peças de desenho que também servem para a tela dividida e a notícia. Use ao produzir um pedido no formato 2d ou ao precisar da lista de peças.
---

# Animação 2D

`python motor/filme.py novo P 2d` cria `P/video.html`. Você escreve as cenas em `FILME({...})`. Tudo depende do tempo da fala: `fala('brita')` é o instante em que "brita" é dita; `fala('terra', 2)`, a segunda vez.

```js
FILME({
  tema: 'claro',          // claro, escuro, marca, planta, papel
  fundo: 'pontos',        // grade, pontos, luz, liso
  legenda: 'cartao',      // limpa, cartao, forte, serifa, amarela, marcador, acesa, editor
  destaque: ['rachar', 'ferro'],     // palavras que ganham a cor da marca na legenda
  pancadas: [['rachar', 0.55]],      // a tela treme; no máximo 2
  cenas: [
    { de: 0, desenho: (s) => { P.pessoa({ x: 800, y: 1190, tam: 640, humor: 'susto', capacete: true, roupa: 'colete', falando: true }); } },
    { de: 'Primeiro', troca: 'zoom', desenho: () => P.camadas({ itens: [
        { nome: 'Terra batida', cor: '#8A5A3B', textura: 'concreto', em: fala('terra', 2) },
        { nome: 'Brita', cor: '#8C8F94', textura: 'brita', em: fala('brita') } ] }) },
    { de: 'Salva', troca: 'sobe', desenho: () => P.fim({ texto: 'Salva antes de construir', em: fala('Salva') }) },
  ],
});
```

- `de`: onde a cena começa (palavras da fala ou segundos). `troca`: empurra, sobe, zoom, some, corte.
- `s.t` = segundos desde o começo da cena; `s.k` = 0 a 1 dentro dela; `s.T` ou `F.T` = tempo do vídeo.
- `P` neste arquivo é o conjunto de peças; a tela tem 1080 x 1920; o que importa fica entre x 70 e 970, y 230 e 1440. Para o YouTube (`destino: youtube`) a tela tem 1920 x 1080 e quase tudo pode ser usado: a linha verde do `testar` mostra o limite. Use `F.W`, `F.H` e o painel atual, não números fixos.

## O modelo de cartões

Referência de fundo escuro, com título enorme, cartão no meio e uma cor por assunto (muito comum em vídeo de ferramenta, aplicativo, lista ou preço)? Comece por `python motor/filme.py novo P cartoes`. As peças já vêm no arquivo, explicadas no começo dele: título que entra na palavra, cartão, ícone com vidro, etiqueta, onda de som, risco, cursor, contador de passos e a legenda `editor`. Apague as cenas de exemplo e escreva as suas.

- **Uma cena por ideia, de 1 a 3 segundos.** Um vídeo de 45 s tem perto de 20. Dentro da cena, algo entra a cada palavra forte.
- A cor muda com o assunto: vermelho no preço, verde no "de graça", amarelo no número.
- Mostre a coisa: formulário riscado para "sem conta", contador subindo para "117 mil", cadeado abrindo para "ninguém te conta".
- Troque as cores do começo do arquivo pelas da referência. Entregue com `--formato 2d`.

## As peças

Todas aceitam `em` (quando entram). Sem `x`/`y`, elas se ajeitam na área livre.

| Para mostrar | Peça |
|---|---|
| Uma frase forte | `P.titulo({texto, sub, risco:true})` |
| Um número que conta | `P.numero({ate, antes, depois, texto})` |
| Uma coisa só | `P.simbolo({icone, texto})` |
| Causa e efeito, soma | `P.blocos({itens:[{icone, texto, cor, em, nega}], liga:'seta'})` |
| Passos | `P.lista({titulo, itens:[{texto, icone, em}]})` |
| Comparar dois | `P.comparar({esq:{texto, icone}, dir:{texto, icone}, emDir})` |
| Quantidades | `P.barras({itens:[{nome, valor, texto}]})`, `P.linha({pontos})`, `P.medidor` |
| O que tem dentro | `P.camadas({itens:[{nome, cor, textura, em}]})` |
| Certo contra errado, justiça | `P.balanca({esq, dir, pende, quando})` |
| Tela de computador ou conversa | `P.janela({busca, resultados, clica})`, `P.celular({nome, mensagens})` |
| Papel, carimbo, seta, balão | `P.papel`, `P.carimbo`, `P.seta({de, para})`, `P.balao({texto, ponta})` |
| Imagem ou vídeo seu | `P.foto`, `P.video({arquivo, sangra:true})` (o arquivo na pasta e o nome em `USAR_VIDEOS`) |
| Gente | `P.pessoa({humor, roupa, cabelo, capacete, falando, esq:'aponta', olha:-1})` |
| Fim | `P.fim({texto})` mostra o @ da marca |

O comentário ao lado de cada peça em `motor/render/pecas.js` traz todas as opções: leia a linha da peça antes de usar uma que ainda não usou (`grep -n "P.camadas" motor/render/pecas.js`). Ícones: nomes do Lucide em inglês (`hammer`, `syringe`, `scale`, `house`); nome errado, o teste avisa e sugere.

## Quando a peça pronta não basta

O melhor vídeo mostra **a coisa em si**: a casa rachando, a pele absorvendo, a laje com o ferro dentro. Desenhe com `F.ctx()` (canvas normal), `F.caixa(x,y,w,h,raio,cor)`, `F.bola`, `F.texto`, `F.icone`, e `F.com(x, y, escala, giro, () => {...})` para mover o conjunto. Faça uma função por objeto (`casa(x, y, k, racha)`) e use em mais de uma cena.

Movimento: `F.mola(instante)` passa um pouco e volta (entradas); `F.freia(q)` e `F.suave(q)` para o resto; `F.seg(a, b)` dá 0 a 1 entre dois instantes; `F.rnd(i)` é o sorteio que não muda. Nunca use `Math.random()` nem relógio: cada quadro é desenhado sozinho.

## O que separa bom de amador

- Um cenário que continua entre as cenas (a mesma casa, o mesmo personagem) vale mais que cinco cartões soltos.
- Entrada no instante da palavra, não antes. O que ainda vai chegar aparece como lugar marcado.
- 5 a 8 cenas em 25 s. Poucos elementos, grandes. Se tem mais de 7 palavras fora da legenda, corte.
- Cores: a da marca só no que importa agora.
- Estilo da referência: fundo, legenda, tipo de letra e troca parecidos com os dela.
