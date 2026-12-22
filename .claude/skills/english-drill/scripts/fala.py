#!/usr/bin/env python3
"""Grava a fala do aluno, transcreve no PC e imprime um JSON (skill /english-drill, modo fala).

Uso: python fala.py [--esperado "texto"] [--max 180] [--silencio 2.5] [--modelo small.en] [--saida pasta]
O stdout recebe só o JSON; todo o resto vai para o stderr.
"""
import argparse
import difflib
import json
import os
import re
import sys
import threading
import time
import wave
from datetime import datetime
from pathlib import Path

sys.dont_write_bytecode = True  # não criar __pycache__ dentro do vault
TAXA = 16000               # Hz, mono
LIMITE_CONFIANCA = 0.6     # abaixo disso a palavra entra em "baixa_confianca"
PAUSA_LONGA = 1.0          # segundos entre palavras para contar como pausa
ESPERA_1A_PALAVRA = 15.0   # segundos esperando o aluno começar
MAX_LIMITE = 480           # o Claude Code só espera 10 min pelo comando

# <raiz>/.claude/skills/english-drill/scripts/fala.py
RAIZ = Path(__file__).resolve().parents[4]
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")


class Falha(Exception):
    """Erro esperado, com mensagem em português."""


class Argumentos(argparse.ArgumentParser):
    def error(self, message):
        raise Falha(f"Argumento inválido: {message}")


def avisar(texto):
    print(texto, file=sys.stderr, flush=True)


# ---------------------------------------------------------------- comparação

NUMEROS = {n: str(i) for i, n in enumerate(
    "zero one two three four five six seven eight nine ten eleven twelve thirteen "
    "fourteen fifteen sixteen seventeen eighteen nineteen twenty".split())}
NUMEROS.update({"thirty": "30", "forty": "40", "fifty": "50"})


def normalizar(texto):
    """Minúsculas, sem pontuação e com as contrações abertas (didn't = did not)."""
    t = texto.lower().replace("’", "'")
    t = re.sub(r"\bcan't\b|\bcannot\b", "can not", t)
    t = re.sub(r"\bwon't\b", "will not", t)
    t = re.sub(r"n't\b", " not", t)
    t = re.sub(r"\blet's\b", "let us", t)
    t = re.sub(r"\b(it|he|she|that|what|there|here|where|who|how)'s\b", r"\1 is", t)
    for curta, longa in (("'m", " am"), ("'re", " are"), ("'ve", " have"),
                         ("'ll", " will"), ("'d", " would")):
        t = re.sub(curta + r"\b", longa, t)
    t = re.sub(r"[^a-z0-9' ]+", " ", t)
    return [NUMEROS.get(p.strip("'"), p.strip("'")) for p in t.split() if p.strip("'")]


def comparar(esperado, transcrito):
    """Alinha palavra por palavra e devolve as diferenças."""
    a, b = normalizar(esperado), normalizar(transcrito)
    diferencas = []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == "equal":
            continue
        pares = min(i2 - i1, j2 - j1)
        for k in range(pares):
            diferencas.append({"tipo": "trocada", "esperado": a[i1 + k], "dito": b[j1 + k]})
        diferencas += [{"tipo": "faltou", "esperado": p} for p in a[i1 + pares:i2]]
        diferencas += [{"tipo": "sobrou", "dito": p} for p in b[j1 + pares:j2]]
    return diferencas


# ---------------------------------------------------------------- modelo

class Modelo(threading.Thread):
    """Carrega o Whisper em segundo plano, para não atrasar a gravação."""

    def __init__(self, nome):
        super().__init__(daemon=True)
        self.nome, self.modelo, self.erro = nome, None, None
        self.comecou = False

    def iniciar(self):
        if not self.comecou:
            self.comecou = True
            self.start()

    def baixado(self):
        if Path(self.nome).is_dir():
            return True
        from faster_whisper.utils import download_model
        try:
            download_model(self.nome, local_files_only=True)
            return True
        except Exception:
            return False

    def run(self):
        try:
            from faster_whisper import WhisperModel
            self.modelo = WhisperModel(self.nome, device="cpu", compute_type="int8")
        except Exception as e:
            self.erro = f"Não consegui baixar ou carregar o modelo {self.nome}: {e}"


def transcrever(modelo, audio):
    """Sem initial_prompt: o Whisper não pode saber o que o aluno deveria dizer."""
    trechos, _ = modelo.transcribe(audio, language="en", beam_size=5,
                                   vad_filter=True, word_timestamps=True)
    trechos = list(trechos)
    palavras = [{"palavra": p.word.strip(), "inicio": round(p.start, 2),
                 "fim": round(p.end, 2), "confianca": round(p.probability, 2)}
                for t in trechos for p in (t.words or [])]
    return " ".join(t.text.strip() for t in trechos).strip(), palavras


def analisar(resultado, transcrito, palavras):
    resultado["transcrito"] = transcrito
    resultado["palavras"] = palavras
    if resultado["esperado"]:
        resultado["comparacao"] = comparar(resultado["esperado"], transcrito)
    resultado["baixa_confianca"] = [
        {"palavra": p["palavra"], "confianca": p["confianca"]}
        for p in palavras if p["confianca"] < LIMITE_CONFIANCA]
    resultado["pausas"] = [
        {"antes_de": b["palavra"], "segundos": round(b["inicio"] - a["fim"], 1)}
        for a, b in zip(palavras, palavras[1:]) if b["inicio"] - a["fim"] > PAUSA_LONGA]
    if palavras:
        falando = max(palavras[-1]["fim"] - palavras[0]["inicio"], 0.5)
        resultado["palavras_por_minuto"] = round(len(palavras) / falando * 60)


# ---------------------------------------------------------------- janela

class Janela:
    """Janela sempre na frente: mostra o texto, o volume e os botões."""

    def __init__(self, args, modelo):
        import tkinter as tk
        try:  # texto nítido em telas com zoom
            import ctypes
            ctypes.windll.shcore.SetProcessDpiAwareness(1)
        except Exception:
            pass
        self.args, self.modelo = args, modelo
        self.blocos, self.stream, self.volume = [], None, 0.0
        self.falou, self.ultima_fala, self.proxima_analise = False, 0.0, 0.0
        self.cancelado, self.falha = False, None

        self.tk = tk.Tk()
        self.tk.title("Treino de fala")
        self.tk.attributes("-topmost", True)
        self.tk.configure(bg="white", padx=30, pady=20)
        self.tk.protocol("WM_DELETE_WINDOW", self.cancelar)
        titulo = args.esperado or "Fale livremente, em inglês."
        tk.Label(self.tk, text=titulo, font=("Segoe UI", 22 if len(titulo) < 200 else 17),
                 wraplength=900, justify="left", bg="white").pack(pady=(0, 20))
        self.estado = tk.Label(self.tk, text="Preparando…", font=("Segoe UI", 16),
                               bg="white", fg="#555")
        self.estado.pack()
        self.barra = tk.Canvas(self.tk, width=400, height=14, bg="#eee", highlightthickness=0)
        self.barra.pack(pady=10)
        self.nivel = self.barra.create_rectangle(0, 0, 0, 14, fill="#2e9e44", width=0)
        botoes = tk.Frame(self.tk, bg="white")
        botoes.pack(pady=(10, 0))
        tk.Button(botoes, text="■ Parar", font=("Segoe UI", 14), width=12,
                  command=self.parar).pack(side="left", padx=8)
        tk.Button(botoes, text="✕ Cancelar", font=("Segoe UI", 14), width=12,
                  command=self.cancelar).pack(side="left", padx=8)

    def abrir(self):
        self.tk.after(100, self.preparar)
        self.tk.lift()
        self.tk.focus_force()
        self.tk.mainloop()
        if self.falha:
            raise self.falha

    def preparar(self):
        # Na 1ª vez, baixa o modelo antes de gravar.
        if not self.modelo.comecou:
            if not self.modelo.baixado():
                avisar("Baixando modelo (só na 1ª vez)…")
                self.estado.config(text="Baixando modelo (só na 1ª vez)…")
                self.modelo.iniciar()
                self.tk.after(500, self.esperar_download)
                return
            self.modelo.iniciar()
        self.gravar()

    def esperar_download(self):
        if self.modelo.is_alive():
            self.tk.after(500, self.esperar_download)
        elif self.modelo.erro:
            self.encerrar(Falha(self.modelo.erro))
        else:
            self.gravar()

    def gravar(self):
        try:
            import numpy as np
            import sounddevice as sd

            def receber(dados, quadros, tempo, status):
                self.blocos.append(dados[:, 0].copy())
                self.volume = float(np.sqrt(np.mean(dados ** 2)))

            self.stream = sd.InputStream(samplerate=TAXA, channels=1, dtype="float32",
                                         callback=receber)
            self.stream.start()
        except Exception as e:
            self.encerrar(Falha(f"Não consegui abrir o microfone: {e}"))
            return
        self.inicio = time.monotonic()
        self.estado.config(text="Pode falar…", fg="#222")
        self.tk.after(100, self.atualizar)

    def audio(self):
        import numpy as np
        return np.concatenate(self.blocos) if self.blocos else np.zeros(0, dtype="float32")

    def detectar_fala(self, passou):
        """Procura voz nos últimos 3 s (detector Silero, que vem no faster-whisper)."""
        from faster_whisper.vad import VadOptions, get_speech_timestamps
        trecho = self.audio()[-3 * TAXA:]
        if len(trecho) < TAXA // 2:
            return
        achados = get_speech_timestamps(trecho, VadOptions(
            min_speech_duration_ms=150, min_silence_duration_ms=200, speech_pad_ms=0))
        if achados:
            self.falou = True
            atras = (len(trecho) - achados[-1]["end"]) / TAXA
            self.ultima_fala = max(self.ultima_fala, passou - atras)

    def atualizar(self):
        if self.stream is None:
            return
        passou = time.monotonic() - self.inicio
        self.barra.coords(self.nivel, 0, 0, min(400, self.volume * 3000), 14)
        try:
            if passou >= self.proxima_analise:
                self.proxima_analise = passou + 0.3
                self.detectar_fala(passou)
        except Exception as e:
            self.encerrar(Falha(f"Erro ao analisar o áudio: {e}"))
            return
        if self.falou:
            self.estado.config(text=f"● Gravando {int(passou) // 60}:{int(passou) % 60:02d}",
                               fg="#c0392b")
        if passou > 3 and not self.blocos:
            self.encerrar(Falha("O microfone não está enviando áudio."))
        elif passou >= self.args.max:
            self.parar()
        elif self.falou and passou - self.ultima_fala >= self.args.silencio:
            self.parar()
        elif not self.falou and passou >= ESPERA_1A_PALAVRA:
            self.encerrar(Falha(f"Não ouvi nada em {int(ESPERA_1A_PALAVRA)} segundos. "
                                "Confira o microfone."))
        else:
            self.tk.after(100, self.atualizar)

    def parar(self):
        if self.stream is not None:  # botão ignorado enquanto baixa o modelo
            self.encerrar()

    def cancelar(self):
        self.cancelado = True
        self.encerrar()

    def encerrar(self, falha=None):
        self.falha = falha
        if self.stream is not None:
            self.stream.stop()
            self.stream.close()
            self.stream = None
        self.tk.destroy()


# ---------------------------------------------------------------- principal

def salvar_wav(caminho, audio):
    import numpy as np
    caminho.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(caminho), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(TAXA)
        w.writeframes((np.clip(audio, -1, 1) * 32767).astype("<i2").tobytes())


def relativo(caminho):
    try:
        return caminho.resolve().relative_to(RAIZ).as_posix()
    except ValueError:
        return str(caminho)


def ler_wav(caminho):
    """Lê o WAV (16 kHz, mono) que o navegador do app enviou."""
    import numpy as np
    with wave.open(str(caminho), "rb") as w:
        if w.getframerate() != TAXA or w.getnchannels() != 1 or w.getsampwidth() != 2:
            raise Falha("O áudio do navegador veio num formato inesperado.")
        dados = w.readframes(w.getnframes())
    return np.frombuffer(dados, dtype="<i2").astype("float32") / 32768


def gravar_no_app(args, modelo, resultado):
    """Grava pelo navegador do English Hub. Devolve o áudio, ou None para usar a janela do PC."""
    import hub
    if not hub.ativo():
        return None
    modelo.iniciar()  # carrega o Whisper enquanto o aluno fala
    try:
        r = hub.pedir("/interno/fala", {"esperado": args.esperado or "", "max": args.max,
                                        "silencio": args.silencio}, timeout=args.max + 120)
    except hub.HubIndisponivel:
        return None
    except RuntimeError as e:
        raise Falha(str(e))
    if r.get("cancelado"):
        resultado["cancelado"] = True
        return False
    if r.get("erro"):
        raise Falha(r["erro"])
    caminho = Path(r["wav"])
    try:
        return ler_wav(caminho)
    finally:
        caminho.unlink(missing_ok=True)


def executar(resultado):
    p = Argumentos(description="Grava e transcreve a fala em inglês.")
    p.add_argument("--esperado", help="texto que o aluno deve ler")
    p.add_argument("--max", type=float, default=180, help="duração máxima em segundos")
    p.add_argument("--silencio", type=float, default=2.5, help="silêncio que encerra")
    p.add_argument("--modelo", default="small.en")
    p.add_argument("--saida", type=Path, default=RAIZ / "English" / "6 - Prática" / "Fala")
    args = p.parse_args()
    args.max = max(1, min(args.max, MAX_LIMITE))
    resultado["esperado"] = args.esperado

    try:
        import faster_whisper  # noqa: F401
    except ImportError as e:
        raise Falha(f"Falta instalar uma dependência ({e.name}). Use o requirements.txt.")

    modelo = Modelo(args.modelo)
    audio = gravar_no_app(args, modelo, resultado)  # no app: microfone do navegador
    if audio is False:
        return
    if audio is None:  # terminal (ou app sem navegador): janela do PC
        try:
            import sounddevice as sd
        except ImportError as e:
            raise Falha(f"Falta instalar uma dependência ({e.name}). Use o requirements.txt.")
        try:
            sd.query_devices(kind="input")
        except Exception:
            raise Falha("Nenhum microfone encontrado.")
        janela = Janela(args, modelo)
        janela.abrir()
        if janela.cancelado:
            resultado["cancelado"] = True
            return
        audio, falou = janela.audio(), janela.falou
    else:
        falou = True
    if len(audio) < TAXA // 2 or not falou:
        raise Falha("Nada foi gravado.")
    caminho = args.saida / f"{datetime.now():%Y-%m-%d_%H%M%S}.wav"
    salvar_wav(caminho, audio)
    resultado["arquivo"] = relativo(caminho)
    resultado["duracao_s"] = round(len(audio) / TAXA, 1)

    avisar("Transcrevendo…")
    modelo.join()
    if modelo.erro:
        raise Falha(modelo.erro)
    transcrito, palavras = transcrever(modelo.modelo, audio)
    if not palavras:
        raise Falha("Não entendi nenhuma palavra. Fale mais perto do microfone.")
    analisar(resultado, transcrito, palavras)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
    resultado = {"arquivo": None, "duracao_s": 0, "esperado": None, "transcrito": "",
                 "palavras": [], "comparacao": [], "baixa_confianca": [], "pausas": [],
                 "palavras_por_minuto": 0, "cancelado": False, "erro": None}
    codigo = 0
    try:
        executar(resultado)
    except SystemExit:
        raise  # --help
    except Falha as e:
        resultado["erro"], codigo = str(e), 1
    except KeyboardInterrupt:
        resultado["cancelado"] = True
    except Exception as e:
        resultado["erro"], codigo = f"Erro inesperado: {type(e).__name__}: {e}", 1
    print(json.dumps(resultado, ensure_ascii=False, indent=2))
    sys.exit(codigo)


if __name__ == "__main__":
    main()
