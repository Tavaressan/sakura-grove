# Monta as tiras: uma linha por vista, colunas = main e 4 frames do vento.
#   python3 compose.py <dir dos frames> desktop|phone <saída.jpg> <largura do quadro>
import sys
from PIL import Image, ImageDraw
src, vp, out, width = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
views = ["arrival", "profile", "wishes", "companion", "katawaredoki"]
cols = ["main"] + [f"wind {k}" for k in range(4)]
tiles = []
for v in views:
    row = []
    for label in cols:
        name = f"{src}/{vp}-{v}-" + ("main-0.jpg" if label == "main" else f"wind-{label.split()[1]}.jpg")
        im = Image.open(name)
        h = round(im.height * width / im.width)
        row.append((label, im.resize((width, h), Image.LANCZOS)))
    tiles.append((v, row))
th = tiles[0][1][0][1].height
pad, top = 4, 18
sheet = Image.new("RGB", (len(cols) * (width + pad) + 90, len(views) * (th + pad) + top), "white")
d = ImageDraw.Draw(sheet)
for c, label in enumerate(cols):
    d.text((90 + c * (width + pad) + 4, 3), label, fill="black")
for r, (v, row) in enumerate(tiles):
    y = top + r * (th + pad)
    d.text((4, y + th // 2), v, fill="black")
    for c, (_, im) in enumerate(row):
        sheet.paste(im, (90 + c * (width + pad), y))
sheet.save(out, quality=86)
print(out, sheet.size)
