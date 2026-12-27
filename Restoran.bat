@echo off
cd /d "%~dp0"
if not exist .venv\Scripts\python.exe py -3 -m venv .venv
if not exist .venv\.ok (
  nvidia-smi >nul 2>&1
  if not errorlevel 1 .venv\Scripts\python.exe -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cu128
  .venv\Scripts\python.exe -m pip install -r requirements.txt || exit /b 1
  echo ok>.venv\.ok
)
.venv\Scripts\python.exe setup_weights.py || exit /b 1
.venv\Scripts\python.exe server.py
