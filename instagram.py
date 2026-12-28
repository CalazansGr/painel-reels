"""Envio das mensagens automáticas do Instagram, com o app da Meta da própria pessoa.

Cada pessoa cria o app dela na Meta e cola a chave de acesso no painel. A chave fica só em ~/.painel-reels
e só é mandada para graph.instagram.com. Sem servidor na internet: com o computador ligado e o painel aberto,
este arquivo confere os comentários e as conversas a cada 30 segundos e responde devagar.

As travas existem porque a Meta bloqueia conta que responde demais. Não afrouxe sem motivo:
  - só responde quem chamou, e só o que chegou depois de a resposta ser ligada
  - uma mensagem por minuto, no máximo 60 por hora; por comentário, uma por pessoa a cada 24 horas
  - limite da Meta: metade do ritmo e descanso. Bloqueio: tudo para até a pessoa religar
  - quem escreve PARE não recebe mais nada; conversa em que a pessoa já está respondendo à mão fica quieta
  - na dúvida se saiu, não manda de novo
"""
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta

P = R = None  # servidor e producao, entregues por usar()

BASE = "https://graph.instagram.com/v27.0"
LER, OUTRO_POST, VAGA, VARIA, PASSO = 30, 600, 60, 15, 3  # segundos
_teste = os.environ.get("PAINEL_INSTAGRAM", "")
if re.fullmatch(r"http://127\.0\.0\.1:\d+", _teste):  # Instagram simulado dos testes: só neste computador
    BASE, LER, OUTRO_POST, VAGA, VARIA, PASSO = _teste, 0.4, 2, 0.5, 0, 0.1

TETO, MINIMO, TETO_PUBLICO = 60, 15, 20  # por hora
DIA, SEMANA = 86400, 6.5 * 86400  # a Meta aceita responder comentário por 7 dias; fica uma folga
LIMITE = {4, 17, 32, 613, 80002, 80006}
DA_PESSOA = {10, 100, 200, 551}
BLOQUEIO = re.compile(r"limitamos a frequ|we limit how often|deemed (spam|abusive)|action (is|was) blocked", re.I)
SAIR = {"para", "pare", "parar", "stop", "sair", "cancelar", "nao quero mais", "para de mandar"}


class ErroIG(Exception):
    def __init__(self, codigo, status, texto):
        super().__init__(texto)
        self.codigo, self.status, self.texto = codigo, status, texto

    @property
    def bloqueio(self):
        return self.codigo == 368 or bool(BLOQUEIO.search(self.texto))

    @property
    def limite(self):
        return self.status == 429 or self.codigo in LIMITE


def usar(servidor, producao):
    global P, R
    P, R = servidor, producao


# ---------- A conversa com o Instagram ----------
def chamar(rota, corpo=None, chave=None, **params):
    """GET sem corpo, POST com corpo. O endereço leva a chave: nunca vai para mensagem de erro nem para o log."""
    chave = chave or conta().get("chave", "")
    if corpo is None:
        req = urllib.request.Request(f"{BASE}/{rota}?{urllib.parse.urlencode({**params, 'access_token': chave})}")
    else:
        req = urllib.request.Request(f"{BASE}/{rota}", data=json.dumps(corpo).encode(), headers={"Content-Type": "application/json", "Authorization": f"Bearer {chave}"})
    req.add_header("User-Agent", "painel/1.0")
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try:
            erro = json.loads(e.read(20000)).get("error") or {}
        except (ValueError, AttributeError):
            erro = {}
        raise ErroIG(int(erro.get("code") or 0), e.code, str(erro.get("message") or "")[:300]) from None
    except (OSError, ValueError):
        raise ErroIG(0, 0, "sem resposta") from None


def conta():
    try:
        return P.ler_json(P.CASA / "instagram.json", {})
    except ValueError:
        return {}


def guardar_conta(c):
    P.gravar_json(P.CASA / "instagram.json", c)


VAZIO = {"vistos": {}, "fila": [], "saidas": [], "publicas": [], "sairam": [], "medias": {}, "posts": [], "contagem": {}, "avisos": {},
         "por_hora": TETO, "descanso_ate": 0, "freio_em": 0, "erros": 0, "pausado": ""}


def estado():
    try:
        return {**json.loads(json.dumps(VAZIO)), **P.ler_json(P.CASA / "instagram_estado.json", {})}
    except ValueError:
        return json.loads(json.dumps(VAZIO))


def mudar(fazer):
    """Lê, muda e grava de uma vez: a tela e o envio mexem no mesmo arquivo."""
    with P.trava:
        e = estado()
        volta = fazer(e)
        P.gravar_json(P.CASA / "instagram_estado.json", e)
        return volta


# ---------- Conectar ----------
SEM_COMENTARIO = "A Meta está escondendo os comentários do seu app. Falta publicar o app: peça ao Claude “conectar Instagram”."
SEM_PERMISSAO = {"comentarios": "Falta a permissão de comentários no seu app. Peça ao Claude “conectar Instagram”.",
                 "mensagens": "Falta liberar as mensagens. No celular: Configurações, Mensagens, Controles de mensagens, Ferramentas conectadas, Permitir acesso às mensagens."}


def ligar(d):
    chave = re.sub(r"\s+", "", str(d.get("chave") or ""))
    if not re.fullmatch(r"[\x21-\x7e]{30,1000}", chave):
        raise P.Falha("Essa chave não parece completa. Copie de novo e cole aqui.")
    try:
        eu = chamar("me", chave=chave, fields="user_id,username")
    except ErroIG as e:
        if e.status == 0 or e.status >= 500:
            raise P.Falha("O Instagram não respondeu. Veja se a internet está funcionando e tente de novo.", 502) from None
        raise P.Falha("Essa chave não funcionou. No site da Meta, gere outra em “Generate token” e cole aqui.") from None
    if not eu.get("user_id") or not eu.get("username"):
        raise P.Falha("A chave abriu, mas não mostrou a conta. Ela precisa ser profissional: veja nas configurações do Instagram.")
    with P.trava:
        antes = conta()
        guardar_conta({"chave": chave, "id": str(eu["user_id"]), "usuario": eu["username"], "desde": time.time(), "renovada": time.time(), "erro": ""})
        if antes.get("id") and antes["id"] != str(eu["user_id"]):
            (P.CASA / "instagram_estado.json").unlink(missing_ok=True)  # outra conta: nada da antiga vale
            desligar_todas()
        mudar(lambda e: e.update(avisos={}, medias={}))
    for ler in (atualizar_posts, conferir_comentarios, conferir_mensagens):  # diz já o que falta, em vez de falhar calado depois
        try:
            ler()
        except ErroIG:
            pass
    return {}


def desligar_todas():
    try:
        R.gravar_dms([{**x, "ligada": False, "onde": ""} for x in R.abrir_dms()])
    except (P.Falha, OSError):
        pass


def sair(_):
    with P.trava:
        (P.CASA / "instagram.json").unlink(missing_ok=True)
        (P.CASA / "instagram_estado.json").unlink(missing_ok=True)
        desligar_todas()
    return {}


def religar(_):
    """Depois de um bloqueio só a pessoa religa, e volta devagar. O que ficou na fila não sai em rajada."""
    mudar(lambda e: e.update(pausado="", descanso_ate=0, erros=0, por_hora=MINIMO, fila=[]))
    return {}


def ligada():
    if (P.CASA / "nuvem.json").exists():
        return False  # quem responde é a nuvem da pessoa: os dois juntos mandariam a mesma mensagem duas vezes
    c = conta()
    return bool(c.get("chave")) and not c.get("erro")


def renovar():
    """A chave vale 60 dias e é renovada sozinha, uma vez por semana."""
    c = conta()
    if time.time() - c.get("renovada", 0) < 7 * DIA or time.time() - c.get("tentou", 0) < DIA / 4:
        return
    try:
        novo = chamar("refresh_access_token", chave=c["chave"], grant_type="ig_refresh_token").get("access_token")
    except ErroIG as e:
        if e.codigo == 190:
            raise
        novo = None
    with P.trava:
        agora = conta()
        if agora.get("chave") == c["chave"]:
            guardar_conta({**agora, "tentou": time.time(), **({"chave": novo, "renovada": time.time()} if novo else {})})


# ---------- Regras ----------
def norma(t):
    t = unicodedata.normalize("NFD", str(t or "").lower())
    return re.sub(r"\s+", " ", "".join(c for c in t if not unicodedata.combining(c))).strip()


def tem(t, palavra):
    p = norma(palavra)
    return bool(p) and bool(re.search(rf"(?<!\w){re.escape(p)}(?!\w)", norma(t)))


def escolher(regras, quando, fala, post=""):
    """A do vídeo certo ganha da geral, e a que tem palavra ganha da que responde qualquer coisa."""
    servem = [r for r in regras if r["quando"] == quando and r.get("onde", "") in ("", post) and (not r["palavras"] or any(tem(fala, p) for p in r["palavras"]))]
    return min(servem, key=lambda r: (not r["palavras"], not r.get("onde")), default=None)


def mensagem(r):
    t, link = r["texto"].strip(), r.get("link", "")
    return t if not link or link in t else f"{t}\n\n{r['botao'] + ': ' if r.get('botao') else ''}{link}"


def hora(t):
    try:
        return datetime.strptime(t, "%Y-%m-%dT%H:%M:%S%z").timestamp()
    except (TypeError, ValueError):
        return 0


# ---------- Ler ----------
def anotar_aviso(qual, recado):
    mudar(lambda e: e["avisos"].update({qual: recado}))


def lendo(qual, fazer):
    """Falta de permissão vira recado na tela; o resto sobe."""
    try:
        return fazer()
    except ErroIG as e:
        if e.codigo in (3, 10, 200):
            anotar_aviso(qual, SEM_PERMISSAO[qual])
            return None
        raise


def atualizar_posts(onde=()):
    try:
        l = chamar("me/media", fields="id,timestamp,comments_count,caption", limit=25).get("data") or []
    except ErroIG as e:
        if e.codigo != 100:
            raise
        l = chamar("me/media", fields="id,timestamp,comments_count", limit=25).get("data") or []  # nem todo app deixa ler a legenda
    tem_ = {m["id"] for m in l}
    for i in set(onde) - tem_ - {""}:  # vídeo antigo escolhido numa resposta
        try:
            l.append(chamar(i, fields="id,timestamp,comments_count"))
        except ErroIG as e:
            if e.codigo != 100:
                raise

    def nome(m):
        frase = " ".join(str(m.get("caption") or "").split())
        return (frase[:60] + ("…" if len(frase) > 60 else "")) or datetime.fromtimestamp(hora(m.get("timestamp"))).strftime("Vídeo de %d/%m, %Hh%M")

    def guardar(e):
        antigos = {p["id"]: p for p in e["posts"]}
        e["posts"] = [{"id": m["id"], "nome": antigos[m["id"]]["nome"] if m["id"] not in tem_ and m["id"] in antigos else nome(m)} for m in l]
    mudar(guardar)
    return l


def comentarios_de(post, ate):
    """Do mais novo para o mais antigo, até onde já foi lido."""
    fora, depois = [], {}
    for _ in range(8):
        j = chamar(f"{post}/comments", fields="id,text,timestamp,username,from", limit=50, **depois)
        l = j.get("data") or []
        fora += l
        cursor = ((j.get("paging") or {}).get("cursors") or {}).get("after")
        if not l or not cursor or not (j.get("paging") or {}).get("next") or hora(l[-1].get("timestamp")) < ate:
            break
        depois = {"after": cursor}
    return fora


def conferir_comentarios(regras=()):
    eu, agora, e = conta(), time.time(), estado()
    posts = lendo("comentarios", lambda: atualizar_posts([r.get("onde", "") for r in regras]))
    if posts is None:
        return
    contou = leu = 0
    for n, m in enumerate(posts):
        antes, total = e["medias"].get(m["id"]) or {}, int(m.get("comments_count") or 0)
        if not total or (regras and antes.get("n") == total and not (n < 10 and agora - antes.get("em", 0) > OUTRO_POST)):
            continue
        desde = max(agora - SEMANA, min([r.get("ligada_em") or agora for r in regras], default=agora) - 120)
        l = lendo("comentarios", lambda: comentarios_de(m["id"], desde))
        if l is None:
            return
        contou, leu = contou + 1, leu + len(l)
        novos = []
        for c in l:
            quem, quando = c.get("username") or (c.get("from") or {}).get("username"), hora(c.get("timestamp"))
            if not c.get("id") or not quem or quem == eu.get("usuario") or quando < agora - SEMANA:
                continue
            r = escolher([r for r in regras if quando >= (r.get("ligada_em") or agora) - 120], "comentario", c.get("text"), m["id"])
            if r:
                novos.append({"tipo": "comentario", "alvo": c["id"], "quem": quem, "regra": r["id"], "quando": quando, "vezes": 0, "depois": 0})
        mudar(lambda x: (entrar(x, novos), x["medias"].update({m["id"]: {"n": total, "em": agora}})))
        if not regras:
            break  # só estava conferindo a conexão
    if leu:
        anotar_aviso("comentarios", "")
    elif contou:
        anotar_aviso("comentarios", SEM_COMENTARIO)


def conferir_mensagens(regras=()):
    eu, agora = conta(), time.time()

    def buscar(story):
        campos = "id,from,message,created_time" + (",story" if story else "")
        return chamar("me/conversations", platform="instagram", limit=20, fields=f"id,updated_time,messages.limit(8){{{campos}}}").get("data") or []

    def tentar():
        try:
            return buscar(True)
        except ErroIG as e:
            if e.codigo != 100:
                raise
            return buscar(False)  # sem esse campo não dá para saber que foi resposta de story: vale como direct
    l = lendo("mensagens", tentar)
    if l is None:
        return
    anotar_aviso("mensagens", "")
    if not regras:
        return
    novos, saem, e = [], [], estado()
    for conversa in l:
        ms = sorted(((conversa.get("messages") or {}).get("data") or []), key=lambda m: hora(m.get("created_time")), reverse=True)
        if not ms:
            continue
        ultima, de = ms[0], ms[0].get("from") or {}
        quem, quando, fala = de.get("username") or de.get("id"), hora(ultima.get("created_time")), ultima.get("message") or ""
        if not de.get("id") or quem == eu.get("usuario") or str(de["id"]) == eu.get("id"):
            continue  # a última mensagem é nossa: ninguém está esperando
        if norma(fala).strip(".! ") in SAIR:
            saem.append(quem)
            continue
        if quando < agora - 23 * 3600:
            continue
        nossas = [m for m in ms if (m.get("from") or {}).get("username") == eu.get("usuario") or str((m.get("from") or {}).get("id")) == eu.get("id")]
        robo = {s["inicio"] for s in e["saidas"] if s["quem"] == quem}
        if any(hora(m.get("created_time")) > agora - DIA and str(m.get("message") or "").strip()[:30] not in robo for m in nossas):
            continue  # a pessoa está conversando à mão: o painel não se mete
        ativas = [r for r in regras if quando >= (r.get("ligada_em") or agora) - 120]
        r = escolher(ativas, "story" if ultima.get("story") else "direct", fala)
        if r and not (not r["palavras"] and nossas):  # a que responde tudo é só a primeira recepção
            novos.append({"tipo": "direct", "alvo": str(de["id"]), "msg": ultima["id"], "quem": quem, "regra": r["id"], "quando": quando, "vezes": 0, "depois": 0})
    if novos or saem:
        mudar(lambda x: (entrar(x, novos), x.update(sairam=sorted({*x["sairam"], *saem}), fila=[f for f in x["fila"] if f["quem"] not in saem])))


def entrar(e, novos):
    """Põe na fila uma vez só. Por comentário, uma pessoa recebe uma resposta por dia, mesmo comentando em vários vídeos."""
    agora = time.time()
    for n in sorted(novos, key=lambda n: n["quando"]):
        chave = n.get("msg") or n["alvo"]
        if chave in e["vistos"]:
            continue
        e["vistos"][chave] = n["quando"]
        de_hoje = [s for s in e["saidas"] if s["quem"] == n["quem"] and agora - s["em"] < DIA] + [f for f in e["fila"] if f["quem"] == n["quem"]]
        if n["quem"] in e["sairam"] or (de_hoje and (n["tipo"] == "comentario" or any(s["regra"] == n["regra"] for s in de_hoje))):
            continue
        e["fila"].append(n)


# ---------- Mandar ----------
def vaga(e, agora):
    """Quando a próxima pode sair. O segundo a mais varia, para não parecer relógio."""
    ult = [s["em"] for s in e["saidas"] if agora - s["em"] < 3600]
    por_hora = max(1, min(TETO, e["por_hora"]))
    if not ult:
        return 0
    passo = max(ult) + VAGA * TETO / por_hora + (int(max(ult) * 1000) * 9301 + 49297) % 233280 / 233280 * VARIA
    return max(passo, sorted(ult)[-por_hora] + 3600) if len(ult) >= por_hora else passo


def mandar_uma(regras):
    agora, por_id = time.time(), {r["id"]: r for r in regras}

    def pegar(e):
        e["fila"] = [f for f in e["fila"] if f["regra"] in por_id and f["quando"] > agora - (SEMANA if f["tipo"] == "comentario" else 23 * 3600)]
        if vaga(e, agora) > agora:
            return None
        prontas = [f for f in e["fila"] if f["depois"] <= agora]
        if not prontas:
            return None
        f = min(prontas, key=lambda f: (f["tipo"] != "direct", f["vezes"], -f["quando"] if agora - f["quando"] < 3600 else 0, f["quando"]))  # quem está com a conversa aberta, depois quem acabou de comentar
        e["fila"].remove(f)  # sai antes de mandar: se o computador cair no meio, ninguém recebe duas vezes
        t = mensagem(por_id[f["regra"]])
        e["saidas"].append({"em": agora, "quem": f["quem"], "regra": f["regra"], "inicio": t[:30].strip()})
        return {**f, "em": agora}
    f = mudar(pegar)
    if not f:
        return
    r = por_id[f["regra"]]
    try:
        chamar(f"{conta()['id']}/messages", {"recipient": {"comment_id": f["alvo"]} if f["tipo"] == "comentario" else {"id": f["alvo"]}, "message": {"text": mensagem(r)}})
    except ErroIG as erro:
        tratar(erro, f)
        return

    def deu_certo(e):
        e["erros"] = 0
        for s in e["saidas"]:
            if s["em"] == f["em"]:
                s["ok"] = True
        e["contagem"][r["id"]] = e["contagem"].get(r["id"], 0) + 1
        publica = f["tipo"] == "comentario" and r.get("publica") and sum(1 for t in e["publicas"] if agora - t < 3600) < TETO_PUBLICO
        if publica:
            e["publicas"].append(agora)
        return publica
    if mudar(deu_certo):
        try:
            chamar(f"{f['alvo']}/replies", {"message": f"@{f['quem']} {r['publica']}"})
        except ErroIG as erro:
            if erro.bloqueio or erro.limite or erro.codigo == 190:
                tratar(erro, None)


def tratar(erro, f):
    agora = time.time()
    if erro.codigo == 190:
        with P.trava:
            guardar_conta({**conta(), "erro": "chave"})
            if f:
                mudar(lambda e: e["fila"].append(f))
        return

    def anota(e):
        if erro.bloqueio:
            e.update(pausado="bloqueio", por_hora=MINIMO, fila=[])
        elif erro.limite:
            seguido = agora - e["freio_em"] < DIA
            e.update(por_hora=max(MINIMO, e["por_hora"] // 2), freio_em=agora, descanso_ate=amanha_cedo() if seguido else agora + 3600)
            if f:
                e["fila"].append(f)
        else:
            e["erros"] += 1
            if f and f["tipo"] == "comentario" and erro.codigo not in DA_PESSOA and f["vezes"] < 2:
                e["fila"].append({**f, "vezes": f["vezes"] + 1, "depois": agora + 600})  # a Meta aceita uma só por comentário: tentar de novo não duplica
            if e["erros"] >= 4:
                e.update(erros=0, descanso_ate=agora + 3600)
    mudar(anota)


def amanha_cedo():
    return (datetime.now() + timedelta(days=1)).replace(hour=8, minute=0, second=0, microsecond=0).timestamp()


# ---------- O relógio ----------
relogio = {"leu": 0.0, "posts": 0.0}


def regras_ligadas():
    with P.trava:
        try:
            return [r for r in R.ler_dms() if r.get("ligada")]
        except (P.Falha, OSError, ValueError):
            return []  # Drive fechado: espera


def rodada():
    e, agora, regras = estado(), time.time(), regras_ligadas()
    renovar()
    if e["pausado"] or e["descanso_ate"] > agora:
        return
    if agora - relogio["leu"] >= LER:
        relogio["leu"] = agora
        comenta, conversa = [r for r in regras if r["quando"] == "comentario"], [r for r in regras if r["quando"] != "comentario"]
        if comenta:
            relogio["posts"] = agora
            conferir_comentarios(comenta)
        elif agora - relogio["posts"] > OUTRO_POST:
            relogio["posts"] = agora
            atualizar_posts()
        if conversa or comenta:
            conferir_mensagens(conversa)  # sem resposta de direct ligada, só confere se a permissão existe
        mudar(faxina)
    if regras:
        mandar_uma(regras)


def faxina(e):
    agora = time.time()
    e["vistos"] = {k: v for k, v in e["vistos"].items() if agora - v < 8 * DIA}
    e["saidas"] = [s for s in e["saidas"] if agora - s["em"] < 2 * DIA]
    e["publicas"] = [t for t in e["publicas"] if agora - t < 3600]
    vivos = {p["id"] for p in e["posts"]}
    e["medias"] = {k: v for k, v in e["medias"].items() if k in vivos}


def pegar_vez():
    """Dois painéis abertos neste computador: só um manda."""
    arq = open(P.CASA / "instagram.trava", "a+b")
    try:
        if os.name == "nt":
            import msvcrt
            arq.seek(0)
            msvcrt.locking(arq.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl
            fcntl.flock(arq, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return arq
    except OSError:
        arq.close()
        return None


def trabalhar():
    vez = None
    while True:
        time.sleep(PASSO)
        try:
            if not ligada():
                continue
            vez = vez or pegar_vez()
            if vez:
                rodada()
        except ErroIG as erro:
            if erro.codigo == 190 or erro.bloqueio:
                tratar(erro, None)
            elif erro.limite:
                mudar(lambda e: e.update(descanso_ate=time.time() + 900))
            else:
                relogio["leu"] = time.time() + LER  # internet caiu ou a Meta piscou: espera um pouco mais
        except Exception as erro:  # nunca morre calado
            print("instagram:", type(erro).__name__, erro, file=sys.stderr)
            time.sleep(5)


# ---------- O que a tela mostra ----------
def visao():
    c, e, agora = conta(), estado(), time.time()
    if not c.get("chave"):
        return {"estado": "falta"}
    return {"estado": "erro" if c.get("erro") else "ok", "usuario": c.get("usuario", ""), "posts": e["posts"], "avisos": [a for a in e["avisos"].values() if a], "fila": len(e["fila"]),
            "hoje": sum(1 for s in e["saidas"] if s.get("ok") and datetime.fromtimestamp(s["em"]).date() == datetime.now().date()),
            "descanso": datetime.fromtimestamp(e["descanso_ate"]).strftime("%d/%m às %H:%M") if e["descanso_ate"] > agora else "", "pausado": e["pausado"], "contagem": e["contagem"]}


ACOES = {"instagram/ligar": ligar, "instagram/sair": sair, "instagram/religar": religar}
