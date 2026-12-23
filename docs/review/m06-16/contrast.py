"""Issue #175 (#169's contrast.py, docs/review/m06-13, with the 360x640 screen; #165's before it): WCAG contrast of the header's name and menu and of
the Horizon's text against what is behind them, from captures with the text made transparent (capture.mjs,
textOff). Worst case: the text's colour against the darkest 5% and the brightest 5% of the pixels in its box.
The scale comes from the frame: 1440 px wide at 1x, or 780 and 720 at 2x.

    python3 contrast.py <results.json> <job> ...
"""
import json
import re
import sys

import numpy as np
from PIL import Image


def lin(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lum(rgb):
    return 0.2126 * lin(rgb[..., 0]) + 0.7152 * lin(rgb[..., 1]) + 0.0722 * lin(rgb[..., 2])


def ratio(a, b):
    hi, lo = max(a, b), min(a, b)
    return (hi + 0.05) / (lo + 0.05)


results = json.load(open(sys.argv[1]))
for name in sys.argv[2:]:
    r = results[name]
    im = np.asarray(Image.open(r["file"]).convert("RGB")).astype(float)
    scale = {1440: 1, 780: 2, 720: 2}[im.shape[1]]
    rows = []
    for b in r["boxes"]:
        x0, y0 = int(b["x"] * scale), int(b["y"] * scale)
        x1, y1 = int((b["x"] + b["w"]) * scale), int((b["y"] + b["h"]) * scale)
        patch = lum(im[max(y0, 0) : y1, max(x0, 0) : x1].reshape(-1, 3))
        if not len(patch):
            continue
        text = lum(np.array([[float(v) for v in re.findall(r"[\d.]+", b["color"])[:3]]]))[0]
        rows.append((round(min(ratio(text, np.percentile(patch, 5)), ratio(text, np.percentile(patch, 95))), 2), b["text"] or "(menu)"))
    rows.sort()
    print(json.dumps({"job": name, "lowest": rows[:3]}, ensure_ascii=False))
