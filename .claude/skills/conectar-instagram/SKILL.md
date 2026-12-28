---
name: conectar-instagram
description: Conduz a pessoa a criar o próprio app na Meta e conectar o Instagram ao painel, para as mensagens automáticas saírem sozinhas. Use quando ela escrever "conectar Instagram", quando a chave do Instagram vencer, ou quando o painel avisar que os comentários ou as mensagens estão bloqueados.
---

# Conectar o Instagram

Este caminho só **responde** comentário e direct. Se ela quer que os vídeos **postem sozinhos**, ou se já tem a nuvem ligada, use a skill `conectar-nuvem` e pare aqui: os dois não funcionam juntos.

A pessoa cria um app só dela na Meta, gera uma **chave de acesso** e cola no painel. É grátis e se faz uma vez. Leva uns 20 minutos.

Diga isso no começo, em duas frases, e avise: funciona com este computador ligado. Desligou, as respostas param; ao ligar de novo, ele atende os comentários dos últimos 7 dias e as conversas das últimas 23 horas.

## Regras desta conversa

- **Um clique por vez.** Diga o que clicar, espere ela dizer o que apareceu, só então siga. Peça uma foto da tela quando o nome do botão for diferente: a Meta muda os nomes com frequência. O caminho vale mais que o nome exato.
- **Quem entra, aceita termos, confirma celular e cria o app é ela.** Você não digita senha, código nem aceita nada por ela.
- **A chave nunca passa por aqui.** Ela cola em Conexões > Instagram. Se colar na conversa, não use: peça para gerar outra e colar lá. Foto da tela com a chave aparecendo também não.
- Não prometa resultado: a Meta pode recusar ou mudar algo. Se travar, diga onde travou e o que falta.
- Site oficial é só `developers.facebook.com`. Nada de programa, extensão ou site que peça a senha do Instagram.

## 1. A conta

1. No celular, a conta precisa ser **profissional**: Configurações > Tipo de conta e ferramentas > Mudar para conta profissional.
2. A conta precisa estar **pública**.
3. Configurações > Mensagens e respostas ao story > Controles de mensagens > Ferramentas conectadas > ligue **Permitir acesso às mensagens**.

## 2. O app

1. Abra `https://developers.facebook.com/apps/` e entre com o Facebook dela. Primeira vez: a Meta pede para criar a conta de desenvolvedor e confirmar o celular ou o e-mail.
2. **Criar app**. Nome: algo como "Respostas da Obra Fácil" (sem "Instagram", "Insta" ou "Facebook" no nome: a Meta recusa). E-mail dela.
3. Caso de uso: o que fala de **gerenciar mensagens e conteúdo no Instagram**. Se ela só vir "Outro", escolha Outro e depois tipo **Empresa**, e adicione o produto **Instagram**.
4. Portfólio empresarial: pode seguir sem conectar um agora.
5. Terminar a criação.

## 3. As permissões e a chave

1. No app, abra **Casos de uso** > Instagram > Personalizar > **API setup with Instagram login** (configuração da API com login do Instagram).
2. **Adicione todas as permissões** pedidas. Precisam existir: `instagram_business_basic`, `instagram_business_manage_comments` e `instagram_business_manage_messages`.
3. Em **Gerar tokens de acesso**: **Adicionar conta**, entrar no Instagram da marca e aceitar.
   - Deu erro de permissão? Em **Funções do app > Funções**, adicione a conta como **Testador do Instagram**. O convite se aceita no Instagram, no computador: Configurações > Permissões do site > Apps e sites > Convites para testador.
4. Ao lado da conta, **Gerar token**. Ela copia e cola em **Conexões > Instagram**, no painel, e clica em Testar e conectar.
5. Não precisa configurar webhooks nem o login empresarial: pule essas partes.

Confira com `python motor/painel.py estado`. Em `instagram`: `estado` "ok" e `avisos` vazio quer dizer pronto.

## 4. Se aparecer um aviso

| Aviso | O que fazer |
|---|---|
| "A Meta está escondendo os comentários" | O app está em modo de desenvolvimento. Publique (abaixo) |
| "Falta a permissão de comentários" | Volte ao passo 3.2, adicione a permissão e **gere outra chave** |
| "Falta liberar as mensagens" | Passo 1.3. Já está ligado? Adicione `instagram_business_manage_messages` e gere outra chave |
| "O Instagram desconectou" | A chave venceu ou foi cancelada (trocar a senha cancela). Passo 3.4 de novo |

### Publicar o app

Só se o painel pedir. É para o app dela ler a conta dela, então não precisa pedir análise de permissões.

1. A Meta exige um endereço de **política de privacidade**. Se ela tem site com essa página, use. Senão, escreva para ela um texto curto e verdadeiro (quem é a marca, que o app só responde comentários e mensagens da própria conta, o que fica guardado: @ de quem escreveu, por até 8 dias, no computador dela; um e-mail de contato que **ela** escolher) e mostre como publicar no Google Sites com a conta dela. Leia antes com ela.
2. **Configurações do app > Básico**: política de privacidade, ícone e categoria. Salvar.
3. Se pedir endereço para exclusão de dados, serve a mesma página, com uma linha dizendo como pedir.
4. **Publicar** (ou mudar de Desenvolvimento para Ativo).
5. Espere uns minutos e olhe `estado` de novo.

Se a Meta pedir verificação da empresa ou análise do app, pare e conte para ela o que foi pedido. Não mande documento por ela.

## 5. O teste

1. Em **Instagram**, no painel, ela liga uma resposta.
2. De **outra conta**, alguém comenta a palavra num vídeo. A mensagem chega em até uns dois minutos (na caixa de pedidos, se a conta não segue a dela).
3. Chegou? Diga que está pronto e que o painel mostra quantas saíram.

## O que explicar se ela perguntar

- **Por que não é na hora?** Sai no máximo uma por minuto e 60 por hora. Conta que responde rápido demais é bloqueada.
- **"O Instagram pediu uma pausa":** o painel diminuiu o ritmo sozinho e volta na hora marcada. Não mexa.
- **"O Instagram bloqueou as respostas":** espere pelo menos um dia. Quem religa é ela, no painel. Antes, revise as mensagens: menos link repetido, nada de "grátis", nada de exigir seguir.
- **Quem não recebe:** quem escreveu PARE, quem já recebeu uma por comentário nas últimas 24 horas, e conversas em que ela já está respondendo à mão.

Nunca mexa em `instagram.py` para mandar mais rápido, e nunca ligue uma resposta por ela.
