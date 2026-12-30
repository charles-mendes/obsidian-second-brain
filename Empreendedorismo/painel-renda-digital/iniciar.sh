#!/usr/bin/env bash
# Inicia o Painel Renda Digital (Git Bash, WSL ou Linux/macOS). Porta padrão: 3200.
cd "$(dirname "$0")" || exit 1
PORT="${PORT:-3200}"
export PORT

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js não encontrado. Instale o Node 18+ em https://nodejs.org" >&2
  exit 1
fi

# abre o navegador (Windows/Git Bash, macOS ou Linux)
( sleep 1
  if command -v cmd.exe >/dev/null 2>&1; then cmd.exe /c start "" "http://localhost:$PORT" >/dev/null 2>&1
  elif command -v open >/dev/null 2>&1; then open "http://localhost:$PORT"
  elif command -v xdg-open >/dev/null 2>&1; then xdg-open "http://localhost:$PORT" >/dev/null 2>&1
  fi ) &

exec node server.js
