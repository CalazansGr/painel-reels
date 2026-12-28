/* Dados fictícios e regras simples do protótipo. Nada aqui vem de um serviço real. */
(function () {
  'use strict';

  PR.ESTADOS = [
    ['ideia', 'Ideia'],
    ['produzindo', 'Produzindo'],
    ['aprovar', 'Aprovar'],
    ['agendado', 'Agendado'],
    ['publicado', 'Publicado']
  ];
  PR.nomeEstado = (s) => (PR.ESTADOS.find((e) => e[0] === s) || [])[1];

  /* Formatos: [id, nome, o que é, ícone, clipe de exemplo, clipe do vídeo pronto] */
  PR.FORMATOS = [
    ['animacao', 'Animação', 'Desenhos contam a sua ideia', 'camada', 'bombar', 'fone'],
    ['dividida', 'Tela dividida', 'Você embaixo, animação em cima', 'filme', 'dividida', 'dividida'],
    ['novelinha', 'Novelinha', 'Uma conversa encenada', 'comentario', 'genia', 'genia'],
    ['noticia', 'Tela dividida: notícia', 'Você comenta uma notícia', 'jornal', 'noticia', 'noticia'],
    ['lifestyle', 'Vídeo com música', 'Sem fala: cenas do seu dia', 'musica', 'jet', 'jet']
  ];
  PR.formato = (id) => PR.FORMATOS.find((f) => f[0] === id) || PR.FORMATOS[0];

  /* Estilos que existem dentro de Animação: [id, nome, o que é, clipe] */
  PR.ESTILOS = [
    ['claro', 'Claro e direto', 'Fundo branco, uma ideia por vez', 'fone'],
    ['vetor', 'Vetor colorido', 'Cor forte e traço limpo', 'bombar'],
    ['3d', 'Personagem 3D', 'Um apresentador conduz', 'leis'],
    ['neon', 'Neon no escuro', 'Fundo escuro, luz no que importa', 'wifi'],
    ['quadrinho', 'Quadrinho', 'Contorno grosso, papel bege', 'concorrente'],
    ['camera', 'Câmera viva', 'A tela se move com a fala', 'mapa']
  ];
  /* Vídeo que veio do Drive ainda não tem formato: mostra a pasta */
  PR.rotuloRef = (x) => (x.formato ? PR.formato(x.formato)[1] : x.pasta || x.origem);
  PR.nomeEstilo = (v) => { const e = v.formato === 'animacao' && PR.ESTILOS.find((x) => x[0] === v.estilo); return PR.formato(v.formato)[1] + (e ? `, ${e[1].toLowerCase()}` : ''); };
  PR.GOSTOS = ['Abertura', 'Ritmo', 'Legenda', 'Visual', 'Assunto', 'Jeito de falar', 'Música'];
  PR.PASTAS = ['Referências', 'Vídeos brutos', 'Vídeos prontos'];

  PR.SERVICOS = {
    claude: { nome: 'Claude', papel: 'Escreve e monta seus vídeos', tipo: 'conta', icone: 'criar', essencial: true },
    drive: { nome: 'Google Drive', papel: 'Referências, brutos e prontos', tipo: 'conta', icone: 'pasta' },
    eleven: { nome: 'ElevenLabs', papel: 'Voz da narração', tipo: 'chave', icone: 'microfone' },
    voice: { nome: 'Voice Studio', papel: 'Outra opção de voz', tipo: 'chave', icone: 'microfone' },
    vibi: { nome: 'Vibi.pro', papel: 'Ferramenta opcional', tipo: 'chave', icone: 'varinha' },
    instagram: { nome: 'Instagram', papel: 'Opcional: postar, métricas, comentários', tipo: 'conta', icone: 'instagram' }
  };
  PR.ROTULO_CONEXAO = { ok: 'Conectado', falta: 'Falta conectar', erro: 'Deu erro' };

  /* ---------- Datas ---------- */
  PR.dia = (desloca = 0) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + desloca);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  PR.data = (iso) => new Date(iso + 'T12:00:00');
  PR.dataCurta = (iso) => {
    if (iso === PR.dia()) return 'hoje';
    if (iso === PR.dia(1)) return 'amanhã';
    if (iso === PR.dia(-1)) return 'ontem';
    return PR.data(iso).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  };
  /* Horários do dia, espalhados entre 8h e 21h */
  PR.horarios = (n) => Array.from({ length: n }, (_, i) => {
    const m = n === 1 ? 12 * 60 : Math.round((8 * 60 + (i * 13 * 60) / (n - 1)) / 30) * 30;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  });
  PR.vagasLivres = (max = 6) => {
    const fora = [];
    const agora = new Date().toTimeString().slice(0, 5);
    for (let i = 0; i < 21 && fora.length < max; i++) {
      const d = PR.dia(i);
      for (const h of PR.horarios(PR.estado.porDia)) {
        if (i === 0 && h <= agora) continue;
        if (!PR.estado.videos.some((v) => v.dia === d && v.hora === h)) fora.push({ dia: d, hora: h });
        if (fora.length >= max) break;
      }
    }
    return fora;
  };

  /* ---------- Conteúdo inicial ---------- */
  const v = (id, titulo, fala, formato, clipe, estado, extra = {}) => ({ id, titulo, fala, formato, clipe, estado, ...extra });

  const videos = () => {
    const h = PR.horarios(5);
    return [
      v('v01', 'Três telas que todo site precisa', 'Seu site precisa de três telas. A terceira quase ninguém faz.', 'animacao', null, 'ideia', { estilo: 'vetor' }),
      v('v02', 'Um dia gravando só com os óculos', 'Sem fala, só música.', 'lifestyle', null, 'ideia'),
      v('v03', 'O cliente pediu para ontem', 'Claude, o cliente quer trinta vídeos até sexta.', 'novelinha', null, 'ideia'),
      v('v04', 'PDF deixa a IA mais lenta', 'Nunca mais mande um PDF para a IA sem fazer isso aqui.', 'dividida', 'pdf', 'produzindo', { pct: 62 }),
      v('v05', 'O que vai bombar neste mês', 'O Claude sabe o que vai bombar antes de bombar.', 'animacao', 'bombar', 'produzindo', { estilo: 'vetor', pct: 24 }),
      v('v06', 'Dia de jet', 'Sem fala, só música.', 'lifestyle', 'jet', 'aprovar'),
      v('v07', 'O fim da ligação fria', 'O Claude acabou de matar a ligação fria.', 'animacao', 'fone', 'aprovar', { estilo: 'claro' }),
      v('v08', 'Gênia por acaso', 'Claude, o cliente acabou de me chamar de gênia.', 'novelinha', 'genia', 'aprovar'),
      v('v09', 'Arrume-se comigo e com o Claude', 'Hoje vocês vão se arrumar comigo e com o Claude.', 'lifestyle', 'arrumar', 'agendado', { dia: PR.dia(0), hora: h[4] }),
      v('v10', 'Wi-Fi mais rápido com IA', 'O Claude deixou o meu Wi-Fi mais rápido.', 'animacao', 'wifi', 'agendado', { estilo: 'neon', dia: PR.dia(1), hora: h[1] }),
      v('v11', 'O aluguel vence amanhã', 'O aluguel vence amanhã. Socorro!', 'novelinha', 'aluguel', 'agendado', { dia: PR.dia(1), hora: h[3] }),
      v('v12', '18 leis para o seu site', 'Dezoito leis de UX para colar no prompt do seu site.', 'animacao', 'leis', 'publicado', { estilo: '3d', dia: PR.dia(0), hora: h[0], m: { alcance: 18420, curtidas: 1312, salvos: 684, comentarios: 47 } }),
      v('v13', 'Paraty pelos óculos', 'Sem fala, só música.', 'lifestyle', 'oculos', 'publicado', { dia: PR.dia(-1), hora: h[2], m: { alcance: 9630, curtidas: 822, salvos: 143, comentarios: 12 } }),
      v('v14', 'A IA que olha o concorrente', 'Seu concorrente está crescendo e você aí, sem saber o que postar.', 'animacao', 'concorrente', 'publicado', { estilo: 'quadrinho', dia: PR.dia(-1), hora: h[4], m: { alcance: 6210, curtidas: 540, salvos: 61, comentarios: 8 } }),
      v('v15', 'O GitHub virou mapa', 'Todo link do GitHub tem um segredo.', 'animacao', 'mapa', 'publicado', { estilo: 'camera', dia: PR.dia(-2), hora: h[1], m: { alcance: 12780, curtidas: 1904, salvos: 212, comentarios: 21 } })
    ];
  };

  const ref = (id, titulo, formato, clipe, dur, fala, gostei = [], pasta = '') => ({ id, titulo, formato, clipe, dur, fala, gostei, pasta, nota: '', origem: 'Instagram' });
  const refs = () => [
    ref('r1', 'Rolê de jet no ritmo da música', 'lifestyle', 'jet', 24, '', ['Ritmo', 'Música'], 'Copiar'),
    ref('r2', 'Três mapas, um apresentador', 'dividida', 'mapas', 45, 'Três mapas para programar: um muito bom e um surreal.', ['Abertura', 'Ritmo'], 'Gancho'),
    ref('r3', 'Reunião que vira equipe', 'novelinha', 'equipe', 54, 'Eu preciso de mil reais até sexta.', ['Jeito de falar', 'Visual'], 'Gancho'),
    ref('r4', 'Lista rápida com números na tela', 'dividida', 'youtube', 60, 'Está todo mundo usando IA para automatizar o canal.', ['Ritmo', 'Legenda']),
    ref('r5', 'Desenho simples, cor forte', 'animacao', 'bombar', 29, 'O Claude sabe o que vai bombar antes de bombar.', ['Visual', 'Abertura'], 'Animação')
  ];
  /* O que o painel sugere, e o que "chega" quando a pessoa cola um link */
  PR.SUGESTOES = [
    ref('s1', 'Apresentador com tela em cima', 'dividida', 'ultron', 38, 'Esquece o Jarvis, criaram o Ultron.'),
    ref('s2', 'Passeio visto pelos óculos', 'lifestyle', 'oculos', 47, ''),
    ref('s3', 'Drama que termina em solução', 'novelinha', 'aluguel', 34, 'O aluguel vence amanhã. Socorro!'),
    ref('s4', 'Quadrinho que explica', 'animacao', 'concorrente', 65, 'Seu concorrente está crescendo e você aí, sem saber o que postar.'),
    ref('s5', 'Comentando uma notícia', 'noticia', 'noticia', 8, 'Eu falo que uso o Claude para tudo na minha vida.'),
    ref('s6', 'Arrume-se comigo', 'lifestyle', 'arrumar', 56, 'Hoje vocês vão se arrumar comigo e com o Claude.')
  ];
  PR.CHEGADAS = [
    ref('', 'Zoom na palavra importante', 'animacao', 'mapa', 36, 'Todo link do GitHub tem um segredo.'),
    ref('', 'Alerta com exemplo na tela', 'dividida', 'pdf', 65, 'Nunca mais mande um PDF para a IA sem fazer isso aqui.'),
    ref('', 'Lista animada em 3D', 'animacao', 'leis', 27, 'Dezoito leis de UX para colar no prompt do seu site.'),
    ref('', 'Antes e depois em neon', 'animacao', 'wifi', 42, 'O Claude deixou o meu Wi-Fi mais rápido.')
  ];

  /* Pasta "Vídeos brutos". Cada gravação combina com um formato. */
  PR.GRAVACOES = [
    { id: 'g1', nome: 'Arrumando para a viagem', clipe: 'bruto', dur: 23, formato: 'dividida' },
    { id: 'g2', nome: 'Passeio de jet, 8 cenas', clipe: 'jet', dur: 24, formato: 'lifestyle' },
    { id: 'g3', nome: 'Falando do assistente de voz', clipe: 'arrumar', dur: 9, formato: 'noticia' }
  ];

  const comentarios = () => [
    { id: 'c1', nome: 'Bia', arroba: '@bia.exemplo', video: 'v12', texto: 'Colei no meu site e já mudou tudo. Tem mais?', novo: true, respostas: [] },
    { id: 'c2', nome: 'Caio', arroba: '@caio.exemplo', video: 'v13', texto: 'Que óculos é esse?', novo: true, respostas: [] },
    { id: 'c3', nome: 'Rafa', arroba: '@rafa.exemplo', video: 'v15', texto: 'Nunca entendi o GitHub, agora entendi.', novo: true, respostas: [] },
    { id: 'c4', nome: 'Lu', arroba: '@lu.exemplo', video: 'v12', texto: 'Qual dessas leis você usa mais?', novo: false, respostas: ['A de Hick: menos opções, decisão mais rápida.'] }
  ];

  /* ---------- Cenários da demonstração ---------- */
  PR.cenario = (qual) => {
    const base = {
      logado: true, movimento: true, porDia: 5, guardar: 'drive',
      marca: { arroba: 'estudio.exemplo', nicho: 'Conteúdo com IA', publico: 'Quem quer postar todo dia sem editar vídeo', tom: ['Direto', 'Próximo'], cores: ['#FF6A1A', '#FFFFFF'] },
      conexoes: { claude: 'ok', drive: 'ok', eleven: 'falta', voice: 'falta', vibi: 'falta', instagram: 'falta' },
      pasta: 'Painel de Reels', videos: videos(), refs: refs(), pastas: ['Animação', 'Copiar', 'Gancho', '3D'], dispensadas: [], comentarios: comentarios(),
      docs: {}, postados: {}, motivos: {}, rascunho: null, cenario: qual
    };
    if (qual === 'novo') {
      Object.assign(base, {
        marca: { arroba: '', nicho: '', publico: '', tom: [], cores: ['#FF6A1A', '#FFFFFF'] },
        conexoes: { claude: 'falta', drive: 'falta', eleven: 'falta', voice: 'falta', vibi: 'falta', instagram: 'falta' },
        pasta: null, guardar: 'pc', videos: [], refs: [], pastas: [], comentarios: []
      });
    }
    if (qual === 'pronto' || qual === 'problemas') {
      base.conexoes = { claude: 'ok', drive: 'ok', eleven: 'ok', voice: 'falta', vibi: 'falta', instagram: 'ok' };
    }
    if (qual === 'problemas') {
      base.conexoes.eleven = 'erro';
      base.conexoes.instagram = 'erro';
      Object.assign(base.videos.find((x) => x.id === 'v09'), { falhou: true, dia: PR.dia(-1), hora: PR.horarios(5)[3] });
    }
    return base;
  };

  /* ---------- Passos da configuração ---------- */
  PR.passos = () => {
    const c = PR.estado.conexoes, m = PR.estado.marca;
    return [
      { id: 'marca', nome: 'Perfil da marca', porque: 'O Claude usa isso para escrever do seu jeito.', feito: !!(m.arroba && m.nicho && m.publico && m.tom.length), rota: '#/inicio?foco=marca', acao: 'Preencher perfil' },
      { id: 'claude', nome: 'Claude', porque: 'É ele que escreve e monta os vídeos.', feito: c.claude === 'ok', rota: '#/conexoes?abrir=claude', acao: 'Conectar meu Claude' },
      { id: 'drive', nome: 'Google Drive', porque: 'Guarda suas referências, gravações e vídeos prontos.', feito: c.drive === 'ok', rota: '#/conexoes?abrir=drive', acao: 'Conectar o Drive' },
      { id: 'voz', nome: 'Voz', porque: 'Para as animações falarem. Sem ela, saem só com legenda.', feito: c.eleven === 'ok' || c.voice === 'ok', rota: '#/conexoes?abrir=eleven', acao: 'Conectar uma voz' }
    ];
  };

  /* Problemas são calculados a partir do estado: resolveu a causa, o aviso some sozinho */
  PR.problemas = () => {
    const s = PR.estado, fora = [];
    const falhou = s.videos.find((x) => x.falhou);
    if (s.conexoes.instagram === 'erro') fora.push({ id: 'insta', titulo: 'O Instagram desconectou', texto: 'As postagens agendadas estão paradas até você entrar de novo.', acao: 'Reconectar', rota: '#/conexoes?abrir=instagram' });
    Object.keys(s.conexoes).filter((k) => s.conexoes[k] === 'erro' && s.motivos[k] === 'chave').forEach((k) => fora.push({ id: k, titulo: `A chave do ${PR.SERVICOS[k].nome} não funcionou`, texto: 'Confira se copiou inteira, ou crie outra.', acao: 'Ver a chave', rota: `#/conexoes?abrir=${k}` }));
    if (s.conexoes.eleven === 'erro' && s.motivos.eleven !== 'chave') fora.push({ id: 'credito', titulo: 'O crédito da ElevenLabs acabou', texto: 'Novos vídeos saem sem narração até você recarregar por lá ou usar outra voz.', acao: 'Resolver', rota: '#/conexoes?abrir=eleven' });
    if (falhou) fora.push({ id: 'post', titulo: 'Um vídeo não foi postado', texto: `“${falhou.titulo}” deveria ter saído ${PR.dataCurta(falhou.dia)} às ${falhou.hora}.`, acao: 'Ver o vídeo', rota: `#/videos?abrir=${falhou.id}` });
    return fora;
  };
})();
