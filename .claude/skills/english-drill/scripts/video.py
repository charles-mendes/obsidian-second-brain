#!/usr/bin/env python3
"""Vídeos do YouTube para treino de escuta (skill /english-drill, modo video).

Uso:
  python video.py canal   --url <canal|playlist> [--n 15]
  python video.py preparar --id <id|url> [--parte 1] [--frases 10] [--inicio 2:30]
  python video.py anki    --adicionar -        (JSON por linha no stdin; vazio = só refaz o .apkg)

Cada `preparar` devolve uma pasta no mesmo formato do escuta.py (frases.json + mp3 por frase),
então `escuta.py tocar` e `escuta.py conferir` funcionam sem mudança.
O stdout recebe só um JSON; todo o resto vai para o stderr.
"""
import argparse
import csv
import hashlib
import json
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path

sys.dont_write_bytecode = True
from fala import RAIZ, Falha, avisar, relativo
from escuta import achar_ffmpeg, desacelerar, gravar_json, lento_de

BASE = RAIZ / "English" / "6 - Prática" / "Vídeos"
ANKI = RAIZ / "English" / "4 - Vocabulário" / "Anki Vídeos"
TSV = ANKI / "palavras-videos.tsv"
APKG = ANKI / "Videos Dev.apkg"
CAMPOS = ["palavra", "traducao", "frase", "video", "clipe", "data"]
MIN_PALAVRAS, MAX_PALAVRAS = 5, 12  # ditado de nível A1-A2: frase curta o bastante para digitar de memória


def yt_dlp(*args):
    r = subprocess.run([sys.executable, "-m", "yt_dlp", "--no-warnings", *args],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode:
        raise Falha(f"O yt-dlp falhou: {r.stderr.strip()[-300:]}")
    return r.stdout


def id_de(texto):
    m = re.search(r"(?:v=|youtu\.be/|shorts/)([\w-]{11})", texto)
    return m.group(1) if m else texto.strip()


def segundos(txt):
    p = [int(x) for x in txt.split(":")]
    return sum(v * 60 ** i for i, v in enumerate(reversed(p)))


# ---------------------------------------------------------------- canal

def canal(args):
    url = args.url.rstrip("/")
    if "/videos" not in url and "playlist" not in url and "watch" not in url:
        url += "/videos"
    saida = yt_dlp("--flat-playlist", "--playlist-end", str(args.n), "--print",
                   "%(id)s\t%(duration)s\t%(title)s", url)
    videos = []
    for linha in saida.splitlines():
        vid, dur, titulo = (linha.split("\t") + ["", ""])[:3]
        dur = int(float(dur)) if dur not in ("", "NA", "None") else 0
        videos.append({"id": vid, "minutos": round(dur / 60, 1), "titulo": titulo,
                       "url": f"https://www.youtube.com/watch?v={vid}"})
    return {"videos": videos}


# ---------------------------------------------------------------- preparar

def baixar_audio(pasta, vid):
    for f in pasta.glob("audio.*"):
        return f
    avisar("Baixando o áudio…")
    yt_dlp("-f", "bestaudio", "-o", str(pasta / "audio.%(ext)s"),
           f"https://www.youtube.com/watch?v={vid}")
    return next(pasta.glob("audio.*"))


def titulo_de(vid):
    return yt_dlp("--print", "%(title)s\t%(uploader)s", "--skip-download",
                  f"https://www.youtube.com/watch?v={vid}").strip().split("\t")


def transcrever(audio, destino):
    if destino.is_file():
        return json.loads(destino.read_text(encoding="utf-8"))
    try:
        from faster_whisper import WhisperModel
    except ImportError as e:
        raise Falha(f"Falta instalar uma dependência ({e.name}). Use o requirements.txt.")
    avisar("Transcrevendo com o Whisper (1ª vez do vídeo; leva alguns minutos)…")
    modelo = WhisperModel("small.en", device="cpu", compute_type="int8")
    wav = audio.with_name("audio16k.wav")  # o av do faster-whisper falha aqui: decodifico com o ffmpeg
    subprocess.run([achar_ffmpeg(), "-y", "-loglevel", "error", "-i", str(audio), "-ac", "1",
                    "-ar", "16000", str(wav)], check=True)
    import soundfile as sf
    sinal, _ = sf.read(str(wav), dtype="float32")
    wav.unlink(missing_ok=True)
    segs, _ = modelo.transcribe(sinal, language="en", word_timestamps=True,
                                vad_filter=True, condition_on_previous_text=False)
    palavras = [{"w": w.word.strip(), "i": round(w.start, 2), "f": round(w.end, 2)}
                for s in segs for w in (s.words or []) if w.word.strip()]
    gravar_json(destino, palavras)
    return palavras


LIGACOES = {"and", "but", "so", "because", "that", "which", "when", "while", "then", "if", "or"}


def quebrar(f, maximo):
    """Parte uma frase longa em pedaços de até `maximo` palavras, onde há vírgula, pausa ou ligação."""
    if len(f) <= maximo:
        return [f]
    melhor, nota = None, -1
    for i in range(MIN_PALAVRAS, len(f) - MIN_PALAVRAS + 1):
        pausa = f[i]["i"] - f[i - 1]["f"]
        n = (3 if f[i - 1]["w"].endswith(",") else 0) + (2 if f[i]["w"].lower().strip(",") in LIGACOES else 0)             + min(pausa, 1.0) * 3 - abs(i - len(f) / 2) / len(f)
        if n > nota:
            melhor, nota = i, n
    return quebrar(f[:melhor], maximo) + quebrar(f[melhor:], maximo)


def frases_de(palavras, maximo=MAX_PALAVRAS):
    """Corta em frases pelo ponto final, com pausa e tamanho como reserva."""
    frases, atual = [], []

    def fechar():
        if atual:
            frases.append(list(atual))
            atual.clear()

    for k, p in enumerate(palavras):
        atual.append(p)
        prox = palavras[k + 1] if k + 1 < len(palavras) else None
        pausa = (prox["i"] - p["f"]) if prox else 9
        fim = bool(re.search(r"[.?!][\"”']?$", p["w"]))
        if (fim and len(atual) >= 3) or (pausa > 0.9 and len(atual) >= 6) or len(atual) >= 30 \
                or (len(atual) >= MAX_PALAVRAS and p["w"].endswith(",")):
            fechar()
    fechar()
    frases = [p for f in frases for p in quebrar(f, maximo)]
    # junta pedaços curtos demais à frase vizinha
    saida = []
    for f in frases:
        if saida and len(f) < MIN_PALAVRAS and len(saida[-1]) + len(f) <= maximo \
                and f[0]["i"] - saida[-1][-1]["f"] < 1.2:
            saida[-1].extend(f)
        else:
            saida.append(f)
    return [{"texto": re.sub(r"\s+([,.?!])", r"\1", " ".join(p["w"] for p in f)),
             "inicio": f[0]["i"], "fim": f[-1]["f"], "palavras": len(f)}
            for f in saida]


def folgas(anterior_fim, proximo_ini, ini, fim):
    """Folga do corte: no máximo 0,10 s e nunca mais que metade da pausa até a frase vizinha,
    para não entrar o fim da frase anterior nem o começo da seguinte."""
    antes = min(0.10, max(0.0, (ini - anterior_fim) / 2)) if anterior_fim is not None else 0.10
    depois = min(0.12, max(0.0, (proximo_ini - fim) / 2)) if proximo_ini is not None else 0.12
    return antes, depois


def cortar(ffmpeg, audio, ini, fim, destino, antes=0.10, depois=0.12):
    r = subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-ss", f"{max(0, ini - antes):.2f}",
                        "-to", f"{fim + depois:.2f}", "-i", str(audio), "-ac", "1",
                        "-b:a", "96k", str(destino)], capture_output=True, text=True)
    if r.returncode:
        raise Falha(f"O ffmpeg falhou ao cortar: {r.stderr.strip()[-300:]}")


def preparar(args):
    vid = id_de(args.id)
    ffmpeg = achar_ffmpeg()
    meta_pasta = next(BASE.glob(f"*_{vid}"), None)
    if meta_pasta:
        pasta = meta_pasta
    else:
        titulo, canal_nome = titulo_de(vid)
        slug = re.sub(r"[^a-z0-9]+", "-", titulo.lower()).strip("-")[:40]
        pasta = BASE / f"{slug}_{vid}"
        pasta.mkdir(parents=True, exist_ok=True)
        gravar_json(pasta / "video.json", {"id": vid, "titulo": titulo, "canal": canal_nome})
    video = json.loads((pasta / "video.json").read_text(encoding="utf-8"))

    audio = baixar_audio(pasta, vid)
    segmentos = pasta / f"segmentos-{args.max_palavras}.json"
    if not segmentos.is_file():
        todas = frases_de(transcrever(audio, pasta / "palavras.json"), args.max_palavras)
        gravar_json(segmentos, todas)
    todas = json.loads(segmentos.read_text(encoding="utf-8"))
    boas = [{**f, "n_video": k} for k, f in enumerate(todas, 1)
            if MIN_PALAVRAS <= f["palavras"] <= args.max_palavras + 2
             and f["inicio"] >= segundos(args.inicio)]

    por = args.frases
    total_partes = -(-len(boas) // por)
    if not 1 <= args.parte <= total_partes:
        raise Falha(f"Esse vídeo tem {total_partes} partes de {por} frases (pedi a {args.parte}).")
    lote = boas[(args.parte - 1) * por: args.parte * por]

    saida = pasta / f"parte-{args.parte:02d}"
    saida.mkdir(exist_ok=True)
    avisar(f"Cortando {len(lote)} frases…")
    frases = []
    for n, f in enumerate(lote, 1):
        arq = saida / f"frase-{n:02d}.mp3"
        k = f["n_video"]  # posição (1, 2, …) na lista completa de frases do vídeo
        ant = todas[k - 2]["fim"] if k >= 2 else None
        prox = todas[k]["inicio"] if k < len(todas) else None
        if not arq.is_file():
            cortar(ffmpeg, audio, f["inicio"], f["fim"], arq, *folgas(ant, prox, f["inicio"], f["fim"]))
        if not lento_de(arq).is_file():
            desacelerar(ffmpeg, arq, lento_de(arq))
        frases.append({"n": n, "texto": f["texto"], "palavras": f["palavras"], "arquivo": relativo(arq),
                       "arquivo_lento": relativo(lento_de(arq)),
                       "inicio": f["inicio"], "fim": f["fim"]})
    # áudio inteiro da parte (1ª escuta), do começo da 1ª ao fim da última frase
    completo = saida / "completo.mp3"
    if not completo.is_file():
        cortar(ffmpeg, audio, lote[0]["inicio"], lote[-1]["fim"], completo)
    if not lento_de(completo).is_file():
        desacelerar(ffmpeg, completo, lento_de(completo))
    dados = {"pasta": relativo(saida), "completo": relativo(completo),
             "completo_lento": relativo(lento_de(completo)), "voz": "YouTube",
             "video": {"id": vid, "titulo": video["titulo"], "canal": video["canal"],
                       "parte": args.parte, "partes": total_partes,
                       "minutos_da_parte": round((lote[-1]["fim"] - lote[0]["inicio"]) / 60, 1),
                       "link": f"https://www.youtube.com/watch?v={vid}"},
             "frases": frases}
    gravar_json(saida / "frases.json", dados)
    return {"pasta": dados["pasta"], "video": dados["video"], "frases": len(frases),
            "palavras_por_frase": round(sum(f["palavras"] for f in lote) / len(lote), 1)}


# ---------------------------------------------------------------- anki

def ler_tsv():
    if not TSV.is_file():
        return []
    with TSV.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def anki(args):
    ANKI.mkdir(parents=True, exist_ok=True)
    linhas = ler_tsv()
    existentes = {l["palavra"].lower() for l in linhas}
    novas = []
    if args.adicionar:
        texto = sys.stdin.read() if args.adicionar == "-" else args.adicionar
        for bruto in filter(None, (t.strip() for t in texto.splitlines())):
            d = json.loads(bruto)
            if d["palavra"].lower() in existentes:
                continue
            clipe = ""
            if d.get("pasta") and d.get("frase_n"):
                _, dados = __import__("escuta").carregar(d["pasta"])
                clipe = next((f["arquivo"] for f in dados["frases"] if f["n"] == d["frase_n"]), "")
            novas.append({"palavra": d["palavra"], "traducao": d["traducao"], "frase": d["frase"],
                          "video": d.get("video", ""), "clipe": clipe,
                          "data": f"{datetime.now():%Y-%m-%d}"})
            existentes.add(d["palavra"].lower())
    if novas:
        novo = not TSV.is_file()
        with TSV.open("a", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, CAMPOS, delimiter="\t", lineterminator="\n")
            if novo:
                w.writeheader()
            w.writerows(novas)
        linhas += novas
    try:
        import genanki
    except ImportError:
        raise Falha("Falta o genanki. Rode: pip install genanki")

    def gid(txt, mod):
        return int(hashlib.sha1(txt.encode()).hexdigest()[:8], 16) % mod + 1_000_000_000

    modelo = genanki.Model(
        gid("videos-dev-model", 10 ** 9), "Video Dev (ouvir)",
        fields=[{"name": "Palavra"}, {"name": "Audio"}, {"name": "Traducao"},
                {"name": "Frase"}, {"name": "Video"}],
        templates=[{"name": "Ouvir e lembrar",
                    "qfmt": "<div style='font-size:28px'>{{Palavra}}</div><br>{{Audio}}",
                    "afmt": "{{FrontSide}}<hr id=answer><b>{{Traducao}}</b><br><br>"
                            "<i>{{Frase}}</i><br><small>{{Video}}</small>"}])
    baralho = genanki.Deck(gid("videos-dev-deck", 10 ** 9), "Videos Dev")
    midias = []
    for l in linhas:
        som = ""
        arq = RAIZ / l["clipe"] if l["clipe"] else None
        if arq and arq.is_file():
            nome = f"vd-{hashlib.sha1(l['clipe'].encode()).hexdigest()[:10]}.mp3"
            copia = ANKI / ".midia" / nome
            copia.parent.mkdir(exist_ok=True)
            copia.write_bytes(arq.read_bytes())
            midias.append(str(copia))
            som = f"[sound:{nome}]"
        baralho.add_note(genanki.Note(
            model=modelo, guid=genanki.guid_for(l["palavra"].lower()),
            fields=[l["palavra"], som, l["traducao"], l["frase"], l["video"]],
            tags=["videos-dev"]))
    pacote = genanki.Package(baralho)
    pacote.media_files = midias
    pacote.write_to_file(str(APKG))
    return {"adicionadas": [n["palavra"] for n in novas], "total": len(linhas),
            "apkg": relativo(APKG)}


# ---------------------------------------------------------------- principal

def main():
    for fluxo in (sys.stdin, sys.stdout, sys.stderr):
        if fluxo is not None:
            fluxo.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser(description="Vídeos do YouTube para treino de escuta.")
    s = p.add_subparsers(dest="comando", required=True)
    c = s.add_parser("canal")
    c.add_argument("--url", required=True)
    c.add_argument("--n", type=int, default=15)
    pr = s.add_parser("preparar")
    pr.add_argument("--id", required=True)
    pr.add_argument("--parte", type=int, default=1)
    pr.add_argument("--frases", type=int, default=10)
    pr.add_argument("--max-palavras", type=int, default=MAX_PALAVRAS, help="tamanho máximo da frase (padrão 12)")
    pr.add_argument("--inicio", default="0:00", help="pula o começo do vídeo (abertura/teaser), ex.: 2:30")
    a = s.add_parser("anki")
    a.add_argument("--adicionar", nargs="?", const="", default="")
    args = p.parse_args()
    codigo = 0
    try:
        resultado = {"canal": canal, "preparar": preparar, "anki": anki}[args.comando](args)
    except Falha as e:
        resultado, codigo = {"erro": str(e)}, 1
    except Exception as e:
        resultado, codigo = {"erro": f"Erro inesperado: {type(e).__name__}: {e}"}, 1
    print(json.dumps(resultado, ensure_ascii=False, indent=2))
    sys.exit(codigo)


if __name__ == "__main__":
    main()
