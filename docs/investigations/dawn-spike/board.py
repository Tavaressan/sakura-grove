"""Spike #156: puts captures side by side, each with a caption, as one JPEG.

    python3 board.py <out.jpg> <columns> <cell width> <image>=<caption> ...
"""

import sys

from PIL import Image, ImageDraw, ImageFont

out, columns, width = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
cells = [a.split("=", 1) for a in sys.argv[4:]]
images = [Image.open(path).convert("RGB") for path, _ in cells]
height = round(width * images[0].height / images[0].width)
bar = 30
rows = -(-len(cells) // columns)
board = Image.new("RGB", (columns * width, rows * (height + bar)), "white")
draw = ImageDraw.Draw(board)
try:
    font = ImageFont.truetype("DejaVuSans.ttf", 18)
except OSError:
    font = ImageFont.load_default()
for i, (image, (_, caption)) in enumerate(zip(images, cells)):
    x, y = (i % columns) * width, (i // columns) * (height + bar)
    board.paste(image.resize((width, height), Image.LANCZOS), (x, y + bar))
    draw.text((x + 8, y + 5), caption, fill="black", font=font)
board.save(out, quality=84)
