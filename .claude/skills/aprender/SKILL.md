---
name: aprender
description: Olha os números dos vídeos postados, descobre o que funcionou no perfil da pessoa e usa isso nos próximos. Use quando ela perguntar "o que deu certo?", "por que esse vídeo foi mal?", "como melhorar?", ou uma vez por semana quando houver posts novos com números.
---

# Aprender com os números

Só leitura. Aqui nada é publicado, pausado ou apagado.

## Pegar os números

Com a nuvem (o diagnóstico diz), pelo conector do Supabase, no projeto dela:

```sql
select p.title, left(p.caption, 80) legenda, p.published_at, m.views, m.shares, m.saves, m.comments
from public.posts p join public.post_metrics m on m.post_id = p.id and m.window_label = '24h'
where p.status = 'published' and p.format = 'reel' and m.views is not null order by m.views desc;
```

Sem a nuvem, peça uma foto da tela com as visualizações dos últimos vídeos.

## Ler

- Compare sempre no mesmo prazo (24 horas). Vídeo de uma semana contra vídeo de ontem não vale.
- O normal do perfil é a **mediana**. Bom é o que passou do dobro dela.
- Com menos de 10 vídeos, diga que ainda é cedo e não tire regra.
- Dos 3 melhores e dos 3 piores, compare: primeira frase, assunto, tamanho, formato, o que aparece no primeiro segundo. Compartilhamento alto com pouca visualização é tema bom com abertura fraca: vale refazer com outro gancho.
- O que separa os melhores costuma ser a soma de várias coisas. Diga "parece", não "é".

## Contar e usar

Três frases para ela: o que funcionou, o que não funcionou e **uma** coisa para testar no próximo. Uma só, para dar para saber se ajudou.

Se ela concordar, guarde em Meu jeito, nas regras (skill `meu-jeito`), sem apagar o que já está lá. Assim o próximo vídeo já nasce com isso.
