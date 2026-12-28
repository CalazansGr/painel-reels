/* Meu jeito: o arquivo de estilo da pessoa. A tela lê e escreve o "Meu jeito.txt" do Drive dela (folha.py):
   fonte pelo nome, tamanho em número e cor por código. Campo vazio quer dizer "copie da referência ou decida". */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR, P = PR.producao, A = PR.acervo;
  const NOSSAS = ['Inter', 'Montserrat', 'Playfair'];
  const COMUNS = ['Arial', 'Arial Black', 'Arial Narrow', 'Avenir Next', 'Bahnschrift', 'Baskerville', 'Bebas Neue', 'Book Antiqua', 'Bookman Old Style', 'Calibri', 'Cambria', 'Candara', 'Century Gothic', 'Comic Sans MS', 'Consolas', 'Constantia', 'Corbel', 'Courier New', 'Didot', 'Franklin Gothic Medium', 'Futura', 'Gabriola', 'Garamond', 'Georgia', 'Gill Sans', 'Helvetica Neue', 'Impact', 'Ink Free', 'Lato', 'Lucida Console', 'Open Sans', 'Oswald', 'Palatino Linotype', 'Poppins', 'Roboto', 'Rockwell', 'Segoe Print', 'Segoe Script', 'Segoe UI', 'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana'];
  const PESOS = { fina: 300, normal: 500, negrito: 700, preta: 900 };
  const LETRA = [['peso', 'Grossura', [['fina', 'Fina'], ['normal', 'Normal'], ['negrito', 'Negrito'], ['preta', 'Bem grossa']]], ['italico', 'Itálico', [['nao', 'Não'], ['sim', 'Sim']]], ['maiusculas', 'Maiúsculas', [['nao', 'Normal'], ['sim', 'TUDO MAIÚSCULO']]]];
  const LEGENDA = [
    ['palavras', 'Quantas palavras por vez', [['1', 'Uma só'], ['2', 'Duas'], ['3', 'Três'], ['4', 'Quatro']]],
    ['destaque', 'Palavra forte', [['cor', 'Colorida'], ['marcador', 'Com fundo'], ['acesa', 'Acende ao falar'], ['nada', 'Igual às outras']]],
    ['fundo', 'Para ler bem', [['contorno', 'Contorno'], ['cartao', 'Caixa'], ['sombra', 'Sombra'], ['nada', 'Nada']]]];
  const VIDEO = [
    ['ritmo', 'Ritmo', [['calmo', 'Calmo'], ['normal', 'Normal'], ['agitado', 'Agitado']]],
    ['duracao', 'Duração', [['curto', 'Até 20 segundos'], ['medio', '20 a 40'], ['longo', '40 a 60']]],
    ['efeitos', 'Efeitos de som', [['nenhum', 'Nenhum'], ['poucos', 'Poucos'], ['muitos', 'Muitos']]],
    ['fim', 'No final, pedir para', [['seguir', 'Seguir'], ['comentar', 'Comentar'], ['salvar', 'Salvar'], ['mandar', 'Mandar para alguém'], ['nenhum', 'Não pedir nada']]]];
  /* chave, nome, cor que o seletor mostra enquanto ninguém escolheu */
  const CORES = [['cor0', 'Principal'], ['cor1', 'De apoio'], ['cor_letra', 'Letra', '#FFFFFF'], ['cor_forte', 'Palavra forte', ''], ['cor_fundo', 'Contorno ou caixa', '#0B0B0E'], ['cor_tela', 'Fundo do vídeo', '#0E0F13']];
  const TONS = ['Divertido', 'Próximo', 'Direto', 'Sério', 'Inspirador', 'Técnico'];
  const FOLHA = ['Como eu começo o vídeo:', 'Palavras e frases que eu uso:', 'Palavras que eu nunca uso:', 'O que sempre aparece na tela:', 'O que nunca pode aparecer:', 'Música e sons que combinam comigo:', 'Como eu termino:'].join('\n\n\n') + '\n';
  const FRASE = 'Sua legenda vai sair bem assim no vídeo'.split(' '), FORTES = [1, 5, 7];
  const HEX = /^#?([0-9a-f]{6})$/i;

  /* Só entra na lista a fonte que este computador tem: sem ela, a largura do texto é a da reserva */
  let doPc;
  const temNoPc = () => doPc = doPc || (() => {
    const c = document.createElement('canvas').getContext('2d'), mede = (f) => { c.font = `40px ${f}`; return c.measureText('mmWWii&gQ019').width; };
    return COMUNS.filter((n) => ['monospace', 'serif'].some((r) => mede(`"${n}",${r}`) !== mede(r)));
  })();
  const postas = new Set();
  const daPasta = (n) => { if (!postas.has(n)) { postas.add(n); const f = new FontFace(n, `url(/api/fonte?n=${encodeURIComponent(n)})`); document.fonts.add(f); f.load().catch(() => postas.delete(n)); } };

  PR.telas.estilo = {
    titulo: 'Meu jeito',
    desenhar(r) {
      const S = PR.estado, E = S.estilo = S.estilo || {}, m = S.marca, real = A.real && A.servidor && A.servidor.ligado, F = () => (real && P.folha) || { duvidas: [], fontes: [] };
      r.append(el('<header class="tela-topo"><div><h1>Meu jeito de editar</h1><p class="apoio">Preencha só o que você faz questão. No resto, o Claude copia da referência ou decide.</p></div></header>'));
      const fichas = ([k, nome, ops]) => `<fieldset class="campo"><legend class="rotulo">${nome}</legend><div class="fichas" data-campo="${k}">${[['', 'Tanto faz'], ...ops].map(([v, t]) => `<button type="button" class="ficha" data-v="${v}" aria-pressed="${(E[k] || '') === v}">${t}</button>`).join('')}</div></fieldset>`;
      const f = el(`<form class="es" novalidate><div class="es-campos">
        <section class="cartao es-c es-arq"><div class="es-arq-t">${icone('docs')}<div><h2>Seu arquivo de estilo</h2><p class="apoio">Tudo desta tela fica em <b>Meu jeito.txt</b>, na pasta Painel de Reels do seu Drive. Mude aqui ou no arquivo: um acompanha o outro.</p></div></div>
          <div class="bts"><button type="button" class="bt" data-a="abrir">Abrir o arquivo</button><button type="button" class="bt" data-a="baixar">Baixar</button><button type="button" class="bt" data-a="mandar">Mandar um arquivo</button><button type="button" class="bt bt-nu" data-a="limpar">Limpar tudo</button></div>
          <p class="es-duvida" role="status" hidden></p><input type="file" id="es-arq" accept=".txt,text/plain" hidden><input type="file" id="es-fonte" accept=".ttf,.otf,.woff,.woff2" hidden></section>
        <section class="cartao es-c"><h2>A letra</h2>
          <div class="campo"><label for="es-f">Fonte</label><div class="es-fonte"><select class="entrada" id="es-f"></select><button type="button" class="bt" data-a="fonte">Mandar uma fonte</button></div><p class="dica">Baixou uma fonte da internet? Mande o arquivo TTF ou OTF. Veja antes se ela pode ser usada em vídeo comercial.</p></div>
          <div class="campo"><label for="es-t">Tamanho</label><div class="es-tam"><input type="range" id="es-t" min="30" max="140" aria-describedby="es-td"><input type="number" class="entrada nums" id="es-tn" min="30" max="140" inputmode="numeric" placeholder="Auto" aria-label="Tamanho em número"><button type="button" class="bt bt-nu" data-a="tam">Tanto faz</button></div><p class="dica" id="es-td">O comum fica entre 60 e 90.</p></div>
          ${LETRA.map(fichas).join('')}</section>
        <section class="cartao es-c"><h2>As cores</h2><div class="es-cores">${CORES.map(([k, nome], i) => `<div class="es-cor" data-cor="${k}"><input type="color" aria-label="${nome}: escolher a cor"><label for="es-h${i}">${nome}</label><input class="entrada nums" id="es-h${i}" maxlength="7" placeholder="Tanto faz" autocomplete="off" spellcheck="false">${i > 1 ? `<button type="button" class="es-x" data-a="semcor" aria-label="${nome}: tanto faz">${icone('x')}</button>` : ''}</div>`).join('')}</div>
          <p class="dica">Toque no quadrado para escolher, ou escreva o código da cor.</p></section>
        <section class="cartao es-c"><h2>A legenda</h2>${LEGENDA.map(fichas).join('')}</section>
        <section class="cartao es-c"><h2>O vídeo</h2><fieldset class="campo"><legend class="rotulo">Jeito de falar <small>(até 3)</small></legend><div class="fichas" id="es-tom"></div></fieldset>${VIDEO.map(fichas).join('')}</section>
        <section class="cartao es-c"><h2><label for="es-r">Com as suas palavras</label></h2><p class="apoio">O que os botões não dizem. Escreva, ou cole aqui um guia que você já tem.</p>
          <textarea class="entrada" id="es-r" rows="10" maxlength="6000" placeholder="Ex.: sempre começo com uma pergunta. Nunca uso a palavra “gente”."></textarea>
          <div class="bts"><button type="button" class="bt" data-a="folha">Usar perguntas prontas</button></div></section></div>
        <aside class="es-previa" aria-label="Prévia da legenda"><div id="es-cel"></div><p class="dica">Prévia da legenda. Vale para todos os vídeos. Se você marcar “Legenda” para copiar de uma referência, naquele vídeo vale a dela.</p></aside></form>`);
      r.append(f);

      const pc = PR.celular({ video: { titulo: m.nicho || 'Seu vídeo', clipe: 'oculos' }, largura: 230 }), leg = el('<p class="es-leg" aria-hidden="true"></p>'), tela = $('.cel-tela', pc.el);
      const fundo = el('<div class="es-tela" hidden></div>'); tela.append(fundo, leg); $('#es-cel', f).append(pc.el);
      $('.cel-pe strong', pc.el).textContent = '@' + (m.arroba || 'sua.marca');
      const texto = $('#es-r', f), letra = $('#es-f', f), barra = $('#es-t', f), num = $('#es-tn', f);
      const pegar = (k) => (k === 'cor0' ? m.cores[0] : k === 'cor1' ? m.cores[1] : E[k] || '');
      let passo = 0;
      function previa() {
        const n = +(E.palavras || 3), i = passo % FRASE.length, de = i - i % n, d = E.destaque || 'cor', forte = E.cor_forte || m.cores[0], cor = E.cor_letra || '#FFFFFF', b = E.fundo || 'contorno';
        leg.className = `es-leg es-d-${d} es-b-${b}`;
        /* o vídeo tem 1080 de largura: o tamanho do arquivo vira o mesmo tanto da tela da prévia */
        leg.style.fontSize = (+(E.tamanho || 68) / 1080 * (tela.clientWidth || 230)) + 'px';
        leg.style.fontFamily = `"${E.fonte || 'Inter'}", Inter, sans-serif`; leg.style.fontWeight = PESOS[E.peso] || 800; leg.style.fontStyle = E.italico === 'sim' ? 'italic' : 'normal'; leg.style.color = cor;
        leg.style.setProperty('--c1', forte); leg.style.setProperty('--sobre', PR.sobreCor(forte)); leg.style.setProperty('--volta', E.cor_fundo || '#0B0B0E');
        fundo.hidden = !E.cor_tela; fundo.style.background = E.cor_tela || '';
        leg.innerHTML = '<span>' + FRASE.slice(de, de + n).map((w, k) => `<b class="${FORTES.includes(de + k) ? 'forte' : ''} ${de + k === i ? 'agora' : ''}">${E.maiusculas === 'sim' ? w.toUpperCase() : w}</b>`).join(' ') + '</span>';
      }

      /* Põe na tela o que está guardado. Não mexe no campo em que ela está escrevendo. */
      function mostrar() {
        const mexendo = document.activeElement, minhas = F().fontes; minhas.forEach(daPasta);
        const lista = [['Suas fontes', minhas], ['Do painel', NOSSAS], ['Deste computador', temNoPc()]], todas = lista.flatMap((x) => x[1]);
        if (E.fonte && !todas.includes(E.fonte)) lista.unshift(['Escrita no arquivo', [E.fonte]]);
        const op = `<option value="">Tanto faz</option>` + lista.filter((x) => x[1].length).map(([g, ns]) => `<optgroup label="${g}">${ns.map((n) => `<option value="${esc(n)}" style="font-family:'${esc(n)}'">${esc(n)}</option>`).join('')}</optgroup>`).join('');
        if (letra.dataset.op !== op) { letra.dataset.op = op; letra.innerHTML = op; }
        letra.value = E.fonte || ''; letra.style.fontFamily = E.fonte ? `"${E.fonte}", Inter` : '';
        barra.value = E.tamanho || 68; barra.classList.toggle('es-auto', !E.tamanho); if (mexendo !== num) num.value = E.tamanho || '';
        $$('[data-campo]', f).forEach((g) => $$('.ficha', g).forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === (E[g.dataset.campo] || ''))));
        CORES.forEach(([k, , vazia]) => {
          const g = $(`[data-cor="${k}"]`, f), v = pegar(k), [cor, cod] = $$('input', g);
          cor.value = (v || vazia || m.cores[0]).toLowerCase(); g.classList.toggle('es-auto', !v);
          if (mexendo !== cod) { cod.value = v.toUpperCase(); cod.removeAttribute('aria-invalid'); }
        });
        $('#es-tom', f).innerHTML = [...new Set([...TONS, ...m.tom])].map((t) => `<button type="button" class="ficha" data-tom="${esc(t)}" aria-pressed="${m.tom.includes(t)}">${esc(t)}</button>`).join('');
        if (mexendo !== texto) texto.value = E.regras || '';
        const d = F().duvidas, av = $('.es-duvida', f); av.hidden = !d.length; av.textContent = d.length ? `Não entendi no arquivo: ${d.join('; ')}. Escolha aqui embaixo ou corrija lá.` : '';
        previa();
      }
      const foto = () => JSON.stringify([E, m.cores, m.tom, F()]);
      let visto = '';
      const guardar = () => { if (P.folha) P.folha.duvidas = []; P.ajustes(); mostrar(); visto = foto(); };
      const por = (k, v) => { if (v) E[k] = v; else delete E[k]; };
      mostrar(); visto = foto(); requestAnimationFrame(previa);
      const relogio = setInterval(() => {
        if (document.hidden) return;
        if (foto() !== visto) { visto = foto(); mostrar(); }  // mudou no arquivo, fora daqui
        if (PR.mexe()) { passo++; previa(); }
      }, 420);

      f.addEventListener('submit', (e) => e.preventDefault());
      f.addEventListener('input', (e) => {
        const t = e.target, g = t.closest('[data-cor]');
        if (t === texto) por('regras', texto.value.trim() ? texto.value : '');
        else if (t === letra) por('fonte', letra.value);
        else if (t === barra) por('tamanho', barra.value);
        else if (t === num) { const n = Math.round(+num.value); if (num.value && !(n >= 30 && n <= 140)) return; por('tamanho', num.value && String(n)); }
        else if (g) {
          const k = g.dataset.cor, x = t.value.trim().match(HEX), solta = !t.value.trim() && !/\d/.test(k);
          t.type === 'color' || t.toggleAttribute('aria-invalid', false);
          if (!x && !solta) return;
          const v = x ? '#' + x[1].toUpperCase() : ''; if (/\d/.test(k)) m.cores[+k[3]] = v; else por(k, v);
        } else return;
        guardar();
      });
      f.addEventListener('focusout', (e) => {
        const t = e.target;
        if (t === num && num.value) { por('tamanho', String(Math.max(30, Math.min(140, Math.round(+num.value) || 68)))); num.value = E.tamanho; guardar(); }
        const g = t.closest('[data-cor]');
        if (g && t.type !== 'color' && t.tagName === 'INPUT') {
          if (t.value.trim() && !HEX.test(t.value.trim())) { t.setAttribute('aria-invalid', 'true'); PR.avisar('O código da cor tem # e 6 letras ou números. Ex.: #2F6BFF.', { tipo: 'erro' }); } else t.value = pegar(g.dataset.cor);
        }
      });
      const soInstalado = () => { if (!real) PR.avisar('Isto funciona no painel instalado, com o Google Drive ligado.'); return real; };
      const espera = async (b, fazer) => { b.disabled = true; try { await fazer(); } catch (e) { PR.avisar(e.message, { tipo: 'erro' }); } b.disabled = false; };
      const botao = (a) => $(`[data-a="${a}"]`, f);
      f.addEventListener('change', (e) => {
        const t = e.target, arq = t.type === 'file' && t.files[0]; if (!arq) return;
        t.value = '';
        if (t.id === 'es-arq') espera(botao('mandar'), async () => {
          if (arq.size > 100000) throw new Error('Esse arquivo é grande demais para ser um estilo.');
          await P.salvarJa(); const d = await P.usarFolha(await arq.text()); mostrar();
          PR.avisar(d.duvidas.length ? `Usei o seu arquivo, menos: ${d.duvidas.join('; ')}.` : 'Pronto. O estilo do arquivo vale a partir de agora.');
        });
        else espera(botao('fonte'), async () => { const n = await P.mandarFonte(arq); postas.delete(n); por('fonte', n); guardar(); PR.avisar(`Fonte ${n} guardada e escolhida.`); });
      });
      f.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if ('v' in b.dataset) { por(b.closest('[data-campo]').dataset.campo, b.dataset.v); passo = 0; guardar(); }
        if (b.dataset.tom) {
          const t = b.dataset.tom, i = m.tom.indexOf(t);
          if (i >= 0) m.tom.splice(i, 1); else if (m.tom.length >= 3) return PR.avisar('Escolha até 3. Tire um para trocar.', { tipo: 'erro' }); else m.tom.push(t);
          guardar(); $$('[data-tom]', f).find((x) => x.dataset.tom === t)?.focus();
        }
        const a = b.dataset.a;
        if (a === 'tam') { num.value = ''; por('tamanho', ''); guardar(); }
        if (a === 'semcor') { por(b.closest('[data-cor]').dataset.cor, ''); guardar(); }
        if (a === 'abrir' && soInstalado()) espera(b, async () => { await P.salvarJa(); await PR.api('folha/abrir', {}); PR.avisar('Abri o arquivo. Mude, salve e volte: a tela acompanha.'); });
        if (a === 'baixar' && soInstalado()) espera(b, async () => { await P.salvarJa(); const l = el('<a href="/api/folha" download="Meu jeito.txt"></a>'); document.body.append(l); l.click(); l.remove(); });
        if (a === 'mandar' && soInstalado()) $('#es-arq', f).click();
        if (a === 'fonte' && soInstalado()) $('#es-fonte', f).click();
        if (a === 'folha') {
          if (texto.value.includes(FOLHA.split('\n')[0])) { texto.focus(); return PR.avisar('As perguntas já estão aí. É só preencher.'); }
          texto.value = (texto.value.trim() ? texto.value.trim() + '\n\n' : '') + FOLHA; E.regras = texto.value; guardar();
          texto.focus(); const p = texto.value.indexOf(FOLHA) + FOLHA.indexOf('\n') + 1; texto.setSelectionRange(p, p); texto.scrollTop = 0;
        }
        if (a === 'limpar') {
          const antes = { ...E }; if (!Object.keys(antes).length) return PR.avisar('Já está tudo em Tanto faz.');
          const trocar = (d) => { const x = PR.estado.estilo; Object.keys(x).forEach((k) => delete x[k]); Object.assign(x, d); P.ajustes(); if (PR.rota().id === 'estilo') PR.redesenhar(); };
          trocar({}); PR.avisar('Estilo limpo. As cores da marca e o jeito de falar ficaram.', { acao: 'Desfazer', ms: 8000, aoAgir: () => trocar(antes) });
        }
      });
      return () => clearInterval(relogio);
    }
  };
})();
