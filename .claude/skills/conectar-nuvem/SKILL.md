---
name: conectar-nuvem
description: Monta a nuvem da pessoa (um Supabase só dela) para os vídeos postarem sozinhos no Instagram e as mensagens saírem com o computador desligado. Use quando ela escrever "conectar a nuvem", "Supabase", "postar sozinho", "quero que poste sem eu mexer", quando a nuvem dela parar, ou quando ela disser que esqueceu a senha do painel.
---

# A nuvem: postar e responder sozinho

Sem a nuvem, o painel organiza os horários e a pessoa posta pelo celular. Com ela, o vídeo aprovado sai sozinho no horário, mesmo com o computador desligado, e o painel vira a tela onde ela acompanha tudo.

**Como funciona, para você entender:**

| Parte | O que faz | Onde fica |
|---|---|---|
| Supabase | Guarda a agenda, as respostas e os números, e tem as rotinas que postam e respondem | Conta da pessoa |
| App da Meta | Dá a chave que deixa essas rotinas falarem com o Instagram dela | Conta da pessoa |
| Painel | Só mostra e muda o que está no Supabase. Não posta nada | Computador dela |
| Você | Monta o banco e as funções, pelo conector do Supabase | Aqui |

Leva perto de uma hora, quase toda nos cliques da Meta. Dá para parar em qualquer passo e continuar outro dia. Diga isso a ela no começo, em duas frases.

**Custo.** Confira em `supabase.com/pricing` antes de falar de valores. No plano grátis, pelo que está publicado: vídeo de até 50 MB, 1 GB de arquivos, 5 GB de tráfego por mês e o projeto **pausa depois de uma semana sem uso**. Serve para começar. Quem posta muito por dia pode passar disso. Você não assina plano nenhum por ela.

## Regras desta conversa

- **Você faz, ela autoriza.** Criar projeto, banco e funções é com você, pelo conector. Abra cada página para ela (`start "" "https://..."` no Windows, `open` no Mac).
- **Um clique por vez, com print.** Ela manda o print, você olha a tela dela e diz o próximo clique. O jeito está no `GUIA.md`, "Como guiar por print". Nome de botão muda: o print vale mais que este texto.
- **Tela com senha, chave ou código não tem print.** Avise antes. Se vier, não use: peça para trocar.
- **Quem cria conta, aceita termos, paga e digita senha é ela.** Você nunca pede nem digita.
- **Chave secreta não passa por aqui.** A da Meta ela cola no painel. A `secret` ou `service_role` do Supabase ninguém usa: se aparecer na conversa, não use e peça para trocar. Só a chave **publicável** (`sb_publishable_...`) é pública.
- **Só projeto novo e vazio.** Antes de rodar o banco, liste as tabelas. Se já houver alguma coisa em `public`, pare e pergunte: pode ser outro sistema dela. Nunca apague nem altere o que já estava lá.
- **Nada sai antes do ok dela.** A nuvem nasce pausada. Quem liga é ela, no painel.
- Se `motor/nuvem/` não existir, este pacote não tem a parte da nuvem. Diga isso e pare.

## 1. Supabase

1. **Mostre o botão.** Se você já tem as ferramentas do Supabase nesta conversa, pule para o 2. Se tem a ferramenta de sugerir conectores, procure "supabase" e mostre o cartão com o botão. Diga só: "Clique em **Conectar**. Vai abrir o Supabase: se não tem conta, crie ali mesmo; depois clique em **Autorizar** e me mande um print." Sem o cartão, nesta ordem:
   - **+** na caixa de mensagem > **Conectores** > **Supabase** > **Conectar**, guiando por print.
   - Rode você o comando abaixo. Depois ela fecha e abre o Claude na mesma pasta, abre um terminal com `claude`, escreve `/mcp`, escolhe supabase e autoriza no navegador.

```
claude mcp add --transport http supabase https://mcp.supabase.com/mcp
```

   Autorizou e as ferramentas não apareceram? Ela abre uma conversa nova na mesma pasta e escreve "conectar a nuvem". Você continua daqui.
2. **Crie o projeto você mesmo.** Liste as organizações e os projetos. Veja o custo pela ferramenta e diga: "Vou criar um projeto chamado **Painel de Reels**, em São Paulo. Custo: [o que a ferramenta mostrou]. Posso?" Só com o sim, crie, com a região `sa-east-1`, e espere ficar pronto.
   - Mais de uma organização: pergunte em qual. Nenhuma: ela cria a dela no site, com print.
   - Limite de projetos do plano grátis: não apague nem pause os que existem. Mostre a mensagem em palavras simples e deixe ela escolher.
   - Já existe um "Painel de Reels"? Você deve estar continuando. Confirme com ela e veja o que já foi feito.
3. **Todos os comandos seguintes vão só nesse projeto.**

## 2. O banco

1. Liste as tabelas do projeto. Tem que estar vazio.
2. Aplique `motor/nuvem/banco.sql` inteiro como uma migração (`painel_de_reels`). Ele cria tabelas, regras de acesso, o lugar dos vídeos e as rotinas.
   - Deu erro? Leia a mensagem, corrija só aquilo e conte para ela. Se parou no meio, veja o que ficou antes de repetir.
3. Diga à nuvem o endereço dela e o @ (troque os dois):

```sql
insert into public.secrets (key, value) values ('NUVEM_URL', 'https://REF.supabase.co') on conflict (key) do update set value = excluded.value;
insert into public.settings (key, value) values ('arroba', '"arroba_dela"') on conflict (key) do update set value = excluded.value;
```

## 3. As funções

Publique as dez pastas de `motor/nuvem/funcoes/`, cada uma com o nome da pasta, o arquivo `index.ts` como está e **`verify_jwt` desligado**. Desligado é o certo aqui: quem chama é o relógio do banco, a Meta e o TikTok, e cada função confere o próprio segredo.

`ig-publish` `ig-fila` `ig-respostas` `ig-webhook` `ig-vigia` `ig-metrics` `ig-setup` `ig-subscribe` `tt-auth` `tt-publish`

Confira: chamar `https://REF.supabase.co/functions/v1/ig-publish` sem nada tem que responder **403**. Se responder 200, pare: o segredo não está valendo.

## 4. O acesso dela

1. Abra `https://supabase.com/dashboard/project/REF/auth/users` para ela. **Authentication > Users > Add user > Create new user**. Ela escreve o e-mail e uma senha nova e marca a confirmação automática. Você não vê a senha.
2. Em **Authentication > Sign In / Providers**, ela desliga **Allow new users to sign up**.
3. Dê a ela o acesso. Só rode se houver exatamente uma pessoa na lista:

```sql
insert into public.admins (user_id) select id from auth.users where (select count(*) from auth.users) = 1 on conflict do nothing returning user_id;
```

4. Pegue você, pelo conector, o endereço e a chave **publicável** do projeto e ligue o painel:

```
python motor/painel.py nuvem https://REF.supabase.co sb_publishable_...
```

5. Ela recarrega o painel e entra com o e-mail e a senha do passo 1. Tem que aparecer **Instagram** com as abas Resultados, Mensagens, Stories e Ajustes.
6. Rode a verificação de segurança do conector (advisors). Aviso de tabela sem proteção é problema: resolva antes de seguir. Tabela `secrets` e `dm_sair` sem regra é proposital: ninguém lê pelo painel.

## 5. A Meta

O app é dela e só mexe na conta dela. Esta é a parte com mais telas: abra cada endereço, um clique, um print. A tela do passo 8 mostra a chave: sem print.

1. No celular, a conta do Instagram precisa ser **profissional** e **pública**, e estar ligada a uma **Página do Facebook** dela (Editar perfil > Página). Sem Página, ela cria uma com o nome da marca.
2. Em Configurações > Mensagens e respostas ao story > Controles de mensagens > Ferramentas conectadas, ligar **Permitir acesso às mensagens**.
3. Em `https://business.facebook.com`, ela precisa de um **portfólio empresarial** com a Página e o Instagram dentro (Configurações > Contas).
4. Em `https://developers.facebook.com/apps/`: **Criar app**, tipo **Empresa** (ou o caso de uso que fala de gerenciar mensagens e conteúdo no Instagram), ligado a esse portfólio. Nome sem "Instagram", "Insta" nem "Facebook".
5. De volta ao portfólio: Configurações > Usuários > **Usuários do sistema** > Adicionar, com função de administrador.
6. Nesse usuário, **Atribuir ativos**: o app, a Página e a conta do Instagram, com controle total.
7. **Gerar novo token**: escolher o app, validade **Nunca**, e marcar:
   `instagram_basic` `instagram_content_publish` `instagram_manage_comments` `instagram_manage_messages` `instagram_manage_insights` `pages_show_list` `pages_read_engagement` `pages_manage_metadata` `business_management`
   - Permissão que não aparece na lista precisa ser adicionada antes no app, em Casos de uso.
8. Ela copia a chave e cola no painel: **Instagram > Ajustes > Chave da Meta > Testar a conexão**. Tem que aparecer "Conectado como @...". Se o painel pedir o número da conta, ele está ao lado do Instagram, nas Configurações do portfólio.

Se a Meta pedir verificação da empresa ou análise do app, pare e conte o que foi pedido. Não mande documento por ela e não prometa prazo.

**Comentário na hora (opcional).** Sem isto, a nuvem procura comentários novos a cada 15 minutos. Para ser na hora: no app, Webhooks > Instagram, com o endereço e o token que estão em **Ajustes > Receber comentários na hora**, campo `comments`, e o app publicado. A chave secreta do app ela cola ali mesmo.

## 6. O primeiro post

1. Ela aprova um vídeo no painel. Ele sobe para a nuvem e ganha horário.
2. Combine o teste com ela: **vai sair de verdade no Instagram dela**. Só então ela liga **Postar e responder** em Ajustes.
3. Depois do horário (a nuvem olha a cada 10 minutos), confira no painel. Falhou? O motivo aparece no próprio vídeo.

## Mensagem para quem comenta

Cada resposta pertence a um post, e só sai se a **legenda do post tiver o sinal 🔗** com o link: assim ninguém depende da mensagem para receber. Para criar, escreva a mensagem com ela (o que presta está na skill `mensagens`), mostre o texto e grave **desligada**:

```sql
insert into public.automations (post_id, keywords, dm_text, links, enabled)
values ('ID DO POST', array['quero'], 'Texto da mensagem com o link https://...', '[{"url":"https://...","label":"Nome"}]', false);
```

Ela liga em Instagram > Mensagens. A mensagem inteira cabe em 1000 bytes, contando o final com o @ dela; acima disso os últimos parágrafos sem link são cortados.

## Esqueceu a senha do painel

É a senha que ela criou no passo 4, e não a da conta do Supabase. Não refaça o resto da nuvem: agenda, vídeos e mensagens não dependem desse acesso. Troca-se o acesso, pelas mãos dela. Você não vê, não pede e não define senha, nem por comando no banco.

1. Abra `https://supabase.com/dashboard/project/REF/auth/users` para ela (para o `REF`, liste os projetos pelo conector e ache o **Painel de Reels**). Se o Supabase pedir para entrar, é a conta dela no site.
2. Antes de ela apagar, confira que o projeto é o do painel e que a lista tem só o acesso dela. Tem mais de um? Mexa só no e-mail que ela disser.
3. Ela abre o menu da linha do e-mail dela > **Delete user** e confirma. Isso apaga só o acesso, não os vídeos.
4. **Add user > Create new user**: o mesmo e-mail, uma senha nova, com a confirmação automática marcada. Nesta tela não tem print.
5. Devolva a permissão ao acesso novo (troque o e-mail):

```sql
insert into public.admins (user_id) select id from auth.users where email = 'email@dela.com' on conflict do nothing returning user_id;
```

6. Ela recarrega o painel e entra com a senha nova.

"Essa conta não tem acesso a este painel" quer dizer que o passo 5 não entrou.

## Quando algo para

Primeiro olhe os últimos acontecimentos (`select at, kind, detail from public.events order by at desc limit 20`) e os registros das funções.

| Sinal | O que fazer |
|---|---|
| "O Instagram desconectou" | A chave foi cancelada (trocar a senha cancela). Refazer 5.7 e colar em Ajustes |
| Nada sai | Está pausado em Ajustes? O post tem horário? O projeto do Supabase está pausado por falta de uso? Ela reativa no site |
| "O vídeo não subiu" | Passa de 50 MB no plano grátis. Exporte menor |
| "O Instagram pediu uma pausa" | A nuvem diminuiu o ritmo sozinha e volta na hora marcada. Não mexa |
| Mensagem bloqueada | Espere um dia. Antes de religar: menos link repetido, nada de exigir seguir |

Nunca acelere as mensagens, nunca mexa nos limites de ritmo das funções e nunca publique, ligue ou apague um post por ela.
