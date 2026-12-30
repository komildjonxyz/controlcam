#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"
mkdir -p .cache
export MPLCONFIGDIR="$PWD/.cache/matplotlib"
set -o pipefail
{
  if command -v uv >/dev/null; then
    [[ -x .venv-libre/bin/python ]] || uv venv --python 3.13 .venv-libre
    uv pip install --python .venv-libre/bin/python -r requirements.txt
  else
    [[ -x .venv-libre/bin/python ]] || python3 -m venv .venv-libre
    .venv-libre/bin/python -m pip install -r requirements.txt
  fi
  .venv-libre/bin/python setup_weights.py
  touch .venv-libre/.ready
} 2>&1 | tee .cache/setup-libre.log
