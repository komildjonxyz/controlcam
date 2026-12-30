#!/bin/zsh
set -euo pipefail
cd "${0:A:h}"
export MPLCONFIGDIR="$PWD/.cache/matplotlib"
mkdir -p .cache
if curl -fsS --max-time 2 http://127.0.0.1:8798/api/health 2>/dev/null | grep -q 'LibreYOLO26n.pt'; then
  open http://127.0.0.1:8798/
  exit 0
fi
if [[ ! -x .venv-libre/bin/python || ! -e .venv-libre/.ready || ! -s weights/LibreYOLO26n.pt || requirements.txt -nt .venv-libre/.ready ]]; then
  zsh setup.command
fi
{
  if ! grep -q 'LibreYOLO26' web/tracks.js; then
    .venv-libre/bin/python -u prepare_video.py
  fi
  .venv-libre/bin/python -u server.py
} 2>&1 | tee .cache/startup-libre.log
