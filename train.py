from ultralytics import YOLO
from pathlib import Path
import torch

if __name__ == "__main__":
    data = "dataset.yaml" if Path("dataset.yaml").exists() else "hall.yaml"
    model = YOLO("yolo26n.pt")
    model.train(
        data=data,
        epochs=10,
        batch=4,
        imgsz=544,
        device=0 if torch.cuda.is_available() else "cpu",
        workers=0,
        freeze=10,
        optimizer="AdamW",
        lr0=0.001,
        patience=5,
        warmup_epochs=1,
        close_mosaic=0,
        mosaic=0,
        hsv_h=0.004,
        hsv_s=0.18,
        hsv_v=0.15,
        translate=0.04,
        scale=0.12,
        fliplr=0.2,
        plots=False,
        project="runs",
        name="hall",
        exist_ok=True,
        seed=42,
    )
