#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "=== ZELQI setup (Git Bash / PyCharm) ==="
command -v python >/dev/null 2>&1 || { echo "ERROR: Python was not found. Install Python 3.12+ and enable PATH."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "ERROR: Node.js/npm was not found. Install Node.js 20+ and reopen the terminal."; exit 1; }
python --version
node --version
npm --version

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Created .env from .env.example. Local Ollama AI is the default."
else
  echo "Existing .env preserved."
fi

if [[ ! -x .venv/Scripts/python.exe && ! -x .venv/bin/python ]]; then
  python -m venv .venv
fi
if [[ -x .venv/Scripts/python.exe ]]; then
  PY=".venv/Scripts/python.exe"
elif [[ -x .venv/bin/python ]]; then
  PY=".venv/bin/python"
else
  echo "ERROR: Could not locate the virtual-environment Python executable."
  exit 1
fi

"$PY" -m pip install --upgrade pip
"$PY" -m pip install -r requirements.txt
if [[ -f frontend/package-lock.json ]]; then
  npm --prefix frontend ci
else
  npm --prefix frontend install
fi

echo
echo "Setup complete."
echo "Start both services in this Git Bash terminal with:"
echo "  bash scripts/run-zelqi.sh"
echo "The launcher checks Ollama and downloads the configured local model once if needed."
