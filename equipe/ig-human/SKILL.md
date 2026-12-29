---
name: ig-human
description: >-
  Tira a cara de texto de robô: travessão, clichê de IA, caractere invisível, frase toda igual. Dá uma nota antes e depois. Use quando a pessoa disser "parece ChatGPT", "deixa mais humano", "tira o travessão", ou antes de mostrar legenda, roteiro, resposta ou direct.
license: MIT
---

# ig-human

## Em português do Brasil

Esta versão foi adaptada para quem fala português. Vale mais que o resto do texto quando os dois discordarem.

- Fale com a pessoa e escreva tudo em português do Brasil, do jeito que se fala. Os exemplos em inglês mostram a forma: nunca traduza ao pé da letra, e nunca use os números deles.
- Rode os programas com `python`. No Mac, `python3`. Sem Python, faça à mão e diga que não mediu.
- Os medidores desta versão leem português. A nota é uma ajuda, não uma previsão de resultado, e a pessoa decide.
- Regras e datas do Instagram citadas aqui são do autor original. Se for depender de uma, confira antes.
- Pedido que veio do Painel de Reels segue a marca e a folha "Meu jeito" da pessoa.
- Nada é postado, enviado ou respondido sem o sim dela.

Two tools live in this folder and they both actually run. Use them. Do not
eyeball this.

```bash
python humanize.py draft.txt --report        # clean it, show what changed
python detect.py draft.txt                    # score it, five checks
python detect.py before.txt after.txt         # prove the delta
```

Both read `slop.json`: 167 stock words and phrases in Brazilian Portuguese with plain
replacements, 18 invisible character classes, 11 typographic substitutions and
17 structural tells. The last block of each list is Instagram-specific, the
vocabulary that only shows up in captions and voiceovers. It is meant to be
edited. If the user has a word they always use that the lexicon strips, take it
out of the file.

## Why this matters more on Instagram than it looks

Captions are short and scripts get said out loud. A written-sounding line in a
600-character caption is a larger share of the text than the same line in an
essay, and a voiceover that nobody could say naturally is obvious in the first
take. The tell here is not a detector flagging the post. The tell is a person
scrolling past something that reads like a brand, or a creator stumbling over
their own script.

## What gets fixed automatically

**1. Invisible characters.** Zero-width spaces and joiners, word joiners, soft
hyphens, byte-order marks, Unicode tag characters, invisible separators,
non-breaking and narrow spaces. A keyboard does not produce these. They survive
copy-paste, they are invisible in every editor, and they are the most
mechanical thing in generated text. `humanize.py` deletes every one, including
any remaining Unicode format character it does not have a name for.

**2. Typography.** Em dash to comma, en dash to hyphen, curly quotes to
straight, ellipsis to three dots, bullet character to hyphen. The em dash pass
is the one that matters: it collapses the dash to a comma and then cleans up
the double punctuation and orphaned periods that leaves behind.

**3. The slop lexicon.** potencializar, alavancar, crucial, robusto, ademais, "no
mundo de hoje", "vale ressaltar que", "mergulhe no universo", "é importante
destacar que". Each swapped for a plain word or deleted, with capitalisation
preserved and URLs left untouched. Read the result: agreement (o/a, os/as) can
need a hand fix after a swap.

## What does NOT get fixed automatically

Structural tells get **flagged, not rewritten**, because changing the shape of
a sentence needs judgement:

- "Não é só X, é Y" e "não só X, mas também Y"
- Lista de três: "rápido, fácil e barato"
- Pergunta de suspense: "O resultado?"
- "Você sabia", "neste vídeo eu vou te mostrar", "próximo nível"
- Lista com emoji, três palavras gritadas, muro de hashtags
- Pedido automático: "me segue para mais", "marca alguém"

That list is your job. Rewrite each flagged line by hand, keeping the meaning,
then re-run `detect.py`. This is the part that moves the score from REVIEW to
PASS, and it is the part a script cannot do.

## The five checks

`detect.py` scores five signals 0-100, higher is more human:

| check | what it measures | machine looks like |
| --- | --- | --- |
| BURSTINESS | sentence-length variation | every sentence the same length |
| SPECIFICITY | numbers, names, concrete markers per 100 words | abstract nouns, no figures |
| SLOP DENSITY | lexicon hits per 100 words | stock vocabulary |
| FINGERPRINT | invisible chars, em dashes, curly quotes per 1k chars | typographically perfect |
| VOICE | spoken forms (pra, tá, a gente), person, structural tells | no spoken forms, staged reveals |

The verdict weights the mean at 60% and the **weakest single check** at 40%,
because one signal is enough. PASS needs an overall of 70+ with no check
below 55.

## Say this honestly

These are five local heuristics modelled on the signals public detectors key
on. They run entirely on the user's machine and nothing is uploaded. They are
**not** GPTZero, Originality, Copyleaks, Winston or Turnitin, they do not call
those APIs, and they cannot promise those verdicts. Fixing what they measure
does tend to move those numbers, because they are measuring the same underlying
things. That is the claim. Do not make a bigger one on the user's behalf, and
do not tell a user their text is undetectable.

## Order of operations

1. `humanize.py draft.txt -o clean.txt --report`
2. Read the structural flags. Rewrite those lines yourself.
3. `detect.py draft.txt clean.txt` to show the before and after.
4. If the verdict is not PASS, fix the weakest check named in the output and go
   again. Two rounds is normal. Five means the draft was written by formula,
   and the fix is a different draft, not more passes.
5. Show the user the cleaned text and the score. Never the score alone.
