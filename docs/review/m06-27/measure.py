# Issue #206: mede o personagem nas capturas de capture.mjs, com as passadas de máscara e de normais.
#   python3 measure.py <pasta das capturas> <measure.json> [<pasta para os mapas de bordas>]
# Só numpy e Pillow. Luminância relativa Y e razão de contraste da WCAG 2.2; L* da CIE 1976 a partir de Y.
import json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

CAP, OUT = sys.argv[1:3]
MAPS = sys.argv[3] if len(sys.argv) > 3 else None
CODES = dict(blazer=1, sleeve=2, trim=3, pocket=4, button=5, shirt=6, cuff=7, tie=8, trousers=9, shoes=10,
             face=11, neck=12, ear=13, eye=14, lips=15, hand=16, hair=17, straw=18, band=19)
JACKET = ("blazer", "sleeve", "trim", "pocket")
SUN = np.array([1.5, 8, 9]) / np.linalg.norm([1.5, 8, 9])  # Daylight.tsx, TODAY: a mesma nas três paradas
FORWARD = np.array([np.sin(2.4), 0, np.cos(2.4)])  # CHARACTER_FACING_Y, layout.ts
DPR = dict(desktop=1, phone=2, small=2)
MIN_AREA = 100  # px² de CSS: abaixo disso a região não é medida
LOST = 5  # |ΔL*| abaixo do qual um trecho de contorno conta como perdido (escolha desta medição)
BAND = 4  # px de CSS de cada lado de uma borda


SEAMS = {"lapel and collar | jacket": (("trim",), ("blazer",)), "sleeve | jacket": (("sleeve",), ("blazer",)),
         "pocket | jacket": (("pocket",), ("blazer",)), "shirt | lapel and collar": (("shirt",), ("trim",)),
         "tie | shirt": (("tie",), ("shirt",)), "jacket | trousers": (JACKET, ("trousers",))}


def load(name, crop=None):
    im = Image.open(f"{CAP}/{name}.png").convert("RGB")
    return np.asarray(im.crop(crop) if crop else im, float) / 255


def linear(rgb):
    return np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)


def lum(lin):
    return lin @ np.array([0.2126, 0.7152, 0.0722])


def lstar(Y):
    return np.where(Y > 216 / 24389, 116 * np.cbrt(Y) - 16, Y * 24389 / 27)


def lab(lin):
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    t = lin @ M.T / np.array([0.9505, 1, 1.089])
    f = np.where(t > 216 / 24389, np.cbrt(t), (t * 24389 / 27 + 16) / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def ratio(a, b):
    return (max(a, b) + 0.05) / (min(a, b) + 0.05)


def box(a, r):
    """Soma numa janela quadrada de raio r."""
    pad = [(r + 1, r)] * 2 + [(0, 0)] * (a.ndim - 2)
    c = np.pad(a.astype(float), pad).cumsum(0).cumsum(1)
    k = 2 * r + 1
    return c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]


def erode(m, k):
    return box(m, k) > (2 * k + 1) ** 2 - 0.5


def dilate(m, k):
    return box(m, k) > 0.5


def side_mean(lin, m, r):
    n = box(m, r)
    with np.errstate(invalid="ignore", divide="ignore"):
        return box(lin * m[..., None], r) / n[..., None], n


def edge(lin, a, b, where, dpr):
    """Contraste nos dois lados de uma borda: médias de a e de b em BAND px, em cada pixel de `where`."""
    r = BAND * dpr
    A, na = side_mean(lin, a, r)
    B, nb = side_mean(lin, b, r)
    ok = where & (na >= 3 * dpr) & (nb >= 3 * dpr)
    n = int(ok.sum())
    if n < 20 * dpr:
        return dict(px=n, few=True)
    A, B = A[ok], B[ok]
    Ya, Yb = lum(A), lum(B)
    d = lstar(Ya) - lstar(Yb)
    dE = np.linalg.norm(lab(A) - lab(B), axis=-1)
    cr = (np.maximum(Ya, Yb) + 0.05) / (np.minimum(Ya, Yb) + 0.05)
    return dict(px=n, cr=round(float(np.median(cr)), 2), cr_p10=round(float(np.percentile(cr, 10)), 2),
                dL=round(float(np.median(d)), 1), absdL=round(float(np.median(abs(d))), 1),
                lost=round(float((abs(d) < LOST).mean()), 3), dE=round(float(np.median(dE)), 1),
                lost_dE10=round(float(((abs(d) < LOST) & (dE < 10)).mean()), 3))


class Mask:
    def __init__(self, stop, vp):
        self.dpr, self.standing = DPR[vp], stop != "night"
        # Só o quadro em volta dele: o resto da tela não entra em nenhuma medida.
        im = Image.open(f"{CAP}/{stop}-{vp}-mask-regions.png").convert("RGB")
        x0, y0, x1, y1 = im.getbbox()
        self.crop = (max(0, x0 - 40), max(0, y0 - 40), min(im.width, x1 + 40), min(im.height, y1 + 40))
        raw = np.round(load(f"{stop}-{vp}-mask-regions", self.crop) * 255).astype(int)
        n = load(f"{stop}-{vp}-mask-normals", self.crop) * 2 - 1
        self.normal = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)
        self.him = raw.sum(-1) > 0
        code = np.where(raw[..., 0] % 10 == 0, raw[..., 0] // 10, 0)
        hairy = np.isin(code, (CODES["face"], CODES["neck"])) & (raw[..., 2] > 25)
        code[hairy] = np.where(raw[..., 2] > 200, CODES["hair"], 0)[hairy]
        self.code, self.ao, self.rest = code, raw[..., 1] / 255, raw[..., 2] / 255 * 1.9
        # Miolo de cada região: sem a borda, que o antialiasing mistura.
        self.core = {k: erode(code == c, self.dpr) for k, c in CODES.items()}
        self.bg = ~dilate(self.him, self.dpr)
        rim = self.him & dilate(~self.him, 1)
        self.outline = rim

    def of(self, *names):
        return np.any([self.core[n] for n in names], 0)

    def raw(self, *names):
        return np.isin(self.code, [CODES[n] for n in names])

    def between(self, a, b):
        return dilate(self.raw(*a), self.dpr) & dilate(self.raw(*b), self.dpr)

    def scale(self):
        """px por metro ao longo do corpo: ajuste plano da altura de repouso sobre o paletó."""
        y, x = np.nonzero(self.of("blazer", "sleeve"))
        A = np.stack([x, y, np.ones(len(x))], 1)
        g = np.linalg.lstsq(A, self.rest[y, x], rcond=None)[0]
        return 1 / float(np.hypot(*g[:2]))


def folds(img, mask, parts):
    """O relevo do pano longe das bordas: onde a normal sai >= 3 graus da média em 25 mm, e quanto a luz mostra.

    Só entra o pixel cuja janela inteira está na mesma peça: sem isso, a curva do braço no contorno conta como dobra.
    """
    dpr = mask.dpr
    r = max(2 * dpr, round(0.025 * mask.scale()))
    full = (2 * r + 1) ** 2
    L = lstar(lum(linear(img)))
    fine = box(L, dpr) / (2 * dpr + 1) ** 2
    turns, shows = [], []
    for name in parts:
        inside = erode(mask.core[name], r)
        if not inside.any():
            continue
        mean = box(mask.normal * mask.core[name][..., None], r)
        mean /= np.maximum(np.linalg.norm(mean, axis=-1, keepdims=True), 1e-6)
        turns.append(np.degrees(np.arccos(np.clip((mean * mask.normal).sum(-1), -1, 1)))[inside])
        shows.append(abs(fine - box(L, r) / full)[inside])
    turn = np.concatenate(turns) if turns else np.zeros(0)
    if len(turn) < MIN_AREA * dpr**2:
        return dict(px=len(turn), few=True)
    fold, d = turn >= 3, np.concatenate(shows)
    out = dict(px=len(turn), window_px=r, turn_median=round(float(np.median(turn)), 2),
               turn_p99=round(float(np.percentile(turn, 99)), 1), over3=round(float(fold.mean()), 4),
               over8=round(float((turn >= 8).mean()), 4))
    if fold.sum() >= MIN_AREA * dpr**2:
        out |= dict(dL=round(float(np.median(d[fold])), 2), under1=round(float((d[fold] < 1).mean()), 3))
    return out


def ao_spread(mask):
    """O AO assado nos pixels à vista: a parte da região que ele escurece, e a largura da passagem de 0,9 a 0,6 (mm)."""
    gy, gx = np.gradient(mask.ao)
    slope = np.hypot(gx, gy) * mask.scale() / 1000
    out = {}
    for k in ("face", "neck", "ear", "shirt", "trim", "blazer", "sleeve"):
        m = mask.core[k]
        if m.sum() < MIN_AREA * mask.dpr**2:
            continue
        mid = m & (mask.ao > 0.6) & (mask.ao < 0.9)
        out[k] = dict(under09=round(float((mask.ao[m] < 0.9).mean()), 3), under07=round(float((mask.ao[m] < 0.7).mean()), 3))
        if mid.sum() >= MIN_AREA * mask.dpr**2:
            out[k]["width_mm"] = round(0.3 / float(np.median(slope[mid])), 1)
    return out


def paint(img, lin, mask, save):
    """O contorno e as costuras sobre a captura esmaecida: vermelho onde |ΔL*| < LOST, azul onde passa disso."""
    r, rgb = BAND * mask.dpr, img * 255 * 0.45 + 120
    def draw(a, b, where):
        A, na = side_mean(lin, a, r)
        B, nb = side_mean(lin, b, r)
        ok = where & (na >= 3 * mask.dpr) & (nb >= 3 * mask.dpr)
        d = np.zeros(ok.shape)
        d[ok] = abs(lstar(lum(A[ok])) - lstar(lum(B[ok])))
        for m, color in ((ok & (d >= LOST), (20, 90, 200)), (ok & (d < LOST), (225, 20, 20))):
            rgb[dilate(m, max(1, mask.dpr - 1))] = color
    draw(erode(mask.him, mask.dpr), mask.bg, mask.outline)
    for a, b in SEAMS.values():
        draw(mask.of(*a), mask.of(*b), mask.between(a, b))
    Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).save(save)


def measure(name, mask, save=None):
    img = load(name, mask.crop)
    lin = linear(img)
    Y = lum(lin)
    r = dict(file=name)
    r["regions"] = {}
    groups = {k: (k,) for k in CODES} | dict(jacket=JACKET, hat=("straw", "band"))
    for k, names in groups.items():
        m = mask.of(*names)
        n = int(m.sum())
        if n < MIN_AREA * mask.dpr**2:
            r["regions"][k] = dict(px=n, all_px=int(mask.raw(*names).sum()), few=True)
            continue
        p10, p50, p90 = np.percentile(Y[m], (10, 50, 90))
        rgb = np.median(img[m], 0) * 255
        r["regions"][k] = dict(px=n, all_px=int(mask.raw(*names).sum()), Y=round(float(p50), 4), L=round(float(lstar(p50)), 1),
                               L10=round(float(lstar(p10)), 1), L90=round(float(lstar(p90)), 1),
                               rgb="#%02x%02x%02x" % tuple(int(round(v)) for v in rgb),
                               ao=round(float(np.median(mask.ao[m])), 2))
    ys = lambda k: r["regions"][k].get("Y")
    r["pairs"] = {f"{a}/{b}": round(ratio(ys(a), ys(b)), 2) if ys(a) is not None and ys(b) is not None else None
                  for a, b in (("shirt", "jacket"), ("shirt", "tie"), ("jacket", "tie"), ("trousers", "jacket"), ("straw", "band"))}
    # O contorno contra o fundo ao lado.
    top = mask.rest >= 1.34
    parts = dict(hat=mask.raw("straw", "band"), hair=mask.raw("hair"), face=mask.raw("face", "neck", "ear"),
                 shoulders=mask.raw(*JACKET) & top, jacket=mask.raw(*JACKET), trousers=mask.raw("trousers"),
                 shoes=mask.raw("shoes"), all=mask.him)
    r["outline"] = {}
    for k, m in parts.items():
        inner = erode(m | (mask.him & ~mask.raw(*CODES)), mask.dpr) & m
        r["outline"][k] = edge(lin, inner, mask.bg, mask.outline & dilate(m, mask.dpr), mask.dpr)
    # As costuras e bordas dentro do traje: a mesma medida entre duas regiões vizinhas.
    r["seams"] = {}
    for k, (a, b) in SEAMS.items():
        r["seams"][k] = edge(lin, mask.of(*a), mask.of(*b), mask.between(a, b), mask.dpr)
    # O rosto: o lado para o sol e o lado contra ele, pela normal.
    skin = mask.of("face")
    ndl = mask.normal @ SUN
    lit, dark = skin & (ndl > 0.3), skin & (ndl < 0.1)
    f = dict(px=int(skin.sum()), lit_px=int(lit.sum()), shadow_px=int(dark.sum()))
    if min(lit.sum(), dark.sum()) >= MIN_AREA * mask.dpr**2:
        a, b = float(np.median(Y[lit])), float(np.median(Y[dark]))
        f |= dict(lit_L=round(float(lstar(a)), 1), shadow_L=round(float(lstar(b)), 1), cr=round(ratio(a, b), 2))
    if skin.sum() >= MIN_AREA * mask.dpr**2:
        f |= dict(ndl_median=round(float(np.median(ndl[skin])), 2), no_sun=round(float((ndl[skin] <= 0).mean()), 3))
        # A frente do rosto: a normal a menos de 60 graus da direção para onde ele olha (só de pé, na trilha).
        front = skin & (mask.normal @ FORWARD > 0.5)
        if mask.standing and front.sum() >= MIN_AREA * mask.dpr**2:
            f |= dict(front_px=int(front.sum()), front_no_sun=round(float((ndl[front] <= 0).mean()), 3),
                      front_ndl=round(float(np.median(ndl[front])), 2), front_L=round(float(lstar(np.median(Y[front]))), 1),
                      side_L=round(float(lstar(np.median(Y[skin & ~front]))), 1))
        # Ajuste linear Y = ambiente + sol * max(N.L, 0). O tone mapping não é linear: só serve de estimativa.
        sun = np.clip(ndl[skin], 0, 1)
        slope, base = np.polyfit(sun, Y[skin], 1)
        f["sun_fit"] = dict(ambient_Y=round(float(base), 4), sun_Y=round(float(slope), 4),
                            ndl_p99=round(float(np.percentile(sun, 99)), 2),
                            L_at_0=round(float(lstar(base)), 1), L_at_half=round(float(lstar(base + slope / 2)), 1))
        f["corr_ndl"] = round(float(np.corrcoef(np.clip(ndl[skin], 0, 1), Y[skin])[0, 1]), 2)
    r["face"] = f
    r["folds"] = {"jacket": folds(img, mask, ("blazer", "sleeve")), "trousers": folds(img, mask, ("trousers",))}
    if save:
        paint(img, lin, mask, save)
    return r


def frame(job):
    stop, vp = job
    mask, base, out = Mask(stop, vp), f"{stop}-{vp}", {}
    # A máscara vale para a captura se o fundo em volta dele é o mesmo nas duas páginas.
    a, b = load(base, mask.crop), load(f"{base}-mask", mask.crop)
    moved = abs(a - b).max(-1)[mask.bg] > 2 / 255
    out[base] = measure(base, mask, f"{MAPS}/{base}-edges.png" if MAPS else None)
    out[base]["background_moved"] = round(float(moved.mean()), 5)
    out[base]["ao"] = ao_spread(mask)
    out[base]["px_per_m"] = round(mask.scale())
    ui = measure(f"{base}-ui", mask)
    out[f"{base}-ui"] = dict(outline=ui["outline"], regions={k: ui["regions"][k] for k in ("jacket", "trousers", "shoes")})
    for v in ("noao", "rough60", "gloss", "rim0", "rim0.25", "rim0.5", "rim1"):
        if os.path.exists(f"{CAP}/{base}-{v}.png"):
            out[f"{base}-{v}"] = measure(f"{base}-{v}", mask)
    return out


if __name__ == "__main__":
    with Pool(4) as pool:
        frames = pool.map(frame, [(s, v) for s in ("opening", "profile", "night") for v in DPR], 1)
    # Uma linha por grupo de medidas, para o diff ficar legível.
    rows = [json.dumps(k) + ": {\n" + ",\n".join(f"  {json.dumps(a)}: {json.dumps(b)}" for a, b in v.items()) + "\n}"
            for f in frames for k, v in f.items()]
    with open(OUT, "w") as file:
        file.write("{\n" + ",\n".join(rows) + "\n}\n")
