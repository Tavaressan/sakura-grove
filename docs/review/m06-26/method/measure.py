# #202: a cor da tinta no verso contra a do arquivo de origem.
#   python3 -I measure.py <results.json> <public dir> <names...>
# A cor de referência de cada marca é a mais frequente entre os pixels opacos do arquivo (o
# fundo do selo do Vetor e da Gisele, o traço do Caféy e do UP Barber) ou o --bark (#292723)
# para o nome do Delphos. Na captura, dentro da área impressa, são tinta os pixels mais perto
# da referência que do papel e afastados do papel por mais da metade da distância entre os
# dois. Mede-se a mediana deles e a diferença média por canal (0-255) para a referência.
# Alinhar pixel a pixel não serve: o papel é curvo e visto em perspectiva, e os traços finos
# ocupam um ou dois pixels.
import json
import sys

import numpy as np
from PIL import Image

results = json.load(open(sys.argv[1]))
public = sys.argv[2]
SRC = {
    "vetor": "/projects/vetor/symbol.avif",
    "cafey": "/projects/cafey/symbol.avif",
    "up-barber": "/projects/up-barber/logo.avif",
    "portfolio-gisele": "/projects/portfolio-gisele/monogram.avif",
}


def reference(slug):
    if slug == "delphos":
        return np.array([0x29, 0x27, 0x23], float)
    rgba = np.asarray(Image.open(public + SRC[slug]).convert("RGBA")).reshape(-1, 4)
    rgb = rgba[rgba[:, 3] > 250][:, :3].astype(int)
    keys, counts = np.unique(rgb // 8, axis=0, return_counts=True)
    mode = keys[counts.argmax()]
    return np.median(rgb[(rgb // 8 == mode).all(1)], 0)


LUMA = np.array([0.2126, 0.7152, 0.0722])
out = {}
day_ink = {}
for name in sys.argv[3:]:
    r = results[name]
    slug = next(s for s in [*SRC, "delphos"] if f"-{s}-" in f"-{name}-")
    ref = reference(slug)
    shot = np.asarray(Image.open(r["file"]).convert("RGB")).astype(float)
    scale = shot.shape[1] / {"desktop": 1440, "phone": 390, "small": 360}[r["vp"]]
    b = r["box"]
    h = b["h"] * scale
    pw = h * 0.075 / 0.27
    cx = (b["x"] + b["w"] / 2) * scale
    top = b["y"] * scale
    crop = shot[int(top + 0.2 * h):int(top + 0.95 * h), int(cx - 0.38 * pw):int(cx + 0.38 * pw)].reshape(-1, 3)
    paper = np.median(crop, 0)  # o papel é a maior parte da área
    to_paper = np.linalg.norm(crop - paper, axis=1)
    to_ref = np.linalg.norm(crop - ref, axis=1)
    ink = (to_ref < to_paper) & (to_paper > 0.5 * np.linalg.norm(ref - paper))
    # Em outra hora do dia (golden-, night-, dawn-), os mesmos pixels da captura de dia: a
    # câmera e o papel estão parados no mesmo lugar (movimento reduzido).
    when, _, day = name.partition("-") if name.split("-")[0] in ("golden", "night", "dawn") else ("day", "", name)
    if when == "day":
        day_ink[name] = ink
    else:
        ink = day_ink[day]
    got = np.median(crop[ink], 0)
    out[name] = {
        "reference": [round(float(v)) for v in ref],
        "ink": [round(float(v)) for v in got],
        "inkPixels": int(ink.sum()),
        "meanAbsDiff": round(float(np.abs(got - ref).mean()), 1),
        # Acima de 1, a tinta estaria mais clara que no arquivo (acesa).
        "lumaOverReference": round(float((got @ LUMA) / max(ref @ LUMA, 1)), 2),
        "paper": [round(float(v)) for v in paper],
    }
    print(name, json.dumps(out[name]))
json.dump(out, open(sys.argv[1].replace("results.json", "color.json"), "w"), indent=1)
