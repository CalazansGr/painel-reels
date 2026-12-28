# A nuvem: postar e responder sozinho

É opcional. Sem ela, o painel organiza os horários e a pessoa posta pelo celular.

A nuvem é um projeto do [Supabase](https://supabase.com) na conta da própria pessoa. Ele guarda a agenda, posta no Instagram, responde comentários e recolhe os números. **O painel só mostra e ajusta**: fechar o painel ou desligar o computador não para nada.

```mermaid
flowchart LR
  P[Painel no navegador] -- login da pessoa --> S[(Supabase da pessoa)]
  S -- posta e responde --> I[Instagram]
  I -- comentários e números --> S
  S -- opcional --> T[TikTok e Telegram]
```

## Como montar

Na conversa do Claude, com a pasta do painel aberta, escreva **conectar a nuvem**. Ele segue o guia [`conectar-nuvem`](../.claude/skills/conectar-nuvem/SKILL.md) e conduz um clique por vez:

1. A pessoa cria a conta e um projeto **novo e vazio** no Supabase.
2. Ela liga o conector do Supabase no Claude.
3. O Claude monta o banco e as funções.
4. Ela cria o e-mail e a senha com que vai entrar no painel.
5. Ela cria o app na Meta e cola a chave **no painel**, nunca na conversa.
6. Ela aprova um vídeo e liga as postagens.

Leva perto de uma hora e dá para parar no meio.

> O banco e as funções ficam em `motor/nuvem/`, que não está neste repositório. O kit foi conferido, mas ainda não rodou do começo ao fim em um projeto novo.

## Limites para saber antes

- No plano grátis do Supabase, cada vídeo pode ter [até 50 MB](https://supabase.com/docs/guides/storage/uploads/file-limits) e o projeto pausa depois de uma semana sem uso. Veja os [valores atuais](https://supabase.com/pricing).
- Post com resposta automática precisa ter o link na legenda com o sinal 🔗. Sem ele, a mensagem não sai.
- As mensagens têm ritmo limitado de propósito, para proteger a conta de bloqueio.
- A Meta pode pedir verificação ou recusar uma permissão. Isso não depende do painel.

## Segurança

- A nuvem nasce **pausada**. Quem liga é a pessoa.
- O navegador usa só a chave publicável do Supabase e o login da pessoa. As regras do banco liberam os dados apenas para quem está na lista de administradores.
- As chaves da Meta, do TikTok e do Telegram ficam no banco. O painel grava, mas não consegue ler de volta.
- `python motor/painel.py nuvem` recusa a chave secreta do Supabase.
- O endereço e a chave publicável ficam em `~/.painel-reels/nuvem.json`, fora do repositório e do Drive.
- Com a nuvem ligada, o envio local de mensagens (`instagram.py`) para, para ninguém receber duas vezes.
