/* Ajuda: poucas respostas curtas, na ordem em que as dúvidas aparecem, e um vídeo sendo montado por dentro. */
(function () {
  'use strict';
  const { $, $$, el, esc, icone } = PR;
  /* O que o Claude dela precisa ter, na ordem do GUIA.md */
  const LIGAR = [
    ['drive', 'Google Drive', 'Guarda suas referências e os vídeos prontos.', 'Obrigatório'],
    ['voz', 'Voz: ElevenLabs ou Vibi.pro', 'Fala o texto. Sem ela, o vídeo sai com legenda e música.', 'Recomendado'],
    ['nuvem', 'Supabase', 'Posta no horário e responde mensagens com o computador desligado.', 'Para postar sozinho'],
    ['instagram', 'Instagram', 'Não dá para conectar? Baixe o vídeo pronto e poste pelo celular.', 'Para postar sozinho']
  ];
  const G = [
    { id: 'comecar', t: 'Começar do zero', r: 'Você faz isto uma vez só.', p: ['Instale o Google Drive para computador e entre na sua conta.', 'Abra o painel e, em Conexões, ligue o Drive.', 'Abra o aplicativo do Claude, na aba Code, e escolha a pasta do painel.', 'Copie o Guia para o seu Claude e cole na conversa. Ele confere tudo e ensina o que falta.', 'Preencha a sua marca: @, o que você faz e as cores.'], a: ['#/conexoes', 'Abrir Conexões'] },
    { id: 'pedir', t: 'Pedir um vídeo', r: 'Você mostra com o que parece e diz o assunto.', p: ['Em Criar, arraste um vídeo que você gostou, cole o link ou escolha um que já salvou.', 'Marque o que copiar: o gancho, a animação, a legenda, até o assunto.', 'Diga se você aparece no vídeo. Se já gravou, solte o vídeo bruto ali.', 'Escolha quantos vídeos e escreva o assunto de cada um na caixinha dele.'], a: ['#/criar', 'Criar vídeos'], n: 'O Claude copia o jeito, nunca o vídeo. A fala, as imagens e a voz são novas.' },
    { id: 'carrossel', t: 'Fazer um carrossel', r: 'Mande as imagens de um que você gostou. O Claude faz o seu.', p: ['No celular, tire um print de cada slide. No computador, salve as imagens.', 'Em Referências, clique em Mandar um carrossel e escolha todas de uma vez.', 'Confira a ordem, dê um nome e guarde. O Claude explica por que ele prende.', 'Clique em Quero parecido, escolha quantos e escreva o assunto de cada um.', 'Em Aprovar e agendar, passe os slides e aprove, ou peça a mudança.'], a: ['#/referencias', 'Mandar um carrossel'], n: 'O link do Instagram só traz vídeo. Por isso, no carrossel de fotos, você manda as imagens. Gostou do assunto de um vídeo? Em Criar, dá para transformar em carrossel, e o contrário também.' },
    { id: 'analise', t: 'Entender por que um vídeo prende', r: 'Guardou, o Claude assiste e explica.', p: ['Cole o link em Referências. Com o Claude ligado, a análise começa sozinha.', 'Abra o vídeo para ler o gancho, o caminho e o que vale copiar.', 'Marque o que você quer igual e clique em Quero parecido.'], a: ['#/referencias', 'Abrir Referências'], n: 'Cada análise usa um pouco do seu plano do Claude. Os vídeos que você pediu sempre passam na frente.' },
    { id: 'jeito', t: 'Deixar tudo com a minha cara', r: 'Um arquivo com a sua fonte, o tamanho e as cores. O Claude segue em todo vídeo.', p: ['Abra Meu jeito e escolha a fonte, o tamanho e as cores. A prévia mostra na hora.', 'Tem uma fonte sua? Clique em Mandar uma fonte e escolha o arquivo TTF ou OTF.', 'Prefere escrever? Clique em Abrir o arquivo, mude, salve e volte. A tela acompanha.', 'Escolha o ritmo, os sons e o que pedir no final, e complete com as suas palavras.', 'O que você deixar em Tanto faz, o Claude copia da referência ou decide.'], a: ['#/estilo', 'Abrir Meu jeito'], n: 'Também dá para contar na conversa: “minha letra é Georgia, amarela, de duas palavras”. Ele preenche para você.' },
    { id: 'muitos', t: 'Fazer muitos por dia', r: 'Dez, quarenta ou sessenta: o caminho é o mesmo.', p: ['Separe suas referências em pastas e diga do que cada pasta fala.', 'Abra a pasta e clique em Fazer posts desta pasta.', 'Escolha quantos vídeos quer e clique em Me dá ideias para todos.', 'Em Aprovar e agendar, escolha quantos posts por dia.', 'Aprovar todos espalha os vídeos nos horários livres.'], a: ['#/videos', 'Aprovar e agendar'], n: 'Cada vídeo usa o seu plano do Claude. Comece com poucos e veja quanto do plano cada um gasta antes de pedir 40.' },
    { id: 'aparecer', t: 'Vídeo em que você aparece', r: 'Tela dividida e notícia usam a sua gravação.', p: ['Para Instagram e TikTok, grave na vertical, com o rosto na metade de baixo. Para o YouTube, com o celular deitado.', 'Mande pelo painel ou para a pasta Vídeos brutos, no Drive.', 'Ainda não gravou? Marque isso em Criar e o Claude escreve o que falar.'], a: ['#/criar?jeito=dividida', 'Fazer tela dividida'] },
    { id: 'youtube', t: 'Vídeo para o YouTube', r: 'Sai deitado, com até 10 minutos.', p: ['Em Criar, escolha YouTube em “Para onde vai?”.', 'Escolha uma referência do YouTube ou um estilo pronto.', 'Depois de aprovar, baixe o vídeo, copie o título e a descrição e suba no seu canal. O painel não posta no YouTube.', 'Na volta, clique em Já postei.'], a: ['#/criar', 'Criar um vídeo'] },
    { id: 'equipe', t: 'Usar a equipe', r: 'Treze especialistas em Instagram dentro do seu Claude.', p: ['Abra Equipe e clique em Colocar no meu Claude.', 'No aplicativo do Claude, aba Code, abra uma conversa nova.', 'Peça com as suas palavras: “planeja minha semana”, “arruma minha bio”.', 'Não sabe como pedir? Clique em Copiar pedido e cole na conversa.'], a: ['#/equipe', 'Ver a equipe'], n: 'Eles escrevem, e você decide. Nada é postado nem enviado por eles.' },
    { id: 'mudar', t: 'Não gostei do vídeo', r: 'Peça a mudança. O Claude refaz e o vídeo volta para você ver.', p: ['Abra o vídeo e clique em Mudanças.', 'Escreva o que quer: “corta de 0:05 até 0:08, deixa mais rápido, troca o azul por verde”. Ou toque num atalho.', 'Clique em Pedir mudanças. A versão nova volta para você aprovar.'], a: ['#/videos', 'Ver meus vídeos'] },
    { id: 'postar', t: 'Postar no horário', r: 'O painel organiza os horários. Quem posta é você, pelo celular.', so: 'mao', p: ['Instale o app do Google Drive no celular.', 'Abra Painel de Reels, Vídeos prontos, Aprovados.', 'O nome de cada vídeo começa com o dia e a hora de postar.', 'Baixe, poste e marque “Já postei” no painel.'], a: ['#/videos', 'Ver a agenda'] },
    { id: 'sai', t: 'Postar no horário', r: 'Aprovou, sai sozinho. Funciona com o computador desligado.', so: 'nuvem', p: ['Abra o vídeo em Aprovar e agendar e confira a legenda.', 'Clique em Aprovar. Ele entra no próximo horário livre.', 'Para mudar o dia ou a hora, abra o vídeo na agenda.', 'Depois de postado, os números aparecem em Instagram.'], a: ['#/videos', 'Ver a agenda'], n: 'Para parar tudo de uma vez, vá em Instagram, Ajustes e desligue Postar e responder.' },
    { id: 'nuvem', t: 'Postar sozinho', r: 'Você cria uma nuvem só sua, no Supabase. O Claude monta e mostra cada clique.', so: 'mao', p: ['Reserve uma hora. Dá para parar e continuar outro dia.', 'Na conversa do painel, escreva “conectar a nuvem”.', 'Clique em Conectar no Supabase e autorize. Sem conta? Crie na mesma tela.', 'Diga sim para o Claude criar o projeto. Ele monta o resto.', 'Mande um print a cada passo e ele mostra onde clicar. Chave e senha, nunca: cole só no painel.', 'Aprove um vídeo e veja ele sair.'], a: ['#/conexoes?abrir=nuvem', 'Conectar o Supabase'], n: 'A conta, a senha e as chaves são suas e não passam pela conversa. O plano grátis serve para começar; veja os limites no site do Supabase.' },
    { id: 'palavra', t: 'Responder DMs sozinho', r: 'A pessoa comenta a palavra e recebe a sua mensagem no direct.', so: 'nuvem', p: ['Abra Instagram e escolha Mensagens.', 'Toque numa resposta para mudar a palavra ou o texto.', 'Ligue ou desligue na chave ao lado.', 'A legenda do post precisa ter o link com 🔗.'], a: ['#/instagram?aba=mensagens', 'Abrir mensagens'], n: 'Para criar uma resposta nova, peça ao seu Claude e diga de qual post.' },
    { id: 'mensagens', t: 'Responder DMs sozinho', so: 'mao', r: 'A pessoa comenta uma palavra e recebe a sua mensagem no direct.', p: ['Abra Instagram e escolha Mensagens automáticas.', 'Clique em O Claude monta e diga o que você quer, ou em Eu monto.', 'Leia a mensagem e teste ao lado, como se fosse um cliente.', 'Em Conexões, ligue o Instagram. O Claude mostra cada clique.', 'Ligue a resposta e comente de outra conta para ver chegar.'], a: ['#/instagram?aba=mensagens', 'Abrir mensagens'], n: 'As respostas saem com o computador ligado, no máximo uma por minuto. Isso protege a sua conta de bloqueio.' },
    { id: 'desligado', t: 'O Claude aparece desligado', r: 'Seus pedidos ficam guardados até ele voltar.', p: ['Veja se o computador e o painel estão ligados.', 'Abra a conversa do Claude na pasta do painel.', 'Escreva “começar” de novo.', 'Se o seu plano do Claude chegou ao limite, ele avisa quando volta.'], a: ['#/conexoes?abrir=claude', 'Como ligar'] }
  ];
  const vale = (g) => !(PR.soVer() && ['comecar', 'pedir', 'carrossel', 'analise', 'jeito', 'muitos', 'aparecer', 'mudar', 'desligado'].includes(g.id)) && (!g.so || (g.so === 'nuvem') === PR.nuvem.ativo);
  const DEMOS = [['animacao', 'Animação'], ['dividida', 'Tela dividida'], ['noticia', 'Notícia']];

  let aberto = 'guia', demo = 'dividida';
  PR.telas.docs = {
    titulo: 'Ajuda',
    desenhar(r, q) {
      const S = PR.estado;
      if (G.some((g) => g.id === q.get('g') && vale(g)) || ['guia', 'exemplo'].includes(q.get('g'))) aberto = q.get('g');
      r.append(el('<header class="tela-topo"><div><h1>Ajuda</h1><p class="apoio">Ficou com dúvida? Pergunte ao seu Claude, na conversa dele. Ele conhece o painel inteiro.</p></div></header>'));
      const c = el(`<div class="gd"><nav class="gd-nav" aria-label="Assuntos"></nav><article class="cartao gd-art"></article></div>`);
      r.append(c);
      let ed = null;
      const menu = () => { $('.gd-nav', c).innerHTML = `<div><a class="nav-item" href="#/docs?g=guia" ${aberto === 'guia' ? 'aria-current="true"' : ''}><span>Guia para o seu Claude</span></a>${G.filter(vale).map((g) => `<a class="nav-item" href="#/docs?g=${g.id}" ${g.id === aberto ? 'aria-current="true"' : ''}><span>${g.t}</span>${(S.docs[g.id] || []).length === g.p.length ? `<span class="gd-ok">${icone('check')}<span class="so-leitor">feito</span></span>` : ''}</a>`).join('')}<a class="nav-item" href="#/docs?g=exemplo" ${aberto === 'exemplo' ? 'aria-current="true"' : ''}><span>Ver um vídeo por dentro</span></a></div>`; };
      const a = $('.gd-art', c);
      menu();
      if (aberto === 'guia') {
        const liga = (k) => k === 'voz' ? ['eleven', 'vibi'].some((x) => PR.ligado(x)) : PR.ligado(k);
        a.classList.add('gd-guia');
        a.innerHTML = `<header><h2>Seu Claude cuida de tudo</h2><p class="gd-r">Você não precisa saber como funciona. Entregue este guia: ele aprende o sistema, faz o que dá e guia você no resto, um clique por vez. A cada passo, mande um print da tela para ele. Só não mande print de senha ou chave.</p></header>
          <ol class="gd-3"><li><b>1</b><span>Copie o guia</span></li><li><b>2</b><span>No aplicativo do Claude, aba <strong>Code</strong>, abra a pasta do painel</span></li><li><b>3</b><span>Cole na conversa e envie</span></li></ol>
          <div class="bts"><button type="button" class="bt bt-vai" data-a="copiar">${icone('copiar')}Copiar o guia</button><a class="bt" href="GUIA.md" download="GUIA.md">Baixar o arquivo</a></div>
          <section class="gd-liga"><div class="linha-t"><h3>O que ele vai ligar com você</h3><a class="elo" href="#/conexoes">Ver Conexões</a></div><ul>${LIGAR.map(([k, t, p, q2]) => { const ok = liga(k); return `<li class="${ok ? 'on' : ''}"><i aria-hidden="true">${icone(ok ? 'check' : 'conexoes')}</i><div><strong>${t}</strong><small>${p}</small></div><span class="estado estado-${ok ? 'ok' : 'falta'}">${ok ? 'Conectado' : q2}</span></li>`; }).join('')}</ul></section>
          <p class="gd-nota">Senhas e chaves nunca vão na conversa. As contas são suas, e nada é postado sem o seu ok.</p>`;
        $('[data-a=copiar]', a).addEventListener('click', PR.copiarGuia);
        return;
      }
      if (aberto === 'exemplo') {
        a.classList.remove('cartao'); c.classList.add('gd-ex');
        a.innerHTML = `<div class="linha-t"><h2>Como o Claude monta</h2>${PR.segmentos('demo', DEMOS, demo, 'Tipo de vídeo')}</div><div></div>`;
        const pintar = () => { ed && ed.parar(); const x = PR.edicao(PR.projeto(demo), { aoFim: () => PR.ir('#/criar') }); ed = x; a.lastElementChild.replaceChildren(x.el); };
        $$('input', a).forEach((i) => i.addEventListener('change', () => { demo = i.value; pintar(); }));
        pintar();
        return () => { ed && ed.parar(); };
      }
      const g = G.find((x) => x.id === aberto), f = S.docs[g.id] || [];
      a.innerHTML = `<h2>${g.t}</h2><p class="gd-r">${g.r}</p><ol class="gd-passos">${g.p.map((p, k) => `<li><label><input type="checkbox" data-i="${k}" ${f.includes(k) ? 'checked' : ''}><b>${k + 1}</b><span>${p}</span></label></li>`).join('')}</ol>${g.n ? `<p class="gd-nota">${g.n}</p>` : ''}<div class="bts"><a class="bt bt-vai" href="${g.a[0]}">${g.a[1]}</a></div>`;
      $$('input', a).forEach((n) => n.addEventListener('change', () => { const s = new Set(S.docs[g.id] || []); n.checked ? s.add(+n.dataset.i) : s.delete(+n.dataset.i); S.docs[g.id] = [...s]; PR.salvar(); menu(); }));
    }
  };
})();
