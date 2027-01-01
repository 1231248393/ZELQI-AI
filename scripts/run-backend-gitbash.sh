#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
if [[ -x .venv/Scripts/python.exe ]]; then PY=".venv/Scripts/python.exe"; elif [[ -x .venv/bin/python ]]; then PY=".venv/bin/python"; else echo "Run: bash scripts/setup-gitbash.sh"; exit 1; fi
exec "$PY" -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
