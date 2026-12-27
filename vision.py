"""Fixed restaurant camera inference. All positions are in the 1280 x 720 calibration."""

import os
from pathlib import Path
import itertools
import math
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent
os.environ.setdefault("YOLO_CONFIG_DIR", str(ROOT / ".cache"))
os.environ.setdefault("MPLCONFIGDIR", str(ROOT / ".cache/mpl"))

# head centre for each visible seated position, with perspective-dependent tolerance
SEATS = [
    [(196, 346, 57, 49), (187, 405, 56, 43)],
    [(407, 238, 44, 36), (472, 231, 35, 36)],
    [(446, 299, 38, 38), (552, 291, 38, 38), (457, 380, 42, 42), (570, 368, 39, 38)],
    [(333, 548, 64, 56), (535, 509, 51, 55)],
    [(755, 199, 49, 39)],
    [(1022, 142, 46, 37), (930, 144, 32, 31)],
    [(915, 279, 46, 47), (1038, 303, 47, 49)],
    [(1029, 469, 65, 59), (896, 425, 46, 40)],
]
# Appearance is used only for *possible* deliveries. Baseline requires a clear tabletop.
SURFACES = [
    (143, 396, 301, 462),
    (414, 241, 503, 287),
    (440, 357, 562, 409),
    (392, 548, 549, 624),
    (722, 213, 810, 247),
    (909, 178, 1006, 209),
    (902, 311, 1025, 375),
    (911, 507, 1032, 586),
]


def counts(people):
    occupied = set()
    for x, y, r, b in people:
        h = b - y
        if h < 53 or h > 292:
            continue
        px, py = (x + r) / 2, y + 0.12 * h
        distances = [
            (((px - a) / w) ** 2 + ((py - c) / d) ** 2, j, i)
            for j, g in enumerate(SEATS)
            for i, (a, c, w, d) in enumerate(g)
        ]
        dist, j, i = min(distances)
        if dist < 1 and h < (175 if j in (1, 4, 5) else 290):
            occupied.add((j, i))
    return [sum(j == k for j, i in occupied) for k in range(8)]


class Association:
    """Assign two uniform tracks by starting side, then persistent ID and motion."""

    def __init__(self):
        self.last = [None, None]

    def update(self, items, t):
        def cost(i, k):
            if k < 0:
                return 265
            ident, x, y = items[k]
            prev = self.last[i]
            if prev is None:
                return abs(x - (300 if i == 0 else 1070)) * 0.24
            old, a, b, u = prev
            gap = t - u
            d = math.hypot(x - a, y - b)
            return d / (1 + max(0, gap - 0.5)) - (
                160 if old == ident and ident >= 0 and gap < 4 else 0
            )

        pairs = [
            (a, b)
            for a, b in itertools.product(range(-1, len(items)), repeat=2)
            if a < 0 or a != b
        ]
        best = min(pairs, key=lambda pair: sum(cost(i, k) for i, k in enumerate(pair)))
        out = []
        for i, k in enumerate(best):
            if k < 0:
                out.append(None)
                continue
            self.last[i] = (*items[k], t)
            out.append(list(items[k][1:]))
        return out


def surface(frame):
    data = []
    for x, y, r, b in SURFACES:
        roi = cv2.cvtColor(frame[y:b, x:r], cv2.COLOR_BGR2HSV)
        white = cv2.inRange(roi, (0, 0, 177), (179, 53, 255))
        food = cv2.inRange(roi, (6, 93, 90), (34, 255, 255))
        data.append([round(cv2.countNonZero(m) / m.size, 3) for m in (white, food)])
    return data


def inference(source, weights, rate=5, live=False):
    from time import monotonic
    import torch
    from ultralytics import YOLO

    torch.set_num_threads(min(4, os.cpu_count() or 1))
    device = 0 if torch.cuda.is_available() else "cpu"
    yolo = YOLO(str(weights))
    custom = yolo.names.get(1) == "waiter"
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        raise RuntimeError("Video oqimi ochilmadi")
    fps = cap.get(5) or 24
    tracker = Association()
    index = -1
    start = monotonic()
    try:
        while True:
            if not cap.grab():
                break
            index += 1
            if not live and index % max(1, round(fps / rate)):
                continue
            ok, frame = cap.retrieve()
            if not ok:
                break
            frame = cv2.resize(frame, (1280, 720))
            t = round(monotonic() - start if live else index / fps, 3)
            pred = yolo.track(
                frame,
                persist=True,
                tracker="bytetrack.yaml",
                conf=0.22,
                imgsz=736,
                device=device,
                classes=[0, 1] if custom else [0],
                verbose=False,
            )[0]
            staff = []
            guests = []
            boxes = []
            for obj in pred.boxes:
                x, y, r, b = obj.xyxy[0].round().int().tolist()
                h, w = b - y, r - x
                if b < 172 or h < 60 or w < 16:
                    continue
                role = int(obj.cls.item())
                if not role:
                    roi = frame[
                        y + int(0.17 * h) : y + int(0.46 * h), x + w // 4 : r - w // 4
                    ].astype(np.int16)
                    B, G, R = roi.transpose(2, 0, 1)
                    role = int(
                        h > 110
                        and np.mean((G - R > 5) & (B - R > 2) & (G > B - 7) & (G < 121))
                        > 0.22
                    )
                if role:
                    staff.append(
                        (
                            int(obj.id.item()) if obj.id is not None else -1,
                            (x + r) // 2,
                            b,
                        )
                    )
                else:
                    guests.append((x, y, r, b))
                boxes.append([x, y, r, b, role])
            yield (
                {
                    "t": t,
                    "p": tracker.update(staff, t),
                    "c": counts(guests),
                    "s": surface(frame),
                    "box": boxes,
                    "device": "CUDA" if device == 0 else "CPU",
                    "model": "YOLO26n • zal" if custom else "YOLO26n-pose • rang",
                },
                frame,
            )
    finally:
        cap.release()


if __name__ == "__main__":
    import sys, json

    for rec, _ in inference(
        sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 5
    ):
        print(json.dumps(rec, separators=(",", ":")), flush=True)
