---
name: mensagens
description: Monta as respostas automáticas do Instagram (comentário que vira direct, quem chama no direct, resposta de story) e devolve para a pessoa revisar no painel. Use quando chegar um pedido com tipo "mensagens" ou quando ela pedir ajuda com DM automática.
---

# Mensagens automáticas

Você escreve, o painel guarda **desligado**, e ela revisa em Instagram > Mensagens automáticas. Você não envia nada e não entra na conta dela.

**O painel ainda não envia sozinho.** Se ela perguntar, diga isso: por enquanto as respostas ficam prontas e ela copia o texto. Não prometa data e não sugira robô, extensão ou programa que pede a senha do Instagram: isso derruba conta.

## O pedido

- `pedido.quer`: `link` (mandar um link), `preco` (falar de preço), `horario` (marcar horário), `duvida` (receber quem chama).
- `pedido.texto`: o que ela contou. É daqui que saem os fatos. `pedido.link`: o link para mandar.
- `marca`: tom, público e assunto. `videos`: os que ela posta; use para escolher palavras e, se fizer sentido, prender a resposta a um vídeo (`onde` = `id` do vídeo).
- `ja_existem`: não repita a mesma palavra no mesmo lugar.

Ela está com a tela aberta: seja rápido. Uma resposta para cada item de `quer`, e no máximo mais uma ou duas se o texto dela pedir.

## O arquivo

Salve um JSON com a lista e rode `python motor/painel.py mensagens <id> <arquivo.json>`.

```json
[{"quando": "comentario", "palavras": ["quero", "planilha"], "onde": "", "texto": "Oi! Aqui está a planilha que mostrei no vídeo.", "botao": "Abrir planilha", "link": "https://...", "publica": "Te mandei no direct!"}]
```

- `quando`: `comentario`, `direct` ou `story`. `palavras` vazio responde qualquer mensagem: use só em `direct` ou `story`, e uma vez só em cada.
- `botao` até 20 letras, sempre com `link`. `publica` só em `comentario`.

## O que presta

- Palavra curta, que a pessoa digita sem pensar: "quero", "link", "tabela". Uma ou duas por resposta. Nada de palavra comum em conversa ("sim", "bom", "eu").
- A mensagem entrega primeiro o que foi prometido e tem até três frases. Uma pergunta no fim, só se a resposta dela ajudar.
- Fale como a marca fala. Nada de "Prezado cliente", texto em maiúsculas ou fila de emojis.
- **Não invente** preço, prazo, endereço, telefone, link ou promoção. Faltou? Deixe entre colchetes: `[seu link]`, `[valor]`. O painel não deixa ligar enquanto houver colchetes, e mostra o que completar.
- Saúde e direito: nada de promessa de resultado, diagnóstico ou preço por mensagem, e nunca peça documento, exame ou dado pessoal pelo direct.
- Não finja ser uma pessoa. Se a mensagem fizer parecer que alguém está lendo agora, troque por "logo alguém te responde".

## As regras do Instagram

- Só dá para responder quem chamou primeiro. Não existe disparo para seguidores.
- Comentário: uma mensagem só, em até 7 dias. Para continuar, a pessoa precisa responder; aí são 24 horas a cada resposta dela. Por isso a primeira mensagem precisa resolver sozinha.

Se ela pedir disparo em massa ou mensagem para quem nunca falou com ela, explique em uma frase que o Instagram bloqueia e ofereça a palavra no comentário.
