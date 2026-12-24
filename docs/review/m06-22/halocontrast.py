"""Issue #196: the header's contrast with the halo off and at each strength (halo.mjs), against the crown and against
the rest (the sky, mostly), as contrast2.py: the WCAG ratio of the ink against the darkest and the brightest 5% of the
pixels, the lower of the two.

A halo only changes the pixels next to the glyphs, so the pixels measured are those: the glyphs are where the frames
with the ink in magenta and in green differ, and the pixels measured lie within RING CSS px of them (2 by default), glyphs left out.
They are split by a frame of the same view without the ume (capture.mjs, text off), as contrast2.py.

    python3 halocontrast.py <halo results.json> <capture results.json> <name>=<ume job>,<no-ume job> ...
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

RING = float(os.environ.get("RING", 2))


def lin(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def lum(rgb):
    rgb = np.asarray(rgb, float)
    return 0.2126 * lin(rgb[..., 0]) + 0.7152 * lin(rgb[..., 1]) + 0.0722 * lin(rgb[..., 2])


def ratio(a, b):
    hi, lo = max(a, b), min(a, b)
    return (hi + 0.05) / (lo + 0.05)


def img(path):
    return np.asarray(Image.open(path).convert("RGB")).astype(float)


halo = json.load(open(sys.argv[1]))
cap = json.load(open(sys.argv[2]))
for arg in sys.argv[3:]:
    name, pair = arg.split("=")
    job, base = pair.split(",")
    r = halo[name]
    m, g = img(r["files"]["m"]), img(r["files"]["g"])
    scale = {1440: 1, 780: 2, 720: 2}[m.shape[1]]
    glyph = np.abs(m - g).max(axis=2) > 24
    grown = Image.fromarray((glyph * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * round(RING * scale) + 1))
    ring = (np.asarray(grown) > 0) & ~glyph
    ume = np.abs(img(cap[job]["file"]) - img(cap[base]["file"])).max(axis=2) > 16
    # The frame with the halo off against the capture with the text on: the same scene outside the header?
    still = np.abs(img(r["files"]["0"]) - img(cap[job.replace("-txt", "-ui")]["file"])).max(axis=2) > 16
    still[: int(90 * scale)] = False
    out = {"name": name, "ink": r["ink"], "scene_differs": round(float(still.mean()), 4), "boxes": []}
    for b in r["boxes"]:
        x0, y0 = int((b["x"] - RING - 1) * scale), int((b["y"] - RING - 1) * scale)
        x1, y1 = int((b["x"] + b["w"] + RING + 1) * scale), int((b["y"] + b["h"] + RING + 1) * scale)
        sel = ring[y0:y1, x0:x1]
        u = ume[y0:y1, x0:x1][sel]
        t = float(lum(np.array([[float(v) for v in b["color"][4:-1].split(",")]]))[0])
        row = {"k": b["k"], "ume_share": round(float(u.mean()), 3)}
        for state in ("0", "1", "2", "3", "4", "5"):
            p = lum(img(r["files"][state])[y0:y1, x0:x1][sel])
            for part, s in (("ume", u), ("rest", ~u)):
                if s.sum() >= 20:
                    row[f"{state}/{part}"] = round(min(ratio(t, np.percentile(p[s], 5)), ratio(t, np.percentile(p[s], 95))), 2)
        out["boxes"].append(row)
    print(json.dumps(out))
