"""Issue #166: which pixels each ume changes against today's frame (canvas only, page text
hidden), and how many of them fall inside a star button, a star's name or the Horizon's text.

    python3 coverage.py <results.json> <today job> <tree job> ...   (pairs: today=tree)
"""
import json
import sys

import numpy as np
from PIL import Image

THRESHOLD = 16  # largest channel difference that still counts as unchanged (0-255)
results = json.load(open(sys.argv[1]))
for pair in sys.argv[2:]:
    today, tree = pair.split("=")
    a = np.asarray(Image.open(results[today]["file"]).convert("RGB"), dtype=np.int16)
    b = np.asarray(Image.open(results[tree]["file"]).convert("RGB"), dtype=np.int16)
    changed = np.abs(a - b).max(axis=2) > THRESHOLD
    scale = a.shape[1] / (1440 if a.shape[1] in (1440,) else 390)
    hits = {}
    for r in results[today]["rects"]:
        x0, y0 = int(r["x"] * scale), int(r["y"] * scale)
        x1, y1 = int((r["x"] + r["w"]) * scale) + 1, int((r["y"] + r["h"]) * scale) + 1
        n = int(changed[max(0, y0):y1, max(0, x0):x1].sum())
        k = r["kind"]
        hits.setdefault(k, [0, 0, []])
        hits[k][0] += 1
        if n:
            hits[k][1] += 1
            hits[k][2].append(f"{r['text']}:{n}")
    ys, xs = np.nonzero(changed)
    box = [int(xs.min() / scale), int(ys.min() / scale), int(xs.max() / scale), int(ys.max() / scale)] if len(xs) else None
    print(json.dumps({"pair": pair, "changed": round(float(changed.mean()), 4), "box_css": box,
                      "inside": {k: {"boxes": v[0], "touched": v[1], "pixels": v[2]} for k, v in hits.items()}}))
