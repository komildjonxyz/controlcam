"""Fetch the official LibreYOLO26 checkpoint once using the upstream resolver."""

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MODEL = "LibreYOLO26n.pt"

if __name__ == "__main__":
    from libreyolo import LibreYOLO

    os.chdir(ROOT)
    net = LibreYOLO(MODEL, device="cpu")
    print("Tayyor:", MODEL, type(net).__name__)
