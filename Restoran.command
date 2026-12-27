#!/bin/zsh
set -eu
export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"
cd "${0:A:h}"
if [[ ! -x .venv/bin/python ]]; then
 if command -v uv >/dev/null; then
   uv venv --python 3.12 .venv
 else
   python3 -m venv .venv
 fi
fi
if [[ ! -e .venv/.ok || requirements.txt -nt .venv/.ok ]];then
 if command -v uv >/dev/null;then
   uv pip install --python .venv/bin/python -r requirements.txt
 else
   .venv/bin/python -m pip install -r requirements.txt
 fi
 touch .venv/.ok
fi
.venv/bin/python setup_weights.py
exec .venv/bin/python server.py
