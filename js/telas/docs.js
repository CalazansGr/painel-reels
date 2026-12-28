/* Guia: passos que a pessoa vai riscando, com busca e botão direto para a tela certa. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR;
  const G = [
    { id: 'instalar', grupo: 'Começar', t: 'Instalar o painel', r: 'Você faz isto uma vez só, no computador que vai produzir os vídeos.', p: ['Baixe o painel pelo link que chegou com a sua compra.', 'Abra o instalador e siga até o fim.', 'Entre com a mesma conta Google usada na compra.', 'Preencha o perfil da marca na tela Início.'], a: ['#/inicio?foco=marca', 'Abrir o perfil da marca'] },
    { id: 'claude', grupo: 'Conectar', t: 'Claude', r: 'É o motor do painel. Ele usa a sua conta, no seu computador.', p: ['Instale o Claude Code e entre com a sua conta.', 'No painel, abra Conexões e clique em Claude.', 'Clique em Conectar meu Claude.', 'Confirme o pedido no Claude Code e espere o aviso “Conectado”.'], a: ['#/conexoes?abrir=claude', 'Conectar meu Claude'] },
    { id: 'drive', grupo: 'Conectar', t: 'Google Drive', r: 'O painel cria três pastas: Referências, Vídeos brutos e Vídeos prontos.', p: ['Instale o Google Drive para computador e entre na sua conta.', 'No painel, abra Conexões e clique em Google Drive.', 'Clique em Conectar: as pastas aparecem no seu Drive.', 'Mande suas gravações para Vídeos brutos.', 'Instale o app do Drive no celular para baixar de Vídeos prontos.'], a: ['#/conexoes?abrir=drive', 'Conectar o Drive'] },
    { id: 'eleven', grupo: 'Conectar', t: 'ElevenLabs', r: 'Dá voz aos vídeos. O uso é cobrado por eles, na sua conta.', p: ['No painel, abra Conexões e clique em ElevenLabs.', 'Clique em Pegar minha chave e crie uma chave nova.', 'Copie a chave e cole no campo.', 'Clique em Testar.'], a: ['#/conexoes?abrir=eleven', 'Conectar ElevenLabs'] },
    { id: 'voice', grupo: 'Conectar', t: 'Voice Studio', r: 'Outra opção de voz. Basta ter uma das duas conectada.', p: ['No painel, abra Conexões e clique em Voice Studio.', 'Clique em Pegar minha chave e copie a sua chave.', 'Cole no campo e clique em Testar.'], a: ['#/conexoes?abrir=voice', 'Conectar Voice Studio'] },
    { id: 'vibi', grupo: 'Conectar', t: 'Vibi.pro', r: 'Conexão opcional. O painel funciona sem ela.', p: ['No painel, abra Conexões e clique em Vibi.pro.', 'Clique em Pegar minha chave e copie a sua chave.', 'Cole no campo e clique em Testar.'], a: ['#/conexoes?abrir=vibi', 'Conectar Vibi.pro'] },
    { id: 'instagram', grupo: 'Conectar', t: 'Instagram', r: 'Opcional. Com a conta ligada, o painel posta e mostra métricas e comentários.', p: ['No aplicativo do Instagram, mude sua conta para profissional.', 'No painel, abra Conexões e clique em Instagram.', 'Entre na conta e autorize a postagem, as métricas e os comentários.'], a: ['#/conexoes?abrir=instagram', 'Conectar o Instagram'], n: 'O painel não manda mensagem automática para ninguém, porque isso pode bloquear a sua conta.' },
    { id: 'postar', grupo: 'Usar', t: 'Postar sem conectar', r: 'Você produz tudo aqui e posta pelo celular.', p: ['Aprove o vídeo em Meus vídeos.', 'No celular, abra o app do Drive e entre em Vídeos prontos.', 'Baixe o vídeo.', 'Poste no Instagram e marque “Já postei”.'], a: ['#/videos?ver=pastas', 'Ver minhas pastas'] },
    { id: 'cacar', grupo: 'Usar', t: 'Caçar referências', r: 'Referência boa é a que já funcionou para alguém parecido com você.', p: ['Escolha de 5 a 10 perfis do seu nicho.', 'Use o Muse, ou peça ao Claude Code para listar os vídeos que mais se destacaram nesses perfis.', 'Olhe os três primeiros segundos: o que faz você parar?', 'Copie os links e cole todos em Referências.', 'Marque o que você gostou: abertura, ritmo, legenda.', 'Refaça com o seu assunto e a sua fala, sem copiar o vídeo.'], a: ['#/referencias', 'Salvar uma referência'], copia: 'Olhe os perfis que vou listar e me diga quais vídeos foram muito melhor que a média de cada um. Para cada vídeo, traga o link, a primeira frase e o motivo provável de ter funcionado.' },
    { id: 'pastas', grupo: 'Usar', t: 'Organizar em pastas', r: 'As pastas daqui são as mesmas do seu Drive. Mexeu em um lado, muda no outro.', p: ['Em Referências, clique em Nova pasta e dê o nome que quiser: Gancho, 3D, Copiar.', 'Abra a pasta e cole os links, quantos quiser. Eles já caem nela.', 'Para mudar um vídeo de pasta, arraste até ela, ou abra o vídeo e escolha.', 'Apagou aqui, apaga no Drive. Dá para desfazer na hora, e o arquivo fica 30 dias na Lixeira do Drive.'], a: ['#/referencias', 'Abrir Referências'] },
    { id: 'problemas', grupo: 'Usar', t: 'Quando algo falha', r: 'O painel mostra um aviso no topo de qualquer tela, com o botão que resolve.', p: ['Crédito acabou: recarregue no site do serviço e clique em Testar.', 'Instagram desconectou: clique em Reconectar e entre de novo.', 'Vídeo não foi postado: abra o vídeo e escolha Postar agora ou um novo horário.'], a: ['#/conexoes', 'Ver minhas conexões'] }
  ];

  let aberto = 'instalar';
  PR.telas.docs = {
    titulo: 'Guia',
    desenhar(r, q) {
      const S = PR.estado;
      if (G.some((g) => g.id === q.get('g'))) aberto = q.get('g');
      r.append(el(`<header class="tela-topo"><div><h1>Guia</h1><p class="apoio">Passo a passo curto. Risque o que já fez; o painel lembra.</p></div><div class="campo gd-busca"><label class="so-leitor" for="gd-q">Buscar no guia</label><div class="com-prefixo"><span>${icone('busca')}</span><input class="entrada" id="gd-q" type="search" placeholder="Buscar no guia"></div></div></header>`));
      const c = el('<div class="gd"><nav class="gd-nav" aria-label="Assuntos do guia"></nav><article class="cartao gd-art"></article></div>');
      r.append(c);
      const feitos = (g) => (S.docs[g.id] || []).length;
      const plano = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      function menu() {
        const b = plano($('#gd-q', r).value.trim());
        const l = G.filter((g) => !b || plano([g.t, g.r, ...g.p].join(' ')).includes(b));
        $('.gd-nav', c).innerHTML = l.length ? ['Começar', 'Conectar', 'Usar'].map((gr) => { const is = l.filter((g) => g.grupo === gr); return is.length ? `<div><p>${gr}</p>${is.map((g) => `<a class="nav-item" href="#/docs?g=${g.id}" ${g.id === aberto ? 'aria-current="true"' : ''}><span>${g.t}</span>${feitos(g) === g.p.length ? `<span class="gd-ok">${icone('check')}<span class="so-leitor">feito</span></span>` : feitos(g) ? `<span class="gd-n nums">${feitos(g)}/${g.p.length}</span>` : ''}</a>`).join('')}</div>` : ''; }).join('') : `<p class="vazio">Nada sobre “${esc($('#gd-q', r).value)}”. Tente outra palavra.</p>`;
      }
      function artigo() {
        const g = G.find((x) => x.id === aberto), i = G.indexOf(g), prox = G[i + 1], f = S.docs[g.id] || [];
        const a = $('.gd-art', c);
        a.innerHTML = `<h2>${g.t}</h2><p class="gd-r">${g.r}</p><ol class="gd-passos">${g.p.map((p, k) => `<li><label><input type="checkbox" data-i="${k}" ${f.includes(k) ? 'checked' : ''}><b>${k + 1}</b><span>${p}</span></label></li>`).join('')}</ol>
          ${g.copia ? `<div class="gd-copia"><strong>Pedido pronto para o Claude Code</strong><p>${g.copia}</p><button type="button" class="bt bt-mini" id="gd-copiar">${icone('copiar')}Copiar pedido</button></div>` : ''}${g.n ? `<p class="gd-nota">${g.n}</p>` : ''}
          <div class="bts"><a class="bt bt-vai" href="${g.a[0]}">${g.a[1]}</a>${prox ? `<a class="bt bt-nu" href="#/docs?g=${prox.id}">Próximo: ${prox.t}${icone('seta')}</a>` : ''}</div>`;
        $$('input', a).forEach((n) => n.addEventListener('change', () => { const s = new Set(S.docs[g.id] || []); n.checked ? s.add(+n.dataset.i) : s.delete(+n.dataset.i); S.docs[g.id] = [...s]; PR.salvar(); menu(); if (s.size === g.p.length) PR.avisar(`“${g.t}” concluído.`); }));
        const k = $('#gd-copiar', a);
        k && k.addEventListener('click', async () => { try { await navigator.clipboard.writeText(g.copia); PR.avisar('Pedido copiado. Cole no Claude Code.'); } catch (e) { PR.avisar('O navegador não deixou copiar.', { tipo: 'erro' }); } });
      }
      menu(); artigo();
      $('#gd-q', r).addEventListener('input', menu);
    }
  };
})();
