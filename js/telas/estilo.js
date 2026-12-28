/* Meu jeito: a folha que a pessoa preenche uma vez e o Claude segue em todo vídeo.
   Campo vazio não é erro: quer dizer "copie da referência ou decida". Os valores são os de ESTILO, em producao.py. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR, P = PR.producao;
  const CAMPOS = [
    ['A legenda', [
      ['letra', 'Letra', [['grossa', 'Grossa'], ['larga', 'Larga'], ['media', 'Fina'], ['serifa', 'Clássica']]],
      ['tamanho', 'Tamanho', [['pequena', 'Pequena'], ['media', 'Média'], ['grande', 'Grande']]],
      ['palavras', 'Quantas palavras por vez', [['1', 'Uma só'], ['2', 'Duas'], ['3', 'Três'], ['4', 'Quatro']]],
      ['maiusculas', 'Maiúsculas', [['nao', 'Normal'], ['sim', 'TUDO MAIÚSCULO']]],
      ['destaque', 'Palavra forte', [['cor', 'Na sua cor'], ['marcador', 'Com fundo'], ['acesa', 'Acende ao falar'], ['nada', 'Igual às outras']]],
      ['fundo', 'Para ler bem', [['contorno', 'Contorno preto'], ['cartao', 'Caixa escura']]]]],
    ['O vídeo', [
      ['ritmo', 'Ritmo', [['calmo', 'Calmo'], ['normal', 'Normal'], ['agitado', 'Agitado']]],
      ['duracao', 'Tamanho do vídeo', [['curto', 'Até 20 segundos'], ['medio', '20 a 40'], ['longo', '40 a 60']]],
      ['tema', 'Fundo das animações', [['claro', 'Claro'], ['escuro', 'Escuro'], ['marca', 'Na sua cor']]],
      ['efeitos', 'Efeitos de som', [['nenhum', 'Nenhum'], ['poucos', 'Poucos'], ['muitos', 'Muitos']]],
      ['fim', 'No final, pedir para', [['seguir', 'Seguir'], ['comentar', 'Comentar'], ['salvar', 'Salvar'], ['mandar', 'Mandar para alguém'], ['nenhum', 'Não pedir nada']]]]]
  ];
  const TONS = ['Divertido', 'Próximo', 'Direto', 'Sério', 'Inspirador', 'Técnico'];
  const FOLHA = ['Como eu começo o vídeo:', 'Palavras e frases que eu uso:', 'Palavras que eu nunca uso:', 'O que sempre aparece na tela:', 'O que nunca pode aparecer:', 'Música e sons que combinam comigo:', 'Como eu termino:'].join('\n\n\n') + '\n';
  const FRASE = 'Sua legenda vai sair bem assim no vídeo'.split(' '), FORTES = [1, 5, 7];

  PR.telas.estilo = {
    titulo: 'Meu jeito',
    desenhar(r) {
      const S = PR.estado, E = S.estilo = S.estilo || {}, m = S.marca;
      r.append(el('<header class="tela-topo"><div><h1>Meu jeito de editar</h1><p class="apoio">Preencha só o que você faz questão. No resto, o Claude copia da referência ou decide.</p></div></header>'));
      const fichas = ([k, nome, ops]) => `<fieldset class="campo"><legend class="rotulo">${nome}</legend><div class="fichas es-f" data-campo="${k}">${[['', 'Tanto faz'], ...ops].map(([v, t]) => `<button type="button" class="ficha ${k === 'letra' && v ? 'es-l-' + v : ''}" data-v="${v}" aria-pressed="${(E[k] || '') === v}">${t}</button>`).join('')}</div></fieldset>`;
      const f = el(`<form class="es" novalidate><div class="es-campos">
        ${CAMPOS.map(([t, cs], i) => `<section class="cartao es-c"><h2>${t}</h2>${i ? `<fieldset class="campo"><legend class="rotulo">Jeito de falar <small>(até 3)</small></legend><div class="fichas" id="es-tom"></div></fieldset>` : ''}${cs.map(fichas).join('')}</section>`).join('')}
        <section class="cartao es-c"><h2><label for="es-r">Com as suas palavras</label></h2><p class="apoio">O que os botões não dizem. Escreva, ou cole aqui um guia que você já tem.</p>
          <textarea class="entrada" id="es-r" rows="10" maxlength="6000" placeholder="Ex.: sempre começo com uma pergunta. Nunca uso a palavra “gente”.">${esc(E.regras || '')}</textarea>
          <div class="bts"><button type="button" class="bt" data-a="folha">${icone('docs')}Usar a folha modelo</button><button type="button" class="bt bt-nu" data-a="limpar">Limpar tudo</button></div></section></div>
        <aside class="es-previa" aria-label="Prévia da legenda"><div id="es-cel"></div><p class="dica">Prévia da legenda. Vale para todos os vídeos. Se você marcar “Legenda” para copiar de uma referência, naquele vídeo vale a dela.</p></aside></form>`);
      r.append(f);

      const pc = PR.celular({ video: { titulo: m.nicho || 'Seu vídeo', clipe: 'oculos' }, largura: 230 }), leg = el('<p class="es-leg" aria-hidden="true"></p>');
      $('.cel-tela', pc.el).append(leg); $('#es-cel', f).append(pc.el);
      $('.cel-pe strong', pc.el).textContent = '@' + (m.arroba || 'sua.marca');
      const forte = PR.sobreCor(m.cores[0]);
      let passo = 0;
      function previa() {
        const n = +(E.palavras || 3), i = passo % FRASE.length, de = i - i % n, limpo = E.destaque || 'cor';
        leg.className = `es-leg es-l-${E.letra || 'grossa'} es-t-${E.tamanho || 'media'} es-d-${limpo} es-b-${E.fundo || 'contorno'}`;
        leg.style.setProperty('--c1', m.cores[0]); leg.style.setProperty('--sobre', forte);
        leg.innerHTML = '<span>' + FRASE.slice(de, de + n).map((w, k) => `<b class="${FORTES.includes(de + k) ? 'forte' : ''} ${de + k === i ? 'agora' : ''}">${E.maiusculas === 'sim' ? w.toUpperCase() : w}</b>`).join(' ') + '</span>';
      }
      previa();
      const relogio = setInterval(() => { if (PR.mexe() && !document.hidden) { passo++; previa(); } }, 420);

      const tons = () => { $('#es-tom', f).innerHTML = [...new Set([...TONS, ...m.tom])].map((t) => `<button type="button" class="ficha" data-tom="${esc(t)}" aria-pressed="${m.tom.includes(t)}">${esc(t)}</button>`).join(''); };
      tons();
      const guardar = () => { P.ajustes(); previa(); };
      const texto = $('#es-r', f);
      f.addEventListener('submit', (e) => e.preventDefault());
      texto.addEventListener('input', () => { if (texto.value.trim()) E.regras = texto.value; else delete E.regras; guardar(); });
      f.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if ('v' in b.dataset) {
          const g = b.closest('[data-campo]'), k = g.dataset.campo;
          if (b.dataset.v) E[k] = b.dataset.v; else delete E[k];
          $$('.ficha', g).forEach((x) => x.setAttribute('aria-pressed', x === b));
          passo = 0; guardar();
        }
        if (b.dataset.tom) {
          const i = m.tom.indexOf(b.dataset.tom);
          if (i >= 0) m.tom.splice(i, 1); else if (m.tom.length >= 3) return PR.avisar('Escolha até 3. Tire um para trocar.', { tipo: 'erro' }); else m.tom.push(b.dataset.tom);
          b.setAttribute('aria-pressed', i < 0); guardar();
        }
        if (b.dataset.a === 'folha') {
          if (texto.value.includes(FOLHA.split('\n')[0])) { texto.focus(); return PR.avisar('A folha modelo já está aí. É só preencher.'); }
          texto.value = (texto.value.trim() ? texto.value.trim() + '\n\n' : '') + FOLHA; E.regras = texto.value; guardar();
          texto.focus(); const p = texto.value.indexOf(FOLHA) + FOLHA.indexOf('\n') + 1; texto.setSelectionRange(p, p); texto.scrollTop = 0;
        }
        if (b.dataset.a === 'limpar') {
          const antes = { ...E }; if (!Object.keys(antes).length) return PR.avisar('A folha já está vazia.');
          const por = (d) => { const x = PR.estado.estilo; Object.keys(x).forEach((k) => delete x[k]); Object.assign(x, d); P.ajustes(); if (PR.rota().id === 'estilo') PR.redesenhar(); };
          por({}); PR.avisar('Folha limpa.', { acao: 'Desfazer', ms: 8000, aoAgir: () => por(antes) });
        }
      });
      return () => clearInterval(relogio);
    }
  };
})();
