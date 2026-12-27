/* As edições de exemplo, uma por formato. Os tempos (cortes, palavras, cenas) foram medidos nos vídeos.
   Uma trilha pode ser: filme (quadros), onda (volume), legenda (frases) ou blocos (nomes no tempo). */
(function () {
  'use strict';
  /* "0.16 combina|0.4 tanto / ..." → frases com o tempo de cada palavra */
  const frases = (txt) => txt.trim().split('\n').map((l) => {
    const [corpo, fim] = l.trim().split(' > '), ps = corpo.split('|').map((x) => { const [, t, w] = x.match(/^([\d.]+) (.+)$/); return { t: +t, w }; });
    return { i: ps[0].t, f: +fim, ps };
  });
  const bl = (...xs) => xs.map(([i, f, n]) => ({ i, f, n }));

  PR.PROJETOS = {
    dividida: {
      clipe: 'bruto', dur: 22.7,
      cortes: [
        { i: 5.47, f: 7.6, n: 'fala repetida' }, { i: 7.6, f: 9.15, n: 'pausa' },
        { i: 10.65, f: 13.98, n: 'interrupção' }, { i: 18.15, f: 20.5, n: 'pausa' }
      ],
      legendas: frases(`0.16 Combina|0.4 tanto > 0.66
        0.68 com|0.86 o|0.92 linho, > 1.05
        1.06 tanto|1.44 com|1.62 a|1.72 blusa. > 2.12
        2.14 Nem|2.54 lembrava > 3.16
        3.18 desse|3.54 relógio > 3.94
        3.96 do|4.08 meu|4.12 guarda-roupa > 4.74
        4.76 e|4.8 ele|4.92 me|5 recomendou. > 5.46
        9.2 Pode|9.5 faltar|9.88 o|10.08 skincare. > 10.64
        14.04 Protetor|14.44 solar > 14.64
        14.66 que|14.8 não|14.92 pode|15.22 faltar > 15.56
        15.58 nesse|15.76 Rio|15.92 de|16.02 Janeiro. > 16.6
        16.72 Que|17 seca|17.14 rapidinho > 17.56
        17.58 na|17.68 minha|17.8 pele. > 18.14
        20.55 Tava|20.82 quase|21.06 esquecendo, > 21.68
        21.7 não|21.75 pode|21.84 faltar > 22.08
        22.1 o|22.2 perfume. > 22.68`),
      cenas: [{ i: 0.1, f: 2.12, n: 'Combina', d: 'soma' }, { i: 2.14, f: 5.46, n: 'Relógio', d: 'relogio' }, { i: 14, f: 18.15, n: 'Protetor solar', d: 'sol' }, { i: 20.5, f: 22.7, n: 'Perfume', d: 'perfume' }],
      trilhas: [['Vídeo', 'filme', 'filme', 1], ['Fala', 'onda', 'onda', 1, 'bruto'], ['Legenda', 'legenda', 'legenda', 4], ['Animação', 'camada', 'cenas', 5]],
      passos: [
        ['Recebi sua gravação.', 'Do jeito que saiu do celular.'],
        ['Achei 4 trechos para tirar.', '2 pausas, 1 fala repetida e 1 interrupção.'],
        ['Cortei tudo. Ficou só a fala boa.', 'Para devolver um trecho, veja em Bruto.'],
        ['Escrevi a legenda, palavra por palavra.', 'Toque numa frase da trilha para corrigir o texto.'],
        ['Coloquei a animação em cima. Pronto.', 'Cada desenho entra quando você fala dele.']
      ],
      efeito: 'cortes'
    },
    animacao: {
      clipe: 'fone', dur: 11.2,
      legendas: frases(`0.18 O|0.3 Claude|0.66 acabou|0.86 de|1.08 matar > 1.4
        1.42 a|1.6 ligação|1.96 fria. > 2.44
        2.46 Em|2.58 vez|2.72 de|2.84 ligar > 3.16
        3.18 para|3.3 uma|3.42 empresa|3.76 aleatória > 4.28
        4.3 torcendo|4.72 para|4.88 alguém|5.12 se|5.26 interessar, > 5.98
        6 ele|6.14 acha|6.38 os|6.52 negócios|6.96 da|7.08 sua|7.26 cidade > 7.66
        7.68 com|7.88 site|8.18 velho|8.7 e|8.8 feio > 9.1
        9.14 e|9.32 confere|9.72 no|9.86 Google > 10.16
        10.18 se|10.38 ainda|10.6 estão|10.78 funcionando. > 11.2`),
      cenas: [{ i: 0, f: 2.46, n: 'Telefone' }, { i: 2.46, f: 5.97, n: 'Ligar na sorte' }, { i: 5.97, f: 9.12, n: 'Mapa da cidade' }, { i: 9.12, f: 11.2, n: 'Busca' }],
      trilhas: [['Cenas', 'camada', 'cenas', 2], ['Narração', 'microfone', 'onda', 3, 'fone'], ['Desenho', 'filme', 'filme', 4], ['Legenda', 'legenda', 'legenda', 5]],
      passos: [
        ['Li a sua fala.', 'Ela é o roteiro do vídeo.'],
        ['Separei em cenas.', 'Uma ideia por cena.'],
        ['Gravei a narração.', 'Com a voz que você conectou.'],
        ['Desenhei cena por cena.', 'No estilo que você escolheu.'],
        ['Ajustei som e legenda. Pronto.', 'Toque numa frase da trilha para corrigir o texto.']
      ],
      efeito: 'desenho'
    },
    novelinha: {
      clipe: 'genia', dur: 12.55,
      legendas: frases(`0 Claude,|0.68 o|0.8 cliente|1.24 acabou|1.7 de > 1.96
        1.98 me|2.1 chamar|2.42 de|2.56 gênia. > 3.3
        3.36 Gênia? > 3.96
        4 Por|4.16 causa|4.36 daquele|4.68 vídeo? > 5.34
        5.4 Daquele|5.96 vídeo! > 6.85
        6.88 O|7.08 que|7.22 eu|7.36 editei > 7.9
        7.92 às|8.24 3h12|9.1 da|9.3 manhã? > 9.86
        9.9 E|10.46 que|10.58 eu|10.64 mandei > 10.9
        10.92 pra|11.08 ele|11.38 às|11.6 3h13. > 12.5`),
      vozA: bl([0, 3.3, 'O cliente me chamou de gênia'], [5.35, 6.88, 'Daquele vídeo!'], [9.9, 12.55, 'E que eu mandei às 3h13']),
      vozB: bl([3.35, 5.32, 'Por causa daquele vídeo?'], [6.92, 9.86, 'O que eu editei às 3h12?']),
      trilhas: [['Pessoa', 'marca', 'vozA', 2], ['Assistente', 'comentario', 'vozB', 2], ['Conversa', 'onda', 'onda', 3, 'genia'], ['Cena', 'filme', 'filme', 4], ['Legenda', 'legenda', 'legenda', 5]],
      passos: [
        ['Li a sua história.', 'Uma conversa entre duas pessoas.'],
        ['Dividi em dois personagens.', 'Cada um com as falas dele.'],
        ['Gravei a conversa.', 'Uma voz para cada personagem.'],
        ['Encenei fala por fala.', 'A câmera vira para quem está falando.'],
        ['Legenda no ritmo. Pronto.', 'Toque numa frase da trilha para corrigir o texto.']
      ],
      efeito: 'desenho'
    },
    noticia: {
      clipe: 'noticia', dur: 8.4,
      legendas: frases(`0.06 E|0.2 aí,|0.42 galera > 0.65
        0.7 eu|0.8 falo|1.1 que|1.26 eu|1.34 uso > 1.44
        1.46 o|1.56 Claude|1.8 pra|2 tudo > 2.25
        2.3 na|2.48 minha|2.64 vida > 2.85
        2.9 sobre|3.18 isso > 3.4
        3.42 que|3.58 eu|3.64 tô|3.74 falando > 4
        4.1 Jarvis,|4.9 o|5.1 que > 5.2
        5.24 eu|5.3 tô|5.4 vestindo? > 5.9
        6.06 Polo|6.24 canelado|6.66 azul > 6.9
        7 chumbo > 7.25
        7.3 e|7.36 calça|7.6 de|7.75 linho > 8.15`),
      noticia: bl([0, 8.4, 'Assistente de voz já ajuda a escolher a roupa do dia']),
      trilhas: [['Notícia', 'jornal', 'noticia', 1], ['Você', 'filme', 'filme', 3], ['Fala', 'onda', 'onda', 3, 'noticia'], ['Legenda', 'legenda', 'legenda', 3]],
      passos: [
        ['Recebi a notícia.', 'Ela ocupa a metade de cima.'],
        ['Destaquei a manchete.', 'Ela ganha um movimento leve para prender o olho.'],
        ['Encaixei você embaixo, com legenda.', 'Rosto no centro e texto longe dos botões do Instagram.'],
        ['Conferi o conjunto. Pronto.', 'Toque numa frase da trilha para corrigir o texto.']
      ],
      efeito: 'noticia'
    },
    lifestyle: {
      clipe: 'jet', dur: 9.6,
      cenas: [[0, 1.6], [1.6, 2.4], [2.4, 4], [4, 5.6], [5.6, 6.4], [6.4, 7.2], [7.2, 8], [8, 9.6]].map(([i, f], k) => ({ i, f, n: `Cena ${k + 1}` })),
      batidas: Array.from({ length: 13 }, (_, k) => k * 0.8),
      trilhas: [['Vídeo', 'filme', 'filme', 1], ['Música', 'musica', 'onda', 2, 'musica-calma'], ['Batida', 'onda', 'batidas', 2], ['Cenas', 'tesoura', 'cenas', 3]],
      passos: [
        ['Recebi 8 cenas do seu dia.', 'Sem fala: quem conduz é a música.'],
        ['Achei a batida da música.', 'São 13 batidas em 10 segundos.'],
        ['Cortei cada cena na batida.', 'Por isso o vídeo parece dançar.'],
        ['Acertei a cor.', 'Todas as cenas com a mesma luz.'],
        ['Pronto, sem falar uma palavra.', 'Troque a música quando quiser.']
      ],
      efeito: 'cor'
    }
  };
})();
