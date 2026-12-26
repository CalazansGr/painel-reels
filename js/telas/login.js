PR.desenharLogin = (r) => { r.innerHTML = '<button class="bt bt-vai">Entrar</button>'; r.firstChild.onclick = () => { PR.estado.logado = true; PR.salvar(); PR.mostrar(); }; };
