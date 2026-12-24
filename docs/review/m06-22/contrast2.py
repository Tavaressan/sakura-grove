"""Issue #196: the header's contrast with the light ink and with the dark ink, against the ume and against the rest
(the sky, mostly) behind each text, from captures with the text made transparent (capture.mjs, textOff).

As #175's contrast.py: the WCAG ratio of the ink against the darkest and the brightest 5% of the pixels in the
text's box, the lower of the two. Here the box's pixels are split in two by a frame of the same view without the
ume (the view's camera is the same): those the ume changes (a channel differs by more than 16 of 255, as
coverage.py) and the others.

    python3 contrast2.py <results.json> <ume job>=<no-ume job> ...
"""
import json
import sys

import numpy as np
from PIL import Image

INKS = {"light": (246, 237, 226), "dark": (23, 26, 23)}  # --paper and --night in globals.css


def lin(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lum(rgb):
    rgb = np.asarray(rgb, float)
    return 0.2126 * lin(rgb[..., 0]) + 0.7152 * lin(rgb[..., 1]) + 0.0722 * lin(rgb[..., 2])


def ratio(a, b):
    hi, lo = max(a, b), min(a, b)
    return (hi + 0.05) / (lo + 0.05)


results = json.load(open(sys.argv[1]))
for pair in sys.argv[2:]:
    job, base = pair.split("=")
    a = np.asarray(Image.open(results[job]["file"]).convert("RGB")).astype(float)
    b = np.asarray(Image.open(results[base]["file"]).convert("RGB")).astype(float)
    ume = np.abs(a - b).max(axis=2) > 16
    scale = {1440: 1, 780: 2, 720: 2}[a.shape[1]]
    out = []
    for box in results[job]["boxes"]:
        if not box["text"] and box["w"] > 60:
            continue
        x0, y0 = int(box["x"] * scale), int(box["y"] * scale)
        x1, y1 = int((box["x"] + box["w"]) * scale), int((box["y"] + box["h"]) * scale)
        patch = lum(a[max(y0, 0) : y1, max(x0, 0) : x1].reshape(-1, 3))
        mask = ume[max(y0, 0) : y1, max(x0, 0) : x1].reshape(-1)
        row = {"text": box["text"] or "(icon)", "ume_share": round(float(mask.mean()), 3)}
        for ink, rgb in INKS.items():
            t = float(lum(np.array([rgb]))[0])
            for part, sel in (("ume", mask), ("rest", ~mask)):
                if sel.sum() < 20:
                    continue
                p = patch[sel]
                row[f"{ink}/{part}"] = round(min(ratio(t, np.percentile(p, 5)), ratio(t, np.percentile(p, 95))), 2)
        out.append(row)
    print(json.dumps({"job": job, "boxes": out}, ensure_ascii=False))
