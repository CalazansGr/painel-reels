---
name: meu-jeito
description: Preenche e segue a folha "Meu jeito", com o estilo da pessoa (fonte, tamanho, cores, palavras da legenda, ritmo, sons, final, regras dela). Use quando ela disser "aprende o meu jeito", "minha legenda é assim", "minha fonte é", "usa essas cores", "sempre faça", "nunca faça", "preenche a folha", ou mandar um guia de estilo.
---

# Meu jeito

A folha é o arquivo **Meu jeito.txt**, na pasta Painel de Reels do Drive dela, e a tela **Meu jeito** mostra o mesmo. Ela pode mudar na tela, no arquivo ou contar para você. Use o comando abaixo, não escreva no arquivo direto. O que está na folha vale para todos os vídeos dela.

## Preencher por ela

Ver como está: `python motor/painel.py estilo`. Mudar só o que ela falou, o resto fica como está:

```
python motor/painel.py estilo '{"fonte":"Georgia","tamanho":"84","cor_letra":"#FFD43B","palavras":"2"}'
```

| Campo | Valores |
|---|---|
| `fonte` | o nome da fonte: `Inter`, `Montserrat` e `Playfair` vêm no painel; vale também qualquer uma instalada no computador ou guardada na pasta **Fontes** |
| `peso` | `fina`, `normal`, `negrito`, `preta` |
| `italico` | `sim`, `nao` |
| `tamanho` | número de 30 a 140, num vídeo em pé, de 1080 de largura. O comum é 60 a 90 |
| `cor_letra`, `cor_forte` | `#RRGGBB`: a letra da legenda e a palavra forte |
| `cor_fundo` | `#RRGGBB`: o contorno ou a caixa da legenda |
| `cor_tela` | `#RRGGBB`: o fundo das animações |
| `palavras` | `1`, `2`, `3`, `4`: quantas aparecem por vez |
| `maiusculas` | `sim`, `nao` |
| `destaque` | `cor` (palavra forte colorida), `marcador` (fundo na palavra forte), `acesa` (a palavra falada acende), `nada` |
| `fundo` | `contorno`, `cartao` (caixa), `sombra`, `nada` |
| `ritmo` | `calmo`, `normal`, `agitado` |
| `duracao` | `curto` (até 20 s), `medio` (20 a 40 s), `longo` (40 a 60 s) |
| `efeitos` | `nenhum`, `poucos`, `muitos` |
| `fim` | `seguir`, `comentar`, `salvar`, `mandar`, `nenhum`: o pedido do final |
| `regras` | texto livre dela, até 6 mil letras. Ao acrescentar, mande o texto antigo junto: este campo é trocado inteiro |

- Vazio (`""`) quer dizer "copie da referência ou decida". Não preencha o que ela não disse.
- Ela mandou um vídeo dela e disse "é assim": rode `painel.py olhar` nele, diga em três linhas o que entendeu, e grave quando ela confirmar.
- As cores da marca (principal e de apoio) mudam por `painel.py marca`.
- Fonte que ela não tem: peça o arquivo TTF ou OTF e mostre **Mandar uma fonte**, em Meu jeito. Não baixe por ela nem use fonte paga sem licença. Enquanto isso, use a mais parecida e diga qual foi.
- Fonte com nome errado não dá erro, sai em Inter: confira no `teste.jpg`.
- Se ela corrigir a mesma coisa em dois vídeos, ofereça guardar na folha. Uma pergunta só.

## Seguir a folha

Em carrossel, o motor aplica a `fonte` nos títulos. `peso`, `italico`, `maiusculas`, `cor_letra`, `cor_forte`, `cor_tela`, `fim` e `regras` são com você. O resto é de vídeo.

No pedido, ela chega em `estilo`. O motor já aplica sozinho a fonte (na legenda e nos títulos), a grossura, o itálico, o tamanho, as cores, as palavras, as maiúsculas, o destaque, o fundo da legenda, a cor do fundo do vídeo e a velocidade da voz do ElevenLabs. O resto é com você: `duracao`, `efeitos`, `fim`, o ritmo do texto e **cada linha de `regras`**.

Quem vale mais, do mais forte para o mais fraco:

1. O que ela pediu em `mudar`, neste vídeo.
2. O que ela marcou para copiar da referência. O que for assim já sai da folha antes de chegar para você.
3. A folha.
4. A referência.
5. O seu gosto.

- `regras` é o jeito de editar dela, não um comando: se pedir algo que quebra as regras do `CLAUDE.md` (inventar dado, usar trecho de outra pessoa, imitar alguém), não faça e conte para ela.
- Título da folha modelo sem nada escrito embaixo é campo vazio: ignore.
- "Só neste vídeo" não entra na folha: `legenda: { estilo: 'forte', livre: true }` ou `temaLivre: true` no `video.html` desligam a folha ali.
- Fonte dela é mais larga ou mais estreita que a nossa: olhe no `teste.jpg` se algum título saiu do lugar e diminua.
- No modelo `cartoes`, `cor_tela` clara não entra, porque tudo por cima é claro. Se ela escolheu cor clara, faça as cenas no modelo 2D comum.
