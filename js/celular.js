/* Mockup de celular em CSS. Sem vídeo, a tela fica verde (chroma key) esperando o conteúdo.
   A "ilha" no topo mostra o que o painel está fazendo. */
(function () {
  'use strict';

  PR.celular = ({ video = null, largura = 280, tocar = true, app = true, flutua = true, inclina = true, vazio = 'Seu vídeo entra aqui', conteudo = '' } = {}) => {
    const raiz = PR.el(`
      <div class="cel ${flutua ? 'cel-flutua' : ''}" style="--w:${largura}px">
        <div class="cel-corpo" ${inclina ? 'data-tilt="9"' : ''}>
          <i class="cel-bt cel-bt1"></i><i class="cel-bt cel-bt2"></i><i class="cel-bt cel-bt3"></i><i class="cel-bt cel-bt4"></i>
          <div class="cel-tela">
            <div class="cel-verde"><i></i><i></i><i></i><i></i><i></i><span>${PR.esc(vazio)}</span></div>
            <canvas aria-hidden="true"></canvas>
            <button class="cel-toque" type="button" aria-label="Pausar prévia"><span class="cel-play">${PR.icone('play')}</span></button>
            <div class="cel-app" aria-hidden="true">
              <div class="cel-lado">
                <span class="cel-like">${PR.icone('coracao')}<b>1.312</b></span>
                <span>${PR.icone('comentario')}<b>47</b></span>
                <span>${PR.icone('enviar')}</span>
                <span>${PR.icone('mais')}</span>
              </div>
              <div class="cel-pe"><strong></strong><em></em></div>
              <div class="cel-barra"><i></i></div>
            </div>
            <div class="cel-conteudo">${conteudo}</div>
            <div class="cel-ilha" role="status"><span></span><b></b></div>
            <div class="cel-reflexo"></div>
          </div>
        </div>
        <div class="cel-sombra"></div>
      </div>`);

    const canvas = PR.$('canvas', raiz), toque = PR.$('.cel-toque', raiz), ilha = PR.$('.cel-ilha', raiz), barra = PR.$('.cel-barra i', raiz);
    let rep = null, tempoIlha;

    const estadoToque = () => {
      const toca = !!(rep && rep.tocando);
      raiz.classList.toggle('pausado', !!rep && !toca);
      toque.setAttribute('aria-label', toca ? 'Pausar prévia' : 'Tocar prévia');
    };
    const api = {
      el: raiz,
      get video() { return rep && rep.video; },
      get rep() { return rep; },
      definir(v, { reiniciar = true } = {}) {
        const tinha = raiz.classList.contains('com-video');
        raiz.classList.toggle('com-video', !!v);
        toque.hidden = !v;
        if (!v) { rep && rep.pausar(); return api; }
        if (!rep) {
          rep = PR.reprodutor(canvas, v, { tocar: tocar });
          rep.aoAndar = (k) => { barra.style.transform = `scaleX(${k})`; api.aoAndar && api.aoAndar(k); };
        } else {
          rep.trocar(v, !reiniciar);
          if (!tinha && tocar && PR.mexe()) rep.tocar();
        }
        PR.$('.cel-pe strong', raiz).textContent = '@' + (PR.estado.marca.arroba || 'sua.marca');
        PR.$('.cel-pe em', raiz).textContent = v.titulo || 'Prévia do seu Reel';
        estadoToque();
        return api;
      },
      app(sim) { raiz.classList.toggle('sem-app', !sim); return api; },
      ilha(texto, pct, ms) {
        clearTimeout(tempoIlha);
        raiz.classList.toggle('ilha-aberta', !!texto);
        if (texto) {
          PR.$('span', ilha).textContent = texto;
          PR.$('b', ilha).textContent = pct == null ? '' : Math.round(pct) + '%';
          ilha.style.setProperty('--p', (pct ?? 0) / 100);
          if (ms) tempoIlha = setTimeout(() => api.ilha(null), ms);
        }
        return api;
      },
      alternar() { if (!rep) return; rep.tocando ? rep.pausar() : rep.tocar(); estadoToque(); }
    };

    /* Um toque pausa, dois toques curtem: igual ao aplicativo que todo mundo já conhece (Jakob) */
    let espera;
    toque.addEventListener('click', (e) => {
      if (e.detail === 0) { api.alternar(); return; } // teclado
      if (e.detail >= 2) {
        clearTimeout(espera);
        const r = canvas.getBoundingClientRect();
        const h = PR.el(`<span class="cel-amei" style="left:${((e.clientX - r.left) / r.width) * 100}%;top:${((e.clientY - r.top) / r.height) * 100}%">${PR.icone('coracao')}</span>`);
        PR.$('.cel-tela', raiz).append(h);
        raiz.classList.add('curtido');
        setTimeout(() => h.remove(), 800);
        return;
      }
      espera = setTimeout(api.alternar, 220);
    });

    if (!app) raiz.classList.add('sem-app');
    if (conteudo) { raiz.classList.add('com-conteudo'); toque.hidden = true; } else if (video) api.definir(video); else toque.hidden = true;
    raiz._api = api;
    return api;
  };
})();
