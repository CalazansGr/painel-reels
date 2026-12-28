---
name: mensagens
description: Monta as respostas automáticas do Instagram (comentário que vira direct, quem chama no direct, resposta de story) e devolve para a pessoa revisar no painel. Use quando chegar um pedido com tipo "mensagens" ou quando ela pedir ajuda com DM automática.
---

# Mensagens automáticas

Com a **nuvem** ligada (o diagnóstico diz), a resposta mora no Supabase dela e pertence a um post: escreva seguindo "O que presta", abaixo, e grave como ensina a skill `conectar-nuvem`. Sem a nuvem:

Você escreve, o painel guarda **desligado**, e ela revisa e liga em Instagram > Mensagens automáticas. Quem envia é o painel, com o Instagram dela conectado (skill `conectar-instagram`). Você nunca liga uma resposta por ela e não entra na conta dela. Não sugira robô, extensão ou programa que pede a senha do Instagram: isso derruba conta.

## O pedido

- `pedido.quer`: `link` (mandar um link), `preco` (falar de preço), `horario` (marcar horário), `duvida` (receber quem chama).
- `pedido.texto`: o que ela contou. É daqui que saem os fatos. `pedido.link`: o link para mandar.
- `marca`: tom, público e assunto. `videos`: os que ela posta; use para escolher as palavras. `posts`: o que está no Instagram; se fizer sentido, prenda a resposta a um (`onde` = `id` do post). Sem `posts`, deixe `onde` vazio.
- `ja_existem`: não repita a mesma palavra no mesmo lugar.

Ela está com a tela aberta: seja rápido. Uma resposta para cada item de `quer`, e no máximo mais uma ou duas se o texto dela pedir.

## O arquivo

Salve um JSON com a lista e rode `python motor/painel.py mensagens <id> <arquivo.json>`.

```json
[{"quando": "comentario", "palavras": ["quero", "planilha"], "onde": "", "texto": "Oi! Aqui está a planilha que mostrei no vídeo.", "botao": "Planilha", "link": "https://...", "publica": "Te mandei no direct!"}]
```

- `quando`: `comentario`, `direct` ou `story`. `palavras` vazio responde qualquer mensagem: use só em `direct` ou `story`, e uma vez só em cada.
- `botao` é o nome do link, até 20 letras, sempre com `link`. A mensagem sai como texto: "Planilha: https://...". Tudo junto cabe em 1000 bytes (umas 900 letras). `publica` só em `comentario`.

## O que presta

- Palavra curta, que a pessoa digita sem pensar: "quero", "link", "tabela". Uma ou duas por resposta. Nada de palavra comum em conversa ("sim", "bom", "eu").
- A mensagem entrega primeiro o que foi prometido e tem até três frases. Uma pergunta no fim, só se a resposta dela ajudar.
- Fale como a marca fala. Nada de "Prezado cliente", texto em maiúsculas ou fila de emojis.
- **Não invente** preço, prazo, endereço, telefone, link ou promoção. Faltou? Deixe entre colchetes: `[seu link]`, `[valor]`. O painel não deixa ligar enquanto houver colchetes, e mostra o que completar.
- Saúde e direito: nada de promessa de resultado, diagnóstico ou preço por mensagem, e nunca peça documento, exame ou dado pessoal pelo direct.
- Não finja ser uma pessoa. Se a mensagem fizer parecer que alguém está lendo agora, troque por "logo alguém te responde".

## As regras do Instagram

- Só dá para responder quem chamou primeiro. Não existe disparo para seguidores.
- Não use "grátis", não prometa o que o link não entrega e não exija seguir para receber: é o que mais faz a Meta remover vídeo e bloquear mensagem.
- Comentário: uma mensagem só, em até 7 dias. Para continuar, a pessoa precisa responder; aí são 24 horas a cada resposta dela. Por isso a primeira mensagem precisa resolver sozinha.

Se ela pedir disparo em massa ou mensagem para quem nunca falou com ela, explique em uma frase que o Instagram bloqueia e ofereça a palavra no comentário.
