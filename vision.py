"""Fixed restaurant camera inference. All positions are in the 1280 x 720 calibration."""

import itertools
import math
import os
from pathlib import Path

import cv2
import numpy as np

from setup_weights import MODEL

ROOT = Path(__file__).resolve().parent
os.environ.setdefault("TQDM_DISABLE", "1")
WEIGHTS = ROOT / "weights" / MODEL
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
        self.uniform_seen = {}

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


def uniform(frame, rect):
    """Measure dark green uniform coverage away from background and faces."""
    x, y, r, b = rect
    w, h = r - x, b - y
    if h <= 110 or w < 16:
        return 0.0
    roi = frame[y + int(0.17 * h) : y + int(0.46 * h), x + w // 4 : r - w // 4].astype(
        np.int16
    )
    blue, green, red = roi.transpose(2, 0, 1)
    return float(
        np.mean(
            (green - red > 5) & (blue - red > 2) & (green > blue - 7) & (green < 121)
        )
    )


def is_staff(tracker, ident, rect, t, score):
    # Keep a confirmed track through short turns or partial uniform occlusion.
    x, y, r, b = rect
    if score > 0.22:
        if ident >= 0:
            tracker.uniform_seen[ident] = t
        return True
    if t - tracker.uniform_seen.get(ident, -10) > 0.8:
        return False
    for prev in tracker.last:
        if prev is None:
            continue
        old, a, bottom, when = prev
        dt = t - when
        distance = math.hypot((x + r) / 2 - a, b - bottom)
        if (
            ident >= 0
            and old == ident
            and 0 <= dt <= 0.8
            and distance <= 55 + dt * 400
            and b - y > 100
        ):
            return True
    return False


def inference(source, weights=None, rate=5, live=False):
    from time import monotonic

    import torch
    from libreyolo import LibreYOLO

    torch.set_num_threads(min(4, os.cpu_count() or 1))
    device = "cuda:0" if torch.cuda.is_available() else "cpu"
    yolo = LibreYOLO(str(weights or WEIGHTS), device=device)
    names = getattr(yolo, "names", {}) or {}
    custom = len(names) == 2 and names[1] == "waiter"
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        raise RuntimeError("Video oqimi ochilmadi")
    fps = cap.get(cv2.CAP_PROP_FPS)
    if not math.isfinite(fps) or not 1 <= fps <= 240:
        fps = 24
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
            (pred,) = yolo.track(
                frame,
                persist=True,
                tracker="bytetrack",
                color_format="bgr",
                fps=fps if live else min(fps, rate),
                track_conf=0.22,
                imgsz=736,
                classes=[0, 1] if custom else [0],
            )
            tracker.uniform_seen = {
                i: last for i, last in tracker.uniform_seen.items() if t - last <= 0.8
            }
            staff = []
            candidates = []
            guests = []
            boxes = []
            det = pred.boxes
            coords = det.xyxy.tolist() if det is not None else []
            ids = (
                det.id.tolist()
                if det is not None and det.id is not None
                else [-1] * len(coords)
            )
            roles = det.cls.tolist() if coords else []
            for ident, rect, category in zip(ids, coords, roles):
                x, y, r, b = [
                    max(0, min(round(v), lim))
                    for v, lim in zip(rect, (1280, 720, 1280, 720))
                ]
                h, w = b - y, r - x
                if b < 172 or h < 60 or w < 16:
                    continue
                role = int(category) if custom else 0
                if not custom:
                    rect = (x, y, r, b)
                    score = uniform(frame, rect)
                    role = int(is_staff(tracker, int(ident), rect, t, score))
                    if role and score <= 0.22:
                        candidates.append(
                            (int(ident), (x + r) // 2, b, rect, len(boxes))
                        )
                        boxes.append([x, y, r, b, 0])
                        continue
                if role:
                    staff.append(
                        (
                            int(ident),
                            (x + r) // 2,
                            b,
                        )
                    )
                else:
                    guests.append((x, y, r, b))
                boxes.append([x, y, r, b, role])
            for ident, cx, bottom, rect, k in candidates:
                if len(staff) < 2:
                    staff.append((ident, cx, bottom))
                    boxes[k][-1] = 1
                else:
                    guests.append(rect)
            yield (
                {
                    "t": t,
                    "p": tracker.update(staff, t),
                    "c": counts(guests),
                    "s": surface(frame),
                    "box": boxes,
                    "device": "CUDA" if device != "cpu" else "CPU",
                    "model": "LibreYOLO26n • zal" if custom else "LibreYOLO26n • rang",
                },
                frame,
            )
    finally:
        cap.release()


if __name__ == "__main__":
    import json
    import sys

    for rec, _ in inference(
        sys.argv[1],
        sys.argv[2] if len(sys.argv) > 2 else None,
        float(sys.argv[3]) if len(sys.argv) > 3 else 5,
    ):
        print(json.dumps(rec, separators=(",", ":")), flush=True)
