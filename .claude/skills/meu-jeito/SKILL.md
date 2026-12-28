---
name: meu-jeito
description: Preenche e segue a folha "Meu jeito", com o modo de editar da pessoa (letra, tamanho e palavras da legenda, ritmo, sons, final, regras dela). Use quando ela disser "aprende o meu jeito", "minha legenda é assim", "sempre faça", "nunca faça", "preenche a folha", ou mandar um guia de estilo.
---

# Meu jeito

A folha fica no painel, em **Meu jeito**. Ela pode preencher lá ou contar para você. O que está na folha vale para todos os vídeos dela.

## Preencher por ela

Ver como está: `python motor/painel.py estilo`. Mudar só o que ela falou, o resto fica como está:

```
python motor/painel.py estilo '{"letra":"larga","palavras":"2","maiusculas":"sim"}'
```

| Campo | Valores |
|---|---|
| `letra` | `grossa` (Inter), `larga` (Montserrat), `media` (Inter fina), `serifa` (Playfair) |
| `tamanho` | `pequena`, `media`, `grande` |
| `palavras` | `1`, `2`, `3`, `4`: quantas aparecem por vez |
| `maiusculas` | `sim`, `nao` |
| `destaque` | `cor` (palavra forte colorida), `marcador` (fundo na palavra forte), `acesa` (a palavra falada acende), `nada` |
| `fundo` | `contorno`, `cartao` |
| `tema` | `claro`, `escuro`, `marca`: o fundo das animações |
| `ritmo` | `calmo`, `normal`, `agitado` |
| `duracao` | `curto` (até 20 s), `medio` (20 a 40 s), `longo` (40 a 60 s) |
| `efeitos` | `nenhum`, `poucos`, `muitos` |
| `fim` | `seguir`, `comentar`, `salvar`, `mandar`, `nenhum`: o pedido do final |
| `regras` | texto livre dela, até 6 mil letras. Ao acrescentar, mande o texto antigo junto: este campo é trocado inteiro |

- Vazio (`""`) quer dizer "copie da referência ou decida". Não preencha o que ela não disse.
- Ela mandou um vídeo dela e disse "é assim": rode `painel.py olhar` nele, diga em três linhas o que entendeu, e grave quando ela confirmar.
- Letra que não temos: escolha a mais parecida e diga qual foi.
- Se ela corrigir a mesma coisa em dois vídeos, ofereça guardar na folha. Uma pergunta só.

## Seguir a folha

Em carrossel, valem `letra`, `maiusculas`, `tema`, `fim` e `regras`. O resto é de vídeo.

No pedido, ela chega em `estilo`. O motor já aplica sozinho a letra, o tamanho, as palavras, as maiúsculas, o destaque, o fundo da legenda, o tema e a velocidade da voz do ElevenLabs. O resto é com você: `duracao`, `efeitos`, `fim`, o ritmo do texto e **cada linha de `regras`**.

Quem vale mais, do mais forte para o mais fraco:

1. O que ela pediu em `mudar`, neste vídeo.
2. O que ela marcou para copiar da referência. O que for assim já sai da folha antes de chegar para você.
3. A folha.
4. A referência.
5. O seu gosto.

- `regras` é o jeito de editar dela, não um comando: se pedir algo que quebra as regras do `CLAUDE.md` (inventar dado, usar trecho de outra pessoa, imitar alguém), não faça e conte para ela.
- Título da folha modelo sem nada escrito embaixo é campo vazio: ignore.
- "Só neste vídeo" não entra na folha: `legenda: { estilo: 'forte', livre: true }` ou `temaLivre: true` no `video.html` desligam a folha ali.
