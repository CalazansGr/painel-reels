/* Equipe: 13 skills de Instagram, cada uma com um trabalho. A pessoa põe todas no Claude dela com um clique, ou baixa. */
(function () {
  'use strict';
  const { $, $$, el, icone } = PR, A = PR.acervo;
  /* [skill, função, o que faz, ícone, como pedir] */
  const GRUPOS = [
    ['Para saber o que postar', [
      ['ig-plan', 'Planejador', 'Monta a sua semana: o que postar, em que dia e em que formato.', 'calendario', 'planeja minha semana no Instagram'],
      ['ig-viral', 'Caçador de virais', 'Acha o que está dando certo no seu nicho e qual gancho usaram.', 'busca', 'o que está bombando no meu nicho?'],
      ['ig-audit', 'Analista', 'Olha os seus posts e diz o que funcionou e o que parar.', 'onda', 'o que está dando certo nos meus posts?']]],
    ['Para criar', [
      ['ig-reel', 'Roteirista', 'Escreve o vídeo: três ganchos com nota, a fala e o texto na tela.', 'filme', 'faz um roteiro de vídeo sobre '],
      ['ig-carousel', 'Carrossel', 'Escreve slide por slide, com uma capa que faz passar o dedo.', 'camada', 'escreve um carrossel sobre '],
      ['ig-caption', 'Legenda', 'Escreve a legenda e mostra o que aparece antes do “mais”.', 'legenda', 'escreve a legenda deste post: '],
      ['ig-story', 'Stories', 'Monta os stories do dia, com enquete e convite para o direct.', 'celular', 'monta meus stories de hoje sobre '],
      ['ig-repurpose', 'Reaproveitador', 'Transforma uma live, aula ou vídeo longo em uma semana de posts.', 'tesoura', 'transforma isto em posts: '],
      ['ig-human', 'Revisor', 'Tira a cara de texto de robô e dá uma nota antes e depois.', 'varinha', 'deixa este texto mais humano: ']]],
    ['Para conversar e vender', [
      ['ig-profile', 'Perfil', 'Dá uma nota para o seu perfil e reescreve a bio.', 'marca', 'analisa meu perfil e arruma a bio'],
      ['ig-reply', 'Respostas', 'Responde os seus comentários e separa quem quer comprar.', 'comentario', 'responde estes comentários: '],
      ['ig-comment', 'Comentários', 'Escreve comentários bons nos posts de outras pessoas.', 'coracao', 'o que eu comento neste post? '],
      ['ig-dm', 'Direct', 'Escreve mensagens que recebem resposta, sem parecer spam.', 'enviar', 'o que eu mando para esta pessoa? ']]]
  ];
  const TODAS = GRUPOS.flatMap((g) => g[1]);

  PR.telas.equipe = {
    titulo: 'Equipe',
    desenhar(r) {
      let tem = null, vivo = true, ocupado = false; /* null: ainda não sei, ou é o site de demonstração */
      const aqui = !!A.servidor;
      r.append(el(`<header class="tela-topo"><div><h1>Sua equipe</h1><p class="apoio">${TODAS.length} especialistas em Instagram para o seu Claude. Coloque todos de uma vez e peça com as suas palavras.</p></div></header>`));
      const topo = el('<section class="cartao eq-topo" aria-live="polite"></section>');
      const lista = el(`<div>${GRUPOS.map(([t, l]) => `<section class="eq-g"><h2>${t}</h2><ul class="eq-l">${l.map(([id, nome, faz, ic, pede]) => `<li class="eq-c" data-id="${id}"><span class="eq-ic">${icone(ic)}</span><div class="eq-t"><h3>${nome}</h3><p>${faz}</p><p class="eq-p">“${pede.trim()}${/[ ]$/.test(pede) ? '…' : ''}”</p></div><div class="eq-b"><span class="eq-e"></span><button type="button" class="bt bt-mini" data-copia="${id}" aria-label="Copiar o pedido para ${nome}">${icone('copiar')}Copiar pedido</button>${aqui ? `<a class="bt bt-mini" href="/api/equipe/zip?id=${id}" download="${id}.zip" aria-label="Baixar ${nome}">${icone('baixar')}Baixar</a>` : ''}</div></li>`).join('')}</ul></section>`).join('')}
        <p class="dica eq-credito">Adaptadas para o português a partir do instagram-agent-skill, de Jake Schincariol, com licença MIT.</p></div>`);
      r.append(topo, lista);

      function pintar() {
        const v = tem ? Object.values(tem) : [], falta = v.filter((x) => x === 'falta').length, outra = v.filter((x) => x === 'outra').length;
        const baixar = `<a class="elo" href="/api/equipe/zip" download="Equipe do Instagram.zip">Baixar todas em um arquivo</a>`;
        topo.innerHTML = !aqui ? '<h2>Um clique e a equipe entra no seu Claude</h2><p class="apoio">Isto é uma demonstração. No painel instalado no seu computador, os botões de colocar e baixar aparecem aqui.</p>'
          : !tem ? '<p class="apoio">Olhando o que o seu Claude já tem…</p>'
            : falta ? `<h2>${falta === TODAS.length ? 'Coloque a equipe no seu Claude' : falta === 1 ? 'Falta 1 especialista' : `Faltam ${falta} especialistas`}</h2><p class="apoio">Fica neste computador e vale em qualquer conversa do Claude, na aba Code.</p><div class="bts"><button type="button" class="bt bt-vai" data-a="por">${icone('adicionar')}Colocar no meu Claude</button>${baixar}</div>`
              : `<h2>${icone('check')}A equipe está no seu Claude</h2><p class="apoio">Abra uma conversa nova no Claude, na aba Code, e peça com as suas palavras. Se preferir, digite <strong>/ig-reel</strong> ou o nome de outra.</p><div class="bts">${baixar}</div>`;
        if (outra) topo.append(el(`<div class="eq-outra"><p>${outra === 1 ? 'Uma delas você já tinha' : `${outra} delas você já tinha`} em outra versão. Não mexi.</p><button type="button" class="bt bt-mini" data-a="trocar">Trocar pela do painel</button></div>`));
        $$('.eq-c', lista).forEach((c) => { const s = tem && tem[c.dataset.id]; $('.eq-e', c).innerHTML = s === 'ok' ? `<span class="estado estado-ok">${icone('check')}No seu Claude</span>` : s === 'outra' ? '<span class="estado estado-falta">Outra versão</span>' : ''; });
      }
      async function por(trocar) {
        if (ocupado) return;
        ocupado = true; const b = $(trocar ? '[data-a=trocar]' : '[data-a=por]', topo); b.disabled = true;
        try {
          const d = await PR.api('equipe/colocar', { ids: TODAS.map((x) => x[0]), trocar: !!trocar });
          tem = d.equipe; PR.avisar(trocar ? 'Trocadas. As antigas ficaram guardadas.' : 'Pronto. Abra uma conversa nova no Claude para usar.');
        } catch (e) { PR.avisar(e.message, { tipo: 'erro' }); }
        ocupado = false; if (vivo) { pintar(); }
      }
      topo.addEventListener('click', (e) => {
        const a = e.target.closest('[data-a]'); if (!a) return;
        if (a.dataset.a === 'por') return por(false);
        const j = PR.janela('<h2>Trocar pela versão do painel?</h2><p class="apoio">A do painel lê e escreve em português. A que você tem hoje sai do Claude e fica guardada neste computador, caso queira voltar.</p><div class="bts"><button type="button" class="bt bt-vai" data-sim>Trocar</button><button type="button" class="bt" data-nao>Deixar como está</button></div>', { rotulo: 'Trocar versão' });
        $('[data-nao]', j).addEventListener('click', () => j.fechar());
        $('[data-sim]', j).addEventListener('click', () => { j.fechar(); por(true); });
      });
      lista.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-copia]'); if (!b) return;
        const x = TODAS.find((y) => y[0] === b.dataset.copia);
        try { await navigator.clipboard.writeText(`/${x[0]} ${x[4]}`); PR.avisar(/ $/.test(x[4]) ? 'Copiado. Cole no Claude e complete a frase.' : 'Copiado. Cole no Claude.'); } catch (err) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); }
      });
      pintar();
      if (aqui) PR.api('equipe').then((d) => { tem = d.equipe; if (vivo) pintar(); }, (e) => { if (vivo) topo.innerHTML = `<p class="apoio">${PR.esc(e.message)}</p>`; });
      return () => { vivo = false; };
    }
  };
})();
