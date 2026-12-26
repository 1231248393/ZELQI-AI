#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [[ ! -d ".venv" ]]; then
    echo "ERROR: Python environment missing."
    exit 1
fi

source .venv/Scripts/activate 2>/dev/null || \
source .venv/bin/activate

if ! curl -fsS http://127.0.0.1:11434/api/tags >/dev/null; then
    echo "ERROR: Local Ollama server is offline."
    echo "Start Ollama before launching the agent."
    exit 1
fi

if [[ $# -eq 0 ]]; then
    echo 'Usage: bash scripts/zelqi-agent.sh "Build a feature"'
    exit 1
fi

python -m ai.agents.autonomous_coder "$@"
