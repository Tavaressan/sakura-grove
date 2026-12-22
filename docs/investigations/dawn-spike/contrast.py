"""Spike #156: WCAG contrast of the page's text against what is behind it, from captures with
the text made transparent (capture.mjs, textOff), as in the #124 spike's contrast.py: the text's
color against the brightest 5% of the pixels in its box.

    python3 contrast.py <dir with results.json>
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


results = json.load(open(f"{sys.argv[1]}/results.json"))
for name, r in sorted(results.items()):
    if "boxes" not in r:
        continue
    im = np.asarray(Image.open(r["file"]).convert("RGB")).astype(float)
    scale = im.shape[1] / (390 if "phone" in name else 1440)
    rows = []
    for b in r["boxes"]:
        x0, y0 = int(b["x"] * scale), int(b["y"] * scale)
        x1, y1 = int((b["x"] + b["w"]) * scale), int((b["y"] + b["h"]) * scale)
        patch = lum(im[max(y0, 0) : y1, max(x0, 0) : x1].reshape(-1, 3))
        if not len(patch):
            continue
        text = lum(np.array([[float(v) for v in re.findall(r"[\d.]+", b["color"])[:3]]]))[0]
        rows.append(((text + 0.05) / (np.percentile(patch, 95) + 0.05), b["text"]))
    low = min(rows)
    print(f"{name:34} lowest {low[0]:.2f} ({low[1]!r}), {len(rows)} texts")
