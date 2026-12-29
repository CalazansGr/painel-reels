/* Regras simples do painel e os dados da demonstração: quatro pessoas que usam o painel de jeitos diferentes.
   Com o Drive ligado de verdade, nada daqui aparece: os vídeos vêm de js/producao.js e as referências de js/acervo.js. */
(function () {
  'use strict';

  PR.ESTADOS = [['produzindo', 'Produzindo'], ['gravar', 'Falta gravar'], ['aprovar', 'Para aprovar'], ['agendado', 'Agendado'], ['publicado', 'Postado']];
  PR.nomeEstado = (s) => (PR.ESTADOS.find((e) => e[0] === s) || [])[1];

  /* Jeitos de vídeo: [id, nome, o que é, ícone, clipe de exemplo, a pessoa aparece?] */
  PR.JEITOS = [
    ['2d', 'Animação 2D', 'Desenhos contam a história', 'camada', 'fone', false],
    ['3d', 'Animação 3D', 'Personagem e cenário em 3D', 'camada', 'leis', false],
    ['dividida', 'Tela dividida', 'Você embaixo, animação em cima', 'filme', 'dividida', true],
    ['noticia', 'Notícia', 'Você comenta uma manchete', 'jornal', 'noticia', true],
    ['carrossel', 'Carrossel', 'De 2 a 10 slides para passar com o dedo', 'camada', 'carrossel', false]
  ];
  PR.jeito = (id) => PR.JEITOS.find((j) => j[0] === id);
  /* Para onde vai o vídeo. O do YouTube é deitado; o do Instagram e do TikTok é em pé, e carrossel só existe lá */
  PR.DESTINOS = [['reels', 'Instagram e TikTok', 'Vídeo em pé', 'celular'], ['youtube', 'YouTube', 'Vídeo deitado', 'tela']];
  PR.eYoutube = (x) => !!x && !PR.eCarrossel(x) && (x.destino || (x.pedido || {}).destino) === 'youtube';
  PR.destinoDe = (x) => (PR.eYoutube(x) ? 'youtube' : 'reels');
  PR.nomeDestino = (d) => PR.DESTINOS.find((y) => y[0] === d)[1];
  /* O exemplo de cada estilo, no formato de onde ele vai sair */
  PR.exemplo = (j, d) => (d === 'youtube' && j !== 'carrossel' ? 'yt-' + j : PR.jeito(j)[4]);
  PR.nomeJeito = (id) => ({ reel: 'Reel', carousel: 'Carrossel', news: 'Notícia' })[id] || (PR.jeito(id) || [0, 'Vídeo'])[1];
  PR.eCarrossel = (x) => !!x && ['carrossel', 'carousel'].includes(x.formato);
  /* A palavra certa para uma lista: vídeo, carrossel ou, misturado, post */
  PR.palavra = (l) => { const c = l.filter(PR.eCarrossel).length; return !c ? ['vídeo', 'vídeos'] : c === l.length ? ['carrossel', 'carrosséis'] : ['post', 'posts']; };
  PR.contar = (l, um = '', muitos = '') => `${l.length} ${PR.palavra(l)[l.length === 1 ? 0 : 1]}${l.length === 1 ? um && ' ' + um : muitos && ' ' + muitos}`;
  /* Vídeo que acabou de chegar ainda não foi visto pelo Claude: mostra de onde veio */
  PR.rotuloRef = (x) => (x.formato && PR.jeito(x.formato) ? PR.nomeJeito(x.formato) : x.pasta || x.origem);

  /* O que dá para copiar de uma referência. O assunto fica de fora de propósito: ele é sempre da pessoa. */
  PR.COPIAR = ['Texto', 'Jeito de explicar', 'Abertura', 'Ritmo', 'Visual', 'Transição', 'Legenda', 'Música'];
  PR.COPIAR_PADRAO = ['Jeito de explicar', 'Abertura', 'Ritmo', 'Visual', 'Transição', 'Legenda']; /* a pessoa quer igual à referência */
  PR.COPIAR_CARROSSEL = ['Capa', 'Jeito de explicar', 'Visual', 'Letras', 'Cores', 'Quantidade de slides'];
  /* Nome na tela. O valor guardado não muda: as fichas antigas e o producao.py usam ele */
  PR.nomeCopiar = (c) => ({ Abertura: 'Gancho', Visual: 'Animação e visual' })[c] || c;
  PR.copiarDe = (x) => (PR.eCarrossel(x) ? PR.COPIAR_CARROSSEL : PR.COPIAR);
  PR.padraoDe = (x) => (PR.eCarrossel(x) ? ['Jeito de explicar', 'Visual', 'Letras', 'Quantidade de slides'] : PR.COPIAR_PADRAO);
  PR.MUDANCAS_CARROSSEL = ['Outra capa', 'Menos texto', 'Menos slides', 'Mais slides', 'Mais igual à referência', 'Outro visual', 'Tudo parado'];
  PR.MUDANCAS = ['Mais rápido', 'Mais curto', 'Outra abertura', 'Mais igual à referência', 'Outra voz', 'Fazer em 2D', 'Fazer em 3D'];
  /* Estes a pessoa completa: o botão escreve o começo da frase na caixa. {t} é o ponto em que o vídeo está parado */
  PR.COMECOS = [['Cortar um trecho…', 'Cortar de {t} até '], ['Trocar as cores…', 'Trocar as cores para '], ['Mudar a legenda na tela…', 'Na legenda que aparece no vídeo, '], ['Trocar uma frase…', 'Trocar a frase ']];
  PR.COMECOS_CARROSSEL = [['Mudar um slide…', 'No slide '], ['Trocar as cores…', 'Trocar as cores para '], ['Trocar um texto…', 'Trocar o texto ']];
  PR.PASTAS = ['Referências', 'Vídeos brutos', 'Vídeos prontos'];

  PR.SERVICOS = {
    claude: { nome: 'Claude', papel: 'Escreve e monta seus vídeos', tipo: 'conta', icone: 'criar', essencial: true },
    drive: { nome: 'Google Drive', papel: 'Guarda tudo na sua conta', tipo: 'conta', icone: 'pasta', essencial: true },
    eleven: { nome: 'ElevenLabs', papel: 'Voz das animações', tipo: 'chave', icone: 'microfone', site: 'https://elevenlabs.io/app/settings/api-keys' },
    vibi: { nome: 'Vibi.pro', papel: 'Voz reserva', tipo: 'chave', icone: 'microfone', site: 'https://vibi.pro' },
    nuvem: { nome: 'Supabase', papel: 'Posta e responde DMs sozinho', tipo: 'nuvem', icone: 'nuvem', site: 'https://supabase.com/dashboard' },
    instagram: { nome: 'Instagram', papel: 'Postar, números e mensagens', tipo: 'chave', icone: 'instagram', site: 'https://developers.facebook.com/apps/' }
  };
  PR.ROTULO_CONEXAO = { ok: 'Conectado', falta: 'Falta conectar', erro: 'Deu erro' };
  /* Quem posta sozinho é a nuvem. Sem ela, o painel instalado organiza os horários e a pessoa posta */
  /* O do YouTube nunca sai sozinho: a pessoa baixa e sobe no canal dela */
  PR.postaSozinho = (v) => !PR.eYoutube(v) && (PR.nuvem.ativo || (!PR.acervo.real && PR.estado.conexoes.instagram === 'ok'));
  PR.temVoz = () => ['eleven', 'vibi'].some((k) => PR.estado.conexoes[k] === 'ok');

  /* ---------- Datas ---------- */
  PR.dia = (desloca = 0) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + desloca);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  PR.data = (iso) => new Date(iso + 'T12:00:00');
  PR.agora = () => new Date().toTimeString().slice(0, 5);
  PR.dataCurta = (iso) => {
    if (iso === PR.dia()) return 'hoje';
    if (iso === PR.dia(1)) return 'amanhã';
    if (iso === PR.dia(-1)) return 'ontem';
    return PR.data(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  };
  PR.quando = (v) => `${PR.dataCurta(v.dia)}, ${v.hora}`;
  PR.passou = (v) => v.dia < PR.dia() || (v.dia === PR.dia() && v.hora <= PR.agora());

  /* ---------- Ritmo: de 1 a 60 vídeos por dia, espalhados entre duas horas ---------- */
  const min = (h) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
  const hora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  PR.MAX_DIA = 60;
  PR.horarios = (n, das, ate) => {
    const r = PR.estado ? PR.estado.ritmo : { n: 5, das: '08:00', ate: '21:00' };
    if (!n && !das && PR.nuvem.ativo && PR.nuvem.horarios().length) return PR.nuvem.horarios();
    const a = min(das || r.das), b = min(ate || r.ate);
    n = n || r.n;
    if (n === 1) return [hora(Math.round((a + b) / 2 / 30) * 30)];
    const vao = (b - a) / (n - 1), passo = vao >= 60 ? 30 : vao >= 15 ? 5 : 1; /* hora redonda quando cabe */
    return Array.from({ length: n }, (_, i) => hora(Math.min(b, Math.round((a + i * vao) / passo) * passo)));
  };
  PR.vagasLivres = (max = 6, menos) => {
    const fora = [], agora = PR.agora(), hs = PR.horarios();
    const cheias = new Set(PR.estado.videos.filter((v) => v.dia && v !== menos).map((v) => v.dia + v.hora));
    const folga = PR.nuvem.ativo ? PR.nuvem.folga() : 0;
    for (let i = 0; i < 120 && fora.length < max; i++) {
      const d = PR.dia(i), doDia = folga ? PR.estado.videos.filter((v) => v.dia === d && v.hora && v !== menos).map((v) => min(v.hora)) : [];
      for (const h of hs) {
        if ((i === 0 && h <= agora) || cheias.has(d + h) || doDia.some((m) => Math.abs(m - min(h)) < folga)) continue;
        fora.push({ dia: d, hora: h });
        if (fora.length >= max) break;
      }
    }
    return fora;
  };

  /* ---------- As quatro pessoas da demonstração ---------- */
  const TUDO_OK = { claude: 'ok', drive: 'ok', eleven: 'ok', vibi: 'falta', instagram: 'falta' };
  /* O que o Claude entendeu de alguns exemplos, no formato da skill analisar-referencia */
  const an = (tela, tipo, por_que, passos, copiar, resto) => ({ gancho: { tela, tipo, por_que }, estrutura: passos.map(([de, funcao, como]) => ({ de, funcao, como })), copiar, ...resto });
  const ANALISES = {
    aviao: an('O avião já no ar, em cima de quem fala', 'Medo comum com resposta inesperada', 'Quem voa já pensou nisso, e a resposta fica para depois.', [[0, 'Pergunta que assusta', 'A coisa já na tela, sem apresentação'], [2, 'Resposta em uma frase', 'A imagem mostra o ar segurando a asa'], [5, 'O que aconteceria sem isso', 'Imagem mais perto'], [7, 'Frase que fecha', 'Volta à primeira imagem']], ['Perguntar antes de explicar', 'A emenda esfumaçada entre as duas telas'], { visual: 'Imagem real em cima, a pessoa embaixo', legenda: 'Branca, na emenda, poucas palavras por vez' }),
    'obra-ferragem': an('Dois personagens no meio da obra', 'Susto', 'O problema vem antes de qualquer explicação.', [[0, 'Aviso de perigo', 'O personagem já está falando'], [3, 'O que está errado', 'A ferragem aparece de perto'], [9, 'Como se resolve', 'A peça certa entra no lugar']], ['Começar no meio da cena', 'Mostrar a peça na palavra que fala dela'], { visual: '3D limpo, poucas cores', legenda: 'Curta, com a palavra forte colorida' }),
    equipe: an('Uma pessoa com pressa, numa sala', 'Problema com prazo e dinheiro', 'Tem um valor e um dia. Dá para sentir o aperto sem saber do que se trata.', [[0, 'Problema com prazo', 'A pessoa fala direto com quem assiste'], [3, 'A virada', 'A equipe entra na sala'], [12, 'Cada um mostra a sua parte', 'Uma cena para cada um'], [45, 'O fim responde a primeira frase', 'De volta à mesma sala']], ['Um número e um prazo na primeira frase', 'Terminar no lugar em que começou'], { visual: '3D com personagens', legenda: 'Poucas palavras por vez' }),
    wifi: an('A tela da internet, em neon', 'Resultado que parece impossível', 'Mostra o resultado antes de dizer como.', [[0, 'O resultado', 'O número já na tela'], [4, 'Como estava antes', 'A tela escurece'], [10, 'Os passos', 'Um por vez'], [36, 'O depois', 'Os dois lados na mesma tela']], ['Resultado primeiro, explicação depois', 'O antes e o depois lado a lado'], { visual: 'Neon no escuro', legenda: 'Clara, com brilho na palavra forte' }),
    mapa: an('Um link grande no meio da tela', 'Segredo', 'Promete algo escondido numa coisa que a pessoa já usa.', [[0, 'A promessa', 'O link já na tela'], [4, 'O segredo', 'Aproxima na parte que importa'], [12, 'O exemplo', 'Mostra funcionando']], ['Aproximar na palavra importante'], { visual: '2D, com zoom', legenda: 'A palavra forte colorida' }),
    pdf: an('Um arquivo com um aviso em cima', 'Alerta', 'Diz para parar de fazer uma coisa que todo mundo faz.', [[0, 'O alerta', 'O aviso bate na tela'], [5, 'O motivo', 'O exemplo do erro'], [20, 'O jeito certo', 'Passo a passo']], ['Alertar antes de ensinar'], { visual: '2D, com o exemplo na tela', legenda: 'Embaixo, curta' }),
    carrossel: { formato: 'carrossel', gancho: { tela: 'Frase enorme em cima, muro pela metade embaixo', tipo: 'Prejuízo antes de começar', por_que: 'Diz que o dinheiro já foi embora e não conta como.' }, estrutura: [[1, 'O prejuízo', 'Uma frase só, letra gigante'], [2, 'A virada', 'Tira a culpa de quem todo mundo culpa'], [3, 'Um erro por slide', 'Número grande e o desenho do erro'], [6, 'O que fazer', 'Quatro passos curtos'], [7, 'Pergunta fácil', 'Dá para responder com um número']].map(([slide, funcao, como]) => ({ slide, funcao, como })), copiar: ['Uma ideia por slide', 'O desenho mostra o erro, sem precisar ler'], visual: 'Fundo chapado que troca de cor, letra grossa, desenho com contorno' },
    leis: an('O número grande e os objetos em 3D', 'Lista com número', 'O número diz quanto a pessoa leva.', [[0, 'O número da lista', 'Ele já aparece grande'], [3, 'Um item por vez', 'Cada um com o seu objeto'], [24, 'O que fazer com a lista', 'Todos juntos na tela']], ['Um objeto para cada item'], { visual: '3D colorido', legenda: 'Curta' })
  };
  const ref = (id, titulo, formato, clipe, dur, pasta, gostei = [], nota = '', fala = '') => ({ id, titulo, formato, clipe, dur, pasta, gostei, nota, fala, origem: 'Instagram', link: '', analise: ANALISES[clipe] || null });

  /* Resposta automática: gatilho, palavras (nenhuma = qualquer mensagem), texto, botão, link, resposta no comentário */
  const dm = (quando, palavras, texto, botao = '', link = '', publica = '', enviadas = 0) => ({ quando, palavras, onde: '', texto, botao, link, publica, enviadas });
  PR.DM_MODELOS = [
    { id: 'link', nome: 'Mandar um link', ...dm('comentario', ['quero'], 'Oi! Aqui está o link que você pediu.', 'Abrir', '', 'Te mandei no direct!') },
    { id: 'preco', nome: 'Falar de preço', ...dm('comentario', ['preço', 'valor'], 'Oi! O valor depende do que você precisa. Me conta um pouco?', '', '', 'Te chamei no direct!') },
    { id: 'horario', nome: 'Marcar horário', ...dm('direct', ['agendar', 'horário'], 'Oi! Escolha o melhor horário por aqui.', 'Ver horários') },
    { id: 'duvida', nome: 'Receber quem chama', ...dm('direct', [], 'Oi! Recebi sua mensagem. Me conta como posso ajudar?') }
  ];

  const PESSOAS = {
    obra: {
      nome: 'Obra', quem: 'Mostra como a obra funciona. 10 vídeos por dia.',
      ritmo: { n: 10, das: '07:00', ate: '21:00' },
      marca: { arroba: 'obra.exemplo', nicho: 'Construção civil', publico: 'Quem vai construir ou reformar', tom: ['Direto', 'Próximo'], cores: ['#FFB020', '#FFFFFF'] },
      pastas: ['Obra', 'Eu falando'], sobre: { Obra: 'como fazer cada etapa de uma obra', 'Eu falando': 'erros que encarecem a obra' },
      refs: [
        ref('r1', 'Por que o avião não cai sem motor', 'dividida', 'aviao', 9, 'Eu falando', ['Texto', 'Jeito de explicar', 'Transição'], 'A divisão da tela esfumaçada', 'Por que o avião não cai quando o motor para? Porque quem segura o avião é a asa. Sem motor, ele vira um planador, e desce devagar até a pista.'),
        ref('r2', 'Concreto não seca, endurece', '2d', 'obra-laje', 19, 'Obra', ['Ritmo', 'Legenda']),
        ref('r3', 'Chefe, a laje vai cair!', '3d', 'obra-ferragem', 15, 'Obra', ['Abertura', 'Visual']),
        ref('r4', 'Desenho simples, cor forte', '2d', 'bombar', 29, 'Obra', ['Visual']),
        ref('r5', 'Três erros antes do primeiro tijolo', 'carrossel', 'carrossel', 0, 'Obra', ['Capa', 'Visual']),
        { ...ref('y1', 'Quanto a assinatura custa por ano', '2d', 'yt-2d', 11, 'Obra', ['Ritmo', 'Visual']), destino: 'youtube', origem: 'YouTube' },
        { ...ref('y2', 'Tênis branco amarelou?', 'dividida', 'yt-dividida', 9, 'Eu falando', ['Transição']), destino: 'youtube', origem: 'YouTube' }
      ],
      brutos: [['Falando na obra', 'obra-bruto1', 9], ['Explicando a parede', 'obra-bruto2', 10]],
      feitos: [['Por que a laje não cai', 'dividida', 'obra-dividida'], ['O erro que racha a casa', '2d', 'obra-fundacao'], ['Sua obra ficou cara antes do primeiro tijolo', 'carrossel', 'carrossel'], ['Chefe, a laje vai cair!', '3d', 'obra-ferragem'], ['Quanto tempo o concreto precisa', '2d', 'obra-laje']],
      dms: [
        dm('comentario', ['planilha'], 'Oi! Aqui está a planilha para somar o material da sua obra.', 'Abrir planilha', 'https://exemplo.com/planilha', 'Te mandei no direct!', 214),
        dm('direct', [], 'Oi! Já vi sua mensagem. Me conta: é construção ou reforma, e em qual cidade?', '', '', '', 86)],
      dmsClaude: {
        link: dm('comentario', ['quero'], 'Oi! Este é o passo a passo que mostrei no vídeo.', 'Ver passo a passo', '[seu link]', 'Mandei no seu direct!'),
        preco: dm('comentario', ['orçamento', 'preço'], 'Oi! O valor depende do tamanho e do terreno. Me manda a cidade e a metragem que eu te passo uma ideia.', '', '', 'Te chamei no direct!'),
        horario: dm('direct', ['visita'], 'Oi! Para marcar a visita, escolha o melhor dia por aqui.', 'Escolher dia', '[seu link]', ''),
        duvida: dm('story', [], 'Boa pergunta! Me conta em que etapa está a sua obra que eu te respondo.', '', '', '') },
      temas: ['Como fazer uma fundação', 'Como nivelar o contrapiso', 'Quando tirar a escora da laje', 'Como calcular tijolo sem sobrar', 'Impermeabilizar antes do piso', 'O erro que racha a parede', 'Como escolher a areia certa', 'Quantos sacos de cimento por metro', 'Como não errar o nível da porta', 'O que olhar antes de pagar o pedreiro', 'Telhado: qual inclinação usar', 'Como passar o cano sem quebrar tudo'],
      roteiro: ['A parede que ninguém deveria encostar', 'dividida', 'Você já reparou que o pedreiro nunca encosta a parede no muro do vizinho? Não é capricho. É que cada parede se mexe de um jeito. Quando uma puxa a outra, racha. Deixe dois centímetros de folga e a sua casa agradece.']
    },
    estetica: {
      nome: 'Clínica de estética', quem: 'Explica tratamentos e tira dúvidas. 5 vídeos por dia.',
      ritmo: { n: 5, das: '09:00', ate: '20:00' },
      marca: { arroba: 'clinica.exemplo', nicho: 'Estética facial', publico: 'Mulheres que querem cuidar da pele sem exagero', tom: ['Próximo', 'Técnico'], cores: ['#E59A8B', '#FFF4EE'] },
      pastas: ['Tratamentos', 'Dúvidas'], sobre: { Tratamentos: 'como funciona cada tratamento da clínica', 'Dúvidas': 'perguntas que as clientes fazem' },
      refs: [
        ref('r1', 'O laser visto de perto', 'dividida', 'pele-laser', 12, 'Tratamentos', ['Visual', 'Ritmo'], 'A pele em corte, com a luz descendo'),
        ref('r2', 'Rotina em três passos', '2d', 'pele-pincel', 17, 'Dúvidas', ['Jeito de explicar', 'Legenda']),
        ref('r3', 'Claro e direto', '2d', 'fone', 11, 'Dúvidas', ['Visual', 'Abertura']),
        { ...ref('y1', 'Tênis branco amarelou?', 'dividida', 'yt-dividida', 9, 'Dúvidas', ['Jeito de explicar']), destino: 'youtube', origem: 'YouTube' }
      ],
      brutos: [['Falando da rotina', 'pele-bruto', 9]],
      feitos: [['Laser dói? A verdade em 20 segundos', '2d', 'pele-anim'], ['O laser visto de perto', 'dividida', 'pele-laser'], ['Rotina de noite em três passos', '2d', 'pele-pincel']],
      dms: [
        dm('comentario', ['rotina'], 'Oi! Esta é a rotina de noite que mostrei no vídeo, passo a passo.', 'Ver a rotina', 'https://exemplo.com/rotina', 'Prontinho, está no seu direct!', 173),
        dm('story', [], 'Oi! Que bom que você chamou. Quer saber de algum tratamento específico?', '', '', '', 64)],
      dmsClaude: {
        link: dm('comentario', ['quero'], 'Oi! Aqui está o guia de cuidados com a pele que prometi no vídeo.', 'Abrir o guia', '[seu link]', 'Te mandei no direct!'),
        preco: dm('comentario', ['valor', 'preço'], 'Oi! O valor muda conforme a avaliação da sua pele. Quer marcar uma conversa para ver o seu caso?', '', '', 'Te chamei no direct!'),
        horario: dm('direct', ['agendar', 'horário'], 'Oi! Escolha o dia da sua avaliação por aqui.', 'Ver horários', '[seu link]', ''),
        duvida: dm('direct', ['dói', 'sessões'], 'Boa pergunta! Isso muda de pele para pele. Me conta qual tratamento você viu que eu explico.', '', '', '') },
      temas: ['Laser dói?', 'Quantas sessões até ver diferença', 'O que não fazer depois do peeling', 'Protetor solar dentro de casa', 'Limpeza de pele: de quanto em quanto tempo', 'Melasma tem cura?', 'Ácido no verão: pode?', 'O que perguntar antes de fechar um tratamento', 'Pele oleosa também precisa de hidratante', 'Como preparar a pele para uma festa'],
      roteiro: null
    },
    advocacia: {
      nome: 'Advocacia', quem: 'Comenta notícia em tela dividida. 3 vídeos por dia.',
      ritmo: { n: 3, das: '08:00', ate: '19:00' },
      marca: { arroba: 'advocacia.exemplo', nicho: 'Direito do consumidor', publico: 'Quem teve um problema com uma empresa', tom: ['Sério', 'Direto'], cores: ['#C9A25D', '#FFFFFF'] },
      pastas: ['Notícias', 'Explicação'], sobre: { 'Notícias': 'notícias que mexem com o direito do consumidor', 'Explicação': 'direitos que pouca gente conhece' },
      refs: [
        ref('r1', 'Comentando a manchete do dia', 'noticia', 'adv-noticia', 10, 'Notícias', ['Abertura', 'Visual', 'Ritmo'], 'A manchete parada em cima, com o trecho marcado'),
        ref('r2', 'Balança e uma frase forte', '2d', 'adv-balanca', 20, 'Explicação', ['Abertura', 'Texto']),
        { ...ref('y1', 'Os três primeiros segundos', 'noticia', 'yt-noticia', 9, 'Notícias', ['Visual']), destino: 'youtube', origem: 'YouTube' }
      ],
      brutos: [['Comentário gravado no escritório', 'adv-bruto', 9]],
      feitos: [['Comprou pela internet e se arrependeu?', 'noticia', 'adv-noticia'], ['Produto com defeito: qual é o prazo', '2d', 'adv-balanca']],
      dms: [
        dm('comentario', ['modelo'], 'Oi! Este é o modelo de reclamação por escrito que citei no vídeo.', 'Abrir o modelo', 'https://exemplo.com/modelo', 'Enviei no seu direct.', 97),
        dm('direct', [], 'Oi! Recebemos sua mensagem. Conte em poucas linhas o que aconteceu e quando foi. Não mande documentos por aqui.', '', '', '', 41)],
      dmsClaude: {
        link: dm('comentario', ['quero'], 'Oi! Aqui está a explicação completa do tema do vídeo.', 'Ler a explicação', '[seu link]', 'Enviei no seu direct.'),
        preco: dm('direct', ['valor', 'consulta'], 'Oi! Os detalhes da consulta são passados pelo escritório. Qual é a sua cidade e o assunto?', '', '', ''),
        horario: dm('direct', ['atendimento'], 'Oi! Para falar com o escritório, escolha um horário por aqui.', 'Ver horários', '[seu link]', ''),
        duvida: dm('story', [], 'Oi! Cada caso tem um detalhe. Me conta o que aconteceu, sem mandar documentos por aqui.', '', '', '') },
      temas: ['Voo cancelado: o que você pode pedir', 'Nome sujo por dívida paga', 'Cobrança que você não reconhece', 'Produto com defeito: quem troca?', 'Plano de saúde negou o exame', 'Multa para cancelar internet', 'Entrega atrasou: seus direitos', 'Veio o produto errado: e agora?'],
      roteiro: ['Comprei e me arrependi', 'noticia', 'Comprou pela internet e se arrependeu? Você pode devolver em até sete dias, mesmo sem defeito. Guarde o comprovante, avise a loja por escrito e peça o dinheiro de volta. Salva este vídeo para quando precisar.']
    },
    criador: {
      nome: 'Criador de animação', quem: 'Pega um assunto e faz animação. 40 vídeos por dia.',
      ritmo: { n: 40, das: '07:00', ate: '23:00' },
      marca: { arroba: 'estudio.exemplo', nicho: 'Conteúdo com IA', publico: 'Quem quer usar IA no trabalho', tom: ['Direto', 'Divertido'], cores: ['#FF6A1A', '#FFFFFF'] },
      conexoes: { ...TUDO_OK, instagram: 'ok' },
      pastas: ['2D', '3D', 'Ganchos'], sobre: { '2D': 'ferramentas de IA', '3D': 'histórias de quem usa IA', Ganchos: '' },
      refs: [
        ref('r1', 'Desenho simples, cor forte', '2d', 'bombar', 29, '2D', ['Visual', 'Abertura'], '', 'O Claude sabe o que vai bombar antes de bombar.'),
        ref('r2', 'Quadrinho que explica', '2d', 'concorrente', 65, '2D', ['Jeito de explicar', 'Visual'], '', 'Seu concorrente está crescendo e você aí, sem saber o que postar.'),
        ref('r3', 'Três mapas, um apresentador', '3d', 'mapas', 45, '3D', ['Abertura', 'Ritmo'], '', 'Três mapas para programar: um muito bom e um surreal.'),
        ref('r4', 'Reunião que vira equipe', '3d', 'equipe', 54, '3D', ['Texto', 'Visual'], '', 'Eu preciso de mil reais até sexta.'),
        ref('r5', 'Neon no escuro', '2d', 'wifi', 42, 'Ganchos', ['Abertura'], '', 'O Claude deixou o meu Wi-Fi mais rápido.'),
        ref('r6', 'Lista rápida com números na tela', '2d', 'youtube', 60, 'Ganchos', ['Ritmo', 'Legenda'], '', 'Está todo mundo usando IA para automatizar o canal.'),
        { ...ref('y1', 'Quanto a assinatura custa por ano', '2d', 'yt-2d', 11, 'Ganchos', ['Ritmo', 'Visual']), destino: 'youtube', origem: 'YouTube' },
        { ...ref('y2', 'O primeiro vídeo parece difícil', '3d', 'yt-3d', 9, '3D', ['Visual']), destino: 'youtube', origem: 'YouTube' }
      ],
      brutos: [],
      feitos: [['O fim da ligação fria', '2d', 'fone'], ['Gênia por acaso', '3d', 'genia'], ['O aluguel vence amanhã', '3d', 'aluguel'], ['O GitHub virou mapa', '2d', 'mapa'], ['PDF deixa a IA mais lenta', '2d', 'pdf'], ['18 leis para o seu site', '3d', 'leis'], ['Wi-Fi mais rápido com IA', '2d', 'wifi'], ['Esquece o Jarvis', '2d', 'ultron'], ['O que vai bombar neste mês', '2d', 'bombar'], ['A IA que olha o concorrente', '2d', 'concorrente'], ['Três mapas para o projeto', '3d', 'mapas'], ['IA no seu canal', '2d', 'youtube']],
      dms: [
        dm('comentario', ['prompt'], 'Aqui está o prompt do vídeo, pronto para colar.', 'Copiar o prompt', 'https://exemplo.com/prompt', 'Já está no seu direct!', 1284),
        dm('comentario', ['lista'], 'Esta é a lista com todas as ferramentas que mostrei.', 'Abrir a lista', 'https://exemplo.com/lista', 'Mandei no direct!', 642)],
      dmsClaude: {
        link: dm('comentario', ['quero'], 'Oi! Aqui está o que mostrei no vídeo.', 'Abrir', '[seu link]', 'Já está no seu direct!'),
        preco: dm('direct', ['preço', 'curso'], 'Oi! Antes de te passar os valores: você quer usar IA no trabalho ou criar conteúdo?', '', '', ''),
        horario: dm('direct', ['reunião'], 'Oi! Escolha um horário para a gente conversar.', 'Ver horários', '[seu link]', ''),
        duvida: dm('story', [], 'Oi! Me conta qual ferramenta você está usando que eu te ajudo.', '', '', '') },
      temas: ['A IA que lê contrato em um minuto', 'Seu e-mail respondido antes do café', 'Planilha que se preenche sozinha', 'O pedido que economiza duas horas', 'IA para quem vende bolo', 'Como achar cliente sem ligar', 'O site pronto em uma tarde', 'Reunião de uma hora em cinco linhas', 'O estagiário que não dorme', 'Sua agenda sem buraco', 'Três perguntas antes de assinar IA', 'O erro de quem copia e cola'],
      roteiro: null
    }
  };
  PR.PESSOAS = PESSOAS;
  PR.pessoa = () => PESSOAS[PR.estado.cenario] || PESSOAS.obra;

  /* Monta a agenda de cada pessoa em volta de hoje, no ritmo dela */
  function agenda(p) {
    const hs = PR.horarios(p.ritmo.n, p.ritmo.das, p.ritmo.ate), agora = PR.agora(), fora = [];
    let k = 0, a = 0;
    const novo = (estado, extra) => { // quem espera aprovação aparece grande: ali o título é sempre o do próprio vídeo
      const n = estado === 'aprovar' ? a++ : k, [titulo, formato, clipe] = p.feitos[n % p.feitos.length];
      const t = estado === 'aprovar' && n < p.feitos.length ? titulo : p.temas[k % p.temas.length];
      fora.push({ id: 'v' + ++k, titulo: t, fala: `${t}. Veja até o fim.`, formato, clipe, estado, ...extra });
    };
    hs.forEach((h, i) => { if (h <= agora) novo('publicado', { dia: PR.dia(), hora: h, m: numeros(k) }); else if (i < hs.length - Math.ceil(hs.length / 5)) novo('agendado', { dia: PR.dia(), hora: h }); });
    hs.forEach((h, i) => { if (i % 2 === 0) novo('publicado', { dia: PR.dia(-1), hora: h, m: numeros(k) }); });
    hs.forEach((h, i) => { if (i < hs.length / 3) novo('agendado', { dia: PR.dia(1), hora: h }); });
    for (let i = 0; i < Math.min(12, Math.max(2, Math.round(p.ritmo.n / 2.5))); i++) novo('aprovar');
    fora.push({ id: 'p1', titulo: p.temas.at(-1), fala: '', formato: p.feitos[0][1], clipe: p.feitos[0][2], estado: 'produzindo', pct: 46 });
    if (p.ritmo.n > 5) fora.push({ id: 'p2', titulo: p.temas.at(-2), fala: '', formato: p.feitos[1][1], clipe: p.feitos[1][2], estado: 'produzindo', pct: 0 });
    if (p.roteiro) fora.push({ id: 'g1', titulo: p.roteiro[0], formato: p.roteiro[1], fala: p.roteiro[2], clipe: null, estado: 'gravar' });
    return fora;
  }
  const numeros = (k) => ({ alcance: 4200 + ((k * 7919) % 15000), curtidas: 300 + ((k * 613) % 1600), salvos: 40 + ((k * 97) % 640), comentarios: 5 + ((k * 13) % 44) });

  const comentarios = () => [
    { id: 'c1', nome: 'Bia', arroba: '@bia.exemplo', video: 'v1', texto: 'Colei no meu site e já mudou tudo. Tem mais?', novo: true, respostas: [] },
    { id: 'c2', nome: 'Caio', arroba: '@caio.exemplo', video: 'v2', texto: 'Serve para quem está começando?', novo: true, respostas: [] },
    { id: 'c3', nome: 'Rafa', arroba: '@rafa.exemplo', video: 'v3', texto: 'Nunca entendi isso, agora entendi.', novo: true, respostas: [] },
    { id: 'c4', nome: 'Lu', arroba: '@lu.exemplo', video: 'v1', texto: 'Qual você usa mais?', novo: false, respostas: ['A primeira. É a mais simples.'] }
  ];

  const copia = (x) => JSON.parse(JSON.stringify(x));
  PR.vazio = () => ({
    movimento: true, ritmo: { n: 3, das: '08:00', ate: '21:00' },
    marca: { arroba: '', nicho: '', publico: '', tom: [], cores: ['#FF6A1A', '#FFFFFF'] },
    conexoes: { claude: 'falta', drive: 'falta', eleven: 'falta', vibi: 'falta', instagram: 'falta' },
    pasta: null, videos: [], refs: [], pastas: [], sobre: {}, brutos: [], comentarios: [], docs: {}, motivos: {}, rascunho: null, postados: {}, dms: [], dmPedido: null, ig: {}, estilo: {}
  });
  PR.cenario = (qual) => {
    const base = { ...PR.vazio(), logado: true, cenario: qual };
    if (qual === 'novo') return base;
    const p = copia(PESSOAS[qual] || PESSOAS.obra);
    Object.assign(base, {
      ritmo: p.ritmo, marca: p.marca, estilo: p.estilo || {}, conexoes: p.conexoes || { ...TUDO_OK }, pasta: 'Painel de Reels',
      videos: agenda(p), refs: p.refs, pastas: p.pastas, sobre: p.sobre, comentarios: comentarios(),
      dms: p.dms.map((d, i) => ({ ...d, id: 'd' + i, ligada: (p.conexoes || TUDO_OK).instagram === 'ok' })),
      brutos: p.brutos.map(([nome, clipe, dur], i) => ({ id: 'b' + i, nome, clipe, dur }))
    });
    if (qual === 'problemas') {
      base.conexoes.eleven = 'erro'; base.conexoes.claude = 'erro';
      base.videos.push({ id: 'x1', titulo: 'Como nivelar o contrapiso', fala: '', formato: '2d', clipe: null, estado: 'produzindo', pct: 0, erro: 'O crédito da voz acabou no meio.' });
    }
    return base;
  };
  /* O que "chega" quando se cola um link na demonstração */
  PR.CHEGADAS = [
    ref('', 'Zoom na palavra importante', '2d', 'mapa', 36, '', [], '', 'Todo link do GitHub tem um segredo.'),
    ref('', 'Alerta com exemplo na tela', '2d', 'pdf', 65, '', [], '', 'Nunca mais mande um PDF para a IA sem fazer isso aqui.'),
    ref('', 'Lista animada em 3D', '3d', 'leis', 27, '', [], '', 'Dezoito leis de UX para colar no prompt do seu site.'),
    ref('', 'Antes e depois em neon', '2d', 'wifi', 42, '', [], '', 'O Claude deixou o meu Wi-Fi mais rápido.')
  ];

  /* ---------- Configuração: só o que falta de verdade para produzir ---------- */
  PR.passos = () => {
    const c = PR.estado.conexoes, m = PR.estado.marca;
    return [
      { id: 'drive', nome: 'Google Drive', feito: c.drive === 'ok', rota: '#/conexoes?abrir=drive' },
      { id: 'claude', nome: 'Claude', feito: c.claude === 'ok', rota: '#/conexoes?abrir=claude' },
      { id: 'marca', nome: 'Sua marca', feito: !!(m.arroba && m.nicho), rota: '#/conexoes?foco=marca' },
      { id: 'voz', nome: 'Voz', feito: PR.temVoz(), rota: '#/conexoes?abrir=eleven' }
    ];
  };

  /* Problemas são calculados a partir do estado: resolveu a causa, o aviso some sozinho */
  PR.problemas = () => {
    const N = PR.nuvem, s = PR.estado, fora = N.ativo && N.dentro ? N.avisos() : [], parados = s.videos.filter((v) => v.estado === 'produzindo' && v.erro);
    if (PR.acervo.real && PR.acervo.fora) fora.unshift({ titulo: /parou/.test(PR.acervo.fora) ? 'O painel parou de responder' : 'Sem acesso ao Drive', texto: /parou/.test(PR.acervo.fora) ? 'Abra de novo pelo arquivo “Abrir painel”. Nada foi perdido.' : PR.acervo.fora, acao: 'Como resolver', rota: /parou/.test(PR.acervo.fora) ? '#/docs?g=guia' : '#/conexoes?abrir=drive' });
    if (s.conexoes.claude === 'erro') fora.push({ titulo: 'O Claude parou de responder', texto: 'Seus pedidos estão guardados e continuam assim que ele voltar.', acao: 'Ligar de novo', rota: '#/conexoes?abrir=claude' });
    if (s.conexoes.instagram === 'erro' && !N.ativo) fora.push({ titulo: 'O Instagram desconectou', texto: 'As mensagens automáticas pararam. Gere outra chave e cole em Conexões.', acao: 'Reconectar', rota: '#/conexoes?abrir=instagram' });
    ['eleven', 'vibi'].filter((k) => s.conexoes[k] === 'erro').forEach((k) => fora.push(s.motivos[k] === 'chave'
      ? { titulo: `A chave do ${PR.SERVICOS[k].nome} não funcionou`, texto: 'Confira se copiou inteira, ou crie outra.', acao: 'Ver a chave', rota: `#/conexoes?abrir=${k}` }
      : { titulo: `O crédito do ${PR.SERVICOS[k].nome} acabou`, texto: 'Os vídeos saem só com legenda até você recarregar por lá.', acao: 'Resolver', rota: `#/conexoes?abrir=${k}` }));
    if (parados.length) fora.push({ titulo: parados.length === 1 ? `“${parados[0].titulo}” parou no meio` : `${PR.contar(parados)} pararam no meio`, texto: parados[0].erro, acao: 'Ver', rota: `#/videos?abrir=${parados[0].id}` });
    return fora;
  };
})();
