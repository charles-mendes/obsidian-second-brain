"""Ponte com o app English Hub (English/App/servidor.mjs).

Quando o Claude roda dentro do app, o servidor define ENGLISH_HUB_URL e ENGLISH_HUB_SEGREDO.
Aí a gravação (fala.py) e o áudio (escuta.py) aparecem no navegador, no lugar das janelas do PC.
Sem o app (terminal), ou se o navegador não estiver aberto, tudo continua como antes: janelas Tkinter.
"""
import json
import os
import urllib.error
import urllib.request


class HubIndisponivel(Exception):
    """Sem app, sem navegador esperando ou o servidor recusou: use a janela do PC."""


def ativo():
    return bool(os.environ.get("ENGLISH_HUB_URL") and os.environ.get("ENGLISH_HUB_SEGREDO"))


def pedir(rota, corpo, timeout=60):
    """POST no servidor do app e devolve o JSON. Só fala com 127.0.0.1."""
    if not ativo():
        raise HubIndisponivel("fora do app")
    url = os.environ["ENGLISH_HUB_URL"].rstrip("/")
    if not url.startswith(("http://127.0.0.1:", "http://localhost:")):
        raise HubIndisponivel("endereço do app inesperado")
    pedido = urllib.request.Request(
        url + rota, data=json.dumps(corpo).encode("utf-8"), method="POST",
        headers={"content-type": "application/json",
                 "x-hub-segredo": os.environ["ENGLISH_HUB_SEGREDO"]})
    abridor = urllib.request.build_opener(urllib.request.ProxyHandler({}))  # nunca por proxy
    try:
        with abridor.open(pedido, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code == 409:
            raise HubIndisponivel("navegador do app fechado")
        try:
            detalhe = json.loads(e.read().decode("utf-8")).get("erro", "")
        except Exception:
            detalhe = ""
        raise RuntimeError(f"O app recusou o pedido ({e.code}). {detalhe}".strip())
    except (urllib.error.URLError, ConnectionError, TimeoutError, OSError) as e:
        if isinstance(e, TimeoutError) or "timed out" in str(e):
            raise RuntimeError("O app não respondeu a tempo.")
        raise HubIndisponivel(str(e))
