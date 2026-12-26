/* Baixar referência: colar o link, acompanhar dentro do celular, usar. */
PR.telas.baixar = {
  titulo: 'Baixar referência',
  desenhar(r, q) {
    'use strict';
    const { $, $$, el, esc, icone } = PR, S = PR.estado;
    let vivo = true, baixando = false, aberta = S.refs.find((x) => x.id === q.get('ref')) || null;

    r.append(el('<header class="tela-topo"><div><h1>Baixe um vídeo para usar de referência</h1><p class="apoio">Cole o link de um vídeo do Instagram, TikTok ou YouTube. Ele fica guardado para você refazer do seu jeito.</p></div></header>'));
    const grade = el(`<div class="bx">
      <div class="bx-esq">
        <form class="cartao bx-form" data-luz novalidate>
          <div class="campo"><label for="link">Link do vídeo</label>
            <input class="entrada entrada-g" id="link" type="url" inputmode="url" autocomplete="off" placeholder="https://" aria-describedby="link-erro">
            <p class="msg-erro" id="link-erro" role="alert"></p></div>
          <div class="bts"><button class="bt bt-vai" data-ima type="submit">${icone('baixar')}Baixar vídeo</button><button class="bt bt-nu" type="button" id="exemplo">Usar um link de exemplo</button></div>
        </form>
        <div class="bx-acao" hidden></div>
        <section aria-labelledby="t-refs"><div class="linha-t"><h2 id="t-refs">Suas referências</h2><span class="dica">${S.pasta ? `Pasta: ${esc(S.pasta)}` : 'Guardadas neste PC'}</span></div><ul class="refs"></ul></section>
      </div>
      <div class="bx-dir"></div>
    </div>`);
    r.append(grade);
    const cel = PR.celular({ largura: 300, video: aberta, vazio: 'O vídeo baixado entra aqui' });
    $('.bx-dir', grade).append(cel.el);
    const barra = el(`<div class="tempo" hidden><button type="button" class="bt-ico" aria-label="Tocar ou pausar">${icone('play')}</button><input type="range" min="0" max="1000" value="0" aria-label="Posição do vídeo"><span class="nums"></span></div>`);
    $('.bx-dir', grade).append(barra);
    const faixa = $('input', barra), relog = $('span', barra), tt = $('button', barra);
    const tempo = (s) => `0:${String(Math.floor(s)).padStart(2, '0')}`;
    cel.aoAndar = (k) => { faixa.value = k * 1000; relog.textContent = `${tempo(k * cel.rep.dur)} / ${tempo(cel.rep.dur)}`; };
    faixa.addEventListener('input', () => cel.rep.ir(faixa.value / 1000));
    const icTocar = () => { tt.innerHTML = icone(cel.rep && cel.rep.tocando ? 'pause' : 'play'); };
    tt.addEventListener('click', () => { cel.alternar(); icTocar(); });
    cel.el.addEventListener('click', () => setTimeout(icTocar, 260));

    const acao = $('.bx-acao', grade);
    function abrir(ref, novo) {
      aberta = ref;
      cel.definir(ref); barra.hidden = false; cel.aoAndar(0); icTocar();
      acao.hidden = false;
      $('.bx-form [type=submit]', grade).classList.toggle('bt-vai', !novo); // só um botão forte por vez
      acao.innerHTML = `<div class="cartao bx-pronto"><div><h2>${novo ? 'Baixado: ' : ''}${esc(ref.titulo)}</h2><p class="apoio">${esc(ref.origem)}, ${ref.dur} segundos. Fala: “${esc(ref.fala)}”</p></div><div class="bts"><a class="bt ${novo ? 'bt-vai' : ''}" href="#/criar?ref=${ref.id}">${icone('criar')}Refazer do meu jeito</a><button type="button" class="bt bt-nu" id="copiar-fala">${icone('copiar')}Copiar a fala</button></div></div>`;
      $('#copiar-fala', acao).addEventListener('click', async () => { try { await navigator.clipboard.writeText(ref.fala); PR.avisar('Fala copiada.'); } catch (e) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); } });
      $$('.ref', grade).forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === ref.id));
    }
    function lista() {
      const ul = $('.refs', grade);
      ul.innerHTML = S.refs.length ? S.refs.map((x) => `<li><button type="button" data-anima class="ref" data-id="${x.id}" aria-pressed="${aberta === x}"><canvas data-mini="${x.id}"></canvas><span><strong>${esc(x.titulo)}</strong><small>${esc(x.origem)}, ${x.dur} s</small></span></button></li>`).join('')
        : `<li class="vazio">Nenhuma referência ainda. Cole o primeiro link acima.</li>`;
      PR.miniaturas(ul, (id) => S.refs.find((x) => x.id === id));
      $$('.ref', ul).forEach((b) => b.addEventListener('click', () => { if (baixando) return; abrir(S.refs.find((x) => x.id === b.dataset.id)); if (innerWidth < 900) cel.el.scrollIntoView({ behavior: PR.mexe() ? 'smooth' : 'auto', block: 'center' }); }));
    }
    lista();
    if (aberta) abrir(aberta);

    const campo = $('#link', grade), erro = $('#link-erro', grade);
    const origem = (u) => { try { const h = new URL(/^https?:/i.test(u) ? u : 'https://' + u).hostname.replace(/^www\.|^m\.|^vm\./, ''); return { 'instagram.com': 'Instagram', 'tiktok.com': 'TikTok', 'youtube.com': 'YouTube Shorts', 'youtu.be': 'YouTube Shorts' }[h] || null; } catch (e) { return null; } };
    const falhar = (t) => { erro.innerHTML = t ? icone('alerta') + `<span>${esc(t)}</span>` : ''; campo.setAttribute('aria-invalid', !!t); if (t) campo.focus(); };
    campo.addEventListener('input', () => falhar(''));
    $('#exemplo', grade).addEventListener('click', () => { campo.value = ['https://www.instagram.com/reel/EXEMPLO123', 'https://www.tiktok.com/@exemplo/video/123', 'https://youtube.com/shorts/EXEMPLO'][S.refs.length % 3]; falhar(''); $('.bx-form [type=submit]', grade).focus(); });

    const MOLDES = [
      ['Pergunta e resposta', 'Quer saber o truque que ninguém conta? Então presta atenção.', 'massinha', 'planta', 3], ['Contagem regressiva', 'Três, dois, um. Olha o que aconteceu com essa ideia.', '3d', 'foguete', 4],
      ['Personagem reclamão', 'Todo dia a mesma coisa! Alguém me dá um café, por favor.', 'desenho', 'cafe', 1], ['Dica em dez segundos', 'Guarda um pouco todo dia. No fim do mês você agradece.', 'recorte', 'cofre', 0]
    ];
    $('.bx-form', grade).addEventListener('submit', (e) => {
      e.preventDefault();
      if (baixando) return;
      const u = campo.value.trim();
      if (!u) return falhar('Cole o link do vídeo para baixar.');
      const o = origem(u);
      if (!o) return falhar('Esse link não é do Instagram, TikTok ou YouTube. Confira se copiou o link do vídeo.');
      falhar('');
      const bt = $('.bx-form [type=submit]', grade);
      baixando = true;
      bt.classList.add('bt-vai'); acao.hidden = true; barra.hidden = true; cel.definir(null);
      if (innerWidth < 900) cel.el.scrollIntoView({ behavior: PR.mexe() ? 'smooth' : 'auto', block: 'center' });
      PR.ocupar(bt, 'Baixando…', async () => {
        const etapas = [['Lendo o link', 0, 18], ['Baixando vídeo', 18, 74], ['Ouvindo a fala', 74, 94], ['Guardando', 94, 100]];
        for (const [nome, a, b] of etapas) for (let p = a; p <= b; p += 4) { if (!vivo) return; cel.ilha(nome, p); await PR.espera(75); }
        const [titulo, fala, estilo, assunto, paleta] = MOLDES[S.refs.length % MOLDES.length];
        const ref = { id: 'r' + Date.now(), titulo, origem: o, dur: Math.round(PR.duracao({ fala })), fala, estilo, assunto, paleta };
        S.refs.unshift(ref); PR.salvar();
        cel.ilha('Pronto', 100, 1300);
        aberta = ref; lista(); abrir(ref, true);
        campo.value = '';
      }).finally(() => { baixando = false; });
    });
    return () => { vivo = false; };
  }
};
