/* Referências: a tela mais importante. Tudo que ela salva aqui vira o gosto que a IA segue. */
PR.telas.referencias = {
  titulo: 'Referências',
  desenhar(r, q) {
    'use strict';
    const { $, $$, el, esc, icone } = PR, S = PR.estado;
    let vivo = true, baixando = false, filtro = PR.telas.referencias.filtro || 'todas';
    const achar = (id) => [...S.refs, ...PR.SUGESTOES].find((x) => x.id === id);

    r.append(el('<header class="heroi"><h1>Quero vídeo parecido com <em>isso</em>.</h1><p class="apoio">Salve os vídeos que você gostou na internet. É daqui que a IA aprende o seu gosto.</p></header>'));
    const form = el(`<form class="rf-cola" novalidate><label class="so-leitor" for="link">Link do vídeo</label><div class="rf-campo">${icone('link')}<input id="link" type="url" inputmode="url" autocomplete="off" placeholder="Cole o link do Instagram, TikTok ou YouTube" aria-describedby="link-erro"><button class="bt bt-vai" type="submit">Salvar referência</button></div>
      <p class="msg-erro" id="link-erro" role="alert"></p>
      <p class="rf-nota"><button type="button" class="elo" id="exemplo">Usar um link de exemplo</button><span>${S.pasta ? 'Ou solte os vídeos na pasta Referências do seu Drive.' : 'Com o Drive ligado, dá para soltar os vídeos na pasta Referências.'}</span></p></form>`);
    r.append(form);
    const corpo = el('<div class="rf-corpo"></div>');
    r.append(corpo);

    const conta = (l) => Object.entries(l.reduce((a, x) => ({ ...a, [x]: (a[x] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
    const grade = (l, sug) => `<ul class="rf-grade">${l.map((x) => `<li class="rf-v" data-anima><button type="button" class="rf-abre" data-abre="${x.id}" aria-label="Abrir ${esc(x.titulo)}"><span data-mini="${x.id}"></span></button><div class="rf-t"><strong>${esc(x.titulo)}</strong><small>${PR.formato(x.formato)[1]}</small></div>${sug ? `<div class="rf-b"><button type="button" class="bt bt-mini" data-quero="${x.id}">${icone('adicionar')}Quero</button><button type="button" class="bt bt-mini bt-nu" data-nao="${x.id}">Não é meu estilo</button></div>` : `<a class="bt bt-mini" href="#/criar?ref=${x.id}">Quero parecido</a>`}</li>`).join('')}</ul>`;

    function pintar() {
      const l = filtro === 'todas' ? S.refs : S.refs.filter((x) => x.formato === filtro);
      const sug = PR.SUGESTOES.filter((x) => !S.dispensadas.includes(x.id) && !S.refs.some((y) => y.clipe === x.clipe)).slice(0, 5);
      const fs = conta(S.refs.map((x) => x.formato)), gs = conta(S.refs.flatMap((x) => x.gostei)).slice(0, 2).map((x) => x[0].toLowerCase());
      corpo.innerHTML = `${S.refs.length ? `<p class="rf-gosto">${icone('varinha')}<span>O que a IA já entendeu: você prefere <b>${PR.formato(fs[0][0])[1].toLowerCase()}</b>${gs.length ? ` e repara em <b>${gs.join('</b> e <b>')}</b>` : ''}. Todo vídeo novo parte daí.</span></p>` : ''}
        <section aria-labelledby="t-refs"><div class="linha-t"><h2 id="t-refs">Suas referências</h2>${S.refs.length ? `<div class="fichas rf-filtro" role="group" aria-label="Formato">${[['todas', 'Todas', S.refs.length], ...PR.FORMATOS.map((f) => [f[0], f[1], S.refs.filter((x) => x.formato === f[0]).length])].filter((f) => f[2]).map(([id, n, c]) => `<button type="button" class="ficha" data-f="${id}" aria-pressed="${filtro === id}">${n}<b class="nums">${c}</b></button>`).join('')}</div>` : ''}</div>
        ${S.refs.length ? grade(l) : '<p class="vazio">Nenhuma referência ainda. Cole um link aí em cima, ou escolha uma das sugestões.</p>'}</section>
        ${sug.length ? `<section aria-labelledby="t-sug"><div class="linha-t"><h2 id="t-sug">Quer vídeo parecido com isso?</h2></div>${grade(sug, true)}</section>` : ''}`;
      PR.miniaturas(corpo, achar);
    }
    corpo.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if (d.f) { filtro = PR.telas.referencias.filtro = d.f; pintar(); $(`[data-f="${filtro}"]`, corpo).focus(); }
      if (d.abre) abrir(achar(d.abre));
      if (d.quero) salvar(d.quero);
      if (d.nao) { S.dispensadas.push(d.nao); PR.salvar(); pintar(); PR.avisar('Certo, menos vídeos assim.', { acao: 'Desfazer', aoAgir: () => { S.dispensadas = S.dispensadas.filter((x) => x !== d.nao); PR.salvar(); vivo && pintar(); } }); }
    });
    function salvar(id) {
      const s = PR.SUGESTOES.find((x) => x.id === id), n = { ...s, id: 'r' + Date.now(), gostei: [] };
      S.refs.unshift(n); filtro = PR.telas.referencias.filtro = 'todas'; PR.salvar(); vivo && pintar();
      PR.avisar('Salvo nas suas referências.', { acao: 'O que gostou?', aoAgir: () => abrir(n) });
      return n;
    }

    /* Janela: dizer O QUE gostou é o que transforma um vídeo salvo em direção para a IA */
    function abrir(x) {
      const minha = S.refs.includes(x);
      const d = PR.janela(`<div class="jv"><div class="jv-cel"></div><div class="jv-info"><h2>${esc(x.titulo)}</h2><p class="apoio">${PR.formato(x.formato)[1]}, ${x.origem}, ${x.dur} segundos</p>
        ${minha ? `<fieldset class="campo"><legend class="rotulo">O que você gostou nele?</legend><div class="fichas">${PR.GOSTOS.map((g) => `<button type="button" class="ficha" data-g="${g}" aria-pressed="${x.gostei.includes(g)}">${g}</button>`).join('')}</div></fieldset>
        <div class="campo"><label for="rf-nota">Quer contar mais? <small>(opcional)</small></label><input class="entrada" id="rf-nota" placeholder="Ex.: o jeito que o texto entra na tela" value="${esc(x.nota)}"></div>` : ''}
        ${x.fala ? `<blockquote>“${esc(x.fala)}”</blockquote>` : '<p class="apoio">Este vídeo não tem fala, só música.</p>'}
        <div class="bts jv-acoes">${minha ? `<a class="bt bt-vai" href="#/criar?ref=${x.id}">Quero um parecido</a>${x.fala ? `<button type="button" class="bt" data-copia>${icone('copiar')}Copiar a fala</button>` : ''}<button type="button" class="bt bt-nu bt-perigo jv-exc" data-tira>${icone('lixo')}Tirar</button>` : `<button type="button" class="bt bt-vai" data-salva>${icone('adicionar')}Quero parecido com isso</button>`}</div></div></div>`,
      { rotulo: x.titulo, classe: 'janela-larga', aoFechar: () => { if (PR.rota().q.has('ref')) history.replaceState(null, '', '#/referencias'); if (vivo) pintar(); } });
      $('.jv-cel', d).append(PR.celular({ video: x, largura: 252 }).el);
      d.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.g) { const i = x.gostei.indexOf(b.dataset.g); i >= 0 ? x.gostei.splice(i, 1) : x.gostei.push(b.dataset.g); b.setAttribute('aria-pressed', i < 0); PR.salvar(); }
        if ('copia' in b.dataset) { try { await navigator.clipboard.writeText(x.fala); PR.avisar('Fala copiada.'); } catch (err) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); } }
        if ('salva' in b.dataset) { d.fechar(); salvar(x.id); }
        if ('tira' in b.dataset) { const i = S.refs.indexOf(x); S.refs.splice(i, 1); PR.salvar(); d.fechar(); PR.avisar('Referência tirada.', { acao: 'Desfazer', aoAgir: () => { S.refs.splice(i, 0, x); PR.salvar(); vivo && pintar(); } }); }
      });
      const nota = $('#rf-nota', d); nota && nota.addEventListener('input', () => { x.nota = nota.value; PR.salvar(); });
    }

    const campo = $('#link', form), erro = $('#link-erro', form), bt = $('[type=submit]', form);
    const origem = (u) => { try { const h = new URL(/^https?:/i.test(u) ? u : 'https://' + u).hostname.replace(/^www\.|^m\.|^vm\./, ''); return { 'instagram.com': 'Instagram', 'tiktok.com': 'TikTok', 'youtube.com': 'YouTube Shorts', 'youtu.be': 'YouTube Shorts' }[h] || null; } catch (e) { return null; } };
    const falhar = (t) => { erro.innerHTML = t ? icone('alerta') + `<span>${esc(t)}</span>` : ''; campo.setAttribute('aria-invalid', !!t); if (t) campo.focus(); };
    campo.addEventListener('input', () => falhar(''));
    $('#exemplo', form).addEventListener('click', () => { campo.value = ['https://www.instagram.com/reel/EXEMPLO123', 'https://www.tiktok.com/@exemplo/video/123', 'https://youtube.com/shorts/EXEMPLO'][S.refs.length % 3]; falhar(''); bt.focus(); });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (baixando) return;
      const u = campo.value.trim(), o = origem(u);
      if (!u) return falhar('Cole o link do vídeo para salvar.');
      if (!o) return falhar('Esse link não é do Instagram, TikTok ou YouTube. Confira se copiou o link do vídeo.');
      falhar(''); baixando = true;
      PR.ocupar(bt, 'Lendo o link…', async () => {
        for (const t of ['Baixando o vídeo…', 'Assistindo…', 'Ouvindo a fala…']) { await PR.espera(620); if (bt.isConnected) bt.lastChild.textContent = t; }
        await PR.espera(500);
        const m = PR.CHEGADAS[S.refs.length % PR.CHEGADAS.length], n = { ...m, id: 'r' + Date.now(), origem: o, gostei: [] };
        S.refs.unshift(n); PR.salvar(); campo.value = '';
        if (!vivo) return;
        filtro = PR.telas.referencias.filtro = 'todas'; pintar(); abrir(n);
      }).finally(() => { baixando = false; });
    });

    pintar();
    const alvo = q.get('ref') && achar(q.get('ref'));
    if (alvo) setTimeout(() => vivo && !$('dialog[open]') && abrir(alvo), 80);
    return () => { vivo = false; };
  }
};
