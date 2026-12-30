#!/bin/zsh
set -euo pipefail
cd "${0:A:h}"
if [[ ! -e .venv-libre/.ready || ! -s weights/LibreYOLO26n.pt || requirements.txt -nt .venv-libre/.ready ]]; then
  zsh setup.command
fi
.venv-libre/bin/python -u prepare_video.py 2>&1 | tee .cache/analysis.log
.venv-libre/bin/python -u test_stream.py 2>&1 | tee .cache/stream-test.log
