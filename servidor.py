"""Abre o painel neste computador e usa a pasta do Google Drive como banco de dados.

    Meu Drive/Painel de Reels/
        Referências/            vídeos sem pasta
            Animação/           uma pasta de verdade para cada pasta do painel
            Gancho/
                3 erros/        carrossel é uma pasta só com as imagens, na ordem: 01.jpg, 02.jpg...
            _painel.json        de onde veio cada vídeo e o que a pessoa gostou nele
        Vídeos brutos/          gravações da pessoa
        Vídeos prontos/         o que o Claude entregou (producao.py cuida desta parte)

O Drive manda: o que está na pasta é o que aparece no painel. Se o Drive sumir (programa fechado),
nada é apagado: o painel espera ele voltar. Só usa a biblioteca padrão; baixar links pede o yt-dlp.
"""
import json
import os
import re
import shutil
import string
import subprocess
import sys
import threading
import time
import unicodedata
import uuid
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

import instagram
import producao
import skills

AQUI = Path(__file__).resolve().parent
PORTA = int(os.environ.get("PAINEL_PORTA", 8770))
CASA = Path(os.environ.get("PAINEL_CASA", Path.home() / ".painel-reels"))  # nada disto vai para o Drive
NOME_RAIZ = "Painel de Reels"
PASTAS = ["Referências", "Vídeos brutos", "Vídeos prontos"]
TEMP = "_temporario"
VIDEO = {".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".mkv": "video/x-matroska"}
IMAGEM = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}
SITES = {"instagram.com": "Instagram", "tiktok.com": "TikTok", "youtube.com": "YouTube", "youtu.be": "YouTube"}
EDITAVEL = {"gostei", "nota", "formato", "dur", "destino"}
DESTINOS = {"reels", "youtube"}  # reels = Instagram e TikTok, em pé; youtube = deitado
SEGUNDOS_PARA_DESFAZER = float(os.environ.get("PAINEL_DESFAZER", 30))
MAIOR_ARQUIVO = 4 * 1024 ** 3

trava = threading.RLock()


class Falha(Exception):
    """Erro com texto pronto para a pessoa ler."""

    def __init__(self, texto, codigo=400, tipo=""):
        super().__init__(texto)
        self.codigo, self.tipo = codigo, tipo


# ---------- Onde fica o Drive ----------
def achar_drive():
    if os.environ.get("PAINEL_DRIVE"):
        p = Path(os.environ["PAINEL_DRIVE"])
        return p if p.is_dir() else None
    nomes = ["Meu Drive", "My Drive", "Mi unidad"]
    bases = [Path.home()]
    if os.name == "nt":
        bases += [Path(f"{letra}:\\") for letra in string.ascii_uppercase[2:]]
    else:
        nuvem = Path.home() / "Library" / "CloudStorage"
        bases += sorted(nuvem.glob("GoogleDrive-*")) if nuvem.is_dir() else []
    for base in bases:
        for nome in nomes:
            try:
                if (base / nome).is_dir():
                    return base / nome
            except OSError:
                pass
    return None


def insistir(fazer):
    """O Windows nega trocar ou apagar um arquivo enquanto outra parte do painel o lê. Dura milésimos: tenta de novo."""
    for _ in range(40):
        try:
            return fazer()
        except PermissionError:
            time.sleep(0.025)
    return fazer()


def apagar(caminho):
    insistir(lambda: Path(caminho).unlink(missing_ok=True))


def ler_json(caminho, padrao):
    try:
        return json.loads(insistir(lambda: Path(caminho).read_text(encoding="utf-8")))
    except FileNotFoundError:
        return padrao


def gravar_json(caminho, dados):
    caminho = Path(caminho)
    caminho.parent.mkdir(parents=True, exist_ok=True)
    novo = caminho.with_name(caminho.name + ".novo")
    insistir(lambda: novo.write_text(json.dumps(dados, ensure_ascii=False, indent=1), encoding="utf-8"))
    insistir(lambda: os.replace(novo, caminho))


def config():
    try:
        d = ler_json(CASA / "config.json", {})
        return d if isinstance(d, dict) else {}
    except ValueError:
        return {}


def ligado():
    return bool(config().get("ligado"))


def raiz():
    if not ligado():
        raise Falha("Conecte o Google Drive primeiro.", 409, "desligado")
    d = achar_drive()
    if not d:
        raise Falha("O Google Drive deste computador não está aberto. Abra o programa e tente de novo.", 503, "fechado")
    r = d / NOME_RAIZ
    if not r.is_dir():
        raise Falha(f"A pasta “{NOME_RAIZ}” não está mais no seu Drive. Conecte de novo para criar outra.", 503, "sumiu")
    (r / PASTAS[0]).mkdir(exist_ok=True)
    return r


def refs_dir():
    return raiz() / PASTAS[0]


# ---------- Nomes ----------
def igual(a, b):
    return unicodedata.normalize("NFC", a).casefold() == unicodedata.normalize("NFC", b).casefold()


def nome_de_pasta(nome):
    nome = re.sub(r"\s+", " ", unicodedata.normalize("NFC", str(nome or ""))).strip()
    if not nome:
        raise Falha("Escreva um nome para a pasta.")
    if len(nome) > 40:
        raise Falha("Use um nome com até 40 letras.")
    if re.search(r'[<>:"/\\|?*\x00-\x1f]', nome) or nome[0] in "._" or nome[-1] == ".":
        raise Falha('O nome não pode ter / \\ : * ? " < > | nem começar com ponto ou traço baixo.')
    if re.fullmatch(r"(con|prn|aux|nul|com\d|lpt\d)", nome, re.I) or igual(nome, "Todas") or igual(nome, "Sem pasta"):
        raise Falha("Esse nome não pode ser usado. Escolha outro.")
    return nome


def nome_de_arquivo(texto):
    texto = unicodedata.normalize("NFC", str(texto or ""))
    texto = re.sub(r'https?://\S+|[#@]\S+|[<>:"/\\|?*\x00-\x1f]', " ", texto)
    texto = re.sub(r"\s+", " ", texto).strip(" ._-")
    if len(texto) > 60:
        texto = texto[:60].rsplit(" ", 1)[0]
    return texto.strip(" ._-") or "Referência"


def fim_de(nome):
    """A extensão, só se for de arquivo. Carrossel é pasta, e "Claude 3.5" não termina em ".5"."""
    s = Path(nome).suffix
    return s if s.lower() in {*VIDEO, *IMAGEM, ".json"} else ""


def sem_fim(nome):
    n = Path(nome).name
    return n[:len(n) - len(fim_de(n))]


def livre(pasta, nome):
    """Caminho que ainda não existe: "Nome.mp4", "Nome (2).mp4"..."""
    p, n = Path(pasta) / nome, 2
    while p.exists():
        p, n = Path(pasta) / f"{sem_fim(nome)} ({n}){fim_de(nome)}", n + 1
    return p


# ---------- O que está na pasta ----------
def visivel(p):
    return p.name[0] not in "._~" and p.name.lower() != "desktop.ini"


def em_ordem(p):
    """2.jpg vem antes de 10.jpg."""
    return [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", p.name.casefold())]


def slides_de(pasta):
    """Os slides, se esta pasta é um carrossel: duas ou mais imagens e nenhuma pasta dentro. Senão, lista vazia.
    Vídeo solto junto só vale no que o Claude entregou (slide com movimento); em Referências, é uma pasta comum."""
    itens = [p for p in Path(pasta).iterdir() if visivel(p)]
    if any(p.is_dir() for p in itens):
        return []
    fora = [p for p in itens if p.suffix.lower() in IMAGEM or p.suffix.lower() in VIDEO]
    return sorted(fora, key=em_ordem) if len(fora) > 1 and any(p.suffix.lower() in IMAGEM for p in fora) else []


def carrossel(pasta):
    s = slides_de(pasta)
    return s if s and not any(p.suffix.lower() in VIDEO for p in s) else []


class Medida:
    """O mesmo que stat() dá para um vídeo, somando os slides."""

    def __init__(self, slides):
        st = [p.stat() for p in slides]
        self.st_size, self.st_mtime = sum(s.st_size for s in st), max(s.st_mtime for s in st)


def pastas_de(base):
    return sorted((p for p in base.iterdir() if p.is_dir() and visivel(p) and not carrossel(p)), key=lambda p: unicodedata.normalize("NFKD", p.name).casefold())


def achar_pasta(base, nome):
    """Só devolve pasta que existe de verdade: um nome vindo de fora nunca vira caminho direto."""
    if not nome:
        return base
    for p in pastas_de(base):
        if igual(p.name, str(nome)):
            return p
    raise Falha("Essa pasta não existe mais no Drive.", 404)


def ler_fichas(base):
    arq = base / "_painel.json"
    try:
        d = ler_json(arq, {})
        return dict(d.get("refs", {}))
    except (ValueError, AttributeError):  # arquivo estragado: guarda uma cópia e recomeça, os vídeos continuam lá
        os.replace(arq, livre(base, "_painel-estragado.json"))
        return {}


def ler_sobre(base):
    """Do que cada pasta fala: {"Obra": "erros que encarecem a obra"}"""
    try:
        return dict(ler_json(base / "_painel.json", {}).get("sobre", {}))
    except (ValueError, AttributeError):
        return {}


def sobre_pasta(base, nome):
    return ler_sobre(base).get(nome, "")


def gravar_fichas(base, fichas, sobre=None):
    gravar_json(base / "_painel.json", {"versao": 1, "refs": fichas, "sobre": ler_sobre(base) if sobre is None else sobre})


def videos_de(base):
    achados = {}
    for pasta in [base, *pastas_de(base)]:
        for p in pasta.iterdir():
            if p.suffix.lower() in VIDEO and visivel(p) and p.is_file():
                achados[p.relative_to(base).as_posix()] = p.stat()
    return achados


def carrosseis_de(base):
    achados = {}
    for pasta in [base, *pastas_de(base)]:
        for p in pasta.iterdir():
            if p.is_dir() and visivel(p):
                s = carrossel(p)
                if s:
                    achados[p.relative_to(base).as_posix()] = Medida(s)
    return achados


def conferir(base):
    """Acerta as fichas com o que existe no Drive. Vídeo mudado de pasta por lá mantém a ficha dele."""
    fichas, achados = ler_fichas(base), {**videos_de(base), **carrosseis_de(base)}
    perdidas = [k for k in fichas if k not in achados]
    novas = [k for k in achados if k not in fichas]
    mudou = bool(perdidas or novas)
    for criterio in (lambda a, b: Path(a).name == Path(b).name and fichas[a].get("tam") == achados[b].st_size,
                     lambda a, b: fichas[a].get("tam") == achados[b].st_size):
        for n in list(novas):
            velha = next((v for v in perdidas if criterio(v, n)), None)
            if velha:
                fichas[n] = fichas.pop(velha)
                perdidas.remove(velha)
                novas.remove(n)
    for v in perdidas:
        fichas.pop(v)
    for n in novas:
        st = achados[n]
        fichas[n] = {"id": uuid.uuid4().hex[:12], "origem": "Drive", "gostei": [], "nota": "", "quando": st.st_mtime, "tam": st.st_size}
    if mudou:
        gravar_fichas(base, fichas)
    return fichas


def deitada(capa):
    """A capa tem o formato do vídeo. Lê só o tamanho, no começo do JPEG. None se ainda não há capa."""
    try:
        d = capa.read_bytes()
    except OSError:
        return None
    i = 2
    while i + 9 < len(d) and d[i] == 0xFF:
        if 0xC0 <= d[i + 1] <= 0xCF and d[i + 1] not in (0xC4, 0xC8, 0xCC):
            return int.from_bytes(d[i + 7:i + 9], "big") > int.from_bytes(d[i + 5:i + 7], "big")
        i += 2 + int.from_bytes(d[i + 2:i + 4], "big")
    return None


def destino_de(f):
    """Para onde esta referência serve: o que a pessoa disse; senão, deitada é do YouTube e em pé é do Instagram e TikTok."""
    if f.get("destino") in DESTINOS:
        return f["destino"]
    d = deitada(CASA / "capas" / f"{f['id']}.jpg")
    return "youtube" if (f.get("deitado") if d is None else d) else "reels"


def lista():
    with trava:
        base = refs_dir()
        fichas = conferir(base)
        refs = []
        for k, f in fichas.items():
            pasta, _, nome = k.rpartition("/")
            n = len(carrossel(base / k)) if not fim_de(k) else 0
            refs.append({"dur": 0, "formato": None, "fala": "", "link": "", **f, **({"slides": n, "formato": "carrossel"} if n else {}), "titulo": sem_fim(nome), "pasta": pasta, "destino": "reels" if n else destino_de(f), "capa": bool(n) or (CASA / "capas" / f"{f['id']}.jpg").exists()})
        refs.sort(key=lambda x: -x.get("quando", 0))
        pastas, sobre = [], ler_sobre(base)
        for p in pastas_de(base):
            itens = [x for x in p.iterdir() if visivel(x)]
            n = sum(1 for x in refs if x["pasta"] == p.name)
            pastas.append({"nome": p.name, "outros": max(0, len(itens) - n), "sobre": sobre.get(p.name, "")})
        return {"pastas": pastas, "refs": refs, "baixando": fila_visivel()}


def achar_ref(base, rid):
    fichas = conferir(base)
    for k, f in fichas.items():
        if f["id"] == rid:
            return fichas, k, f
    raise Falha("Esse vídeo não está mais no Drive.", 404)


# ---------- Mudanças. Apagar espera alguns segundos fora de Referências, para dar para desfazer ----------
desfaziveis = {}


def temporaria(r, prefixo):
    p = r / TEMP / f"{prefixo}-{uuid.uuid4().hex[:8]}"
    p.mkdir(parents=True)
    return p


def limpar_temporaria(p):
    shutil.rmtree(p, ignore_errors=True)
    try:
        p.parent.rmdir()  # só sai se estiver vazia
    except OSError:
        pass


def guardar_volta(movidos, antes, espera=None):
    """movidos: [(de, para)]; antes: fichas de antes da mudança."""
    chave = uuid.uuid4().hex
    desfaziveis[chave] = {"movidos": movidos, "antes": antes, "espera": espera, "ate": time.time() + SEGUNDOS_PARA_DESFAZER}
    return chave


def faxina():
    while True:
        time.sleep(3)
        with trava:
            for k in [k for k, v in desfaziveis.items() if v["ate"] < time.time()]:
                v = desfaziveis.pop(k)
                if v["espera"]:
                    limpar_temporaria(v["espera"])


def criar_pasta(d):
    with trava:
        base, nome = refs_dir(), nome_de_pasta(d.get("nome"))
        if any(igual(p.name, nome) for p in base.iterdir() if p.is_dir()):
            raise Falha(f"Você já tem uma pasta ou um carrossel “{nome}”.", 409)
        (base / nome).mkdir()
        return {"nome": nome}


def renomear_pasta(d):
    with trava:
        base, novo = refs_dir(), nome_de_pasta(d.get("para"))
        p = achar_pasta(base, d.get("de") or "?")
        if any(igual(x.name, novo) and x != p for x in base.iterdir() if x.is_dir()):
            raise Falha(f"Você já tem uma pasta ou um carrossel “{novo}”.", 409)
        velho = p.name
        if velho != novo:
            fichas = conferir(base)
            p.rename(base / novo)
            sobre = ler_sobre(base)
            if velho in sobre:
                sobre[novo] = sobre.pop(velho)
            gravar_fichas(base, {(novo + k[len(velho):] if k.startswith(velho + "/") else k): f for k, f in fichas.items()}, sobre)
            for t in fila:
                if t["pasta"] == velho:
                    t["pasta"] = novo
            gravar_fila()
        return {"nome": novo}


def falar_de(d):
    with trava:
        base = refs_dir()
        nome, texto = achar_pasta(base, d.get("nome") or "?").name, re.sub(r"\s+", " ", str(d.get("texto") or "")).strip()[:120]
        gravar_fichas(base, conferir(base), {**ler_sobre(base), nome: texto})
        return {}


def apagar_pasta(d):
    with trava:
        r = raiz()
        base = r / PASTAS[0]
        p = achar_pasta(base, d.get("nome") or "?")
        fichas = conferir(base)
        antes = {k: f for k, f in fichas.items() if k.startswith(p.name + "/")}
        movidos, espera = [], None
        if d.get("manter"):
            for x in list(p.iterdir()):
                if x.name.lower() == "desktop.ini":
                    x.unlink()
                    continue
                para = livre(base, x.name)
                x.rename(para)
                movidos.append((x, para))
                ficha = fichas.pop(f"{p.name}/{x.name}", None)
                if ficha:
                    fichas[para.name] = ficha
            p.rmdir()
        else:
            espera = temporaria(r, "apagar")
            p.rename(espera / p.name)
            movidos.append((p, espera / p.name))
            fichas = {k: f for k, f in fichas.items() if k not in antes}
        gravar_fichas(base, fichas)
        for t in fila:
            if t["pasta"] == p.name:
                t["pasta"] = ""
        gravar_fila()
        return {"desfazer": guardar_volta(movidos, antes, espera)}


def mover_ref(d):
    with trava:
        base = refs_dir()
        fichas, k, f = achar_ref(base, d.get("id"))
        destino = achar_pasta(base, d.get("pasta"))
        de = base / k
        if de.parent == destino:
            return {}
        para = livre(destino, de.name)
        de.rename(para)
        fichas.pop(k)
        fichas[para.relative_to(base).as_posix()] = f
        gravar_fichas(base, fichas)
        return {"desfazer": guardar_volta([(de, para)], {k: f})}


def apagar_ref(d):
    with trava:
        r = raiz()
        base = r / PASTAS[0]
        fichas, k, f = achar_ref(base, d.get("id"))
        espera = temporaria(r, "apagar")
        para = espera / Path(k).name
        (base / k).rename(para)
        fichas.pop(k)
        gravar_fichas(base, fichas)
        return {"desfazer": guardar_volta([(base / k, para)], {k: f}, espera)}


def desfazer(d):
    with trava:
        base = refs_dir()
        v = desfaziveis.get(d.get("chave"))
        if not v or "pedidos" in v:
            raise Falha("Passou do tempo de desfazer. O arquivo ainda está na Lixeira do Google Drive.", 410)
        desfaziveis.pop(d["chave"])
        fichas = conferir(base)
        for de, para in reversed(v["movidos"]):
            if not para.exists():
                continue
            de.parent.mkdir(parents=True, exist_ok=True)
            volta = livre(de.parent, de.name)
            try:
                fichas.pop(para.relative_to(base).as_posix(), None)
            except ValueError:
                pass  # estava fora de Referências
            para.rename(volta)
            for k, f in v["antes"].items():
                if k == de.relative_to(base).as_posix():
                    fichas[volta.relative_to(base).as_posix()] = f
                elif k.startswith(de.relative_to(base).as_posix() + "/"):
                    fichas[volta.relative_to(base).as_posix() + k[len(de.relative_to(base).as_posix()):]] = f
        gravar_fichas(base, fichas)
        if v["espera"]:
            limpar_temporaria(v["espera"])
        return {}


def editar_ref(d):
    with trava:
        base = refs_dir()
        fichas, _, f = achar_ref(base, d.get("id"))
        dados = {k: v for k, v in (d.get("dados") or {}).items() if k in EDITAVEL}
        if dados.get("destino", "reels") not in DESTINOS:
            raise Falha("Escolha Instagram e TikTok, ou YouTube.")
        f.update(dados)
        gravar_fichas(base, fichas)
        return {}


def analisar_ref(d):
    """A pessoa pediu (de novo) a análise deste vídeo. Quem faz é o Claude dela, quando não houver vídeo na fila."""
    with trava:
        base = refs_dir()
        fichas, _, f = achar_ref(base, d.get("id"))
        f.update(analisar=time.time())
        for k in ("analisando", "analise_erro"):
            f.pop(k, None)
        gravar_fichas(base, fichas)
        return {}


def ligar(_):
    d = achar_drive()
    if not d:
        raise Falha("Não achei o Google Drive neste computador. Instale o Google Drive para computador, entre na sua conta e tente de novo.", 503, "fechado")
    with trava:
        for nome in PASTAS:
            (d / NOME_RAIZ / nome).mkdir(parents=True, exist_ok=True)
        gravar_json(CASA / "config.json", {**config(), "ligado": True})
    return estado()


def desligar(_):
    gravar_json(CASA / "config.json", {**config(), "ligado": False})  # as pastas ficam no Drive, intactas
    return estado()


def claude_usa():
    """O que o Claude da pessoa disse que está ligado nele, e quando. Só nomes e situação: chave nenhuma passa por aqui."""
    try:
        d = ler_json(CASA / "claude.json", {})
    except ValueError:
        d = {}
    return d if isinstance(d, dict) and isinstance(d.get("servicos"), dict) else {}


def conexoes(d):
    veio = d.get("servicos") if isinstance(d.get("servicos"), dict) else {}
    s = {re.sub(r"[\x00-\x1f]", " ", str(k)).strip()[:40]: v for k, v in list(veio.items())[:30] if v in ("ok", "falta", "erro")}
    s.pop("", None)
    if not s:
        raise Falha('Mande cada serviço com "ok", "falta" ou "erro".')
    gravar_json(CASA / "claude.json", {"quando": time.time(), "servicos": s})
    return {}


def modo(d):
    """Só acompanhar: quem produz fora do painel vê, aprova e olha os números. Criar e Referências somem da tela, nada é apagado."""
    with trava:
        gravar_json(CASA / "config.json", {**config(), "acompanhar": d.get("acompanhar") is True})
    return estado()


def extras():
    """Telas a mais, só deste computador: {"nome.js": "caminho"} em config.json. O pacote vem sem nenhuma."""
    x = config().get("extra")
    return x if isinstance(x, dict) else {}


def estado():
    d = achar_drive()
    return {"servidor": True, "ligado": ligado(), "drive": str(d / NOME_RAIZ) if d else None, "baixador": tem_baixador(), "pasta": str(AQUI), "acompanhar": bool(config().get("acompanhar")), "claude": claude_usa(), "extra": [n for n in extras() if n.endswith(".js")]}


def nuvem():
    """Endereço e chave pública do Supabase da pessoa, se ela tem um. Só o navegador fala com ele, com o login dela."""
    try:
        c = ler_json(CASA / "nuvem.json", {})
    except ValueError:
        c = {}
    url, chave = str(c.get("url") or ""), str(c.get("chave") or "")
    teste = bool(os.environ.get("PAINEL_CASA")) and re.fullmatch(r"http://127\.0\.0\.1:\d+", url)
    if not (re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", url) or teste) or not chave:
        return {}
    return {"url": url, "chave": chave, "capas": [p.stem for p in (CASA / "capas").glob("*.jpg")]}


def parece_video(p):
    """Olha o começo do arquivo: o nome pode dizer .mp4 e ser outra coisa."""
    with open(p, "rb") as f:
        c = f.read(12)
    return c[4:8] in (b"ftyp", b"moov", b"mdat", b"wide", b"free", b"skip") or c[:4] == b"\x1aE\xdf\xa3"


# ---------- Guardar o que chegou: um vídeo (link ou arquivo) ou a pasta de um carrossel ----------
def tamanho_de(p):
    return Medida(slides_de(p)).st_size if p.is_dir() else p.stat().st_size


def guardar_video(origem, nome, pasta, ficha):
    r = raiz()
    with trava:
        entrada = temporaria(r, "entrando")
    try:
        parcial = entrada / nome
        (shutil.copytree if Path(origem).is_dir() else shutil.copyfile)(origem, parcial)  # fora da trava: pode demorar
        with trava:
            base = refs_dir()
            try:
                destino = achar_pasta(base, pasta)
            except Falha:
                destino = base  # apagaram a pasta enquanto baixava
            fichas = conferir(base)
            final = livre(destino, nome)
            parcial.rename(final)
            fichas[final.relative_to(base).as_posix()] = {"id": uuid.uuid4().hex[:12], "gostei": [], "nota": "", "quando": time.time(), "tam": tamanho_de(final), "analisar": time.time(), **ficha}  # chegou pelo painel: o Claude já olha
            gravar_fichas(base, fichas)
    finally:
        with trava:
            limpar_temporaria(entrada)


# ---------- Fila de links ----------
fila = []
tem_link = threading.Condition(trava)


def tem_baixador():
    import importlib.util
    return importlib.util.find_spec("yt_dlp") is not None


def site(link):
    u = urlparse(link)
    casa = (u.hostname or "").lower()
    return next((n for s, n in SITES.items() if casa == s or casa.endswith("." + s)), None) if u.scheme in ("http", "https") else None


# Perfil, stories e página inicial não são um vídeo. O baixador tentaria o perfil inteiro
UM_VIDEO = {"Instagram": r"/(reels?|p|tv|share)/[^/]+", "TikTok": r"/(video|photo|v|t)/[^/]+|^/[A-Za-z0-9]{6,}/?$", "YouTube": r"^/watch$|^/(shorts|live|embed)/[^/]+|^/[\w-]{11}/?$"}


def um_video(link):
    return bool(site(link)) and bool(re.search(UM_VIDEO[site(link)], urlparse(link).path))


def limpo(link):
    """O mesmo vídeo com ou sem rastreador no fim do link é o mesmo vídeo."""
    u = urlparse(link)
    v = parse_qs(u.query).get("v", [""])[0]
    return re.sub(r"^(www|m)\.", "", (u.hostname or "").lower()) + u.path.rstrip("/") + (f"?v={v}" if v else "")


def fila_visivel():
    return [{k: t[k] for k in ("id", "link", "pasta", "estado", "pct", "erro", "origem")} for t in fila]


def gravar_fila():
    gravar_json(CASA / "fila.json", [{"link": t["link"], "pasta": t["pasta"]} for t in fila if t["estado"] != "erro"])


def tarefa(link, pasta):
    return {"id": uuid.uuid4().hex[:12], "link": link, "pasta": pasta, "origem": site(link), "estado": "fila", "pct": 0, "erro": ""}


def por_links(d):
    if not tem_baixador():
        raise Falha("Falta o yt-dlp, que baixa os vídeos. No terminal: python -m pip install yt-dlp", 503)
    with trava:
        base = refs_dir()
        pasta = achar_pasta(base, d.get("pasta"))
        pasta = "" if pasta == base else pasta.name
        ja = {limpo(f["link"]) for f in conferir(base).values() if f.get("link")} | {limpo(t["link"]) for t in fila if t["estado"] != "erro"}
        novos = repetidos = 0
        for link in d.get("links") or []:
            link = str(link).strip()
            if not um_video(link):
                continue
            if limpo(link) in ja:
                repetidos += 1
                continue
            ja.add(limpo(link))
            fila[:] = [t for t in fila if limpo(t["link"]) != limpo(link)]
            fila.append(tarefa(link, pasta))
            novos += 1
        gravar_fila()
        tem_link.notify_all()
        return {"novos": novos, "repetidos": repetidos}


def tirar_da_fila(d):
    with trava:
        fila[:] = [t for t in fila if t["id"] != d.get("id") or t["estado"] == "baixando"]
        gravar_fila()
        return {}


def explicar(saida):
    s = saida.lower()
    if any(x in s for x in ("getaddrinfo", "timed out", "connection", "failed to resolve", "proxy")):
        return "A internet falhou. Confira a conexão e tente de novo."
    if any(x in s for x in ("login", "log in", "sign in", "private", "cookies", "rate-limit", "not granting access", "empty media response", "age-restricted", "confirm your age")):
        return "Vídeo privado ou só para quem está logado. Baixe pelo celular e solte o arquivo aqui."
    if "instagram" in s and "no video" in s:
        return "Esse post não tem vídeo. Se for carrossel, salve as imagens e mande em “Mandar um carrossel”."
    if any(x in s for x in ("no video", "unsupported url", "requested format")):
        return "Não achei vídeo nesse link. Confira se ele abre um Reel, TikTok ou Short."
    if any(x in s for x in ("404", "not available", "unavailable", "removed", "not exist", "not found")):
        return "Esse vídeo não existe mais ou o link está incompleto."
    return "Não consegui baixar esse vídeo. Tente de novo ou solte o arquivo aqui."


def baixar(t):
    lugar = CASA / "baixando" / t["id"]
    lugar.mkdir(parents=True, exist_ok=True)
    try:
        cmd = [sys.executable, "-m", "yt_dlp", "--ignore-config", "--no-playlist", "--no-warnings", "--newline", "--progress", "--socket-timeout", "30",
               "-f", "bv*[vcodec^=avc1][height<=1920]+ba[ext=m4a]/b[vcodec^=avc1]/b[vcodec^=h264]/b[ext=mp4]/bv*+ba/b", "--merge-output-format", "mp4",
               "--max-filesize", "500M", "--progress-template", "download:PCT %(progress._percent_str)s",
               "--no-simulate", "--print", "after_move:INFO %(.{title,description,duration,uploader,filepath,width,height})j",
               "-o", str(lugar / "video.%(ext)s"), "--", t["link"]]
        p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace",
                             env={**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        info, resto = {}, []
        for linha in p.stdout:
            m = re.match(r"PCT\s+([\d.]+)%", linha.strip())
            if m:
                t["pct"] = float(m[1])
            elif linha.startswith("INFO "):
                info = json.loads(linha[5:])
            else:
                resto.append(linha)
        p.wait()
        arquivo = next((x for x in lugar.iterdir() if x.suffix.lower() in VIDEO), None)
        if p.returncode or not arquivo:
            print("".join(resto)[-800:], file=sys.stderr)
            raise Falha(explicar("".join(resto)))
        linhas = [x.strip() for x in (info.get("description") or "").splitlines() if x.strip()]
        titulo = info.get("title") or ""
        if (not titulo or re.match(r"video by ", titulo, re.I)) and linhas:
            titulo = linhas[0]
        nome = nome_de_arquivo(titulo)
        if nome == "Referência" and info.get("uploader"):
            nome = nome_de_arquivo("Vídeo de " + info["uploader"])
        guardar_video(arquivo, nome + arquivo.suffix.lower(), t["pasta"], {"origem": t["origem"], "link": t["link"], "dur": round(info.get("duration") or 0), "deitado": (info.get("width") or 0) > (info.get("height") or 0)})
        with trava:
            fila[:] = [x for x in fila if x["id"] != t["id"]]
    except Exception as e:  # um link ruim não pode parar a fila
        if not isinstance(e, Falha):
            print(repr(e), file=sys.stderr)
        t["erro"] = str(e) if isinstance(e, Falha) else explicar(str(e))
        t["estado"] = "erro"
    finally:
        shutil.rmtree(lugar, ignore_errors=True)
        with trava:
            gravar_fila()


def trabalhar():
    while True:
        with tem_link:
            t = next((x for x in fila if x["estado"] == "fila"), None)
            if not t:
                tem_link.wait()
                continue
            t["estado"] = "baixando"
        baixar(t)


def por_equipe(d):
    ids = d.get("ids")
    if not isinstance(ids, list) or not ids or not set(map(str, ids)) <= set(skills.nomes()):
        raise Falha("Escolha quem entra na equipe.")
    try:
        with trava:
            return skills.colocar(ids, d.get("trocar") is True, CASA / "equipe-antiga")
    except OSError as e:
        print(repr(e), file=sys.stderr)
        raise Falha("Não consegui gravar no seu Claude. Feche o Claude e tente de novo, ou baixe o arquivo.") from None


# ---------- HTTP, só para este computador ----------
ACOES = {"equipe/colocar": por_equipe, "ligar": ligar, "desligar": desligar, "pasta/criar": criar_pasta, "pasta/renomear": renomear_pasta, "pasta/apagar": apagar_pasta,
         "ref/mover": mover_ref, "ref/apagar": apagar_ref, "ref/dados": editar_ref, "ref/analisar": analisar_ref, "modo": modo, "motor/conexoes": conexoes, "desfazer": desfazer, "links": por_links, "links/tirar": tirar_da_fila, "pasta/sobre": falar_de}


class Painel(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".webp": "image/webp", ".woff2": "font/woff2", ".m4a": "audio/mp4"}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(AQUI), **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def daqui(self, muda=False):
        """Outro site aberto no navegador não pode mandar neste servidor."""
        if urlparse("//" + self.headers.get("Host", "")).hostname not in ("localhost", "127.0.0.1"):
            return False
        origem = self.headers.get("Origin")
        if origem and origem != "http://" + self.headers["Host"]:
            return False
        return not muda or self.headers.get("X-Painel") == "1"

    def responder(self, dados, codigo=200):
        corpo = json.dumps(dados, ensure_ascii=False).encode()
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def tentar(self, fazer, muda=False):
        try:
            if not self.daqui(muda):
                raise Falha("Pedido recusado.", 403)
            fazer()
        except Falha as e:
            self.responder({"erro": str(e), "tipo": e.tipo}, e.codigo)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass  # a pessoa fechou o vídeo no meio
        except OSError as e:
            print(repr(e), file=sys.stderr)
            self.responder({"erro": "O Drive não deixou mexer nesse arquivo agora. Veja se ele está aberto em outro programa e tente de novo.", "tipo": "arquivo"}, 500)
        except Exception as e:
            print(repr(e), file=sys.stderr)
            self.responder({"erro": "Algo falhou aqui no painel. Tente de novo.", "tipo": "interno"}, 500)

    def do_GET(self):
        u = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        if not u.path.startswith("/api/"):
            partes = [p for p in unquote(u.path).replace("\\", "/").split("/") if p]
            if any(p.startswith(".") for p in partes) or not self.daqui():
                return self.send_error(404)
            return super().do_GET()
        rota = u.path[5:]
        if rota == "estado":
            return self.tentar(lambda: self.responder(estado()))
        if rota == "nuvem":
            return self.tentar(lambda: self.responder(nuvem()))
        if rota == "equipe":
            return self.tentar(lambda: self.responder(skills.estado()))
        if rota == "equipe/zip":
            return self.tentar(lambda: self.mandar_zip(q.get("id")))
        if rota == "extra":
            return self.tentar(lambda: self.mandar_extra(q.get("n")))
        if rota == "refs":
            return self.tentar(lambda: self.responder(lista()))
        if rota == "video":
            return self.tentar(lambda: self.mandar_pronto(q["v"]) if "v" in q else self.mandar_bruto(q["b"]) if "b" in q else self.mandar_video(q.get("id")))
        if rota == "folha":
            return self.tentar(self.mandar_folha)
        if rota == "fonte":
            return self.tentar(lambda: self.mandar_fonte(q.get("n")))
        if rota == "slide":
            return self.tentar(lambda: self.mandar_slide(q))
        if rota == "producao":
            return self.tentar(lambda: self.responder(producao.visao()))
        if rota == "producao/sugestoes":
            return self.tentar(lambda: self.responder(producao.sugestoes(q.get("id"))))
        if rota == "capa" and re.fullmatch(r"[0-9a-f]{12}", q.get("id", "")):
            return self.tentar(lambda: self.mandar_arquivo(CASA / "capas" / f"{q['id']}.jpg", "image/jpeg"))
        self.send_error(404)

    def mandar_extra(self, nome):
        tipo = {".js": "text/javascript", ".html": "text/html"}.get(Path(nome or "").suffix)
        if not tipo or nome not in extras():
            raise Falha("Não existe.", 404)
        self.mandar_arquivo(Path(extras()[nome]), tipo + "; charset=utf-8")

    def mandar_video(self, rid):
        with trava:
            base = refs_dir()
            _, k, _ = achar_ref(base, rid)
        self.mandar_arquivo(base / k, VIDEO[Path(k).suffix.lower()])

    def mandar_zip(self, nome):
        if nome is not None and nome not in skills.nomes():
            raise Falha("Não existe.", 404)
        corpo = skills.pacote(nome)
        self.send_response(200)
        self.send_header("Content-Type", "application/zip")
        self.send_header("Content-Disposition", f'attachment; filename="{nome or "Equipe do Instagram"}.zip"')
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def mandar_folha(self):
        marca, _, estilo = producao.ler_ajustes()
        corpo = producao.folha.escrever(estilo, marca).encode("utf-8-sig")
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Disposition", 'attachment; filename="Meu jeito.txt"')
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def mandar_fonte(self, nome):
        p = producao.fontes().get(nome)
        if not p:
            raise Falha("Essa fonte não está mais na pasta Fontes.", 404)
        self.mandar_arquivo(p, producao.FONTE[p.suffix.lower()])

    def mandar_slide(self, q):
        with trava:
            if "v" in q:
                pasta = producao.prontos() / (producao.ler(q["v"])["arquivo"] or "?")
            else:
                base = refs_dir()
                pasta = base / achar_ref(base, q.get("id"))[1]
            s, n = slides_de(pasta) if pasta.is_dir() else [], q.get("n", "")
        if not re.fullmatch(r"\d{1,2}", n) or not 1 <= int(n) <= len(s):
            raise Falha("Esse slide não existe mais.", 404)
        p = s[int(n) - 1]
        self.mandar_arquivo(p, {**IMAGEM, **VIDEO}[p.suffix.lower()])

    def mandar_pronto(self, pid):
        x = producao.ler(pid)
        self.mandar_arquivo(producao.prontos() / (x["arquivo"] or "?"), "video/mp4")

    def mandar_bruto(self, bid):
        p = producao.achar_bruto(bid)
        self.mandar_arquivo(p, VIDEO[p.suffix.lower()])

    def mandar_arquivo(self, p, tipo):
        if not p.is_file():
            raise Falha("Arquivo não encontrado.", 404)
        tam = p.stat().st_size
        a, b, codigo = 0, tam - 1, 200
        m = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
        if m and (m[1] or m[2]):  # o navegador pede pedaços para pular no vídeo
            a = int(m[1]) if m[1] else max(0, tam - int(m[2]))
            b = min(int(m[2]), tam - 1) if m[1] and m[2] else tam - 1
            if a > b:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{tam}")
                self.end_headers()
                return
            codigo = 206
        self.send_response(codigo)
        self.send_header("Content-Type", tipo)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(b - a + 1))
        if codigo == 206:
            self.send_header("Content-Range", f"bytes {a}-{b}/{tam}")
        self.end_headers()
        # Abre e fecha a cada pedaço: no Windows, arquivo aberto não pode ser movido nem apagado,
        # e o navegador segura a conexão enquanto o vídeo toca.
        while a <= b:
            try:
                with open(p, "rb") as f:
                    f.seek(a)
                    pedaco = f.read(min(1 << 20, b - a + 1))
            except OSError:
                return  # mudou de lugar no meio: o navegador pede de novo pelo id
            if not pedaco:
                return
            self.wfile.write(pedaco)
            a += len(pedaco)

    def tamanho(self, maior):
        try:
            n = int(self.headers.get("Content-Length", ""))
        except ValueError:
            raise Falha("Pedido incompleto.") from None
        if not 0 <= n <= maior:
            raise Falha("Esse arquivo é grande demais.", 413)
        return n

    def do_POST(self):
        def fazer():
            rota = urlparse(self.path).path[5:]
            acao, junto = producao.ACOES.get(rota) or (ACOES.get(rota), lista)
            if not acao:
                raise Falha("Não existe.", 404)
            try:
                d = json.loads(self.rfile.read(self.tamanho(1_000_000)) or b"{}")
            except ValueError:
                raise Falha("Pedido incompleto.") from None
            r = acao(d if isinstance(d, dict) else {})
            self.responder(r if acao in (ligar, desligar, modo, conexoes, por_equipe) or not junto else {**junto(), **r})
        self.tentar(fazer, muda=True)

    def do_PUT(self):
        u = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}

        def capa():
            if not re.fullmatch(r"[0-9a-f]{12}", q.get("id", "")):
                raise Falha("Não existe.", 404)
            corpo = self.rfile.read(self.tamanho(2_000_000))
            if corpo[:3] != b"\xff\xd8\xff":
                raise Falha("A capa precisa ser JPEG.")
            (CASA / "capas").mkdir(parents=True, exist_ok=True)
            (CASA / "capas" / f"{q['id']}.jpg").write_bytes(corpo)
            if re.fullmatch(r"\d{1,5}", q.get("dur", "")):
                with trava:
                    gravar_json(CASA / "duracoes.json", {**ler_json(CASA / "duracoes.json", {}), q["id"]: int(q["dur"])})
            self.responder({})

        def receber(guardar):
            nome = Path(q.get("nome", "").replace("\\", "/")).name
            if Path(nome).suffix.lower() not in VIDEO:
                raise Falha("Esse arquivo não é um vídeo. Use MP4, MOV ou WEBM.")
            falta = self.tamanho(MAIOR_ARQUIVO)
            raiz()
            lugar = CASA / "baixando" / uuid.uuid4().hex[:12]
            lugar.mkdir(parents=True)
            try:
                with open(lugar / "video", "wb") as f:
                    while falta > 0:
                        pedaco = self.rfile.read(min(1 << 20, falta))
                        if not pedaco:
                            raise Falha("O envio parou no meio. Tente de novo.")
                        f.write(pedaco)
                        falta -= len(pedaco)
                if not parece_video(lugar / "video"):
                    raise Falha(f"“{Path(nome).stem[:40]}” não abre: o arquivo está vazio ou estragado. Mande de novo.")
                r = guardar(lugar / "video", nome_de_arquivo(Path(nome).stem) + Path(nome).suffix.lower())
            finally:
                shutil.rmtree(lugar, ignore_errors=True)
            return r

        def arquivo():
            receber(lambda de, nome: guardar_video(de, nome, q.get("pasta", ""), {"origem": "Seu computador"}))
            self.responder(lista())

        def slides():
            """Um carrossel inteiro de uma vez: as imagens emendadas, já em JPEG, e o tamanho de cada uma em ordem."""
            tams = [int(t) for t in q.get("tams", "").split(",") if re.fullmatch(r"\d{1,8}", t)]
            total = self.tamanho(80 * 1024 ** 2)
            if not 2 <= len(tams) <= 20 or sum(tams) != total:
                raise Falha("Um carrossel tem de 2 a 20 imagens.")
            raiz()
            nome = nome_de_arquivo(q.get("nome", ""))
            lugar = CASA / "baixando" / uuid.uuid4().hex[:12]
            lugar.mkdir(parents=True)
            try:
                for i, t in enumerate(tams, 1):
                    corpo = self.rfile.read(t)
                    if len(corpo) != t:
                        raise Falha("O envio parou no meio. Tente de novo.")
                    if corpo[:3] != b"\xff\xd8\xff":
                        raise Falha("Uma das imagens não abriu. Use JPG ou PNG.")
                    (lugar / f"{i:02d}.jpg").write_bytes(corpo)
                guardar_video(lugar, "Carrossel" if nome == "Referência" else nome, q.get("pasta", ""), {"origem": "Seu computador"})
            finally:
                shutil.rmtree(lugar, ignore_errors=True)
            self.responder(lista())

        def bruto():
            novo = receber(producao.guardar_bruto)
            self.responder({**producao.visao(), "novo": novo})

        def fonte():
            nome = producao.guardar_fonte(Path(q.get("nome", "").replace("\\", "/")).name, self.rfile.read(self.tamanho(20_000_000)))
            self.responder({**producao.visao(), "nova": nome})

        self.tentar({"/api/fonte": fonte, "/api/capa": capa, "/api/arquivo": arquivo, "/api/slides": slides, "/api/bruto": bruto}.get(u.path, lambda: self.send_error(404)), muda=True)


class Servidor(ThreadingHTTPServer):
    request_queue_size = 128  # o painel pede uns 30 arquivos de uma vez; com o padrão (5), sobravam recusados e a tela abria quebrada
    daemon_threads = True
    allow_reuse_address = os.name != "nt"  # no Windows, isso deixaria dois painéis na mesma porta

    def handle_error(self, pedido, de):
        """A página trocou no meio de um arquivo: é normal, e não deve encher de texto a janela da pessoa."""
        if not isinstance(sys.exc_info()[1], ConnectionError):
            super().handle_error(pedido, de)


def main():
    CASA.mkdir(parents=True, exist_ok=True)
    try:
        servidor = Servidor(("127.0.0.1", PORTA), Painel)
    except OSError:
        print(f"O painel já está aberto em http://localhost:{PORTA}")
        if "--abrir" in sys.argv:
            webbrowser.open(f"http://localhost:{PORTA}")
        return
    shutil.rmtree(CASA / "baixando", ignore_errors=True)
    try:
        shutil.rmtree(raiz() / TEMP, ignore_errors=True)  # o que ficou para apagar quando o painel fechou
    except Falha:
        pass
    try:
        fila.extend(tarefa(x["link"], x.get("pasta", "")) for x in ler_json(CASA / "fila.json", []) if site(x.get("link", "")))
    except (ValueError, TypeError, AttributeError):
        pass
    for alvo in (faxina, trabalhar, trabalhar, instagram.trabalhar):
        threading.Thread(target=alvo, daemon=True).start()
    print(f"Painel aberto em http://localhost:{PORTA}  (feche esta janela para parar)", flush=True)
    if "--abrir" in sys.argv:
        webbrowser.open(f"http://localhost:{PORTA}")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass


producao.usar(sys.modules[__name__])

if __name__ == "__main__":
    main()
