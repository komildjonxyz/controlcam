"""Build the 4 Hz browser replay from the original 90-second restaurant video."""

import json
import shutil
from urllib.request import urlopen

import cv2

from vision import ROOT, inference

SOURCE = "https://d2ol7oe51mr4n9.cloudfront.net/user_3MVSb02Vd9ER08XQLSZpkQ0vc0Y/48c2a4d6-7ee6-4817-93f7-6ed70db9ee66.mp4"
VIDEO = ROOT / ".cache" / "restaurant.mp4"


def download():
    if VIDEO.is_file():
        return
    VIDEO.parent.mkdir(exist_ok=True)
    tmp = VIDEO.with_suffix(".part.mp4")
    with urlopen(SOURCE, timeout=35) as stream, tmp.open("wb") as file:
        shutil.copyfileobj(stream, file)
    cap = cv2.VideoCapture(str(tmp))
    try:
        if (
            not cap.isOpened()
            or not cap.read()[0]
            or abs(cap.get(7) / (cap.get(5) or 1) - 90) > 0.2
        ):
            raise RuntimeError("90 soniyalik video to‘liq yuklanmadi.")
    finally:
        cap.release()
    tmp.replace(VIDEO)


def prepare():
    download()
    rows = []
    for rec, _ in inference(str(VIDEO), rate=4):
        rows.append(rec)
        if len(rows) % 60 == 1:
            print(
                "LibreYOLO26:",
                len(rows),
                "kadr,",
                len(rec["box"]),
                "odam",
                rec["c"],
                rec["p"],
            )
    if len(rows) != 360 or any(
        abs(row["t"] - i / 4) > 0.05 for i, row in enumerate(rows)
    ):
        raise RuntimeError("Kadr vaqtlari 4 Hz tahlilga mos emas.")
    print("Ikki ofitsiant aniqlangan kadrlar:", sum(all(r["p"]) for r in rows))
    target = ROOT / "web" / "tracks.js"
    tmp = target.with_suffix(".tmp")
    tmp.write_text(
        "const tracks="
        + json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    tmp.replace(target)


if __name__ == "__main__":
    prepare()
