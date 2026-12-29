---
name: animacao-3d
description: Como escrever as cenas de um vídeo de animação 3D no motor, com personagens, cenário e câmera. Use ao produzir um pedido no formato 3d.
---

# Animação 3D

`python motor/filme.py novo P 3d`. A folha é a mesma da skill `animacao-2d` (leia-a antes: cenas, `fala()`, legenda, sons); muda o que se desenha dentro da cena. Para 3D, use `fundo: 'liso'` e `camera: false` nas cenas.

```js
const m = MUNDO({ tema: 'ceu' });          // estudio (claro, neutro), noite, ceu
const joao = m.por(m.gente({ capacete: true, colete: true, roupa: '#2D5E8C' }), [-1.1, 0, 0], 0.5);   // objeto, [x, y, z], giro, tamanho
const rita = m.por(m.gente({ capacete: '#ffffff', roupa: '#F28C1E', pele: '#8d5a3c' }), [1.1, 0, 0], -0.5);
const predio = m.por(m.predio(5), [0, 0, -5], 0.5);

{ de: 'Calma', troca: 'corte', camera: false, desenho: (s) => {
    m.so(joao, rita, predio);                                         // só estes aparecem nesta cena
    joao.viver({ humor: 'duvida', olha: 1 });
    rita.viver({ humor: 'feliz', falando: true, dir: 'aponta', olha: -0.6 });
    m.camera(s, { de: 8.6, ate: 7.4, em: [0, 1.9, 0], lado: [-14, -4], alt: 6 });
    m.pintar();                                                       // sempre por último; 2D por cima vem depois
} }
```

| Peça | Para quê |
|---|---|
| `m.gente({pele, roupa, cabelo, capacete, colete, jaleco, oculos})` | `.viver({humor, falando, esq, dir, olha, pulo})`. Humor: feliz, serio, triste, bravo, susto, duvida. Braços: solto, aponta, acena, abre, cintura, cabeca, cima, segura |
| `m.casa()`, `m.arvore()` | cenário |
| `m.predio(n)` | `.subir(0 a n)` constrói andar por andar |
| `m.camadas([{cor}])` | `.cair([instantes])` |
| `m.placa('TEXTO', {cor, larg, alt})` | placa com letra |
| `m.objeto('nome')` | objetos prontos (os nomes estão em `motor/render/3d/objetos.js`) |

Falta um objeto? Monte com formas simples: `const { mat, caixa, bola, cilindro, em } = PALCO, g = new m.T3.Group(); g.add(em(caixa(1, 1, 1, 0.1, mat('#F28C1E')), 0, 0.5, 0)); const cx = m.por(g, [0, 0, 0]);`. Mova com `cx.raiz.position`, `.rotation`, `.scale`. Escala zero não existe: use no mínimo 0.001.

Medidas: a pessoa tem 3 de altura, o rosto fica em y 2,4. Câmera: `colado` (3,1, um rosto), `medio` (5,6), `inteiro` (9), `aberto` (14), ou um número. Duas pessoas lado a lado pedem 8 ou mais. Com a tela em pé, ponha as coisas perto do centro e empilhe para cima, não para os lados. Deitada (YouTube), faça o contrário: espalhe para os lados, com a pessoa fora do centro e o cenário no resto.

## O que funciona em 3D

- **Uma conversa.** Dois personagens, um com o problema e outro que sabe. No `roteiro.txt`, a fala do segundo começa com `outra:` (segunda voz).
- Só quem fala tem `falando: true`: confira pela fala de cada cena.
- Corte seco entre câmeras; dentro da cena a câmera anda devagar. `treme: fala('cai')` no impacto.
- Troque o plano a cada frase: rosto, dois juntos, cenário.
- Texto por cima só em 2D (`P.numero`, `P.carimbo`), depois de `m.pintar()`.
- Demora mais para gravar e para escrever que o 2D. Se o assunto é uma lista ou um número, o 2D explica melhor; diga isso em `--obs` se ela pediu 3D e você achou que perde.
