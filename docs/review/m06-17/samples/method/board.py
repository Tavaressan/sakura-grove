# Pranchas das amostras de #176: uma por tela e por assunto, com rótulo sobre cada captura.
import sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
try:
    font = ImageFont.truetype("/usr/share/fonts/TTF/DejaVuSans.ttf", 22)
except OSError:
    font = ImageFont.load_default()
SCALE = {"desktop": 0.5, "phone": 0.5, "small": 0.6}
BOARDS = {
    "control": [("closed-header-arrival", "A header, off, arrival"), ("closed-header-constellations", "A header, off, night"),
                ("closed-float-arrival", "C corner, off, arrival"), ("closed-float-constellations", "C corner, off, night"),
                ("open-header-arrival", "A header, open"), ("open-menu-arrival", "B in the menu, open"), ("open-float-arrival", "C corner, open")],
    "player": [("player-bottom-right-companion", "1 bottom right, companion"), ("player-bottom-right-constellations", "1 bottom right, night"),
               ("player-top-right-companion", "2 top right, companion"), ("player-top-right-constellations", "2 top right, night"),
               ("player-bottom-left-companion", "3 bottom left / sheet, companion"), ("player-bottom-left-constellations", "3 bottom left / sheet, night")],
}
for vp, s in SCALE.items():
    for board, items in BOARDS.items():
        ims = []
        for key, label in items:
            im = Image.open(f"{src}/{vp}-{key}.png").convert("RGB")
            ims.append((im.resize((int(im.width * s), int(im.height * s))), label))
        cols = 2 if vp == "desktop" else len(ims)
        w, h = ims[0][0].size
        rows = -(-len(ims) // cols)
        pad, lab = 12, 34
        sheet = Image.new("RGB", (cols * (w + pad) + pad, rows * (h + lab + pad) + pad), "white")
        d = ImageDraw.Draw(sheet)
        for i, (im, label) in enumerate(ims):
            x = pad + (i % cols) * (w + pad)
            y = pad + (i // cols) * (h + lab + pad)
            d.text((x, y + 4), label, fill="black", font=font)
            sheet.paste(im, (x, y + lab))
        sheet.save(f"{out}/{board}-{vp}.jpg", quality=82)
