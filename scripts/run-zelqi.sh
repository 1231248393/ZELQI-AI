#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
[[ -f backend/main.py ]] || { echo "ERROR: backend/main.py not found. Open the ZELQI project root."; exit 1; }
[[ -f frontend/package.json ]] || { echo "ERROR: frontend/package.json not found. Open the folder containing backend/ and frontend/."; exit 1; }
if [[ -x .venv/Scripts/python.exe ]]; then PY=".venv/Scripts/python.exe"; elif [[ -x .venv/bin/python ]]; then PY=".venv/bin/python"; else echo "ERROR: Python environment missing. Run: bash scripts/setup-gitbash.sh"; exit 1; fi
[[ -d frontend/node_modules ]] || { echo "ERROR: Frontend dependencies missing. Run: bash scripts/setup-gitbash.sh"; exit 1; }
if [[ ! -f .env ]]; then cp .env.example .env; echo "Created persistent local-AI configuration in .env."; fi

# Upgrade previous installations whose .env still selected mock/demo mode.
"$PY" - <<'PYTHON_ENV_MIGRATION'
from pathlib import Path
p = Path('.env')
lines = p.read_text(encoding='utf-8').splitlines()
values = {}
for line in lines:
    if '=' in line and not line.lstrip().startswith('#'):
        k, v = line.split('=', 1); values[k.strip()] = v.strip()
updates = {}
if values.get('AI_PROVIDER', 'mock').lower() == 'mock': updates['AI_PROVIDER'] = 'ollama'
if updates.get('AI_PROVIDER') == 'ollama' or values.get('AI_PROVIDER', '').lower() == 'ollama':
    if not values.get('AI_MODEL'): updates['AI_MODEL'] = 'qwen3:1.7b'
if updates:
    out=[]; seen=set()
    for line in lines:
        key=line.split('=',1)[0].strip() if '=' in line and not line.lstrip().startswith('#') else None
        if key in updates: out.append(f'{key}={updates[key]}'); seen.add(key)
        else: out.append(line)
    for key,value in updates.items():
        if key not in seen: out.append(f'{key}={value}')
    p.write_text('\n'.join(out)+'\n', encoding='utf-8')
    print('Migrated old Demo configuration to persistent local Ollama AI.')
PYTHON_ENV_MIGRATION

PROVIDER="$($PY -c 'from dotenv import dotenv_values; print((dotenv_values(".env").get("AI_PROVIDER") or "ollama").lower())')"
if [[ "$PROVIDER" == "ollama" ]]; then
  MODEL="$($PY -c 'from dotenv import dotenv_values; print(dotenv_values(".env").get("AI_MODEL") or "qwen3:1.7b")')"
  if ! command -v ollama >/dev/null 2>&1; then
    echo "ERROR: Ollama is not installed. Install from https://ollama.com/download, open Ollama once, then rerun this command."
    exit 1
  fi
  if ! curl -fsS http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
    echo "Starting local Ollama service..."
    (ollama serve >/dev/null 2>&1 &)
    for _ in {1..20}; do curl -fsS http://127.0.0.1:11434/api/tags >/dev/null 2>&1 && break; sleep 1; done
  fi
  if ! curl -fsS http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
    echo "ERROR: Ollama is not responding at http://127.0.0.1:11434. Open Ollama and retry."; exit 1
  fi
  if ! ollama list | awk 'NR>1 {print $1}' | grep -Fxq "$MODEL"; then
    echo "Downloading configured local model ($MODEL). This is normally a one-time step..."
    ollama pull "$MODEL"
  fi
elif [[ "$PROVIDER" == "mock" ]]; then
  echo "ERROR: Demo/mock mode is disabled by this launcher. Set AI_PROVIDER=ollama or configure a real provider in .env."; exit 1
fi

echo "Starting ZELQI API at http://127.0.0.1:8000"
"$PY" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload &
BACKEND_PID=$!
cleanup() { kill "$BACKEND_PID" 2>/dev/null || true; }
trap cleanup EXIT INT TERM
for _ in {1..25}; do curl -fsS http://127.0.0.1:8000/api/health >/dev/null 2>&1 && break; sleep 1; done
echo "Starting ZELQI Web at http://127.0.0.1:5173"
echo "AI configuration is stored in .env and persists across restarts. Press Ctrl+C to stop ZELQI."
npm --prefix frontend run dev -- --host 127.0.0.1
