"""#165: contraste WCAG do texto contra o que está atrás dele, das capturas com o texto
transparente (cap.mjs, textOff). Pior caso: a cor do texto contra o 5º percentil mais
escuro e o 95º mais claro dos pixels da caixa (texto escuro perde no escuro, claro no claro).

    python3 contrast.py <dir com results.json>
"""
import json, re, sys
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

results = json.load(open(f"{sys.argv[1]}/results.json"))
W = {"desktop": 1440, "phone": 390, "small": 360}
for name, r in sorted(results.items()):
    if "boxes" not in r:
        continue
    im = np.asarray(Image.open(r["file"]).convert("RGB")).astype(float)
    scale = im.shape[1] / W[r["vp"]]
    rows = []
    for b in r["boxes"]:
        x0, y0 = int(b["x"] * scale), int(b["y"] * scale)
        x1, y1 = int((b["x"] + b["w"]) * scale), int((b["y"] + b["h"]) * scale)
        patch = lum(im[max(y0, 0):y1, max(x0, 0):x1].reshape(-1, 3))
        if not len(patch):
            continue
        text = lum(np.array([[float(v) for v in re.findall(r"[\d.]+", b["color"])[:3]]]))[0]
        worst = min(ratio(text, np.percentile(patch, 5)), ratio(text, np.percentile(patch, 95)))
        rows.append((worst, b["text"], b["size"]))
    rows.sort()
    print(f"{name:28} ink={r.get('ink')}  " + "; ".join(f"{t[:22]!r} {s} {w:.2f}" for w, t, s in rows[:4]))
