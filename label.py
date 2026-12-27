import torch, cv2, numpy as np, json, pathlib
from ultralytics import YOLO

torch.set_num_threads(2)
cv2.setNumThreads(1)
P = pathlib.Path("hall").resolve()
for root in ("images", "labels"):
    for s in ("train", "val"):
        (P / root / s).mkdir(parents=True, exist_ok=True)
pathlib.Path("hall.yaml").write_text(
    f"path: {P}\ntrain: images/train\nval: images/val\nnames: [guest, waiter]\n"
)
m = YOLO("yolo26m.pt")
allb = {}
for k, ii in [
    (1, range(0, 705, 10)),
    (2, range(486, 583, 5)),
    (3, [*range(0, 106, 8), *range(178, 306, 6)]),
    (4, [*range(10, 138, 8)]),
]:
    v = cv2.VideoCapture(f"s{k}.mp4")
    for n in range(max(ii) + 1):
        ret, im = v.read()
        if n not in ii:
            continue
        result = m(im, classes=[0], conf=0.35, imgsz=960, verbose=False)[0]
        rows = []
        vis = []
        for x, y, r, b in result.boxes.xyxy.round().int().tolist():
            h, w = b - y, r - x
            if h < 84 or w < 22 or b < 163 or (k == 2 and x < 757):
                continue
            roi = im[
                y + int(h * 0.17) : y + int(h * 0.46),
                x + int(w * 0.23) : r - int(w * 0.23),
            ].astype(float)
            B, G, R = roi.transpose(2, 0, 1)
            score = np.mean(
                (G - R > 5) & (B - R > 2) & (G > B - 7) & (G < 121) & (G > 24)
            )
            cls = int(score > 0.22 and h > 120)
            vis.append([x, y, r, b, round(float(score), 2), cls])
            rows.append(
                f"{cls} {(x + r) / 2560:.6f} {(y + b) / 1440:.6f} {w / 1280:.6f} {h / 720:.6f}"
            )
        key = f"{k}_{n:03d}"
        allb[key] = vis
        print(
            key, [(x, y, r, b, p) for x, y, r, b, p, c in vis if p > 0.12], flush=True
        )
        if k != 2 and sum(i[-1] for i in vis) == 2:
            sp = "val" if k == 4 else "train"
            cv2.imwrite(str(P / "images" / sp / (key + ".jpg")), im)
            (P / "labels" / sp / (key + ".txt")).write_text("\n".join(rows))
        pathlib.Path("labels.json").write_text(json.dumps(allb))
