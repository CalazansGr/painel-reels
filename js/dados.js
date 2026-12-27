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

  PR.ESTILOS = [
    ['3d', 'Animação 3D', 'Volume, luz e brilho'],
    ['desenho', 'Desenho à mão', 'Traço vivo no papel'],
    ['massinha', 'Massinha', 'Quadro a quadro'],
    ['recorte', 'Recorte de papel', 'Camadas com sombra'],
    ['pixel', 'Pixel art', 'Cara de videogame'],
    ['texto', 'Só texto', 'A fala vira imagem']
  ];
  PR.nomeEstilo = (s) => (PR.ESTILOS.find((e) => e[0] === s) || [])[1];

  PR.SERVICOS = {
    claude: { nome: 'Claude', papel: 'Escreve e monta seus vídeos', tipo: 'conta', icone: 'criar', essencial: true },
    drive: { nome: 'Google Drive', papel: 'Guarda referências e vídeos', tipo: 'conta', icone: 'pasta' },
    eleven: { nome: 'ElevenLabs', papel: 'Voz da narração', tipo: 'chave', icone: 'microfone' },
    voice: { nome: 'Voice Studio', papel: 'Outra opção de voz', tipo: 'chave', icone: 'microfone' },
    vibi: { nome: 'Vibi.pro', papel: 'Ferramenta opcional', tipo: 'chave', icone: 'varinha' },
    instagram: { nome: 'Instagram', papel: 'Postagem, resultados e DMs', tipo: 'conta', icone: 'instagram' }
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
  const v = (id, titulo, fala, estilo, assunto, paleta, estado, extra = {}) => ({ id, titulo, fala, estilo, assunto, paleta, estado, ...extra });

  const videos = () => {
    const h = PR.horarios(5);
    return [
      v('v01', 'O segredo da casquinha', 'Sabe por que a casquinha estala? É o vapor no começo do forno.', '3d', 'pao', 2, 'ideia'),
      v('v02', 'Bastidor das 4 da manhã', 'Enquanto a cidade dorme, a primeira fornada já está crescendo.', 'recorte', 'pao', 4, 'ideia'),
      v('v03', 'O gato da padaria', 'Esse é o Farinha. Ele não trabalha, mas supervisiona tudo.', 'desenho', 'gato', 5, 'ideia'),
      v('v04', 'Café coado sem amargar', 'Seu café amarga? A água está quente demais. Espere trinta segundos.', 'massinha', 'cafe', 0, 'produzindo', { pct: 62 }),
      v('v05', 'Pão de ontem vira ouro', 'Não jogue fora o pão de ontem. Ele vira a melhor torrada da semana.', 'pixel', 'pao', 1, 'produzindo', { pct: 24 }),
      v('v06', 'Três erros com fermento', 'Três erros que matam o seu fermento. O segundo todo mundo comete.', '3d', 'cafe', 3, 'aprovar'),
      v('v07', 'Combo da tarde', 'Café mais pão quentinho por um preço que cabe na sua tarde.', 'texto', 'cafe', 2, 'aprovar'),
      v('v08', 'Manjericão na janela', 'O tempero do nosso pão cresce aqui, na janela da cozinha.', 'recorte', 'planta', 5, 'aprovar'),
      v('v09', 'Encomenda de fim de ano', 'As encomendas de fim de ano já abriram. Garanta a sua antes que acabe.', 'massinha', 'cofre', 0, 'agendado', { dia: PR.dia(0), hora: h[4] }),
      v('v10', 'Força na massa', 'Sovar pão é academia de graça. Dez minutos e o braço sente.', '3d', 'peso', 1, 'agendado', { dia: PR.dia(1), hora: h[1] }),
      v('v11', 'Fornada foguete', 'Do forno para a sua casa em minutos. Chega quente mesmo.', 'desenho', 'foguete', 0, 'agendado', { dia: PR.dia(1), hora: h[3] }),
      v('v12', 'Por que o pão murcha', 'Guardou no saco plástico? É por isso que o seu pão murcha.', '3d', 'pao', 5, 'publicado', { dia: PR.dia(0), hora: h[0], m: { alcance: 18420, curtidas: 1312, salvos: 684, dms: 47 } }),
      v('v13', 'Café com desenho', 'Dá para desenhar na espuma com um palito. Olha só.', 'desenho', 'cafe', 3, 'publicado', { dia: PR.dia(-1), hora: h[2], m: { alcance: 9630, curtidas: 822, salvos: 143, dms: 12 } }),
      v('v14', 'Dia de luta', 'Hoje a massa não cresceu. E está tudo bem, a gente faz outra.', 'massinha', 'pao', 3, 'publicado', { dia: PR.dia(-1), hora: h[4], m: { alcance: 6210, curtidas: 540, salvos: 61, dms: 8 } }),
      v('v15', 'Farinha, o supervisor', 'Farinha passou para conferir a fornada. Aprovado.', 'pixel', 'gato', 0, 'publicado', { dia: PR.dia(-2), hora: h[1], m: { alcance: 12780, curtidas: 1904, salvos: 212, dms: 21 } })
    ];
  };

  const refs = () => [
    { id: 'r1', titulo: 'Abertura com pergunta', origem: 'Instagram', dur: 14, fala: 'Você sabia que quase todo mundo faz isso errado?', estilo: '3d', assunto: 'foguete', paleta: 1 },
    { id: 'r2', titulo: 'Antes e depois rápido', origem: 'TikTok', dur: 9, fala: 'Olha o antes. Agora olha o depois.', estilo: 'recorte', assunto: 'planta', paleta: 2 },
    { id: 'r3', titulo: 'Lista de três itens', origem: 'YouTube Shorts', dur: 21, fala: 'Três coisas que eu queria ter aprendido antes.', estilo: 'massinha', assunto: 'cofre', paleta: 3 }
  ];

  const regras = () => [
    { id: 'd1', palavra: 'CARDÁPIO', resposta: 'Oi, {nome}! Aqui está o cardápio da semana. Quer reservar algum pão?', ativa: true },
    { id: 'd2', palavra: 'ENCOMENDA', resposta: 'Oi, {nome}! Me conta a data e quantas pessoas, que eu monto a encomenda.', ativa: true },
    { id: 'd3', palavra: 'RECEITA', resposta: 'Oi, {nome}! A receita está no vídeo fixado. Quer que eu mande por escrito?', ativa: false }
  ];

  const conversas = () => [
    { id: 'c1', nome: 'Bia', arroba: '@bia.exemplo', nova: true, falas: [['ela', 'CARDÁPIO'], ['auto', 'Oi, Bia! Aqui está o cardápio da semana. Quer reservar algum pão?'], ['ela', 'Quero dois de fermentação natural para sábado']] },
    { id: 'c2', nome: 'Caio', arroba: '@caio.exemplo', nova: true, falas: [['ela', 'Vocês abrem no domingo?']] },
    { id: 'c3', nome: 'Rafa', arroba: '@rafa.exemplo', nova: false, falas: [['ela', 'ENCOMENDA'], ['auto', 'Oi, Rafa! Me conta a data e quantas pessoas, que eu monto a encomenda.'], ['ela', 'Dia 31, umas 12 pessoas'], ['eu', 'Fechado! Te mando as opções ainda hoje.']] }
  ];

  /* ---------- Cenários da demonstração ---------- */
  PR.cenario = (qual) => {
    const base = {
      logado: true, ceu: true, tema: 'claro', movimento: true, porDia: 5, guardar: 'pc',
      marca: { arroba: 'padaria.exemplo', nicho: 'Padaria de bairro', publico: 'Quem mora perto e gosta de pão de verdade', tom: ['Divertido', 'Próximo'], cores: ['#F2643D', '#FFD166'] },
      conexoes: { claude: 'ok', drive: 'ok', eleven: 'falta', voice: 'falta', vibi: 'falta', instagram: 'falta' },
      pasta: 'Referências de Reels', videos: videos(), refs: refs(), regras: regras(), conversas: conversas(),
      docs: {}, postados: {}, motivos: {}, rascunho: null, festa: false, cenario: qual
    };
    if (qual === 'novo') {
      Object.assign(base, {
        marca: { arroba: '', nicho: '', publico: '', tom: [], cores: ['#F2643D', '#FFD166'] },
        conexoes: { claude: 'falta', drive: 'falta', eleven: 'falta', voice: 'falta', vibi: 'falta', instagram: 'falta' },
        pasta: null, videos: [], refs: []
      });
    }
    if (qual === 'pronto' || qual === 'problemas') {
      base.conexoes = { claude: 'ok', drive: 'ok', eleven: 'ok', voice: 'falta', vibi: 'falta', instagram: 'ok' };
      base.festa = true;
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
      { id: 'drive', nome: 'Google Drive', porque: 'Para puxar suas referências de uma pasta.', feito: c.drive === 'ok', rota: '#/conexoes?abrir=drive', acao: 'Conectar o Drive' },
      { id: 'voz', nome: 'Voz', porque: 'Sem voz, os vídeos saem só com legenda.', feito: c.eleven === 'ok' || c.voice === 'ok', rota: '#/conexoes?abrir=eleven', acao: 'Conectar uma voz' },
      { id: 'instagram', nome: 'Instagram', porque: 'Para postar, ver resultados e responder DMs daqui.', feito: c.instagram === 'ok', rota: '#/conexoes?abrir=instagram', acao: 'Conectar o Instagram' }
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
