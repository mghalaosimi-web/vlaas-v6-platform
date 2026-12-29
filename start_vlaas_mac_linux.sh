#!/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"
if command -v python3 >/dev/null 2>&1; then
  exec python3 start_vlaas.py "$@"
elif command -v python >/dev/null 2>&1; then
  exec python start_vlaas.py "$@"
else
  echo "[ERROR] Python 3 is required. Install Python 3.10+ and re-run." >&2
  exit 1
fi
