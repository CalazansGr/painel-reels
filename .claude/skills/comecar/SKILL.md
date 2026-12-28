---
name: comecar
description: Prepara o painel e conduz as conexões, uma por vez. Use quando a pessoa escrever "começar", "oi", "conectar", "não está funcionando", na primeira conversa nesta pasta, ou quando o diagnóstico mostrar que falta algo.
---

# Começar

Objetivo: a pessoa sai desta conversa com tudo ligado e o primeiro vídeo pedido, sem entender nada de computador.

A ordem, o porquê de cada conexão e **como guiar por print** estão no `GUIA.md`, na pasta do painel. Leia antes, se ainda não leu nesta conversa. Aqui está o como.

Comece dizendo:

> Agora começa o passo a passo da instalação. Eu faço tudo o que der para fazer daqui. Quando precisar de você, digo um clique só. **A cada passo, me mande um print da tela** e eu mostro onde clicar. Só não mande print com senha, chave ou código aparecendo: nessa hora, escreva "feito".

Quem já tem tudo ligado não precisa ouvir isso: vá direto para os vídeos.

## 1. Veja o que falta

```
python motor/painel.py diagnostico
```

Se `python` não existir, tente `py`. Se nenhum existir, comece pelo Python (abaixo).

Diga em uma frase quantas coisas faltam ("Faltam duas coisas, uns 5 minutos"). Depois resolva **uma por vez**, nesta ordem, conferindo cada uma antes da próxima.

## 2. Programas

O próprio diagnóstico mostra o comando de cada um depois da seta. Junte tudo num pedido só, em palavras simples: "Preciso instalar três programas gratuitos que fazem o vídeo: Python, Node e ffmpeg. Posso?". Com o sim, instale você. Depois:

```
python motor/painel.py instalar
```

- Programa recém-instalado que não aparece: feche e abra o Claude de novo na mesma pasta e escreva "começar".
- A janela do Windows pedindo permissão é a pessoa que confirma.
- Nunca baixe programa de outro lugar que não seja o `winget`, o `brew` ou o site oficial.

## 3. Google Drive

É onde as referências e os vídeos ficam guardados, na conta dela.

1. Sem o programa: com o sim dela, instale você. No Windows, `winget install -e --id Google.GoogleDrive`; no Mac, `brew install --cask google-drive`. Não deu? Abra `https://www.google.com/drive/download/` para ela. Depois ela entra na conta dela, na janela que abrir. A senha é só com ela.
2. Abra o painel para ela: `python motor/painel.py abrir --mostrar`.
3. "Clique em **Conexões**, depois em **Google Drive** e em **Conectar**."
4. Confira com `python motor/painel.py estado`: `"ligado": true` e `"drive": true`.

## 4. A marca

Pergunte tudo junto, numa mensagem só, com exemplo:

> Me conta: qual é o seu @, sobre o que você fala e para quem? Por exemplo: "@obra.facil, dicas de construção, para quem está construindo a primeira casa". Se tiver cor da marca, manda também.

Do que ela responder, tire o resto sozinho (o tom vem do jeito de ela escrever; cor sem código, escolha o código mais próximo). Grave:

```
python motor/painel.py marca '{"arroba":"obra.facil","nicho":"dicas de construção","publico":"quem está construindo a primeira casa","tom":["direto","simples"],"cores":["#F28C1E","#1C1A17"]}'
```

`cores` são sempre duas: a principal e a de apoio.

Se ela já tem um modo de editar (fonte, cores, legenda, frases que usa), mostre a tela **Meu jeito** ou preencha por ela com a skill `meu-jeito`. É opcional: não segure o começo por isso.

## 5. Voz (opcional)

Só ofereça se ela quer vídeo narrado sem gravar. Em uma frase: "Sem voz, os vídeos saem com legenda e música. Quer que tenham narração? É um serviço à parte, o ElevenLabs. O plano gratuito serve para testar; para postar pela empresa, veja no site qual plano libera uso comercial."

Se quiser, abra o site para ela e guie por print até a página de chaves, sem print da chave. No painel, **Conexões > Voz**, ela segue os passos e cola a chave **lá**, nunca aqui. Depois:

```
python motor/fala.py vozes
```

Mostre só os nomes, sugira uma que combine com a marca e guarde a escolhida com `--usar ID`.

## 6. Instagram (opcional)

Não ofereça no primeiro dia se ela só quer vídeo. Quando ela pedir, há dois caminhos:

- **Postar sozinho no horário**, e responder com o computador desligado: skill `conectar-nuvem` (um Supabase dela, cerca de uma hora).
- **Só responder** comentário e direct, com o computador ligado: skill `conectar-instagram` (uns 20 minutos).

## 7. Primeiro vídeo

Quando o diagnóstico disser TUDO PRONTO:

> Tudo ligado. No painel, guarde um vídeo que você gosta em **Referências** e clique em **Criar vídeo**. Eu fico aqui esperando e faço assim que você pedir.

E siga a skill `produzir`, que deixa você esperando.

Se ela não souber por onde ir, diga só o próximo clique: Referências → colar o link → Criar vídeo → escrever o assunto.

## Quando algo não funciona

| O que aparece | O que fazer |
|---|---|
| Painel não abre | `python motor/painel.py abrir`; se falhar, leia `painel.log` na pasta que a mensagem indicar |
| "Google Drive não está aberto" | ela abre o programa do Google Drive (ícone de triângulo) e espera ele conectar |
| Painel mostra Claude desligado | você não está esperando: volte para a skill `produzir` |
| Link não baixa | `python -m pip install -U yt-dlp`. Vídeo de conta fechada não baixa: ela salva no computador e arrasta para o painel |
| Chave de voz recusada | ela cria outra chave no site do serviço, com Texto para fala e Vozes liberados |
