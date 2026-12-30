"""Fine-tune LibreYOLO26 after manually reviewing the two-class labels."""

from vision import ROOT, WEIGHTS

if __name__ == "__main__":
    data = ROOT / "dataset.yaml"
    if not data.exists():
        data = ROOT / "hall.yaml"
    if not data.exists():
        raise SystemExit("Avval label.py orqali belgi yarating va tekshiring.")
    import torch
    from libreyolo import LibreYOLO

    model = LibreYOLO(
        str(WEIGHTS), device="cuda:0" if torch.cuda.is_available() else "cpu"
    )
    model.train(
        data=str(data),
        epochs=10,
        batch=4,
        imgsz=544,
        device="0" if torch.cuda.is_available() else "cpu",
        workers=0,
        freeze="backbone",
        seed=42,
    )
