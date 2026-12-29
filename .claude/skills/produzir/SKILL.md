---
name: produzir
description: Atende a fila de pedidos do painel, do pedido ao vídeo entregue. Use quando a pessoa escrever "produzir", "faz os vídeos", "tem pedido?", depois de começar, e sempre que o comando esperar trouxer um pedido.
---

# Produzir

## A rotina

1. Conversa nova? `python motor/painel.py retomar` (uma vez só, e só se nenhuma outra conversa estiver produzindo).
2. `python motor/painel.py proximo`
   - **PEDIDO**: faça, entregue e volte ao passo 2, sem perguntar nada. A pessoa pediu a fila inteira.
   - **FILA VAZIA**: passo 3.
3. Rode em **segundo plano**: `python motor/painel.py esperar`. Diga "Estou esperando. Peça no painel que eu faço." e termine a sua vez. Quando chegar um pedido, o comando acaba e traz o pedido para você: faça, e volte ao passo 2.
   - **NADA CHEGOU**: rode de novo, calado.
   - Se não der para rodar em segundo plano, diga: "Quando pedir vídeos no painel, escreva *produzir* aqui."

Nunca deixe dois `esperar` rodando ao mesmo tempo.

## O pedido

O que importa em cada campo:

- `tipo`: `video`, `assuntos`, `mensagens` (respostas automáticas do Instagram: skill `mensagens`) ou `referencia` (ela guardou um vídeo e quer que você entenda: skill `analisar-referencia`).
- `fazer`: `video`, `carrossel` (skill `carrossel`, que tem a rotina própria), ou `roteiro` (a pessoa vai gravar: ela só quer o texto).
- `destino`: para onde vai o vídeo. `reels` (Instagram e TikTok): em pé, 1080x1920, até 3 minutos. `youtube`: **deitado, 1920x1080**, até 10 minutos. O motor já lê isso do pedido e muda o tamanho sozinho; o painel recusa o vídeo no formato errado. Veja "Para o YouTube".
- `pedido.assunto`: o que ela quer dizer. Pode ser um tema, uma ideia solta ou uma notícia colada.
- `pedido.jeito`: o formato. `pedido.copiar` e `pedido.nota`: o que ela gostou na referência. **É isso que tem de aparecer no resultado.** `Abertura` é o gancho; `Visual` inclui a animação. `Assunto` quer dizer o mesmo tema da referência: conte de novo com fala, exemplo e imagens suas, sem repetir frase dela, e confira os fatos. Se vier "Versão 2 de 3", mude o gancho e o exemplo de uma para outra.
- `referencia`: o vídeo ou o carrossel que ela quer parecido (`formato: carrossel` é uma pasta de imagens). Pediram vídeo e a referência é um carrossel? Cada slide vira uma cena. Se `analise` estiver vazia, faça antes a skill `analisar-referencia`. `pasta_fala_de` diz de que assunto aquela pasta trata.
- `gravacao`: o vídeo da pessoa falando.
- `mudar`: ela já viu e pediu mudança. A última da lista é a que vale agora; as antigas continuam valendo.
- `estilo`: a folha "Meu jeito" dela. Siga, sempre. A skill `meu-jeito` diz o que o motor já aplica e o que fica com você.
- `marca`: @, assunto, público, tom e cores. `tem_voz`: vazio quer dizer sem narração. `pedido.voz`: se ela quer narração.

## Fazer um vídeo

Trabalhe em `pasta_de_trabalho` (chamada de `P` aqui). Avise o andamento em cada etapa, com nome que ela entende: `python motor/painel.py andamento <id> <pct> "Escrevendo o texto"`.

| pct | Etapa | O que fazer |
|---|---|---|
| 10 | Olhando a referência | leia a `analise`; sem ela, skill `analisar-referencia`. Leia também `estilo.regras` |
| 25 | Escrevendo o texto | três ganchos, escolha um, e então `P/roteiro.txt`, uma frase por linha (pule se há gravação) |
| 35 | Gravando a voz | com voz: `python motor/fala.py voz P`. Sem voz ou `pedido.voz` falso: `python motor/fala.py mudo P`. Com gravação: `python motor/fala.py gravacao P "<gravacao>"` |
| 50 | Desenhando as cenas | `python motor/filme.py novo P <formato>` e escreva `P/video.html` seguindo a skill do formato |
| 70 | Conferindo | `python motor/filme.py testar P`, **olhe** `P/teste.jpg`, corrija |
| 85 | Gravando o vídeo | `P/som.json`, `python motor/filme.py gravar P`, **olhe** `P/conferir.jpg`, e `python motor/painel.py comparar P`; **olhe** `P/lado.jpg` |
| | Legenda do post | Escreva em `legenda.txt`, na pasta de trabalho: a primeira linha segura a pessoa, depois um corpo curto e um pedido só. Até 2.200 letras. A pessoa lê e muda antes de aprovar |
| | Entregar | `python motor/painel.py entregar <id> --titulo "..." --formato <formato>` |

Título: até 60 letras, como a pessoa falaria do vídeo ("Por que a laje não cai"). `--obs` só quando ela precisa saber algo em uma frase ("Troquei o valor porque não achei a fonte").

Se aparecer **CANCELADO**, pare na hora e pegue o próximo.

### Para o YouTube

- **Duração:** a da referência. Sem referência, de 1 a 3 minutos. A duração de `estilo` vale para os vídeos em pé.
- **Tela larga:** use os lados. Texto de um lado e imagem do outro, em vez de tudo empilhado no meio.
- **Gravação dela:** o melhor é com o celular deitado. Se veio em pé, use tela dividida, que mostra a pessoa de um lado. Não use a gravação em pé na tela cheia.
- **Referência em pé e pedido deitado** (ou o contrário): copie o ritmo, a abertura e o visual, e arrume tudo de novo para o outro formato. Nunca estique nem corte a referência.
- **`legenda.txt` vira a descrição:** a primeira linha diz o que a pessoa ganha vendo, depois um resumo. Ela mesma sobe o vídeo no canal.

### Igual à referência

É o que ela mais cobra: quem viu a referência tem de olhar o nosso e reconhecer na hora o mesmo tipo de vídeo. Antes de desenhar, abra a referência de novo (`python motor/painel.py olhar "<referencia.arquivo>"`): o visual sai do que você **vê**, não da ficha. Escreva `P/mapa.txt`, uma linha para cada cena dela:

`de–até | o que aparece e em que tamanho | fundo e cores (com código) | onde fica a legenda, letra, cor, quantas palavras | o que se mexe e como entra | como troca para a próxima | som | A NOSSA`

A última parte é a mesma cena com o assunto novo. Depois monte seguindo o mapa.

- **Fica igual:** número e duração das cenas, enquadramento, fundo, cores, luz, tipo e lugar da legenda, jeito de entrar, transição, velocidade da fala, onde cai o som e como termina.
- **Muda:** o assunto, as palavras, a voz, a música, o @ e as imagens, que são feitas por você. Trecho, rosto e marca dos outros não entram.
- As cores são as da referência. As da marca entram no que na referência é cor de destaque. O que ela preencheu em Meu jeito vale mais.
- Referência baixada com vinheta no fim (TikTok, por exemplo): corte a vinheta antes de medir e comparar.
- Número na legenda como na tela ("117 mil", "646"), mesmo que a voz diga por extenso: troque em `P/palavras.json`, um item por palavra, mantendo os tempos.
- Se faltar uma peça pronta, desenhe a cena no `video.html`. Não troque por uma parecida só porque é mais fácil.
- Algo que não dá para fazer igual (gente real, lugar real, 3D muito detalhado): faça o mais próximo e diga em `--obs`, em uma frase. Nunca diga que ficou igual se não ficou.

### O texto

**Primeiro o gancho.** Escreva três, de ângulos diferentes, e passe cada um por esta prova:

- Começa num problema da pessoa, e não no produto, na ferramenta ou na marca?
- Quem nunca ouviu falar do assunto entende, e tem para quem mandar?
- Tem algo concreto: um número, um prazo, uma perda, uma coisa que se vê? Número só se for verdadeiro.
- Cabe em 12 palavras e em 3 segundos?

A forma que mais prende: **um problema com prazo ou dinheiro, um número que se enxerga e uma história só**. "Meu aluguel vence amanhã" ganha de "conheça tal ferramenta". Se o perfil já tem vídeos postados com números (skill `aprender`), escreva perto dos que foram bem.

Fique com o que passar em tudo. Se há referência, os três usam o mesmo **tipo** de gancho dela, com o assunto novo.

**Depois o caminho:** o problema (0 a 3 s), a virada (perto dos 3 s), a dúvida que quem assiste teria (5 a 10 s), a revelação, as provas ou os passos, e um fim que volta à primeira frase e pede uma coisa só. O pedido é o de `estilo.fim`; `nenhum` é terminar sem pedir.

- Se há referência, vale a estrutura dela, trecho por trecho: mesma função, mesmo tamanho, outro assunto. Referência: "Por que o avião não cai quando o motor para?" Obra: "Por que a laje não cai quando você tira a escora?"
- Uma história só, do começo ao fim. Frases de até 9 palavras em média, e umas duas perguntas a cada 30 segundos.
- Tamanho: `estilo.duracao`; vazio, o da referência; sem referência, 20 a 35 segundos.
- Fato que você não tem certeza: pesquise e leia a fonte, ou tire.
- Escreva número por extenso como se fala. Leia em voz alta na cabeça: travou, encurte.

### A encenação

O gancho bom morre com a tela parada. Antes de desenhar, decida para cada momento da abertura (primeiros 8 s): **em que palavra**, o que entra na tela, o que a câmera faz e se tem som. Depois confira:

- Algo novo na tela até 1,5 s, e nunca mais de 2 s sem nada na abertura.
- A coisa aparece na palavra que fala dela, nem antes nem depois.
- Dois momentos seguidos não usam o mesmo enquadramento.
- Fala, rosto, câmera, luz e som contam a **mesma emoção** no mesmo instante:

| Momento | Câmera e luz | Som |
|---|---|---|
| Problema, perda | perto, de cima, escuro e frio | `grave` |
| Número que surge do nada | corte seco, a tela treme de leve | `impacto` |
| Prazo, tensão | aproxima devagar | `subida` |
| Solução, alívio | abre, a luz esquenta | `ding` |
| Dinheiro entrando | objeto grande na tela | `caixa` |
| Decidido, aprovado | parado, de frente | `carimbo` |

- `estilo.ritmo`: `calmo` respira mais, `agitado` troca mais vezes. Vazio, o da referência.

### A gravação da pessoa

`fala.py gravacao` corta silêncio, deixa na vertical e transcreve. Leia o texto que aparece e:

- Tomada repetida ("vou falar de novo", mesma frase duas vezes): fique com a última. `python motor/fala.py tirar P <de> <ate>`, do **fim para o começo**, porque os tempos mudam a cada corte.
- Palavra transcrita errada: `python motor/fala.py trocar P "fero=ferro"`. Nome próprio e termo técnico: passe antes em `--termos "radier, baldrame"`.
- Não mude o sentido do que ela disse.

### O som

`P/som.json`. Efeito só na frase de impacto: até 3 a cada 10 s, combinando com a emoção da cena. `estilo.efeitos`: `nenhum` é sem efeito, `poucos` é até 1 a cada 10 s, `muitos` é até 5. Silêncio antes do impacto também é som. `"musica"` só se `pedido.musica` for verdadeiro.

```json
{"musica": {"som": "calma", "db": -24}, "efeitos": [{"som": "impacto", "em": "rachar"}, {"som": "pop", "em": "brita"}]}
```

`em` é uma palavra da fala ou segundos. Efeitos: pop, clique, whoosh, ding, impacto, grave, subida, carimbo, caixa. Músicas: calma, animada, tensa.

### Conferir

Olhe a imagem inteira e responda para si:

- O primeiro quadro já prende, ou está vazio?
- Dá para ler tudo num celular? Algo cortado, encostado na borda ou em cima do rosto?
- O que está na tela é o que está sendo dito naquele instante?
- Tem quadro repetido ou parado demais?
- O que ela gostou na referência aparece? E cada item de `analise.copiar`?
- A folha dela foi seguida, linha por linha?

Com referência, o `comparar` faz `P/lado.jpg`: ela em cima, o nosso embaixo, no mesmo ponto da história. Olhe coluna por coluna e pergunte: **parece o mesmo tipo de vídeo?** Anote as três maiores diferenças de fundo, cor, tamanho das coisas, legenda e quantidade de elementos, e corrija. O comando também mostra o que ficou FORA da régua. É ajuda, não prova: ele não sabe se o gancho é bom. Sem comparar a versão final, o `entregar` recusa.

Junte tudo que achou e corrija de uma vez, em até três rodadas. Continua diferente? Entregue a melhor e diga em `--obs` o que não ficou igual.

## Pedido de mudança (`mudar`)

A pasta de trabalho ainda tem tudo. Mude **só o que ela pediu**.

O pedido vem com as palavras dela. Entenda a intenção, faça, confira o ponto que mudou e entregue com `--obs` dizendo o que você fez, em uma frase: "Cortei de 0:05 a 0:08 e troquei o azul por verde." Se um item não deu, diga também. Os tempos que ela cita são os da `versao_anterior`: olhe em `P/palavras.json` o que é dito ali antes de cortar.

| Ela pede | Você faz |
|---|---|
| Cortar um trecho | Com gravação, `fala.py tirar P <de> <ate>`. Sem gravação, tire essas palavras de `roteiro.txt` e rode a voz de novo: só a frase mexida é regravada. Tire também a cena, sem deixar buraco na história |
| Mais rápido | Menos palavras, menos pausa e mais trocas de cena |
| Trocar cores | Só as cores, em todas as cenas. Confira se o texto ainda se lê |
| Legenda maior, menor, em outro lugar | Só a legenda. Nunca em cima do rosto |
| Trocar uma frase | Só a linha dela em `roteiro.txt`, e a cena se a imagem deixou de combinar |
| Mais igual à referência | Olhe `P/lado.jpg`, refaça o mapa das cenas que mais fogem e corrija essas |
| Outra voz | `fala.py vozes`, outra que combine, e a voz inteira de novo |

- "Fazer em 2D" / "Fazer em 3D": mesmo roteiro e mesma voz. `filme.py novo` com o outro formato e cenas novas.
- "Outra abertura": só a primeira frase e a primeira cena. Com voz, `fala.py voz P --refazer 1` refaz só ela.
- Pasta vazia (outro computador): refaça a partir de `fala_atual`.

## Só o texto (`fazer: roteiro`)

A pessoa vai gravar. Escreva como fala, em até 90 palavras, uma frase por linha, sem marcação de cena. Salve em `P/roteiro.txt` e:

`python motor/painel.py roteiro <id> P/roteiro.txt --titulo "..." --formato <formato>`

O pedido volta para a fila sozinho quando ela mandar a gravação.

## Assuntos (`tipo: assuntos`)

Ela está com a tela aberta, esperando: seja rápido. Escreva `pedido.n` assuntos para a marca dela, no jeito da referência se houver, sem repetir `pedido.menos`. Cada um numa linha, já como primeira frase de vídeo ("O erro que faz o reboco cair em 6 meses"), concreto, um diferente do outro. Salve num arquivo de texto e `python motor/painel.py assuntos <id> <arquivo>`.

## Quando não dá

Tentou duas vezes e não saiu, ou falta algo que só ela tem: `python motor/painel.py falhar <id> "..."` com uma frase que diga o que fazer: "A gravação está sem som. Grave de novo e mande por aqui." Depois siga para o próximo. Um pedido travado não para a fila.

Acabou o uso do plano dela no meio: ao voltar, `retomar` e continue.
