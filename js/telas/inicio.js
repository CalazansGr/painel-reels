/* Início: uma coisa só por vez, a próxima. O resto do dia vem embaixo, pequeno. */
PR.telas.inicio = {
  titulo: 'Início',
  desenhar(r) {
    'use strict';
    const { $$, el, esc, icone } = PR, S = PR.estado, P = PR.producao;
    const da = (e) => S.videos.filter((v) => v.estado === e), n = (q, a, b) => `${q} ${q === 1 ? a : b}`;
    const ver = da('aprovar'), gravar = da('gravar'), fazendo = da('produzindo').filter((v) => !v.erro && !v.nuvem);
    const postar = da('agendado').filter((v) => !PR.postaSozinho(v) && PR.passou(v)).sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
    const passos = PR.passos(), falta = passos.filter((p) => !p.feito), ligar = PR.soVer() ? null : (!PR.nuvem.ativo && falta.find((p) => p.id === 'drive')) || (S.videos.length ? null : falta[0]);

    const vem = da('agendado').filter((v) => !PR.passou(v)).sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora))[0];
    /* A ordem é a do trabalho: ligar, aprovar, gravar, postar, pedir */
    const POR = {
      drive: ['Vamos ligar o seu Google Drive', 'É lá que ficam suas referências, suas gravações e os posts prontos.', 'Ligar o Drive'],
      claude: ['Agora, o seu Claude', 'É ele que faz os posts e ensina o resto. Entregue o guia e ele conduz você.', 'Pegar o guia'],
      marca: ['Conte quem é você', 'Seu @, o que você faz e as suas cores. O Claude usa em todo vídeo.', 'Preencher'],
      voz: ['Quer voz nas animações?', 'Conecte uma conta de voz. Se preferir, pule: o vídeo sai com texto na tela.', 'Conectar a voz']
    };
    const p = ligar ? { t: POR[ligar.id][0], s: POR[ligar.id][1], b: [ligar.id === 'claude' ? '#/docs?g=guia' : ligar.rota, POR[ligar.id][2]], fita: true, pular: ligar.id === 'voz' ? ['#/criar', 'Seguir sem voz'] : null }
      : ver.length ? { t: `${PR.contar(ver, 'espera', 'esperam')} seu ok`, s: ver.length === 1 ? `“${ver[0].titulo}”` : 'Veja um por um. Aprovou, ele já entra no próximo horário livre.', b: ['#/videos?aprovar=1', 'Ver e aprovar'], v: ver[0] }
      : postar.length ? { t: `${PR.contar(postar, 'está', 'estão')} na hora de postar`, s: `“${postar[0].titulo}”. ${PR.eYoutube(postar[0]) ? 'Baixe, suba no seu canal do YouTube' : 'Baixe, poste pelo celular'} e marque aqui.`, b: [`#/videos?abrir=${postar[0].id}`, 'Abrir'], v: postar[0] }
      : gravar.length ? { t: `Falta você gravar ${n(gravar.length, 'vídeo', 'vídeos')}`, s: `O texto de “${gravar[0].titulo}” está pronto.`, b: [`#/videos?abrir=${gravar[0].id}`, 'Ver o texto'] }
      : PR.soVer() ? (vem ? { t: 'Tudo em dia', s: `O próximo sai ${PR.quando(vem)}: “${vem.titulo}”.`, b: ['#/videos', 'Ver a agenda'], pular: ['#/instagram', 'Ver os resultados'], v: vem } : { t: 'Nada agendado', s: 'Quando um post ficar pronto, ele aparece aqui para você aprovar.', b: ['#/instagram', 'Ver os resultados'], pular: ['#/videos', 'Ver a agenda'] })
      : !S.refs.length ? { t: 'Guarde o primeiro post que você gostou', s: 'O link de um vídeo ou as imagens de um carrossel. O Claude faz um parecido, com o seu assunto.', b: ['#/referencias', 'Guardar referência'], pular: ['#/criar', 'Começar sem referência'] }
      : fazendo.length ? { t: P.claude() === 'desligado' ? `${n(fazendo.length, 'pedido guardado', 'pedidos guardados')}` : `O Claude está fazendo ${PR.contar(fazendo)}`, s: P.claude() === 'desligado' ? 'Ligue o seu Claude para ele começar.' : 'Eles aparecem aqui quando ficarem prontos.', b: P.claude() === 'desligado' ? ['#/conexoes?abrir=claude', 'Ligar o Claude'] : ['#/criar', 'Pedir mais'] }
      : { t: 'O que vamos criar hoje?', s: 'Escolha uma referência, diga o assunto e pronto.', b: ['#/criar', 'Criar'] };

    /* O que mais está acontecendo, sem competir com o botão principal */
    const resto = [
      ver.length && !(p.v === ver[0]) ? ['#/videos?aprovar=1', `${PR.contar(ver, 'espera', 'esperam')} seu ok`] : null,
      postar.length && p.v !== postar[0] ? [`#/videos?abrir=${postar[0].id}`, `${postar.length} na hora de postar`] : null,
      gravar.length && !/gravar/.test(p.t) ? [`#/videos?abrir=${gravar[0].id}`, `Falta gravar ${gravar.length}`] : null,
      fazendo.length && !/fazendo|guardado/.test(p.t) ? ['#/videos', `${fazendo.length} em produção`] : null
    ].filter(Boolean);
    const c = el(`<section class="in" aria-labelledby="in-t"><div class="in-t">
      ${p.fita ? `<span class="in-fita"><span class="fita" style="--n:${passos.length}">${passos.map((x) => `<i class="${x.feito ? 'on' : ''}"></i>`).join('')}</span><small>${passos.length - falta.length} de ${passos.length} prontos</small></span>` : ''}
      <h1 id="in-t">${esc(p.t)}</h1><p class="apoio">${esc(p.s)}</p><div class="bts"><a class="bt bt-vai" href="${p.b[0]}">${esc(p.b[1])}</a>${p.pular ? `<a class="bt bt-nu" href="${p.pular[0]}">${esc(p.pular[1])}</a>` : ''}</div>
      ${resto.length ? `<ul class="in-resto">${resto.map(([h, t]) => `<li><a href="${h}">${esc(t)}${icone('seta')}</a></li>`).join('')}</ul>` : ''}</div><div class="in-cel"></div></section>`);
    c.querySelector('.in-cel').append(PR.celular({ video: p.v || null, largura: 248, vazio: fazendo.length && P.claude() !== 'desligado' ? 'O Claude está trabalhando' : 'Seu próximo post aparece aqui' }).el);
    r.append(c);

    const hoje = S.videos.filter((v) => v.dia === PR.dia()).sort((a, b) => a.hora.localeCompare(b.hora));
    if (hoje.length) {
      const vao = hoje.filter((v) => !PR.passou(v)), l = (vao.length ? vao : hoje).slice(0, 6), foi = hoje.filter((v) => v.estado === 'publicado').length;
      const h = el(`<section class="ini-hoje" aria-labelledby="t-hoje"><div class="linha-t"><h2 id="t-hoje">${vao.length ? 'Próximos de hoje' : 'Hoje'}</h2><a href="#/videos" class="bt bt-mini">${icone('calendario')}${foi} de ${hoje.length} postados</a></div>
        <ul class="rolo">${l.map((v) => `<li><a data-anima class="quadro-f" href="#/videos?abrir=${v.id}"><span data-mini="${v.id}"></span><b class="nums">${v.hora}</b><span>${esc(v.titulo)}</span></a></li>`).join('')}</ul></section>`);
      r.append(h);
      PR.miniaturas(h, (id) => S.videos.find((v) => v.id === id));
    }
    let antes = JSON.stringify(S.videos.map((v) => [v.id, v.estado, v.erro, v.clipe]));
    P.aoMudar = () => { const x = JSON.stringify(PR.estado.videos.map((v) => [v.id, v.estado, v.erro, v.clipe])); if (x !== antes && !$$('dialog[open]').length) { antes = x; PR.redesenhar(); } };
  }
};
