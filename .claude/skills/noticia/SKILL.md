---
name: noticia
description: Como montar vídeo de notícia comentada, com a manchete em cima e a pessoa embaixo, ou só narração. Use ao produzir um pedido no formato noticia ou quando o assunto for uma notícia colada.
---

# Notícia

A manchete prova, a pessoa explica o que muda na vida de quem assiste.

**Antes de tudo, confira o fato.** Link: abra e leia. Texto colado: procure a fonte original. Anote veículo e data. Se não achar a fonte, não faça a manchete: `python motor/painel.py falhar <id> "Não achei a fonte dessa notícia. Cole o link dela no pedido."`

`python motor/filme.py novo P noticia`. Com gravação, a pessoa fica embaixo; sem gravação, apague a linha `gravacao:` e a manchete ocupa a tela, com narração.

```js
{ de: 0, desenho: () => P.manchete({ fonte: 'Direito do consumidor', data: 'Artigo 49 do CDC',
    titulo: 'Compra pela internet pode ser desfeita em até 7 dias', linha: 'O prazo conta a partir do dia em que o produto chega.',
    grifo: 'desfeita em até 7 dias', em: 0, grifar: fala('sete') - 0.4 }) },
```

- **A manchete fica parada.** Só o marca-texto anda. Nunca aproxime, gire ou aumente: a pessoa está lendo.
- A manchete é o fato com as suas palavras, com o nome do veículo e a data. Não imite a página nem o logotipo de um jornal, e não ponha entre aspas o que ninguém disse.
- `grifo` é um trecho igual ao do título, de 3 a 6 palavras.
- Depois da manchete (4 a 6 s), saia dela: o que muda, para quem, o que fazer. `P.lista`, `P.papel` com `P.carimbo`, `P.numero`.
- Peças e legenda: skill `animacao-2d`. Emenda e rosto: skill `tela-dividida`.

Estrutura: o fato que mexe com ela (3 s) → o que diz de verdade → o que isso muda → o que fazer agora.

Direito, saúde e dinheiro: informe, não prometa. "Você pode pedir", nunca "você vai ganhar".
