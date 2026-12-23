"""Issue #175 (#169's coverage.py, docs/review/m06-13, with the 360x640 screen): which pixels each ume changes against today's frame
(canvas only, page text hidden), how many of them fall inside a star button, a star's name or the Horizon's
text, and, given the sun's centre in CSS px for the job's view (SUNS, from measure.ts: sunAt and dawnSunAt
projected), how many fall within SUN_PX of it and whether the centre itself changes.

    SUNS='{"k-d": [x, y], ...}' python3 coverage.py <results.json> <today job>=<tree job> ...
"""
import json
import os
import sys

import numpy as np
from PIL import Image

THRESHOLD = 16  # largest channel difference that still counts as unchanged (0-255)
SUN_PX = 45
SUNS = json.loads(os.environ.get("SUNS", "{}"))
results = json.load(open(sys.argv[1]))
for pair in sys.argv[2:]:
    today, tree = pair.split("=")
    a = np.asarray(Image.open(results[today]["file"]).convert("RGB"), dtype=np.int16)
    b = np.asarray(Image.open(results[tree]["file"]).convert("RGB"), dtype=np.int16)
    changed = np.abs(a - b).max(axis=2) > THRESHOLD
    scale = {1440: 1, 780: 2, 720: 2}[a.shape[1]]  # 1440x900 at 1x, 390x844 and 360x640 at 2x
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
    sun = None
    view = "-".join(today.split("-")[1:3])
    if view in SUNS:
        cx, cy = SUNS[view][0] * scale, SUNS[view][1] * scale
        yy, xx = np.mgrid[: changed.shape[0], : changed.shape[1]]
        disc = (xx - cx) ** 2 + (yy - cy) ** 2 < (SUN_PX * scale) ** 2
        inside = 0 <= int(cy) < changed.shape[0] and 0 <= int(cx) < changed.shape[1]
        sun = {"changed_within_45px": round(float(changed[disc].sum() / max(disc.sum(), 1)), 3), "centre_changed": bool(changed[int(cy), int(cx)]) if inside else None}
    ys, xs = np.nonzero(changed)
    box = [int(xs.min() / scale), int(ys.min() / scale), int(xs.max() / scale), int(ys.max() / scale)] if len(xs) else None
    print(json.dumps({"pair": pair, "changed": round(float(changed.mean()), 4), "box_css": box,
                      "sun": sun, "inside": {k: {"boxes": v[0], "touched": v[1], "pixels": v[2]} for k, v in hits.items()}}))
