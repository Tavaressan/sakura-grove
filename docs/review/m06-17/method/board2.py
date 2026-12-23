# Pranchas das capturas do controle construído (#176), com rótulo sobre cada captura.
import sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
font = ImageFont.truetype("/usr/share/fonts/noto/NotoSans-Regular.ttf", 22)
def board(items, scale, name, cols):
    ims = [(Image.open(f"{src}/{n}.png").convert("RGB"), l) for n, l in items]
    ims = [(i.resize((int(i.width * scale), int(i.height * scale))), l) for i, l in ims]
    w, h = ims[0][0].size
    rows = -(-len(ims) // cols)
    pad, lab = 12, 36
    s = Image.new("RGB", (cols * (w + pad) + pad, rows * (h + lab + pad) + pad), "white")
    d = ImageDraw.Draw(s)
    for k, (im, l) in enumerate(ims):
        x = pad + (k % cols) * (w + pad)
        y = pad + (k // cols) * (h + lab + pad)
        d.text((x, y + 4), l, fill="black", font=font)
        s.paste(im, (x, y + lab))
    s.save(f"{out}/{name}", quality=82)
for vp, sc in [("phone", 0.5), ("small", 0.6)]:
    board([(f"{vp}-off-arrival", "off, first visit"), (f"{vp}-open-arrival", "panel open, sound on"), (f"{vp}-on-night", "on, panel closed, night")], sc, f"control-{vp}.jpg", 3)
board([("desktop-off-arrival", "off, first visit"), ("desktop-open-arrival", "panel open, sound on"), ("desktop-on-night", "on, panel closed, night"), ("desktop-keyboard-panel", "keyboard: Space turned it on, an arrow set Ambience to 70")], 0.5, "control-desktop.jpg", 2)
