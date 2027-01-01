#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
[[ -f frontend/package.json ]] || { echo "Open the project root containing frontend/package.json."; exit 1; }
npm --prefix frontend run dev -- --host 127.0.0.1
