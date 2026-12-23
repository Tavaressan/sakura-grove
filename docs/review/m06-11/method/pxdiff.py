import sys
from PIL import Image, ImageChops
a, b = (Image.open(p).convert("RGB") for p in sys.argv[1:3])
d = ImageChops.difference(a, b)
px = d.load(); w, h = d.size
n = 0; mx = 0; box = None
for y in range(h):
    for x in range(w):
        m = max(px[x, y])
        if m:
            n += 1; mx = max(mx, m)
print(f"{n} px differ, max channel diff {mx}, bbox {d.getbbox()}")
