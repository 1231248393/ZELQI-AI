#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
MODEL="${1:-qwen3:1.7b}"
if ! command -v ollama >/dev/null 2>&1; then
  echo "Ollama CLI not found. Install Ollama from https://ollama.com/download and reopen Git Bash."
  exit 1
fi
if [[ ! -f .env ]]; then cp .env.example .env; fi

echo "Downloading local model: $MODEL"
ollama pull "$MODEL"
python - "$MODEL" <<'PY'
from pathlib import Path
import sys
model = sys.argv[1]
p = Path('.env')
lines = p.read_text(encoding='utf-8').splitlines() if p.exists() else []
updates = {'AI_PROVIDER': 'ollama', 'AI_MODEL': model, 'OLLAMA_BASE_URL': 'http://127.0.0.1:11434'}
seen = set()
out = []
for line in lines:
    key = line.split('=', 1)[0].strip() if '=' in line and not line.lstrip().startswith('#') else None
    if key in updates:
        out.append(f'{key}={updates[key]}')
        seen.add(key)
    else:
        out.append(line)
for key, value in updates.items():
    if key not in seen:
        out.append(f'{key}={value}')
p.write_text('\n'.join(out).rstrip() + '\n', encoding='utf-8')
PY

echo
echo "Local AI configured. Restart ZELQI with: bash scripts/run-zelqi.sh"
echo "Ollama model: $MODEL"
