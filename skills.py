"""A equipe: 13 skills de Instagram que a pessoa põe no Claude dela com um clique, ou baixa em ZIP.

Ficam em equipe/ e não em .claude/skills/ de propósito: só entram no Claude de quem quiser.
"""
import io
import os
import shutil
import time
import zipfile
from pathlib import Path

EQUIPE = Path(__file__).resolve().parent / "equipe"
FORA = ("__pycache__", ".DS_Store")


def nomes():
    return sorted(p.name for p in EQUIPE.glob("ig-*") if (p / "SKILL.md").is_file())


def lugar():
    """Onde o Claude Code guarda as skills que valem em qualquer pasta deste computador."""
    return Path(os.environ.get("CLAUDE_CONFIG_DIR") or Path.home() / ".claude") / "skills"


def arquivos(pasta):
    return {p.relative_to(pasta).as_posix(): p for p in sorted(pasta.rglob("*")) if p.is_file() and not any(x in FORA for x in p.relative_to(pasta).parts)}


def situacao(nome):
    la = lugar() / nome
    if not os.path.lexists(la):
        return "falta"
    ler = lambda pasta: {k: p.read_bytes().replace(b"\r\n", b"\n") for k, p in arquivos(pasta).items()}
    return "ok" if la.is_dir() and ler(la) == ler(EQUIPE / nome) else "outra"


def estado():
    return {"equipe": {n: situacao(n) for n in nomes()}}


def colocar(ids, trocar, guardar):
    """Copia para o Claude. Se já existe outra versão, só mexe quando a pessoa manda trocar, e a antiga fica guardada."""
    la = lugar()
    la.mkdir(parents=True, exist_ok=True)
    for n in nomes():
        s = situacao(n)
        if n not in ids or s == "ok" or (s == "outra" and not trocar):
            continue
        novo = la / f".{n}.novo"  # copia ao lado e só então troca: nunca fica pela metade
        shutil.rmtree(novo, ignore_errors=True)
        shutil.copytree(EQUIPE / n, novo, ignore=shutil.ignore_patterns(*FORA))
        if s == "outra":
            velha = guardar / f"{n} {time.strftime('%Y-%m-%d %H%M%S')}"
            velha.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(la / n), str(velha))
        os.replace(novo, la / n)
    return estado()


def pacote(nome=None):
    """ZIP de uma skill (serve também para o site do Claude) ou da equipe toda."""
    b = io.BytesIO()
    with zipfile.ZipFile(b, "w", zipfile.ZIP_DEFLATED) as z:
        for n in [nome] if nome else nomes():
            for k, p in arquivos(EQUIPE / n).items():
                z.write(p, f"{n}/{k}")
        if nome == "ig-viral":  # sozinha, ela precisa dos ganchos e da nota que moram na ig-reel
            for k in ("hooks.json", "hookscore.py"):
                z.write(EQUIPE / "ig-reel" / k, f"{nome}/{k}")
    return b.getvalue()
