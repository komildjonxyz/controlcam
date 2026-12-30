"""Build draft guest/waiter labels from the demo, split by time for review."""

import cv2

from prepare_video import VIDEO, download
from vision import ROOT, inference


def label():
    download()
    dataset = ROOT / "hall"
    if dataset.exists():
        raise FileExistsError(
            "hall papkasi allaqachon mavjud. Belgilar ustiga yozilmadi."
        )
    for split in ("train", "val"):
        for folder in ("images", "labels"):
            (dataset / folder / split).mkdir(parents=True, exist_ok=True)
    for record, frame in inference(str(VIDEO), rate=2):
        time = record["t"]
        if 68 <= time < 73 or sum(box[-1] for box in record["box"]) != 2:
            continue
        split = "train" if time < 68 else "val"
        key = f"hall_{round(time * 1000):06d}"
        labels = [
            f"{role} {(x + r) / 2560:.6f} {(y + b) / 1440:.6f} {(r - x) / 1280:.6f} {(b - y) / 720:.6f}"
            for x, y, r, b, role in record["box"]
        ]
        if not cv2.imwrite(str(dataset / "images" / split / (key + ".jpg")), frame):
            raise OSError(key)
        (dataset / "labels" / split / (key + ".txt")).write_text("\n".join(labels))
    (ROOT / "hall.yaml").write_text(
        f"path: {dataset}\ntrain: images/train\nval: images/val\nnames: [guest, waiter]\n"
    )


if __name__ == "__main__":
    label()
