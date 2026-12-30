#!/usr/bin/env python3
"""Gera e toca áudios em inglês (skill /english-drill, modo escuta).

Uso:
  python escuta.py gerar --texto "..." [--voz en-US-AriaNeural] [--taxa -10%] [--slug tema] [--saida pasta]
  python escuta.py tocar --pasta <pasta> --frase 2 [--max 300]          (espera a janela fechar)
  python escuta.py ouvir --pasta <pasta> [--resultado <arquivo.json>]   (volta na hora)
  python escuta.py conferir --pasta <pasta> --frase 2 --escrito "..."

O stdout recebe só um JSON; todo o resto vai para o stderr.
"""
import asyncio
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import unicodedata
from datetime import datetime
from pathlib import Path

sys.dont_write_bytecode = True  # não criar __pycache__ dentro do vault
from fala import RAIZ, Argumentos, Falha, avisar, comparar, relativo
import hub

VOZES = ["en-US-AriaNeural", "en-US-GuyNeural", "en-US-JennyNeural", "en-US-AndrewNeural"]  # só inglês americano (pedido do aluno)
LENTO = 0.8                # velocidade da versão lenta
MAX_TOCAR = 480            # o Claude Code só espera 10 min pelo comando
METADADOS = ("frases.json", "transcricao.json")
TITULOS = re.compile(r"\b(mr|mrs|ms|dr|st)\.$", re.I)       # nunca terminam a frase
ABREVIACOES = re.compile(r"\b(a\.m|p\.m|e\.g|i\.e|etc)\.$", re.I)  # só se vier minúscula


# ---------------------------------------------------------------- arquivos

def achar_ffmpeg():
    """PATH ou as pastas do winget (o PATH só atualiza ao reabrir o terminal)."""
    achado = shutil.which("ffmpeg")
    if achado:
        return achado
    winget = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WinGet"
    candidatos = [winget / "Links" / "ffmpeg.exe",
                  *winget.glob("Packages/*FFmpeg*/**/bin/ffmpeg.exe")]
    for caminho in candidatos:
        if caminho.is_file():
            return str(caminho)
    raise Falha("Não achei o ffmpeg. Instale com: winget install ffmpeg "
                "(depois feche e abra o terminal).")


def desacelerar(ffmpeg, origem, destino):
    r = subprocess.run([ffmpeg, "-y", "-loglevel", "error", "-i", str(origem),
                        "-filter:a", f"atempo={LENTO}",
                        *(["-b:a", "96k"] if destino.suffix == ".mp3" else []), str(destino)],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode:
        raise Falha(f"O ffmpeg falhou ao criar a versão lenta: {r.stderr.strip()[-300:]}")


def lento_de(arquivo):
    return arquivo.with_name(f"{arquivo.stem}_lento{arquivo.suffix}")


def no_disco(caminho):
    """Aceita caminho absoluto, relativo à pasta atual ou à raiz do repositório."""
    p = Path(caminho)
    return p if p.is_absolute() or p.exists() else RAIZ / p


def carregar(pasta):
    pasta = no_disco(pasta)
    for nome in METADADOS:
        if (pasta / nome).is_file():
            return pasta, json.loads((pasta / nome).read_text(encoding="utf-8"))
    raise Falha(f"Não achei frases.json em {pasta}. Rode o 'gerar' antes.")


def frase_de(dados, n):
    for frase in dados["frases"]:
        if frase["n"] == n:
            return frase
    raise Falha(f"Não existe a frase {n} (há {len(dados['frases'])}).")


def gravar_json(caminho, dados):
    temporario = caminho.with_name(caminho.name + ".tmp")
    temporario.write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(temporario, caminho)


# ---------------------------------------------------------------- gerar

def dividir(texto):
    """Uma frase por item, sem cortar em Mr. ou 7 a.m. no meio da frase."""
    frases = []
    for linha in texto.strip().splitlines():
        anterior = None  # frase da mesma linha que ainda pode continuar
        for pedaco in re.split(r"(?<=[.!?])\s+|(?<=[.!?][\"”])\s+", linha.strip()):
            if not pedaco:
                continue
            if anterior and (TITULOS.search(anterior)
                             or (ABREVIACOES.search(anterior) and pedaco[0].islower())):
                frases[-1] = f"{anterior} {pedaco}"
            else:
                frases.append(pedaco)
            anterior = frases[-1]
    return frases


def slug(texto):
    t = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:40] or "audio"


def pasta_nova(nome):
    base = RAIZ / "English" / "6 - Prática" / "Escuta" / f"{datetime.now():%Y-%m-%d}_{slug(nome)}"
    pasta, i = base, 2
    while pasta.exists():
        pasta, i = base.with_name(f"{base.name}-{i}"), i + 1
    return pasta


async def sintetizar(itens, voz, taxa):
    import edge_tts
    for texto, destino in itens:
        await asyncio.wait_for(edge_tts.Communicate(texto, voz, rate=taxa).save(str(destino)), 60)
        if not destino.is_file() or not destino.stat().st_size:
            raise RuntimeError("o serviço devolveu um áudio vazio")


def gerar(args):
    texto = sys.stdin.read() if args.texto == "-" else args.texto
    frases = dividir(texto)
    if not frases:
        raise Falha("O texto está vazio.")
    if not re.fullmatch(r"[+-]\d{1,3}%", args.taxa):
        raise Falha("A --taxa precisa ser como -10% ou +0%.")
    try:
        import edge_tts  # noqa: F401
    except ImportError as e:
        raise Falha(f"Falta instalar uma dependência ({e.name}). Use o requirements.txt.")
    ffmpeg = achar_ffmpeg()

    pasta = no_disco(args.saida) if args.saida else pasta_nova(args.slug or "audio")
    pasta.mkdir(parents=True, exist_ok=True)
    arquivos = [pasta / f"frase-{n:02d}.mp3" for n in range(1, len(frases) + 1)]
    completo = pasta / "completo.mp3"

    avisar(f"Gerando {len(frases)} frases com {args.voz}…")
    try:
        asyncio.run(sintetizar([*zip(frases, arquivos), (" ".join(frases), completo)],
                               args.voz, args.taxa))
    except Exception as e:
        raise Falha("Não consegui gerar o áudio. O edge-tts precisa de internet: "
                    f"confira a conexão e tente de novo. ({type(e).__name__}: {e})")
    for arquivo in [*arquivos, completo]:
        desacelerar(ffmpeg, arquivo, lento_de(arquivo))

    dados = {"pasta": relativo(pasta), "completo": relativo(completo),
             "completo_lento": relativo(lento_de(completo)), "voz": args.voz,
             "taxa": args.taxa,
             "frases": [{"n": n, "texto": f, "arquivo": relativo(a),
                         "arquivo_lento": relativo(lento_de(a))}
                        for n, (f, a) in enumerate(zip(frases, arquivos), 1)]}
    gravar_json(pasta / "frases.json", dados)
    return dados


# ---------------------------------------------------------------- som

class Tocador:
    """Toca o áudio normal ou o lento. A posição é sempre em segundos do normal."""

    def __init__(self, normal, lento):
        import soundfile as sf
        self.sons = {False: sf.read(str(normal), dtype="float32", always_2d=True),
                     True: sf.read(str(lento), dtype="float32", always_2d=True)}
        self.devagar, self.tocando, self.i = False, False, 0
        self.trava = threading.Lock()
        self.stream = None
        self.abrir()

    def abrir(self):
        import sounddevice as sd
        dados, taxa = self.sons[self.devagar]
        if self.stream is not None:
            self.stream.close()
        self.stream = sd.OutputStream(samplerate=taxa, channels=dados.shape[1],
                                      dtype="float32", callback=self.encher)
        self.stream.start()

    def encher(self, saida, quadros, tempo, status):
        with self.trava:
            saida.fill(0)
            if not self.tocando:
                return
            trecho = self.sons[self.devagar][0][self.i:self.i + quadros]
            saida[:len(trecho)] = trecho
            self.i += len(trecho)
            if self.i >= len(self.sons[self.devagar][0]):
                self.tocando = False

    def duracao(self):
        dados, taxa = self.sons[False]
        return len(dados) / taxa

    def posicao(self):
        s = self.i / self.sons[self.devagar][1]
        return min(s * LENTO if self.devagar else s, self.duracao())

    def ir(self, segundos):
        segundos = max(0.0, min(segundos, self.duracao()))
        with self.trava:
            real = segundos / LENTO if self.devagar else segundos
            self.i = int(real * self.sons[self.devagar][1])

    def velocidade(self, devagar):
        posicao = self.posicao()
        mudou_taxa = self.sons[devagar][1] != self.sons[self.devagar][1]
        with self.trava:
            self.devagar = devagar
        self.ir(posicao)
        if mudou_taxa:
            self.abrir()

    def fechar(self):
        self.tocando = False
        if self.stream is not None:
            self.stream.stop()
            self.stream.close()
            self.stream = None


# ---------------------------------------------------------------- janelas

class Janela:
    """Janela sempre na frente. Nunca mostra o texto do áudio."""

    def __init__(self, titulo, normal, lento):
        import tkinter as tk
        try:  # texto nítido em telas com zoom
            import ctypes
            ctypes.windll.shcore.SetProcessDpiAwareness(1)
        except Exception:
            pass
        self.tkinter, self.terminou, self.falha = tk, False, None
        try:
            self.som = Tocador(normal, lento)
        except Exception as e:
            raise Falha(f"Não consegui abrir o áudio: {e}")
        self.tk = tk.Tk()
        self.tk.title("Treino de escuta")
        self.tk.attributes("-topmost", True)
        self.tk.configure(bg="white", padx=30, pady=20)
        self.tk.protocol("WM_DELETE_WINDOW", self.fechar)
        tk.Label(self.tk, text=titulo, font=("Segoe UI", 22), bg="white").pack(pady=(0, 15))

    def botoes(self, itens):
        quadro = self.tkinter.Frame(self.tk, bg="white")
        quadro.pack(pady=(10, 0))
        criados = []
        for texto, comando in itens:
            b = self.tkinter.Button(quadro, text=texto, font=("Segoe UI", 13), width=11,
                                    command=self.proteger(comando))
            b.pack(side="left", padx=5)
            criados.append(b)
        return criados

    def proteger(self, comando):
        def rodar(*args):
            try:
                comando(*args)
            except Exception as e:
                self.falha = Falha(f"Erro ao tocar o áudio: {e}")
                self.fechar()
        return rodar

    def abrir(self):
        self.tk.lift()
        self.tk.focus_force()
        try:
            self.tk.mainloop()
        finally:
            self.som.fechar()
        if self.falha:
            raise self.falha

    def concluir(self):
        self.terminou = True
        self.fechar()

    def fechar(self):
        self.som.tocando = False
        self.tk.destroy()


class JanelaFrase(Janela):
    def __init__(self, titulo, normal, lento, maximo):
        super().__init__(titulo, normal, lento)
        self.vezes, self.usou_lento = 0, False
        self.botoes([("▶ Tocar", lambda: self.tocar(False)),
                     ("🔁 Repetir", lambda: self.tocar(self.som.devagar)),
                     (f"🐢 {LENTO}x", lambda: self.tocar(True)),
                     ("✓ Pronto", self.concluir)])
        self.tk.after(500, self.proteger(lambda: self.vezes or self.tocar(False)))
        self.tk.after(int(maximo * 1000), self.fechar)

    def tocar(self, devagar):
        self.som.tocando = False
        self.som.velocidade(devagar)
        self.som.ir(0)
        self.som.tocando = True
        self.vezes += 1
        self.usou_lento = self.usou_lento or devagar


class JanelaCompleta(Janela):
    def __init__(self, titulo, normal, lento):
        super().__init__(titulo, normal, lento)
        self.vezes_voltou, self.usou_lento = 0, False
        self.tempo = self.tkinter.Label(self.tk, font=("Segoe UI", 13), bg="white", fg="#555")
        self.tempo.pack()
        self.barra = self.tkinter.Canvas(self.tk, width=520, height=18, bg="#eee",
                                         highlightthickness=0, cursor="hand2")
        self.barra.pack(pady=8)
        self.cheio = self.barra.create_rectangle(0, 0, 0, 18, fill="#2e9e44", width=0)
        self.barra.bind("<Button-1>", self.proteger(
            lambda e: self.saltar(e.x / 520 * self.som.duracao())))
        self.play, _, _, self.lenta, _ = self.botoes([
            ("▶ Tocar", self.alternar),
            ("⏪ 5 s", lambda: self.saltar(self.som.posicao() - 5)),
            ("⏩ 5 s", lambda: self.saltar(self.som.posicao() + 5)),
            (f"🐢 {LENTO}x", self.alternar_lento),
            ("✓ Terminei", self.concluir)])
        self.tk.after(500, self.proteger(self.alternar))
        self.tk.after(100, self.atualizar)

    def fim(self):
        return self.som.posicao() >= self.som.duracao() - 0.1

    def alternar(self):
        if self.som.tocando:
            self.som.tocando = False
            return
        if self.fim():  # tocar de novo desde o começo conta como voltar
            self.som.ir(0)
            self.vezes_voltou += 1
        self.som.tocando = True

    def saltar(self, segundos):
        if segundos < self.som.posicao() - 0.5:
            self.vezes_voltou += 1
        self.som.ir(segundos)

    def alternar_lento(self):
        self.som.velocidade(not self.som.devagar)
        self.usou_lento = self.usou_lento or self.som.devagar
        self.lenta.config(relief="sunken" if self.som.devagar else "raised")

    def atualizar(self):
        agora, total = self.som.posicao(), self.som.duracao()
        self.barra.coords(self.cheio, 0, 0, 520 * agora / total if total else 0, 18)
        self.tempo.config(text=f"{int(agora) // 60}:{int(agora) % 60:02d} / "
                               f"{int(total) // 60}:{int(total) % 60:02d}")
        self.play.config(text="⏸ Pausar" if self.som.tocando else "▶ Tocar")
        self.tk.after(100, self.atualizar)


def arquivos_de(item, chave, chave_lenta):
    normal, lento = no_disco(item[chave]), no_disco(item[chave_lenta])
    for arquivo in (normal, lento):
        if not arquivo.is_file():
            raise Falha(f"Não achei o áudio {arquivo.name}. Gere de novo com o 'gerar'.")
    return normal, lento


def conferir_saida_de_som():
    try:
        import sounddevice as sd
        import soundfile  # noqa: F401
    except ImportError as e:
        raise Falha(f"Falta instalar uma dependência ({e.name}). Use o requirements.txt.")
    try:
        sd.query_devices(kind="output")
    except Exception:
        raise Falha("Nenhum alto-falante ou fone encontrado.")


# ---------------------------------------------------------------- tocar e ouvir

def tocar(args):
    pasta, dados = carregar(args.pasta)
    normal, lento = arquivos_de(frase_de(dados, args.frase), "arquivo", "arquivo_lento")
    maximo = max(1, min(args.max, MAX_TOCAR))
    inicio = time.monotonic()
    if hub.ativo():  # no app: o player aparece no navegador
        try:
            r = hub.pedir("/interno/escuta", {
                "modo": "frase", "titulo": f"Frase {args.frase}/{len(dados['frases'])}",
                "normal": relativo(normal), "lento": relativo(lento), "max": maximo},
                timeout=maximo + 60)
            return {"frase": args.frase, "vezes_tocada": r.get("vezes_tocada", 0),
                    "usou_lento": r.get("usou_lento", False),
                    "segundos": round(time.monotonic() - inicio), "terminou": r.get("terminou", False)}
        except hub.HubIndisponivel:
            pass
        except RuntimeError as e:
            raise Falha(str(e))
    conferir_saida_de_som()
    janela = JanelaFrase(f"Frase {args.frase}/{len(dados['frases'])}", normal, lento, maximo)
    janela.abrir()
    return {"frase": args.frase, "vezes_tocada": janela.vezes, "usou_lento": janela.usou_lento,
            "segundos": round(time.monotonic() - inicio), "terminou": janela.terminou}


def ouvir(args):
    """Abre a janela em outro processo e devolve o JSON na hora."""
    pasta, dados = carregar(args.pasta)
    normal, lento = arquivos_de(dados, "completo", "completo_lento")
    resultado = (Path(args.resultado).resolve() if args.resultado
                 else pasta.resolve() / "ouvir.json")
    resultado.parent.mkdir(parents=True, exist_ok=True)
    aberta = resultado.with_name(resultado.name + ".aberta")
    for velho in (resultado, aberta):
        velho.unlink(missing_ok=True)
    if hub.ativo():  # no app: o player aparece no navegador e grava o resultado no arquivo
        try:
            hub.pedir("/interno/escuta", {
                "modo": "completo", "titulo": "Escute com atenção",
                "normal": relativo(normal), "lento": relativo(lento),
                "resultado": str(resultado)}, timeout=30)
            return {"pasta": relativo(pasta), "resultado": relativo(resultado), "aberta": True}
        except hub.HubIndisponivel:
            pass
        except RuntimeError as e:
            raise Falha(str(e))
    conferir_saida_de_som()

    python = Path(sys.executable)
    sem_console = python.with_name("pythonw.exe")
    comando = [str(sem_console if sem_console.is_file() else python),
               str(Path(__file__).resolve()), "janela-ouvir",
               "--pasta", str(pasta.resolve()), "--resultado", str(resultado)]
    extras = {"stdin": subprocess.DEVNULL, "stdout": subprocess.DEVNULL, "close_fds": True}
    with tempfile.TemporaryFile() as log:
        extras["stderr"] = log
        if os.name == "nt":
            novo = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP
            try:  # sair do "job" do terminal, para a janela não morrer junto com o comando
                filho = subprocess.Popen(comando, **extras,
                                         creationflags=novo | subprocess.CREATE_BREAKAWAY_FROM_JOB)
            except OSError:
                filho = subprocess.Popen(comando, **extras, creationflags=novo)
        else:
            filho = subprocess.Popen(comando, **extras, start_new_session=True)

        limite = time.monotonic() + 20
        while not aberta.exists() and not resultado.exists():
            if filho.poll() is not None or time.monotonic() > limite:
                log.seek(0)
                detalhe = log.read().decode("utf-8", "replace").strip()[-300:]
                raise Falha(f"A janela não abriu. {detalhe}".strip())
            time.sleep(0.2)
    if resultado.exists():
        erro = json.loads(resultado.read_text(encoding="utf-8")).get("erro")
        if erro:
            raise Falha(erro)
    return {"pasta": relativo(pasta), "resultado": relativo(resultado), "aberta": True}


def janela_ouvir(args):
    """Processo da janela (chamado só pelo 'ouvir')."""
    resultado = Path(args.resultado)
    aberta = resultado.with_name(resultado.name + ".aberta")
    try:
        pasta, dados = carregar(args.pasta)
        janela = JanelaCompleta("Escute com atenção",
                                *arquivos_de(dados, "completo", "completo_lento"))
        janela.tk.after(200, aberta.touch)
        janela.abrir()
        gravar_json(resultado, {"vezes_voltou": janela.vezes_voltou,
                                "usou_lento": janela.usou_lento, "terminou": janela.terminou})
    except Exception as e:
        gravar_json(resultado, {"erro": str(e), "terminou": False})
    finally:
        aberta.unlink(missing_ok=True)


# ---------------------------------------------------------------- conferir

def conferir(args):
    """Compara o ditado do aluno com a frase (ignora maiúsculas e pontuação)."""
    _, dados = carregar(args.pasta)
    original = frase_de(dados, args.frase)["texto"]
    if args.escrito == "-":
        args.escrito = sys.stdin.read().strip()
    diferencas = [{"tipo": d["tipo"], "era": d.get("esperado"), "escreveu": d.get("dito")}
                  for d in comparar(original, args.escrito)]
    return {"frase": args.frase, "original": original, "escrito": args.escrito,
            "igual": not diferencas, "diferencas": diferencas}


# ---------------------------------------------------------------- principal

def ler_argumentos(argv):
    p = Argumentos(description="Gera e toca áudios em inglês.")
    sub = p.add_subparsers(dest="comando", required=True, parser_class=Argumentos)
    g = sub.add_parser("gerar", help="texto em áudio, uma frase por arquivo")
    g.add_argument("--texto", required=True, help="o texto, ou - para ler do stdin")
    g.add_argument("--voz", default=VOZES[0], choices=VOZES)
    g.add_argument("--taxa", default="-10%", help="velocidade da voz, ex.: -10%%")
    g.add_argument("--slug", help="nome curto da pasta (o tema, sem spoiler)")
    g.add_argument("--saida", help="pasta de saída")
    t = sub.add_parser("tocar", help="janela de uma frase (ditado)")
    t.add_argument("--pasta", required=True)
    t.add_argument("--frase", type=int, required=True)
    t.add_argument("--max", type=float, default=300)
    for nome in ("ouvir", "janela-ouvir"):
        o = sub.add_parser(nome)
        o.add_argument("--pasta", required=True)
        o.add_argument("--resultado")
    c = sub.add_parser("conferir", help="compara o ditado com a frase")
    c.add_argument("--pasta", required=True)
    c.add_argument("--frase", type=int, required=True)
    c.add_argument("--escrito", required=True, help="o ditado, ou - para ler do stdin")

    # "--taxa -10%": sem o "=", o argparse acha que -10% é outra opção
    argv = list(argv)
    if "--taxa" in argv[:-1]:
        i = argv.index("--taxa")
        argv[i:i + 2] = [f"--taxa={argv[i + 1]}"]
    return p.parse_args(argv)


def main():
    for fluxo in (sys.stdin, sys.stdout, sys.stderr):
        if fluxo is not None:
            fluxo.reconfigure(encoding="utf-8")
    codigo = 0
    try:
        args = ler_argumentos(sys.argv[1:])
        if args.comando == "janela-ouvir":
            janela_ouvir(args)
            return
        resultado = {"gerar": gerar, "tocar": tocar, "ouvir": ouvir,
                     "conferir": conferir}[args.comando](args)
    except SystemExit:
        raise  # --help
    except Falha as e:
        resultado, codigo = {"erro": str(e)}, 1
    except KeyboardInterrupt:
        resultado, codigo = {"erro": "Interrompido."}, 1
    except Exception as e:
        resultado, codigo = {"erro": f"Erro inesperado: {type(e).__name__}: {e}"}, 1
    print(json.dumps(resultado, ensure_ascii=False, indent=2))
    sys.exit(codigo)


if __name__ == "__main__":
    main()
