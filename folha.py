"""O arquivo "Meu jeito.txt": o estilo da pessoa num texto que ela lê e muda, no painel ou no bloco de notas.

Uma linha por escolha, "Nome (o que cabe): valor". Vazio quer dizer "copie da referência ou decida".
O arquivo manda: o que estiver escrito nele vale para o painel e para o Claude.
"""
import re
import unicodedata

NOME = "Meu jeito.txt"
REGRAS_MAX = 6000
COR = re.compile(r"#[0-9a-fA-F]{6}")
NOMES_DE_COR = {"preto": "#000000", "branco": "#FFFFFF", "vermelho": "#E5262B", "azul": "#2F6BFF", "verde": "#22B45A", "amarelo": "#FFD43B", "laranja": "#FF6A1A", "roxo": "#8B45F5", "rosa": "#FF3F9E", "cinza": "#8B8B92", "marrom": "#7A4A2B", "bege": "#EFE6D6", "dourado": "#D4A72C"}

# chave, nome no arquivo, o que cabe: opções {valor: como se escreve}, "cor", "numero" ou "texto"
CAMPOS = [
    ("A letra", [
        ("fonte", "Fonte", "texto"),
        ("tamanho", "Tamanho", "numero"),
        ("peso", "Grossura", {"fina": "fina", "normal": "normal", "negrito": "negrito", "preta": "bem grossa"}),
        ("italico", "Itálico", {"sim": "sim", "nao": "não"}),
        ("maiusculas", "Maiúsculas", {"sim": "tudo maiúsculo", "nao": "normal"}),
    ]),
    ("As cores", [
        ("cor0", "Cor principal", "cor"),
        ("cor1", "Cor de apoio", "cor"),
        ("cor_letra", "Cor da letra", "cor"),
        ("cor_forte", "Cor da palavra forte", "cor"),
        ("cor_fundo", "Cor do contorno ou da caixa", "cor"),
        ("cor_tela", "Cor do fundo do vídeo", "cor"),
    ]),
    ("A legenda", [
        ("palavras", "Palavras por vez", {"1": "1", "2": "2", "3": "3", "4": "4"}),
        ("destaque", "Palavra forte", {"cor": "colorida", "marcador": "com fundo", "acesa": "acende ao falar", "nada": "igual às outras"}),
        ("fundo", "Para ler bem", {"contorno": "contorno", "cartao": "caixa", "sombra": "sombra", "nada": "nada"}),
    ]),
    ("O vídeo", [
        ("tom", "Jeito de falar", "lista"),
        ("ritmo", "Ritmo", {"calmo": "calmo", "normal": "normal", "agitado": "agitado"}),
        ("duracao", "Duração", {"curto": "até 20 segundos", "medio": "20 a 40 segundos", "longo": "40 a 60 segundos"}),
        ("efeitos", "Efeitos de som", {"nenhum": "nenhum", "poucos": "poucos", "muitos": "muitos"}),
        ("fim", "Pedido no final", {"seguir": "seguir", "comentar": "comentar", "salvar": "salvar", "mandar": "mandar para alguém", "nenhum": "nenhum"}),
    ]),
]
TODOS = {k: (nome, tipo) for _, cs in CAMPOS for k, nome, tipo in cs}
REGRAS = "Com as minhas palavras"
AJUDA = {"fonte": "nome da fonte", "tamanho": "30 a 140", "tom": "até 3, com vírgula"}
ANTIGAS = {"grossa": ("Inter", "preta"), "larga": ("Montserrat", "preta"), "media": ("Inter", "normal"), "serifa": ("Playfair", "preta")}


def simples(s):
    s = unicodedata.normalize("NFD", str(s).lower())
    return re.sub(r"[^a-z0-9]+", " ", "".join(c for c in s if not unicodedata.combining(c))).strip()


def valor(k, v):
    """O valor certo, ou None se não der para entender."""
    v, tipo = str(v or "").strip(), TODOS[k][1]
    if tipo == "texto":
        v = re.sub(r"\s+", " ", v)
        return v if re.fullmatch(r"[^\"'<>{};\\]{1,60}", v) else None
    if tipo == "numero":
        v = {"pequena": "50", "media": "62", "grande": "92"}.get(simples(v), v)
        m = re.fullmatch(r"(\d{1,3})(?:[.,]\d+)?\s*(?:px)?", v)
        return str(max(30, min(140, int(m[1])))) if m else None
    if tipo == "cor":
        v = NOMES_DE_COR.get(simples(v), v)
        v = "#" + v if re.fullmatch(r"[0-9a-fA-F]{6}", v) else v
        return v.upper() if COR.fullmatch(v) else None
    return next((x for x, t in tipo.items() if simples(v) in (simples(x), simples(t))), None)


def limpa(d, cores=None):
    """Só o que vale, inclusive de uma folha feita antes de existir o arquivo."""
    d = dict(d) if isinstance(d, dict) else {}
    if d.get("letra") in ANTIGAS and not d.get("fonte"):
        d["fonte"], d["peso"] = ANTIGAS[d["letra"]][0], d.get("peso") or ANTIGAS[d["letra"]][1]
    if d.get("tema") and not d.get("cor_tela"):
        d["cor_tela"] = {"claro": "#F6F2EA", "escuro": "#0E0F13", "marca": (cores or [""])[0]}.get(d["tema"], "")
    fora = {k: valor(k, d[k]) for k in TODOS if k not in ("cor0", "cor1", "tom") and d.get(k)}
    regras = re.sub(r"[\x00-\x08\x0b-\x1f]", " ", str(d.get("regras") or "").replace("\r\n", "\n")).strip()[:REGRAS_MAX]
    return {**{k: v for k, v in fora.items() if v}, **({"regras": regras} if regras else {})}


def escrever(estilo, marca):
    tudo = {**estilo, "cor0": marca["cores"][0], "cor1": marca["cores"][1], "tom": ", ".join(marca.get("tom") or [])}
    fora = ["MEU JEITO DE EDITAR", "", "Escreva depois dos dois pontos e salve. Linha vazia: o Claude copia da referência ou decide.", "Cor: o nome (azul) ou o código (#2F6BFF)."]
    for parte, campos in CAMPOS:
        fora += ["", f"== {parte} =="]
        for k, nome, tipo in campos:
            cabe = AJUDA.get(k) or (", ".join(tipo.values()) if isinstance(tipo, dict) else "")
            v = tudo.get(k) or ""
            fora.append(f"{nome}{f' ({cabe})' if cabe else ''}: {tipo.get(v, v) if isinstance(tipo, dict) else v}".rstrip())
    return "\r\n".join([*fora, "", f"== {REGRAS} ==", *(estilo.get("regras") or "").split("\n"), ""])


def ler(texto):
    """(estilo, cores {0: '#..'}, tom ou None, o que não deu para entender)."""
    texto = str(texto).replace("\ufeff", "").replace("\r\n", "\n")
    corte = re.search(rf"^\W*{REGRAS}\W*$", texto, re.I | re.M)
    cima, regras = (texto[:corte.start()], texto[corte.end():]) if corte else (texto, "")
    por_nome = {simples(nome): k for k, (nome, _) in TODOS.items()}
    estilo, cores, tom, duvidas, achei = {}, {}, None, [], 0
    for linha in cima.split("\n"):
        m = re.match(r"\s*([^:(]+?)\s*(?:\([^)]*\))?\s*:\s*(.*?)\s*$", linha)
        k = m and por_nome.get(simples(m[1]))
        if not k:
            continue
        achei += 1
        if k == "tom":
            tom = [t.strip()[:30] for t in m[2].split(",") if t.strip()][:3]
        elif m[2]:
            v = valor(k, m[2])
            if v is None:
                duvidas.append(f"{TODOS[k][0]}: {m[2][:40]}")
            elif k in ("cor0", "cor1"):
                cores[int(k[3])] = v
            else:
                estilo[k] = v
    if not achei and not corte:
        return None
    return limpa({**estilo, "regras": regras}), cores, tom, duvidas
