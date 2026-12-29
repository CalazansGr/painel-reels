"""Produção: do pedido ao vídeo no horário de postar.

    ~/.painel-reels/pedidos/<id>.json   um arquivo por vídeo: o que foi pedido e em que pé está
    Meu Drive/Painel de Reels/
        _marca.json                     @, nicho, público, tom, cores, a folha "Meu jeito" e quantos vídeos por dia
        _mensagens.json                 as respostas automáticas do Instagram (instagram.py envia)
        Vídeos brutos/                  gravações da pessoa
        Vídeos prontos/Para aprovar/    o que o Claude entregou
        Vídeos prontos/Aprovados/       2026-12-29 09h00 - Título.mp4  (dá para achar pelo celular)
        Vídeos prontos/Postados/

O painel nunca chama o Claude. É o Claude da pessoa, com esta pasta aberta, que busca os pedidos
pelas rotas "motor/..." (motor/painel.py cuida disso) e devolve os vídeos.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime
from pathlib import Path

import folha
import instagram

P = None  # o módulo servidor, entregue por usar()
APROVAR, APROVADOS, POSTADOS = "Para aprovar", "Aprovados", "Postados"
JEITOS = {"2d", "3d", "dividida", "noticia", "carrossel", "auto"}
MAX = 60
HORA_NO_NOME = re.compile(r"^(\d{4}-\d{2}-\d{2}) (\d{2})h(\d{2}) - (.+)$")
VOLTA_PARA_FILA = 20 * 60  # segundos sem notícia até outro Claude poder pegar o pedido
sinal = {"esperando": 0.0, "vivo": 0.0, "analisando": 0.0}


def usar(servidor):
    global P
    P = servidor
    instagram.usar(servidor, sys.modules[__name__])


# ---------- Pedidos ----------
def pasta_pedidos():
    p = P.CASA / "pedidos"
    p.mkdir(parents=True, exist_ok=True)
    return p


def ler(pid):
    if not re.fullmatch(r"[0-9a-f]{12}", str(pid or "")):
        raise P.Falha("Esse vídeo não existe mais.", 404)
    x = P.ler_json(pasta_pedidos() / f"{pid}.json", None)
    if not x:
        raise P.Falha("Esse vídeo não existe mais.", 404)
    return x


def gravar(x):
    P.gravar_json(pasta_pedidos() / f"{x['id']}.json", x)


def todos():
    fora = []
    for p in pasta_pedidos().glob("*.json"):
        try:
            x = json.loads(p.read_text(encoding="utf-8"))
            if x.get("id") == p.stem:
                fora.append(x)
        except (ValueError, OSError):
            pass  # um arquivo estragado não derruba os outros
    return sorted(fora, key=lambda x: (x.get("quando", 0), x.get("n", 0)))


def novo(**k):
    return {"id": uuid.uuid4().hex[:12], "tipo": "video", "estado": "produzindo", "pct": 0, "etapa": "", "erro": "", "titulo": "", "fala": "", "formato": None,
            "quando": time.time(), "versao": 0, "ajustes": [], "arquivo": "", "pego": 0, **k}


# ---------- Vídeos prontos e brutos no Drive ----------
def prontos():
    r = P.raiz() / P.PASTAS[2]
    for n in (APROVAR, APROVADOS, POSTADOS):
        (r / n).mkdir(parents=True, exist_ok=True)
    return r


def brutos_dir():
    r = P.raiz() / P.PASTAS[1]
    r.mkdir(exist_ok=True)
    return r


def renomear(de, para):
    """O navegador ou o Drive podem estar com o arquivo na mão por um instante."""
    for i in range(6):
        try:
            de.rename(para)
            return
        except PermissionError:
            if i == 5:
                raise P.Falha("Esse vídeo está aberto em outro programa. Feche e tente de novo.", 409) from None
            time.sleep(0.25)


def mudar_de_pasta(x, pasta, nome):
    r = prontos()
    de, para = r / x["arquivo"], P.livre(r / pasta, nome + P.fim_de(x["arquivo"]))
    if de.parent == r / pasta and P.sem_fim(de) == nome:
        return
    renomear(de, para)
    x["arquivo"] = para.relative_to(r).as_posix()


def titulo_de(caminho):
    m = HORA_NO_NOME.match(P.sem_fim(caminho))
    return m[4] if m else P.sem_fim(caminho)


def acertar(pedidos):
    """O Drive manda: vídeo que apareceu, sumiu ou mudou de nome por lá é acertado aqui. Nada é apagado."""
    r = prontos()
    achados, slides = {}, {}
    for n in (APROVAR, APROVADOS, POSTADOS):
        for p in (r / n).iterdir():
            if p.suffix.lower() in P.VIDEO and P.visivel(p) and p.is_file():
                achados[p.relative_to(r).as_posix()] = p.stat()
            elif p.is_dir() and P.visivel(p):
                s = P.slides_de(p)
                if s:
                    slides[p.relative_to(r).as_posix()] = [x.suffix.lower()[1:] for x in s]
                    achados[p.relative_to(r).as_posix()] = P.Medida(s)
    com = [x for x in pedidos if x["estado"] in ("aprovar", "agendado", "publicado")]
    donos = {x["arquivo"] for x in com}
    soltos = [k for k in achados if k not in donos]
    for x in com:
        if x["arquivo"] not in achados:
            mesmo = next((k for k in soltos if achados[k].st_size == x.get("tam")), None)
            if mesmo:
                soltos.remove(mesmo)
                x["arquivo"] = mesmo
                gravar(x)
    ocupados = {x["arquivo"] for x in pedidos if x["estado"] == "produzindo"}  # versão antiga de um vídeo sendo refeito
    for k in soltos:
        if k in ocupados:
            continue
        m = HORA_NO_NOME.match(P.sem_fim(k))
        pasta = k.split("/")[0]
        x = novo(titulo=titulo_de(k), arquivo=k, tam=achados[k].st_size, versao=1, quando=achados[k].st_mtime, estado="aprovar", formato="carrossel" if k in slides else None)
        if pasta == POSTADOS or (m and pasta == APROVADOS):
            feito = datetime.fromtimestamp(achados[k].st_mtime)
            x.update(estado="publicado" if pasta == POSTADOS else "agendado", dia=m[1] if m else feito.strftime("%Y-%m-%d"), hora=f"{m[2]}:{m[3]}" if m else feito.strftime("%H:%M"))
        gravar(x)
        pedidos.append(x)
    for x in com + [x for x in pedidos if x["arquivo"] in soltos]:
        if x["arquivo"] in slides:
            x["slides"] = slides[x["arquivo"]]
        else:
            x.pop("slides", None)
    return [x for x in pedidos if x["estado"] not in ("aprovar", "agendado", "publicado") or x["arquivo"] in achados]


def lista_brutos():
    import hashlib
    base, fora = brutos_dir(), []
    duracoes = P.ler_json(P.CASA / "duracoes.json", {})
    for k, st in P.videos_de(base).items():
        chave = hashlib.sha1(f"{k}|{st.st_size}".encode()).hexdigest()[:12]
        fora.append({"id": k, "nome": Path(k).stem, "chave": chave, "dur": duracoes.get(chave, 0), "capa": (P.CASA / "capas" / f"{chave}.jpg").exists(), "quando": st.st_mtime})
    return sorted(fora, key=lambda b: -b["quando"])


def achar_bruto(bid):
    if bid not in P.videos_de(brutos_dir()):
        raise P.Falha("Essa gravação não está mais na pasta Vídeos brutos.", 404)
    return brutos_dir() / bid


# ---------- Marca e ritmo ----------
MARCA = {"arroba": "", "nicho": "", "publico": "", "tom": [], "cores": ["#FF6A1A", "#FFFFFF"]}
RITMO = {"n": 3, "das": "08:00", "ate": "21:00"}
# O que ela marcou para copiar de uma referência vale mais que a folha, só naquele vídeo
COPIAR_VENCE = {"Legenda": ("fonte", "peso", "italico", "tamanho", "palavras", "maiusculas", "destaque", "fundo", "cor_letra", "cor_forte", "cor_fundo"), "Ritmo": ("ritmo",), "Visual": ("cor_tela",), "Cores": ("cor_tela", "cor_letra", "cor_forte"), "Letras": ("fonte", "peso", "italico", "maiusculas")}


def estilo_do_video(estilo, p):
    """A folha já sem o que este vídeo copia da referência."""
    fora = dict(estilo)
    for c in (p.get("copiar") or []) if p.get("escolhi") else []:
        for k in COPIAR_VENCE.get(c, ()):
            fora.pop(k, None)
    return fora


def ler_ajustes():
    try:
        d = P.ler_json(P.raiz() / "_marca.json", {})
    except ValueError:  # arquivo estragado: guarda uma cópia e recomeça
        with P.trava:
            arq = P.raiz() / "_marca.json"
            if arq.exists():
                arq.replace(P.livre(P.raiz(), "_marca-estragado.json"))
        d = {}
    marca, estilo = {**MARCA, **d.get("marca", {})}, d.get("estilo")
    try:  # o arquivo manda: ela pode ter mudado no bloco de notas
        lido = folha.ler(ler_folha())
    except (OSError, UnicodeError):
        lido = None
    if lido:
        estilo, cores, tom, folha_duvidas[:] = lido
        marca["cores"] = [cores.get(i, c) for i, c in enumerate(marca["cores"])]
        marca["tom"] = marca["tom"] if tom is None else tom
    else:
        folha_duvidas.clear()
    return marca, {**RITMO, **d.get("ritmo", {})}, folha.limpa(estilo, marca["cores"])


folha_duvidas = []


def ler_folha():
    cru = P.insistir(lambda: (P.raiz() / folha.NOME).read_bytes()) if (P.raiz() / folha.NOME).is_file() else b""
    if cru[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return cru.decode("utf-16")
    try:
        return cru.decode("utf-8-sig")
    except UnicodeDecodeError:  # bloco de notas antigo
        return cru.decode("cp1252", "replace")


def guardar_folha(estilo, marca):
    arq, texto_ = P.raiz() / folha.NOME, folha.escrever(estilo, marca).encode("utf-8-sig")
    if arq.is_file() and arq.read_bytes() == texto_:
        return
    novo_ = arq.with_name(arq.name + ".novo")
    P.insistir(lambda: novo_.write_bytes(texto_))
    P.insistir(lambda: novo_.replace(arq))


def usar_folha(d):
    """Ela mandou um arquivo pronto, feito aqui ou por outra pessoa."""
    lido = folha.ler(str(d.get("texto") or "")[:40_000])
    if not lido:
        raise P.Falha("Esse arquivo não é uma folha do Meu jeito. Baixe a sua, mude e mande de volta.")
    with P.trava:
        marca = ler_ajustes()[0]
        estilo, cores, tom, duvidas = lido
        ajustes({"estilo": estilo, "marca": {"cores": [cores.get(i, c) for i, c in enumerate(marca["cores"])], **({} if tom is None else {"tom": tom})}})
    return {"duvidas": duvidas}


def abrir_folha(_):
    """Abre o arquivo no bloco de notas dela."""
    with P.trava:
        marca, _, estilo = ler_ajustes()
        if not (P.raiz() / folha.NOME).is_file():
            guardar_folha(estilo, marca)
    arq = P.raiz() / folha.NOME
    try:
        os.startfile(arq) if os.name == "nt" else subprocess.run(["open", arq], check=True)
    except (OSError, subprocess.SubprocessError):
        raise P.Falha(f"Não consegui abrir. O arquivo é “{folha.NOME}”, na pasta Painel de Reels do seu Drive.") from None
    return {}


FONTE = {".ttf": "font/ttf", ".otf": "font/otf", ".woff2": "font/woff2", ".woff": "font/woff"}


def fontes():
    """As fontes que ela mandou, na pasta Fontes. O nome do arquivo é o nome da fonte."""
    d = P.raiz() / "Fontes"
    return {p.stem: p for p in sorted(d.iterdir()) if p.suffix.lower() in FONTE and P.visivel(p)} if d.is_dir() else {}


def guardar_fonte(nome, corpo):
    nome, fim = P.nome_de_arquivo(Path(nome).stem), Path(nome).suffix.lower()
    if fim not in FONTE or corpo[:4] not in (b"\x00\x01\x00\x00", b"OTTO", b"true", b"wOF2", b"wOFF"):
        raise P.Falha("Isso não é uma fonte. Use um arquivo TTF ou OTF. Se veio num ZIP, abra o ZIP antes.")
    nome = re.sub(r"[\"'<>{};]", "", nome)[:60]
    d = P.raiz() / "Fontes"
    d.mkdir(exist_ok=True)
    for velha in [p for n, p in fontes().items() if n.casefold() == nome.casefold()]:
        velha.unlink()
    P.insistir(lambda: (d / (nome + fim)).write_bytes(corpo))
    return nome


def ajustes(d):
    with P.trava:
        marca, ritmo, estilo = ler_ajustes()
        m, r = d.get("marca") or {}, d.get("ritmo") or {}
        for k in ("arroba", "nicho", "publico"):
            if k in m:
                marca[k] = str(m[k])[:200].strip()
        if isinstance(m.get("tom"), list):
            marca["tom"] = [str(t)[:30] for t in m["tom"][:3]]
        if isinstance(m.get("cores"), list) and len(m["cores"]) == 2 and all(re.fullmatch(r"#[0-9a-fA-F]{6}", str(c)) for c in m["cores"]):
            marca["cores"] = m["cores"]
        if r:
            horas = [r.get("das", ritmo["das"]), r.get("ate", ritmo["ate"])]
            if not all(re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", str(h)) for h in horas) or horas[0] >= horas[1]:
                raise P.Falha("A hora final precisa ser depois da primeira.")
            ritmo = {"n": max(1, min(MAX, int(r.get("n", ritmo["n"])))), "das": horas[0], "ate": horas[1]}
        estilo = folha.limpa(d["estilo"], marca["cores"]) if isinstance(d.get("estilo"), dict) else estilo
        P.gravar_json(P.raiz() / "_marca.json", {"marca": marca, "ritmo": ritmo, "estilo": estilo})
        if "marca" in d or "estilo" in d or not (P.raiz() / folha.NOME).is_file():
            guardar_folha(estilo, marca)
        return {}


# ---------- Mensagens automáticas: aqui se guarda e se pede para o Claude montar. Quem envia é instagram.py ----------
QUANDO = {"comentario", "direct", "story"}
OBJETIVOS = {"link", "preco", "horario", "duvida"}


def ler_dms():
    d = P.ler_json(P.raiz() / "_mensagens.json", [])
    return [x for x in d if isinstance(x, dict) and x.get("id")] if isinstance(d, list) else []


def dms_visiveis():
    try:
        return ler_dms()
    except ValueError:
        return []  # arquivo estragado não derruba a tela; salvar por cima dá erro


def gravar_dms(lista):
    P.gravar_json(P.raiz() / "_mensagens.json", lista)


def endereco(v):
    v = str(v or "").strip()[:500]
    if v and not re.fullmatch(r"https?://[^\s.]+\.\S+", v, re.I) and not re.fullmatch(r"\[[^\]]+\]", v):
        raise P.Falha("O link precisa começar com https://")
    return v


def dm_limpa(d):
    if not isinstance(d, dict) or d.get("quando") not in QUANDO:
        raise P.Falha("Escolha quando responder.")
    msg = re.sub(r"[\x00-\x09\x0b-\x1f]", " ", str(d.get("texto") or "").replace("\r\n", "\n")).strip()[:900]
    if not msg:
        raise P.Falha("Escreva a mensagem que a pessoa vai receber.")
    palavras = d.get("palavras") if isinstance(d.get("palavras"), list) else []
    comenta = d["quando"] == "comentario"
    x = {"id": d["id"] if re.fullmatch(r"[0-9a-f]{12}", str(d.get("id") or "")) else uuid.uuid4().hex[:12], "quando": d["quando"],
            "palavras": [w for w in (texto(w, 40) for w in palavras[:12]) if w], "onde": re.sub(r"\D", "", str(d.get("onde") or ""))[:30] if comenta else "", "texto": msg,
            "botao": texto(d.get("botao"), 20), "link": endereco(d.get("link")), "publica": texto(d.get("publica"), 200) if comenta else "",
            "ligada": False, "nova": bool(d.get("nova"))}
    if len(instagram.mensagem(x).encode()) > 1000:
        raise P.Falha("A mensagem passou do tamanho que o Instagram aceita. Corte um pouco.")
    return x


def pode_ligar(x, lista):
    """Ligar é começar a mandar mensagem de verdade: aqui se confere tudo de novo, mesmo que a tela já tenha conferido."""
    if not instagram.ligada():
        raise P.Falha("Conecte o Instagram antes de ligar.")
    falta = re.search(r"\[[^\]]+\]", " ".join((x["texto"], x["publica"], x["botao"], x["link"])))
    if falta:
        raise P.Falha(f"Troque {falta[0]} pela informação de verdade.")
    minhas = {instagram.norma(p) for p in x["palavras"]}
    for y in lista:
        if y["id"] != x["id"] and y.get("ligada") and (y["quando"], y.get("onde", "")) == (x["quando"], x["onde"]):
            suas = {instagram.norma(p) for p in y["palavras"]}
            if minhas & suas or (not minhas and not suas):
                raise P.Falha("Outra resposta ligada já usa essa palavra. Mude a palavra.")


def abrir_dms():
    try:
        return ler_dms()
    except ValueError:
        raise P.Falha("O arquivo das mensagens está estragado no Drive. Restaure uma versão antiga de _mensagens.json por lá.", 500) from None


def salvar_dm(d):
    with P.trava:
        x, lista = dm_limpa(d.get("dm")), abrir_dms()
        i = next((k for k, y in enumerate(lista) if y["id"] == x["id"]), None)
        if d["dm"].get("ligada"):
            pode_ligar(x, lista)
            antes = lista[i] if i is not None else {}
            x.update(ligada=True, ligada_em=antes.get("ligada_em") if antes.get("ligada") else time.time())  # vale para o que chegar daqui em diante
        if i is not None:
            lista[i] = x
        elif len(lista) >= 100:
            raise P.Falha("Você já tem 100 respostas. Apague alguma antes.")
        else:
            volta = d.get("volta")
            lista.insert(max(0, min(len(lista), volta)) if isinstance(volta, int) else 0, x)
        gravar_dms(lista)
        return {}


def apagar_dm(d):
    with P.trava:
        gravar_dms([x for x in abrir_dms() if x["id"] != d.get("id")])
        return {}


def pedidos_dms():
    return [x for x in todos() if x["tipo"] == "mensagens" and x["estado"] == "produzindo"]


def cancelar_dms(_):
    with P.trava:
        for x in pedidos_dms():
            P.apagar(pasta_pedidos() / f"{x['id']}.json")
        return {}


def montar_dms(d):
    with P.trava:
        P.raiz()
        quer = [q for q in (d.get("quer") or []) if q in OBJETIVOS]
        conta = str(d.get("texto") or "").strip()[:1500]
        if not quer and not conta:
            raise P.Falha("Escolha pelo menos uma opção, ou escreva o que você quer.")
        link = endereco(d.get("link"))
        cancelar_dms({})  # um pedido por vez
        gravar(novo(tipo="mensagens", pedido={"quer": quer, "texto": conta, "link": link}))
        return {}


def m_mensagens(d):
    with P.trava:
        x = meu(d)
        dms = d.get("dms")
        if x["tipo"] != "mensagens" or not isinstance(dms, list) or not 1 <= len(dms) <= 12:
            raise P.Falha("Mande de 1 a 12 mensagens para esse pedido.")
        prontas = [dm_limpa({**m, "id": "", "nova": True} if isinstance(m, dict) else None) for m in dms]
        gravar_dms(prontas + abrir_dms())
        x.update(estado="descartado")
        gravar(x)
        return {"guardadas": len(prontas)}


# ---------- O que a tela mostra ----------
def presenca(pedidos):
    agora = time.time()
    if any(x["estado"] == "produzindo" and x.get("pego") and not x.get("erro") and agora - x["pego"] < VOLTA_PARA_FILA for x in pedidos):
        return "produzindo"
    return "ligado" if agora - sinal["esperando"] < 15 or agora - sinal["vivo"] < 120 or agora - sinal["analisando"] < 600 else "desligado"


CAMPOS = ("id", "titulo", "fala", "formato", "estado", "pct", "etapa", "erro", "dia", "hora", "versao", "roteiro", "obs", "ajustes", "legenda", "slides")


def visao():
    with P.trava:
        pedidos = [x for x in acertar(todos()) if x["tipo"] == "video" and x["estado"] != "descartado"]
        marca, ritmo, estilo = ler_ajustes()
        monta = pedidos_dms()[-1:]
        tempos = [x["minutos"] for x in pedidos if x.get("minutos")][-10:]
        videos = [{**{k: x[k] for k in CAMPOS if k in x}, "formato": x.get("formato") or (x.get("pedido") or {}).get("jeito"), "pedido": x.get("pedido") or {}, "arquivo": bool(x["arquivo"]) and x["estado"] != "produzindo",
                   "capa": (P.CASA / "capas" / f"{x['id']}.jpg").exists()} for x in pedidos]
        ig = instagram.visao()
        return {"videos": videos, "brutos": lista_brutos(), "marca": marca, "ritmo": ritmo, "estilo": estilo, "folha": {"duvidas": list(folha_duvidas), "fontes": list(fontes())}, "claude": {"estado": presenca(pedidos)},
                "chaves": {k: "ok" if k in chaves() else "falta" for k in VOZES}, "previsao": round(sum(tempos) / len(tempos), 1) if tempos else 0,
                "instagram": ig, "dms": [{**m, "enviadas": ig.get("contagem", {}).get(m["id"], 0)} for m in dms_visiveis()], "dmPedido": {"erro": monta[0]["erro"], "pedido": monta[0]["pedido"]} if monta else None}


# ---------- Pedir ----------
def texto(v, n):
    return re.sub(r"[\x00-\x08\x0b-\x1f]", " ", str(v or "")).strip()[:n]


def pedir(d):
    with P.trava:
        base, lista = P.refs_dir(), d.get("pedidos")
        if not isinstance(lista, list) or not lista:
            raise P.Falha("Escreva pelo menos um assunto.")
        if len(lista) > MAX:
            raise P.Falha(f"Peça até {MAX} vídeos por vez.")
        fichas, prontos_ = {f["id"] for f in P.conferir(base).values()}, []
        for n, p in enumerate(lista):
            if not isinstance(p, dict) or not texto(p.get("assunto"), 600):
                raise P.Falha("Um dos vídeos está sem assunto.")
            if p.get("jeito") not in JEITOS:
                raise P.Falha("Escolha com o que o vídeo vai parecer.")
            if p.get("ref") and p["ref"] not in fichas:
                raise P.Falha("Essa referência não está mais no Drive.", 404)
            if p.get("gravacao"):
                achar_bruto(p["gravacao"])
            para = "youtube" if p.get("destino") == "youtube" and not e_carrossel(p) else "reels"
            prontos_.append(novo(n=n, titulo=texto(p.get("titulo"), 80) or texto(p["assunto"], 64), roteiro=bool(p.get("roteiro")) and not p.get("gravacao"), pedido={
                "assunto": texto(p["assunto"], 600), "destino": para, "jeito": p["jeito"], "ref": p.get("ref") or "", "copiar": [texto(c, 30) for c in (p.get("copiar") or [])[:10]], "escolhi": bool(p.get("escolhi")),
                "nota": texto(p.get("nota"), 300), "gravacao": p.get("gravacao") or "", "musica": p.get("musica") is not False, "voz": bool(p.get("voz"))}))
        for x in prontos_:
            gravar(x)
        return {}


def sugerir(d):
    with P.trava:
        P.raiz()
        x = novo(tipo="assuntos", pedido={"n": max(1, min(20, int(d.get("n") or 10))), "sobre": texto(d.get("sobre"), 300), "ref": texto(d.get("ref"), 12), "jeito": texto(d.get("jeito"), 10), "menos": [texto(m, 200) for m in (d.get("menos") or [])[:60]]})
        gravar(x)
        return {"id": x["id"]}


def sugestoes(pid):
    x = ler(pid)
    return {"temas": x.get("temas"), "erro": x["erro"]}


def cancelar_sugestao(d):
    x = ler(d.get("id"))
    if x["tipo"] == "assuntos":
        P.apagar(pasta_pedidos() / f"{x['id']}.json")
    return {}


# ---------- Decidir. Toda mudança guarda como estava, para dar para desfazer ----------
def guardar(antes, espera=None):
    chave = uuid.uuid4().hex
    P.desfaziveis[chave] = {"movidos": [], "antes": {}, "pedidos": antes, "espera": espera, "ate": time.time() + P.SEGUNDOS_PARA_DESFAZER}
    return chave


def desfazer(d):
    with P.trava:
        r = prontos()
        v = P.desfaziveis.get(d.get("chave"))
        if not v or "pedidos" not in v:
            raise P.Falha("Passou do tempo de desfazer.", 410)
        P.desfaziveis.pop(d["chave"])
        for antes in v["pedidos"]:
            agora = P.ler_json(pasta_pedidos() / f"{antes['id']}.json", antes)
            if antes["arquivo"] and agora["arquivo"] != antes["arquivo"]:
                de = Path(agora["arquivo"]) if agora["estado"] == "descartado" else r / agora["arquivo"]
                if de.exists():
                    para = r / antes["arquivo"]
                    para = P.livre(para.parent, para.name)
                    renomear(de, para)
                    antes["arquivo"] = para.relative_to(r).as_posix()
            gravar(antes)
        if v["espera"]:
            P.limpar_temporaria(v["espera"])
        return {}


def exige(x, *estados):
    if x["estado"] not in estados:
        raise P.Falha("Esse vídeo mudou de etapa. Olhe de novo.", 409)
    return x


def aprovar(d):
    with P.trava:
        itens, escolhidos = d.get("itens") or [], []
        pedidos = {x["id"]: x for x in acertar(todos())}
        saem = {i.get("id") for i in itens if isinstance(i, dict)}
        cheios = {(x.get("dia"), x.get("hora")) for x in pedidos.values() if x["estado"] in ("agendado", "publicado") and x["id"] not in saem}
        for i in itens:
            x, dia, hora = pedidos.get(i.get("id")), str(i.get("dia")), str(i.get("hora"))
            if not x:
                raise P.Falha("Esse vídeo não está mais no Drive.", 404)
            exige(x, "aprovar", "agendado")
            try:
                datetime.strptime(f"{dia} {hora}", "%Y-%m-%d %H:%M")
            except ValueError:
                raise P.Falha("Escolha o dia e a hora.") from None
            if (dia, hora) in cheios:
                raise P.Falha("Já tem um vídeo nesse horário. Escolha outro.", 409)
            cheios.add((dia, hora))
            escolhidos.append((x, dia, hora))
        antes = []
        for x, dia, hora in escolhidos:
            antes.append(json.loads(json.dumps(x)))
            mudar_de_pasta(x, APROVADOS, f"{dia} {hora.replace(':', 'h')} - {P.nome_de_arquivo(x['titulo'])}")
            x.update(estado="agendado", dia=dia, hora=hora)
            gravar(x)
        return {"desfazer": guardar(antes)}


def desagendar(d):
    with P.trava:
        x = exige(ler(d.get("id")), "agendado")
        antes = dict(x)
        mudar_de_pasta(x, APROVAR, P.nome_de_arquivo(x["titulo"]))
        x["estado"] = "aprovar"
        x.pop("dia", None), x.pop("hora", None)
        gravar(x)
        return {"desfazer": guardar([antes])}


def postado(d):
    with P.trava:
        x = exige(ler(d.get("id")), "agendado")
        antes = dict(x)
        mudar_de_pasta(x, POSTADOS, P.sem_fim(x["arquivo"]))
        x["estado"] = "publicado"
        gravar(x)
        return {"desfazer": guardar([antes])}


def ajustar(d):
    with P.trava:
        x = exige(ler(d.get("id")), "aprovar", "agendado", "gravar", "produzindo")
        pedido = texto(d.get("texto"), 600)
        if not pedido:
            raise P.Falha("Diga o que mudar.")
        antes = json.loads(json.dumps(x))
        x["ajustes"].append(pedido)
        if x["estado"] == "agendado":  # sai de Aprovados: a versão antiga não pode ser postada por engano
            mudar_de_pasta(x, APROVAR, P.nome_de_arquivo(x["titulo"]))
        m = re.search(r"\bfazer em (2d|3d)\b", pedido, re.I)
        if m:
            x["pedido"] = {**(x.get("pedido") or {}), "jeito": m[1].lower()}
            x["formato"] = m[1].lower()
        x.update(estado="produzindo", pct=0, etapa="", erro="", pego=0, quando=time.time())
        x.pop("dia", None), x.pop("hora", None)
        gravar(x)
        return {"desfazer": guardar([antes])}


def descartar(d):
    with P.trava:
        x = exige(ler(d.get("id")), "aprovar", "agendado", "gravar", "produzindo")
        antes, espera = json.loads(json.dumps(x)), None
        arq = prontos() / x["arquivo"] if x["arquivo"] else None
        if arq and arq.exists():
            espera = P.temporaria(P.raiz(), "apagar")
            renomear(arq, espera / arq.name)
            x["arquivo"] = str(espera / arq.name)
        x["estado"] = "descartado"
        gravar(x)
        return {"desfazer": guardar([antes], espera)}


def de_novo(d):
    with P.trava:
        x = exige(ler(d.get("id")), "produzindo")
        x.update(erro="", pct=0, etapa="", pego=0)
        gravar(x)
        return {}


def gravei(d):
    with P.trava:
        x = exige(ler(d.get("id")), "gravar")
        achar_bruto(d.get("gravacao"))
        antes = json.loads(json.dumps(x))
        x["pedido"] = {**x["pedido"], "gravacao": d["gravacao"]}
        x.update(estado="produzindo", roteiro=False, pct=0, etapa="", pego=0, quando=time.time())
        gravar(x)
        return {"desfazer": guardar([antes])}


def guardar_bruto(origem, nome):
    base = brutos_dir()
    entrada = P.temporaria(P.raiz(), "entrando")
    try:
        shutil.copyfile(origem, entrada / nome)
        with P.trava:
            final = P.livre(base, nome)
            (entrada / nome).rename(final)
        return final.name
    finally:
        P.limpar_temporaria(entrada)


# ---------- Voz: a chave fica só neste computador ----------
VOZES = {"eleven": ("https://api.elevenlabs.io/v1/voices", "ElevenLabs"), "vibi": ("https://api.vibi.pro/v1/auth/me", "Vibi.pro")}


def chaves():
    try:
        return P.ler_json(P.CASA / "chaves.json", {})
    except ValueError:
        return {}


def testar_voz(d):
    qual, chave = d.get("qual"), str(d.get("chave") or "").strip()
    if qual not in VOZES or not re.fullmatch(r"[\x21-\x7e]{8,300}", chave):
        raise P.Falha("Essa chave não parece completa. Copie de novo e cole aqui.")
    url, nome = VOZES[qual]
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"xi-api-key": chave, "User-Agent": "painel/1.0"}), timeout=20) as r:
            r.read()
    except urllib.error.HTTPError as e:
        corpo = e.read(2000).decode("utf-8", "replace")
        if "missing_permissions" in corpo:
            raise P.Falha("A chave existe, mas falta permissão. Ao criar a chave, libere Texto para fala e Vozes.") from None
        if e.code in (401, 403):
            raise P.Falha("Essa chave não funcionou. Confira se copiou inteira, ou crie outra.") from None
        raise P.Falha(f"O {nome} não respondeu direito agora. Tente de novo em alguns minutos.", 502) from None
    except OSError:
        raise P.Falha("Sem resposta. Veja se a internet está funcionando e tente de novo.", 502) from None
    with P.trava:
        P.gravar_json(P.CASA / "chaves.json", {**chaves(), qual: chave})
    return {}


def tirar_voz(d):
    with P.trava:
        P.gravar_json(P.CASA / "chaves.json", {k: v for k, v in chaves().items() if k != d.get("qual")})
    return {}


# ---------- Rotas do motor: quem chama é motor/painel.py, usado pelo Claude ----------
def e_carrossel(p):
    """Pediram carrossel, ou pediram "igual à referência" e ela é um."""
    if p.get("jeito") != "auto":
        return p.get("jeito") == "carrossel"
    return any(f["id"] == p.get("ref") and not P.fim_de(k) for k, f in P.conferir(P.refs_dir()).items())


def pacote(x):
    """Tudo que o Claude precisa para fazer, já com os caminhos dos arquivos."""
    marca, _, estilo = ler_ajustes()
    p = dict(x.get("pedido") or {})
    fora = {"id": x["id"], "tipo": x["tipo"], "titulo": x["titulo"], "destino": p.get("destino") or "reels", "marca": marca, "estilo": estilo_do_video(estilo, p), "pedido": p, "versao": x["versao"], "tem_voz": [k for k in VOZES if k in chaves()]}
    if x["tipo"] == "video":
        minha = fontes().get(fora["estilo"].get("fonte"))
        if minha:
            fora["estilo"]["fonte_arquivo"] = str(minha)
        fora["fazer"] = "roteiro" if x.get("roteiro") else "carrossel" if e_carrossel(p) else "video"
        fora["pasta_de_trabalho"] = str(P.CASA / "trabalho" / x["id"])
        if x["ajustes"]:
            fora["mudar"] = x["ajustes"]
        if x["arquivo"]:
            fora["versao_anterior"] = str(prontos() / x["arquivo"])
        if x.get("fala"):
            fora["fala_atual"] = x["fala"]
        if p.get("gravacao"):
            fora["gravacao"] = str(brutos_dir() / p["gravacao"])
    if x["tipo"] == "mensagens":
        fora["ja_existem"] = [{k: m.get(k) for k in ("quando", "palavras", "onde", "texto", "link")} for m in dms_visiveis()]
        fora["posts"] = instagram.visao().get("posts", [])  # só com o Instagram conectado: o id serve para prender a resposta a um vídeo
        fora["videos"] = [{"titulo": v["titulo"], "fala": v.get("fala", "")[:300]} for v in todos() if v["tipo"] == "video" and v["estado"] in ("agendado", "publicado")][-20:]
    if p.get("ref"):
        base = P.refs_dir()
        achado = next(((k, f) for k, f in P.conferir(base).items() if f["id"] == p["ref"]), None)
        if achado:
            k, f = achado
            fora["referencia"] = {"id": f["id"], "arquivo": str(base / k), "titulo": P.sem_fim(k), "formato": f.get("formato") if P.fim_de(k) else "carrossel", "analise": f.get("analise"), "pasta_fala_de": P.sobre_pasta(base, k.rpartition("/")[0])}
        else:
            fora["aviso"] = "A referência foi apagada do Drive. Siga pelo jeito pedido e pelo assunto."
    return fora


def analise_da_vez(marcar):
    """Referência guardada pelo painel e ainda não olhada. Devolve (pedido, quantas esperam)."""
    base, agora = P.refs_dir(), time.time()
    fichas = P.conferir(base)
    fila = sorted(((k, f) for k, f in fichas.items() if f.get("analisar") and agora - (f.get("analisando") or 0) > VOLTA_PARA_FILA), key=lambda kf: kf[1]["analisar"])
    if not fila:
        return None, 0
    k, f = fila[0]
    if marcar:
        f["analisando"] = sinal["analisando"] = agora
        P.gravar_fichas(base, fichas)
    return {"id": f["id"], "tipo": "referencia", "referencia": {"id": f["id"], "arquivo": str(base / k), "titulo": P.sem_fim(k), "formato": None if P.fim_de(k) else "carrossel", "pasta_fala_de": P.sobre_pasta(base, k.rpartition("/")[0])},
            "gostou": f.get("gostei") or [], "nota": f.get("nota") or "", "marca": ler_ajustes()[0]}, len(fila)


def m_proximo(d):
    sinal["esperando" if d.get("esperando") else "vivo"] = time.time()
    with P.trava:
        agora = time.time()
        fila = [x for x in todos() if x["estado"] == "produzindo" and not x["erro"] and not x.get("temas") and agora - (x.get("pego") or 0) > VOLTA_PARA_FILA]
        fila.sort(key=lambda x: ({"assuntos": 0, "mensagens": 1}.get(x["tipo"], 2), not x["ajustes"], x.get("quando", 0), x.get("n", 0)))  # quem está olhando para a tela vem primeiro
        if not fila or d.get("olhar"):
            if d.get("olhar"):
                return {"pedido": None, "fila": len(fila)}
            x, n = analise_da_vez(True)  # análise só quando não há vídeo esperando
            return {"pedido": x, "fila": max(0, n - 1)}
        x = fila[0]
        dados = pacote(x)  # antes de marcar: se o Drive estiver fechado, o pedido continua na fila
        x.update(pego=agora, comecou=agora, etapa="Começando", pct=2)
        gravar(x)
        return {"pedido": dados, "fila": len(fila) - 1}


def m_retomar(_):
    """Conversa nova: o que uma conversa antiga deixou pela metade volta para a fila."""
    sinal["vivo"] = time.time()
    with P.trava:
        n = 0
        for x in todos():
            if x["estado"] == "produzindo" and x.get("pego"):
                x.update(pego=0, pct=0, etapa="")
                gravar(x)
                n += 1
        try:
            base = P.refs_dir()
            fichas = P.conferir(base)
            presas = [f for f in fichas.values() if f.pop("analisando", None)]
            if presas:
                P.gravar_fichas(base, fichas)
                n += len(presas)
        except P.Falha:
            pass  # Drive fechado: os vídeos já voltaram, as análises voltam sozinhas depois
        return {"voltaram": n}


def meu(d, *estados):
    sinal["vivo"] = time.time()
    x = ler(d.get("id"))
    if x["estado"] not in (estados or ("produzindo",)):
        raise P.Falha("A pessoa cancelou ou já resolveu esse pedido. Pare e pegue o próximo.", 409, "cancelado")
    return x


def m_andamento(d):
    with P.trava:
        x = meu(d)
        x.update(pego=time.time(), etapa=texto(d.get("etapa"), 40), pct=max(1, min(99, float(d.get("pct") or x["pct"] or 1))))
        gravar(x)
        return {}


def m_roteiro(d):
    with P.trava:
        x = meu(d)
        fala = texto(d.get("fala"), 12000)
        if not fala:
            raise P.Falha("Faltou o texto.")
        x.update(estado="gravar", fala=fala, titulo=texto(d.get("titulo"), 80) or x["titulo"], pct=0, etapa="", pego=0)
        if d.get("formato") in JEITOS - {"auto"}:
            x["formato"] = d["formato"]
        gravar(x)
        return {}


def m_assuntos(d):
    with P.trava:
        x = meu(d)
        temas = [texto(t, 200).replace("\n", " ") for t in d.get("temas") or [] if texto(t, 200)]
        if not temas:
            raise P.Falha("Faltaram os assuntos.")
        x.update(temas=temas[:20], estado="descartado")
        gravar(x)
        return {}


def medir(arquivo):
    """Largura, altura e segundos. Sem ffprobe, confia no arquivo."""
    if not shutil.which("ffprobe"):
        return None
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", str(arquivo)],
                       capture_output=True, text=True, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    try:
        j = json.loads(r.stdout)
        return j["streams"][0]["width"], j["streams"][0]["height"], float(j["format"].get("duration") or 0)
    except (ValueError, KeyError, IndexError):
        raise P.Falha("Esse arquivo não abre. Gere de novo.") from None


def conferir_slides(arq):
    """Só o que o Instagram aceita: de 2 a 10, todos em pé ou quadrados, na mesma proporção."""
    s = P.slides_de(arq)
    if not 2 <= len(s) <= 10:
        raise P.Falha(f"A pasta tem {len(s)} slides. Um carrossel tem de 2 a 10, e pelo menos um é imagem.")
    if any(p.suffix.lower() not in (".jpg", ".mp4") for p in s):
        raise P.Falha("Os slides precisam ser JPG, ou MP4 quando têm movimento.")
    lados = {tuple(m[:2]) for m in map(medir, s) if m}
    if len({round(a / b, 2) for a, b in lados}) > 1 or any(not 0.74 <= a / b <= 1.01 for a, b in lados):
        raise P.Falha(f"Os slides estão com tamanhos diferentes ou deitados: {sorted(lados)}. Use 1080x1350 em todos.")


def m_entregar(d):
    arq = Path(str(d.get("arquivo") or ""))
    varios = arq.is_dir()
    if varios:
        conferir_slides(arq)
    elif not arq.is_file() or arq.suffix.lower() != ".mp4":
        raise P.Falha("Não achei o MP4 para entregar.", 404)
    m = None if varios else medir(arq)
    with P.trava:
        x = meu(d)
        yt = (x.get("pedido") or {}).get("destino") == "youtube"
        if yt and varios:
            raise P.Falha("Este pedido é um vídeo para o YouTube. Carrossel só existe no Instagram e no TikTok.")
        if m and (m[0] <= m[1] if yt else m[0] >= m[1]):
            raise P.Falha(f"O vídeo tem {m[0]}x{m[1]}. " + ("É para o YouTube: precisa ser deitado, 1920x1080." if yt else "É para Instagram e TikTok: precisa ser em pé, 1080x1920."))
        if m and not 3 <= m[2] <= (600 if yt else 180):
            raise P.Falha(f"O vídeo tem {m[2]:.0f} s. Precisa ter de 3 a {600 if yt else 180} segundos.")
        titulo = texto(d.get("titulo"), 80) or x["titulo"]
    entrada = P.temporaria(P.raiz(), "entrando")
    try:
        parcial = entrada / ("slides" if varios else "video.mp4")
        (shutil.copytree if varios else shutil.copyfile)(arq, parcial)  # fora da trava: pode demorar
        with P.trava:
            x = meu(d)
            r = prontos()
            antiga = r / x["arquivo"] if x["arquivo"] else None
            if antiga and antiga.exists():
                shutil.rmtree(antiga) if antiga.is_dir() else antiga.unlink()  # a versão que a pessoa pediu para refazer; fica na Lixeira do Drive
            final = P.livre(r / APROVAR, P.nome_de_arquivo(titulo) + ("" if varios else ".mp4"))
            tam = P.tamanho_de(parcial)
            renomear(parcial, final)
            P.apagar(P.CASA / "capas" / f"{x['id']}.jpg")
            x.update(estado="aprovar", titulo=titulo, arquivo=final.relative_to(r).as_posix(), tam=tam, versao=x["versao"] + 1, pct=0, etapa="", erro="", pego=0,
                     fala=texto(d.get("fala"), 12000) or x.get("fala", ""), obs=texto(d.get("obs"), 300), legenda=str(d.get("legenda") or "").strip()[:2200] or x.get("legenda", ""), minutos=round((time.time() - x.get("comecou", time.time())) / 60, 1))
            if varios or d.get("formato") in JEITOS - {"auto"}:
                x["formato"] = "carrossel" if varios else d["formato"]
            gravar(x)
            return {"arquivo": str(final)}
    finally:
        with P.trava:
            P.limpar_temporaria(entrada)


def m_falhar(d):
    with P.trava:
        if not (pasta_pedidos() / f"{re.sub('[^0-9a-f]', '', str(d.get('id')))}.json").exists():  # não é vídeo: é a análise de uma referência
            base = P.refs_dir()
            fichas, _, f = P.achar_ref(base, d.get("id"))
            for k in ("analisar", "analisando"):
                f.pop(k, None)
            f["analise_erro"] = texto(d.get("erro"), 200) or "Não consegui entender esse vídeo."
            sinal.update(vivo=time.time(), analisando=0.0)
            P.gravar_fichas(base, fichas)
            return {}
        x = meu(d)
        x.update(erro=texto(d.get("erro"), 200) or "Não deu certo desta vez.", pct=0, etapa="", pego=0)
        gravar(x)
        return {}


def m_ficha(d):
    """O que o Claude entendeu de uma referência. Fica guardado: a próxima vez não precisa olhar o vídeo de novo."""
    with P.trava:
        base = P.refs_dir()
        fichas, _, f = P.achar_ref(base, d.get("ref"))
        a = d.get("analise")
        if not isinstance(a, dict) or len(json.dumps(a)) > 20000:
            raise P.Falha("A análise precisa ser um objeto de até 20 mil letras.")
        f["analise"] = a
        for k in ("analisar", "analisando", "analise_erro"):
            f.pop(k, None)
        sinal.update(vivo=time.time(), analisando=0.0)
        if a.get("formato") in JEITOS - {"auto"}:
            f["formato"] = a["formato"]
        if a.get("fala"):
            f["fala"] = texto(a["fala"], 1500)
        P.gravar_fichas(base, fichas)
        return {}


def m_estado(_):
    sinal["vivo"] = time.time()
    e = P.estado()
    fora = {"drive": e["drive"], "ligado": e["ligado"], "baixador": e["baixador"], "vozes": [k for k in VOZES if k in chaves()]}
    if e["ligado"]:
        v = visao()
        fora.update(marca=v["marca"], estilo=v["estilo"], ritmo=v["ritmo"], brutos=len(v["brutos"]), refs=len(P.lista()["refs"]), previsao_min=v["previsao"], videos={s: sum(1 for x in v["videos"] if x["estado"] == s) for s in ("produzindo", "gravar", "aprovar", "agendado", "publicado")},
                    instagram={k: v for k, v in v["instagram"].items() if k not in ("posts", "contagem")})
    return fora




# rota: (o que faz, o que devolve junto)
ACOES = {
    "producao/pedir": (pedir, visao), "producao/aprovar": (aprovar, visao), "producao/desagendar": (desagendar, visao), "producao/postado": (postado, visao),
    "producao/ajustar": (ajustar, visao), "producao/descartar": (descartar, visao), "producao/de-novo": (de_novo, visao), "producao/gravei": (gravei, visao), "producao/desfazer": (desfazer, visao),
    "dms/salvar": (salvar_dm, visao), "dms/apagar": (apagar_dm, visao), "dms/montar": (montar_dms, visao), "dms/cancelar": (cancelar_dms, visao), "motor/mensagens": (m_mensagens, None),
    "producao/sugerir": (sugerir, None), "producao/sugerir/cancelar": (cancelar_sugestao, None), "ajustes": (ajustes, None), "folha/usar": (usar_folha, visao), "folha/abrir": (abrir_folha, None), "voz/testar": (testar_voz, None), "voz/tirar": (tirar_voz, None),
    "motor/estado": (m_estado, None), "motor/proximo": (m_proximo, None), "motor/retomar": (m_retomar, None), "motor/andamento": (m_andamento, None), "motor/roteiro": (m_roteiro, None),
    "motor/assuntos": (m_assuntos, None), "motor/entregar": (m_entregar, None), "motor/falhar": (m_falhar, None), "motor/ficha": (m_ficha, None),
}
ACOES.update({k: (f, visao) for k, f in instagram.ACOES.items()})
