"""WCAG 2 contrast of each text color against the pixels behind its glyphs' box."""
import json, re, sys
from PIL import Image

def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = c[:3]
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)

def ratio(a, b):
    hi, lo = max(a, b), min(a, b)
    return (hi + 0.05) / (lo + 0.05)

out = sys.argv[1]
rows = json.load(open(f"{out}/boxes.json"))
lines = ["size\tview\telement\ttext\tmin\tp5\tmedian"]
worst = 99
for r in rows:
    color = tuple(int(float(v)) for v in re.findall(r"[\d.]+", r["color"])[:3])
    lt = lum(color)
    im = Image.open(r["file"]).convert("RGB")
    vals = sorted(ratio(lt, lum(px)) for px in im.get_flattened_data())
    n = len(vals)
    mn, p5, med = vals[0], vals[n // 20], vals[n // 2]
    worst = min(worst, p5)
    lines.append(f'{r["size"]}\t{r["view"]}\t{r["sel"]}\t{r["text"]}\t{mn:.2f}\t{p5:.2f}\t{med:.2f}')
open(f"{out}/contrast.tsv", "w").write("\n".join(lines) + "\n")
print("\n".join(lines))
print("worst p5", round(worst, 2))
