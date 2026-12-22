# Spike #124: WCAG contrast of the header's text against what is behind it, from a
# screenshot of the page with the text made transparent (capture.mjs, textOff).
#   python3 contrast.py <dir>   (reads boxes.json and the bg-*.png written beside it)
import json, re, sys
import numpy as np
from PIL import Image

def lin(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def lum(rgb):
    r, g, b = lin(rgb[..., 0]), lin(rgb[..., 1]), lin(rgb[..., 2])
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

d = sys.argv[1]
boxes = json.load(open(f"{d}/boxes.json"))
out = {}
for name, items in sorted(boxes.items()):
    im = np.asarray(Image.open(f"{d}/{name}.png").convert("RGB")).astype(float)
    scale = im.shape[1] / {"desktop": 1440, "phone": 390, "small": 360}[name.split("-")[-1]]
    worst, mean = [], []
    for b in items:
        # #130: the menu button's own border and round corners are not behind its text:
        # measure inside its padding, where the icon and the word are.
        ix, iy = (14, 10) if b["text"].strip() == "Menu" else (0, 0)
        x0, y0 = int((b["x"] + ix) * scale), int((b["y"] + iy) * scale)
        x1, y1 = int((b["x"] + b["w"] - ix) * scale), int((b["y"] + b["h"] - iy) * scale)
        patch = lum(im[y0:y1, x0:x1].reshape(-1, 3))
        text = lum(np.array([[float(v) for v in re.findall(r"[\d.]+", b["color"])[:3]]]))[0]
        bright = np.percentile(patch, 95)
        worst.append(((text + 0.05) / (bright + 0.05), b["text"].strip()))
        print(f"  {name:14} {b['text'].strip():14} p95 {(text + 0.05) / (bright + 0.05):.2f}  max {(text + 0.05) / (patch.max() + 0.05):.2f}")
        mean.append((text + 0.05) / (patch.mean() + 0.05))
    w = min(worst)
    out[name] = (round(w[0], 2), w[1], round(float(np.median(mean)), 2))
    print(f"{name:18} lowest {w[0]:.2f} ({w[1]})  median of links {np.median(mean):.2f}")
