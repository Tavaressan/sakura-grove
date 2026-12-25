"""Build the M02 character, rigged, and export it as GLB. (Blender >= 4.2)

Run from the repository root:

  blender --background --factory-startup --python-exit-code 1 \
    --python assets/blender/character/build_character.py -- \
    --glb assets/source-models/character/vitor-character.glb [--renders <dir>]

Every shape is generated here, the armature in rig.py and the clips in animation.py,
so the three scripts are the source of the asset: there is no .blend to keep in sync.
The reference photographs are never read. They were inspected by eye and the numbers below are the result; logical reference IDs
(docs/references/reference-matrix.md) name the evidence each part follows.

Meters, Z up, origin between the feet, facing -Y (becomes +Z in glTF). The
subject's left is +X. Albedo times ambient occlusion is stored in vertex colors,
so the GLB carries no textures.
"""

import argparse
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import animation  # noqa: E402
import rig  # noqa: E402

# --- palette (sRGB). Section 5 of the matrix: plan wording, not a photo pick. ---
SKIN = "#ba8d70"
LIP_UPPER = "#b5745f"
LIP_LOWER = "#c4846d"
MOUTH = "#7f4a3d"
HAIR = "#1d1714"
HAIR_LIGHT = "#362a24"
BLAZER = "#62564f"  # owner decision on C-01: neutral dark brown, greyed toward his own jacket
BLAZER_TRIM = "#645851"
SHIRT = "#f3f0e8"
TIE = "#2a2e31"
TROUSERS = "#76797f"  # a little cool: the afternoon light warms it
LEATHER = "#261d18"
WELT = "#5a4636"  # vira da sola: separa o sapato do chão, também à noite
STRAW = "#e0d3b4"
BAND = "#211d1b"
SWEATBAND = "#6b4a34"
BUTTON = "#b07550"
EYE_WHITE = "#e9e2d6"
IRIS = "#8c6140"  # castanho-claro, pedido do dono
PUPIL = "#120c0a"


def lin(hex_color):
    c = np.array([int(hex_color[i : i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


# --- math helpers -----------------------------------------------------------


def pchip(xs, ys, q):
    """Monotone cubic interpolation (no overshoot). `ys` may have several columns."""
    xs = np.asarray(xs, float)
    ys = np.asarray(ys, float)
    flat = ys.ndim == 1
    if flat:
        ys = ys[:, None]
    q = np.clip(np.asarray(q, float), xs[0], xs[-1])
    h = np.diff(xs)
    d = np.diff(ys, axis=0) / h[:, None]
    m = np.zeros_like(ys)
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(xs) - 1):
        same = d[i - 1] * d[i] > 0
        w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
        with np.errstate(divide="ignore", invalid="ignore"):
            v = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
        m[i] = np.where(same, v, 0)
    i = np.clip(np.searchsorted(xs, q, side="right") - 1, 0, len(xs) - 2)
    t = ((q - xs[i]) / h[i])[..., None]
    hh = h[i][..., None]
    out = (
        ys[i] * (1 + 2 * t) * (1 - t) ** 2
        + m[i] * hh * t * (1 - t) ** 2
        + ys[i + 1] * t * t * (3 - 2 * t)
        + m[i + 1] * hh * t * t * (t - 1)
    )
    return out[..., 0] if flat else out


def resample(keys, n):
    keys = np.asarray(keys, float)
    return pchip(np.arange(len(keys)), keys, np.linspace(0, len(keys) - 1, n))


def smooth(e0, e1, x):
    t = np.clip((np.asarray(x, float) - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def gauss(x, s):
    return np.exp(-((x / s) ** 2))


def unit(v):
    return v / np.linalg.norm(v)


def spow(v, p):
    return np.sign(v) * np.abs(v) ** p


# --- mesh helpers -----------------------------------------------------------

PARTS = {}  # object name -> list of (verts, faces, colors, material, weights, how much occlusion it takes)
BIND = rig.torso  # weight function given to the parts being built


def bind(weights):
    global BIND
    BIND = weights


def add(obj, verts, faces, color, mat, shade=1.0):
    verts = np.asarray(verts, float).reshape(-1, 3)
    col = np.asarray(color, float)
    if col.ndim == 1:
        col = np.repeat(col[None], len(verts), axis=0)
    if col.shape[1] == 3:  # o alfa não é transparência: diz ao site onde pintar (scene/face.ts)
        col = np.hstack([col, np.zeros((len(col), 1))])
    PARTS.setdefault(obj, []).append((verts, faces, col, mat, BIND(verts), shade))


def grid_faces(m, n, wrap):
    faces = []
    for i in range(m - 1):
        for j in range(n if wrap else n - 1):
            k = (j + 1) % n
            faces.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    return faces


def outward(P, faces, ref):
    """Flip all faces when, on average, they look toward `ref` (point per row or one)."""
    V = P.reshape(-1, 3)
    R = np.broadcast_to(ref, P.shape).reshape(-1, 3)
    s = 0.0
    for f in faces:
        a, b, c = V[f[0]], V[f[1]], V[f[2]]
        n = np.cross(b - a, c - a)
        s += n @ (V[list(f)].mean(0) - R[list(f)].mean(0))
    return [tuple(reversed(f)) for f in faces] if s < 0 else faces


def vertex_normals(V, faces):
    N = np.zeros_like(V)
    for f in faces:
        n = np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]])
        if len(f) == 4:
            n = n + np.cross(V[f[2]] - V[f[0]], V[f[3]] - V[f[0]])
        for i in f:
            N[i] += n
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def loft(obj, P, color, mat, wrap=True, caps=(False, False), thick=0.0, ref=None, lining=None, shade=1.0):
    """Surface through a grid of points P[row, column]. Optional caps and thickness.

    `lining` is a boolean grid: where false, the inside of a thick shell is never seen
    and gets no faces.
    """
    P = np.asarray(P, float)
    m, n = P.shape[:2]
    if ref is None:
        ref = P.mean(axis=1, keepdims=True)
    raw = grid_faces(m, n, wrap)
    faces = outward(P, raw, ref)
    flipped = faces is not raw
    V = P.reshape(-1, 3)
    color = np.asarray(color, float)
    if thick:
        # Closed shell: an offset copy along the vertex normals plus a rim.
        N = vertex_normals(V, faces)
        k = len(V)
        V = np.vstack([V, V - N * thick])
        edges = {(a, b) for f in faces for a, b in zip(f, f[1:] + f[:1])}
        rim = [(b, a, a + k, b + k) for (a, b) in sorted(edges) if (b, a) not in edges]
        seen = np.ones(k, bool) if lining is None else lining.ravel()
        faces = faces + [tuple(i + k for i in reversed(f)) for f in faces if seen[list(f)].any()] + rim
        if color.ndim > 1:
            color = np.vstack([color, color])
    elif any(caps):
        extra, fan = [], []
        for end, want in ((0, caps[0]), (m - 1, caps[1])):
            if not want:
                continue
            c = len(V) + len(extra)
            extra.append(P[end].mean(0))
            if color.ndim > 1:
                color = np.vstack([color, color[end * n : end * n + 1]])
            for j in range(n):
                a, b = end * n + j, end * n + (j + 1) % n
                fan.append((b, a, c) if (end == 0) != flipped else (a, b, c))
        V = np.vstack([V, extra])
        faces = faces + fan
    add(obj, V, faces, color, mat, shade)
    return V, faces


def ring(z, a, f, b, cy, n, th):
    """Horizontal superellipse: th = 0 at the front (-Y), +X is the subject's left."""
    s, c = np.sin(th), np.cos(th)
    x = a * spow(s, 2 / n)
    y = cy - np.where(c >= 0, f, b) * spow(c, 2 / n)
    return np.stack([x, y, np.broadcast_to(z, x.shape)], -1)


def tube(obj, path, radii, color, mat, seg=12, n=12, ref_dir=(0, 1, 0), bump=None):
    """Closed tube along a smoothed path; radii rows are (r across, r along ref_dir)."""
    path = resample(path, n)
    radii = np.asarray(radii, float)
    if radii.ndim == 1:
        radii = np.stack([radii, radii], -1)
    radii = resample(radii, n)
    T = np.gradient(path, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    R = np.asarray(ref_dir, float)
    V = R - T * (T @ R)[:, None]
    V /= np.linalg.norm(V, axis=1, keepdims=True)
    U = np.cross(T, V)
    th = np.linspace(0, 2 * np.pi, seg, endpoint=False)
    swell = np.ones((n, seg)) if bump is None else bump(path, th)
    P = (
        path[:, None]
        + U[:, None] * (np.cos(th)[None] * radii[:, :1] * swell)[..., None]
        + V[:, None] * (np.sin(th)[None] * radii[:, 1:] * swell)[..., None]
    )
    loft(obj, P, color, mat, caps=(True, True))
    return P


def surface(P, ref, wrap=False):
    """BVH do lado de fora de uma grade de pontos, para `seam` se apoiar nele."""
    P = np.asarray(P, float)
    faces = outward(P, grid_faces(*P.shape[:2], wrap), np.asarray(ref, float))
    return BVHTree.FromPolygons([Vector(v) for v in P.reshape(-1, 3)], faces)


def creases(z, th, folds):
    """Dobras de pano, uma a uma: cada linha é (altura, ângulo em graus, inclinação em m/rad, meia largura em m, alcance
    em rad, altura da crista). Uma crista e o vale raso ao lado dela, que somem para as pontas."""
    out = 0
    for z0, at, slope, width, reach, high in folds:
        away = (th - math.radians(at) + np.pi) % (2 * np.pi) - np.pi
        d = z - z0 - slope * away
        out = out + high * (gauss(d, width) - 0.62 * gauss(d + 1.9 * width, 1.25 * width)) * gauss(away, reach)
    return out


# Mangas (90 graus = atrás; -90 = a frente, por dentro do cotovelo) em fração do raio; nenhuma dá a volta no braço.
SLEEVE_FOLDS = (
    (1.166, -100, 0.020, 0.0080, 0.75, 0.100), (1.140, -55, -0.016, 0.0095, 0.85, 0.120), (1.115, -115, 0.024, 0.0080, 0.70, 0.095),
    (1.092, -50, -0.026, 0.0080, 0.60, 0.055), (1.128, 60, 0.030, 0.0110, 0.60, 0.040),
    (1.318, -130, 0.040, 0.0100, 0.60, 0.055), (1.285, -60, 0.046, 0.0120, 0.70, 0.050), (1.232, 10, 0.040, 0.0130, 0.60, 0.035),
    (1.205, -140, -0.036, 0.0100, 0.55, 0.045),
    (1.000, -110, 0.022, 0.0075, 0.70, 0.045), (0.970, -40, -0.020, 0.0070, 0.60, 0.035))
# O paletó (0 grau = a frente, 180 = as costas), em metros: o pano puxa do botão fechado para os lados, e nas costas
# junta na cintura e desce da cava.
FRONT_FOLDS = (
    (1.128, 32, 0.045, 0.0080, 0.42, 0.0042), (1.092, 38, 0.012, 0.0085, 0.46, 0.0040), (1.048, 34, -0.034, 0.0085, 0.40, 0.0040),
    (1.010, 52, -0.050, 0.0100, 0.36, 0.0030), (1.185, 62, 0.075, 0.0110, 0.34, 0.0026))
BACK_FOLDS = (
    (1.118, 136, -0.030, 0.0090, 0.42, 0.0050), (1.085, 118, 0.024, 0.0090, 0.40, 0.0046), (1.052, 142, 0.038, 0.0100, 0.40, 0.0040),
    (1.290, 118, -0.095, 0.0110, 0.30, 0.0034), (1.245, 128, -0.080, 0.0110, 0.30, 0.0026))

# As pernas (0 = o vinco da frente, 180 = atrás) em fração do raio: o pano que puxa da entreperna e o que junta atrás do joelho.
LEG_FOLDS = (
    (0.800, -62, -0.050, 0.0130, 0.55, 0.034), (0.762, -48, -0.042, 0.0130, 0.60, 0.036), (0.715, -70, -0.050, 0.0140, 0.50, 0.024),
    (0.512, 168, 0.022, 0.0140, 0.80, 0.070), (0.474, 200, -0.018, 0.0140, 0.80, 0.064), (0.434, 160, 0.022, 0.0140, 0.70, 0.046),
    (0.500, 20, 0.050, 0.0150, 0.50, 0.022))


def seam(obj, points, onto, color, mat, width=0.003, dark=0.5, n=24, lift=0.0009, close=False, soft=1.05):
    """Costura: uma fita estreita sobre `onto`, com um sulco escuro no meio e as bordas na cor do tecido.
    `soft` é o tom ao lado do sulco: abaixo de 1 ele alarga, para não serrilhar visto de longe."""
    path = resample(points, n)
    hit = [onto.find_nearest(Vector(p))[:2] for p in path]
    P, N = np.array([h[0] for h in hit]), np.array([h[1] for h in hit])
    T = np.gradient(P, axis=0)
    if close:
        T[0] = T[-1] = P[1] - P[-2]
    S = np.cross(N, T)
    S /= np.maximum(np.linalg.norm(S, axis=1, keepdims=True), 1e-9)
    G, C = [], []
    for at, up, tone in ((-1, 0.2, 1), (-0.45, 1, soft), (0, 0.6, dark), (0.45, 1, soft), (1, 0.2, 1)):
        q = P + S * at * width
        near = [onto.find_nearest(Vector(v))[:2] for v in q]
        G.append([np.array(v) + np.array(m) * lift * up for v, m in near])
        C.append(np.repeat((np.asarray(color) * tone)[None], n, 0))
    G = np.array(G)
    loft(obj, G, np.array(C).reshape(-1, 3), mat, wrap=False, ref=G - N[None])


def mirrored(P):
    Q = np.array(P, float)
    Q[..., 0] *= -1
    return Q


# --- torso and blazer (OUTFIT-001, -002; build from CHAR-003) ----------------

#    z     half-w front  back   cy    exponent
TORSO = np.array(
    [
        (0.795, 0.176, 0.114, 0.126, 0.004, 2.3),
        (0.860, 0.175, 0.112, 0.128, 0.004, 2.3),
        (0.930, 0.167, 0.107, 0.122, 0.004, 2.3),
        (1.000, 0.155, 0.102, 0.107, 0.003, 2.3),
        (1.075, 0.146, 0.100, 0.096, 0.002, 2.3),
        (1.160, 0.153, 0.107, 0.099, 0.002, 2.3),
        (1.250, 0.167, 0.115, 0.109, 0.002, 2.35),
        (1.320, 0.177, 0.114, 0.115, 0.003, 2.4),
        (1.375, 0.183, 0.103, 0.114, 0.004, 2.45),
        (1.405, 0.187, 0.090, 0.107, 0.006, 2.4),
        (1.424, 0.178, 0.079, 0.098, 0.008, 2.3),
        (1.440, 0.154, 0.069, 0.088, 0.010, 2.2),
        (1.455, 0.120, 0.061, 0.078, 0.012, 2.1),
        (1.468, 0.090, 0.056, 0.070, 0.014, 2.0),
        (1.478, 0.074, 0.053, 0.064, 0.015, 2.0),
    ]
)


def torso_at(z, inset=0.0):
    r = np.array(pchip(TORSO[:, 0], TORSO[:, 1:], np.atleast_1d(z)))
    r[:, :3] -= inset
    return r


def front_y(x, z, inset=0.0):
    """Y of the blazer's front surface at (x, z)."""
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float))
    r = torso_at(z.ravel(), inset)
    u = np.clip(np.abs(x.ravel()) / r[:, 0], 0, 0.999)
    y = r[:, 3] - r[:, 1] * (1 - u ** r[:, 4]) ** (1 / r[:, 4])
    return y.reshape(x.shape)


V_BOTTOM, V_TOP = 1.165, 1.465


def v_edge(z):
    """Half-width of the blazer's chest opening."""
    return 0.072 * np.clip((z - V_BOTTOM) / (V_TOP - V_BOTTOM), 0, 1) ** 0.85


HEM_CURVE = 0.080  # raio do canto da frente


def skirt_edge(z):
    """Half-width of the cutaway below the fastened button, with rounded corners."""
    base = 0.022 * np.clip((1.03 - z) / 0.235, 0, 1) ** 1.2
    return base + HEM_CURVE * (1 - np.sqrt(1 - np.clip((0.795 + HEM_CURVE - z) / HEM_CURVE, 0, 1) ** 2))


def build_blazer():
    bind(rig.torso)
    P = []
    # Fileiras juntas na barra, onde o canto da frente faz a curva.
    curve = 0.795 + HEM_CURVE * (1 - np.sin(np.linspace(np.pi / 2, 0, 11)))
    for z in np.concatenate([curve, np.linspace(0.888, 1.478, 42)]):
        a, f, b, cy, n = torso_at(z)[0]
        w = min(v_edge(z) if z >= V_BOTTOM else skirt_edge(z), a * 0.95)
        lap = 0.012 * smooth(0.94, 1.05, z) * (1 - smooth(1.155, 1.19, z))
        t_right = math.asin((w / a) ** (n / 2))
        t_left = math.asin((abs(w - lap) / a) ** (n / 2)) * np.sign(w - lap)
        # From the left front edge (+X), around the back, to the right front edge.
        th = np.linspace(t_left, 2 * np.pi - t_right, 66)
        R = ring(z, a, f, b, cy, n, th)
        d = R - np.array([0, cy, z])
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        off = 0.33 * lap * (1 - smooth(0.0, 0.25, th - t_left))  # left over right
        off = off - 0.0035 * gauss(th - np.pi, 0.07) * smooth(0.79, 1.0, z)  # back seam
        # Soft drag folds toward the fastened button and loose cloth at the hip.
        # Os dois lados não dobram igual: o esquerdo fica 9 mm mais baixo.
        turned, lower = np.minimum(th, 2 * np.pi - th), np.where(th < np.pi, 0.009, 0)
        off += creases(z + lower, turned, FRONT_FOLDS) + creases(z + lower, turned, BACK_FOLDS)
        off += 0.003 * np.sin(th * 5 + 1.0) * (1 - smooth(0.80, 0.98, z))
        # Costas: escápulas e a cava da coluna.
        back = np.abs(th - np.pi)
        off += 0.0045 * gauss(back - 0.60, 0.32) * gauss(z - 1.315, 0.060)
        off -= 0.0050 * gauss(back, 0.30) * gauss(z - 1.17, 0.13)
        P.append(R + d * off[:, None])
    P = np.array(P)
    front = np.minimum(np.arange(66), np.arange(66)[::-1])[None]
    lining = (P[..., 2] < 0.87) | (P[..., 2] > 1.43) | (front < 6)
    loft("Blazer", P, lin(BLAZER), "jacket", wrap=False, thick=0.005, lining=lining)

    # O corte é o do paletó do dono (foto das costas): costura central até a barra, sem fenda, dois recortes que
    # nascem na cava e entram na cintura, a costura lateral que passa pelo bolso e a pence da frente.
    cloth = surface(P, P.mean(axis=1, keepdims=True))
    line = lambda pts, n, **kw: seam("Blazer", pts, cloth, lin(BLAZER), "jacket", n=n, **{"width": 0.0036, "dark": 0.58, "lift": 0.0009, "soft": 0.84, **kw})
    middle = lambda z: (0, torso_at(z)[0, 3] + torso_at(z)[0, 2], z)
    line([middle(z) for z in np.linspace(1.435, 0.798, 12)], 46)
    for side in (1, -1):
        curve = [(0.171, 1.345), (0.145, 1.275), (0.116, 1.190), (0.098, 1.100), (0.093, 1.010), (0.097, 0.905), (0.103, 0.800)]
        line([np.array(cloth.ray_cast(Vector((x * side, 0.4, z)), Vector((0, -1, 0)))[0]) for x, z in curve], 48)
        line([around(q * side, z) for q, z in ((1.42, 1.300), (1.30, 1.200), (1.22, 1.080), (1.17, 0.960), (1.15, 0.880), (1.14, 0.800))], 40, dark=0.50)
        line([around(q * side, z) for q, z in ((0.60, 1.225), (0.63, 1.100), (0.67, 0.978))], 20, width=0.0030, dark=0.60, lift=0.0009, soft=0.92)

    # Lapels: notched, rolling from the top button (the owner's jacket). A costura da gola desce em
    # diagonal de GORGE até NOTCH; dali a lapela segue até a ponta e a gola sobe até a dela.
    GORGE, NOTCH, LAPEL_TIP, COLLAR_TIP = (0.0590, 1.408), (0.0950, 1.383), (0.1310, 1.358), (0.1250, 1.414)
    t = np.linspace(0, 1, 18)
    s = np.linspace(0, 1, 7)
    for side in (1, -1):
        zi = V_BOTTOM - 0.012 + (GORGE[1] - V_BOTTOM + 0.012) * t
        zo = V_BOTTOM - 0.012 + (LAPEL_TIP[1] - V_BOTTOM + 0.012) * t
        xi = v_edge(zi) - 0.003
        xo = pchip([0, 0.12, 0.35, 0.65, 1.0], [0.003, 0.024, 0.062, 0.101, LAPEL_TIP[0]], t)
        x = xi[:, None] * (1 - s) + xo[:, None] * s
        z = zi[:, None] * (1 - s) + zo[:, None] * s
        # Rola a partir do botão: mais cheia embaixo, assentada em cima.
        y = front_y(x, z) - (0.007 + (0.009 - 0.004 * t[:, None]) * np.sin(np.pi * s * 0.75)[None])
        lapel = np.stack([x * side, y, z], -1)
        loft("Blazer", lapel, lin(BLAZER_TRIM), "jacket", wrap=False, thick=0.0052, ref=np.array([0, 0.1, 1.28]))
        # Pesponto a 6 mm da beira, como o que segura a entretela.
        inset = np.clip(1 - 0.0060 / np.maximum(xo - xi, 0.012), 0.3, 1)[2:, None]
        k = np.arange(2, 18)
        edge = lapel[k, -1] * inset + lapel[k, 0] * (1 - inset)
        seam("Blazer", edge, surface(lapel, np.array([0, 0.1, 1.28])), lin(BLAZER_TRIM), "jacket", width=0.0028, dark=0.78, n=22, lift=0.0007, soft=0.92)

    # Collar: top edge on the neck side, outer edge resting on the shoulders.
    top = resample(
        [(0, 0.081, 1.490), (0.050, 0.063, 1.489), (0.073, 0.020, 1.480),
         (0.074, -0.020, 1.462), (0.0665, -0.054, 1.434), (GORGE[0] - 0.002, -0.080, GORGE[1] - 0.003)], 20)
    out = resample(
        [(0, 0.103, 1.452), (0.070, 0.084, 1.452), (0.112, 0.024, 1.463),
         (0.126, -0.026, 1.452), (0.1285, -0.056, 1.436), (COLLAR_TIP[0], -0.080, COLLAR_TIP[1])], 20)
    half = top[:, None] * (1 - s)[None, :, None] + out[:, None] * s[None, :, None]
    along = np.arange(20)
    half[..., 2] += 0.010 * np.sin(np.pi * s)[None] * (1 - smooth(10, 17, along))[:, None]
    # O meio da ponta desce até o entalhe, um pouco por cima da lapela para não abrir fresta.
    corner = np.interp(s, [0, 0.5, 1], [0, 1, 0])[None] * smooth(14, 19, along)[:, None]
    half[..., 0] += (NOTCH[0] - (GORGE[0] + COLLAR_TIP[0]) / 2) * corner
    half[..., 2] += (NOTCH[1] - 0.003 - (GORGE[1] + COLLAR_TIP[1]) / 2) * corner
    rest = front_y(half[..., 0], half[..., 2]) - 0.0135 - 0.004 * np.sin(np.pi * s)[None]
    settle = smooth(9, 14, along)[:, None]
    half[..., 1] = half[..., 1] * (1 - settle) + np.minimum(half[..., 1], rest) * settle
    half[-4:, :, 1] = rest[-4:]
    P = np.vstack([mirrored(half)[:0:-1], half])
    loft("Blazer", P, lin(BLAZER_TRIM), "jacket", wrap=False, thick=0.0062, ref=np.array([0, 0.0, 1.40]))
    seam("Blazer", P[:, -1] + (P[:, 0] - P[:, -1]) * 0.13, surface(P, np.array([0, 0.0, 1.40])), lin(BLAZER_TRIM), "jacket",
         width=0.0028, dark=0.78, n=46, lift=0.0007, soft=0.92)

    # Flap pockets, chest welt, three buttons with the middle one fastened (C-03).
    for side in (1, -1):
        pocket(side, cloth)
    welt = np.array([(0.074, 1.268), (0.140, 1.284), (0.141, 1.262), (0.075, 1.246)])
    patch(welt, 0.005)
    seam("Blazer", [(x, front_y(x, z), z) for x, z in (welt[0] + (0, 0.002), welt[1] + (0, 0.002))], cloth, lin(BLAZER), "jacket",
         width=0.0032, dark=0.25, n=8)
    for z in (1.145, 1.050, 0.955):
        x = 0.002 + (skirt_edge(z) + 0.007 if z < 1.03 else 0)
        y = float(front_y(x, z)) - 0.004
        seam("Blazer", [(x - 0.004, y, z), (x + 0.020, y, z)], cloth, lin(BLAZER), "jacket", width=0.0020, dark=0.3, n=6)
        # Botão com aro, miolo rebaixado e quatro furos.
        disc = lambda cx, cz, r, d, n: np.stack([cx + r * np.cos(a := np.linspace(0, 2 * np.pi, n, endpoint=False)), np.full(n, y - d), cz + r * np.sin(a)], -1)
        rings = [disc(x, z, r, d, 16) for r, d in ((0.0108, 0), (0.0108, 0.0032), (0.0098, 0.0044), (0.0082, 0.0042), (0.0074, 0.0032))]
        loft("Blazer", rings, lin(BUTTON), "leather", caps=(False, True), ref=np.array([x, y + 0.02, z]))
        for h, v in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
            at = (x + 0.0024 * h, z + 0.0024 * v)
            loft("Blazer", [disc(*at, 0.0012, 0.0030, 6), disc(*at, 0.0011, 0.0035, 6)], lin(BUTTON) * 0.12, "leather", caps=(False, True), ref=np.array([x, y + 0.02, z]))


def patch(q, off):
    """Four-corner patch drawn in front view, wrapped onto the blazer front."""
    u = np.linspace(0, 1, 10)[None, :, None]
    v = np.linspace(0, 1, 4)[:, None, None]
    xz = (q[0] * (1 - u) + q[1] * u) * (1 - v) + (q[3] * (1 - u) + q[2] * u) * v
    P = np.stack([xz[..., 0], front_y(xz[..., 0], xz[..., 1]) - off, xz[..., 1]], -1)
    loft("Blazer", P, lin(BLAZER_TRIM), "jacket", wrap=False, thick=off * 0.9, ref=np.array([0, 0.1, 1.1]))


def around(th, z):
    """Point of the torso at angle `th` from the front, positive to the subject's left."""
    return ring(z, *torso_at(z)[0], np.array([th]))[0]


def pocket(side, cloth):
    """Bolso com dois vivos e aba larga: canto de trás reto, o da frente arredondado."""
    front, rear, height = 0.46, 1.36, 0.054
    top = lambda u: 0.957 + 0.010 * u

    def on(u, z, off):
        at, normal, *_ = cloth.find_nearest(Vector(around((front + (rear - front) * u) * side, z)))
        return np.array(at) + np.array(normal) * off

    P = []
    for v in np.linspace(0, 1, 6):
        row = []
        for u in np.concatenate([[0, 0.015, 0.045, 0.09], np.linspace(0.16, 1, 11)]):
            corner = 0.020 * (1 - math.sqrt(1 - (1 - min(u / 0.16, 1)) ** 2))
            row.append(on(u, top(u) - (height - corner) * v, 0.0034 + 0.0022 * v))
        P.append(row)
    loft("Blazer", P, lin(BLAZER_TRIM), "jacket", wrap=False, thick=0.0030, ref=np.array([0, 0.0, 0.93]))
    for up, tone in ((0.0015, 0.22), (0.0105, 0.38)):
        seam("Blazer", [on(u, top(u) + up, 0) for u in np.linspace(-0.01, 1.01, 9)], cloth, lin(BLAZER_TRIM), "jacket",
             width=0.0024, dark=tone, n=24, lift=0.0007, soft=0.92)
    for u in (-0.01, 1.01):
        seam("Blazer", [on(u, top(u) + up, 0) for up in (0.0015, 0.0105)], cloth, lin(BLAZER_TRIM), "jacket", width=0.0018, dark=0.38, n=4, lift=0.0007, soft=0.92)


def build_sleeves():
    path = np.array([
        (0.135, 0.008, 1.384), (0.158, 0.008, 1.381), (0.178, 0.006, 1.356), (0.191, 0.006, 1.260),
        (0.207, 0.010, 1.150), (0.218, -0.006, 1.020), (0.226, -0.032, 0.905)])
    radii = np.array([(0.046, 0.056), (0.053, 0.066), (0.054, 0.068), (0.051, 0.061),
                      (0.046, 0.053), (0.042, 0.047), (0.039, 0.042)])
    torso = surface(np.array([ring(z, *row, np.linspace(0, 2 * np.pi, 72)) for z, row in zip(TORSO[:, 0], TORSO[:, 1:])]),
                    np.array([0, 0.005, 1.15]))

    def folds(path, th):
        """Dobras da manga (th = -90 graus é a frente, por dentro do cotovelo): fundas no lado que fecha,
        esticadas no que abre, um arrasto em diagonal no braço e o tecido que junta no punho."""
        z, inner = path[:, 2:3], (0.5 - 0.5 * np.sin(th))[None]
        bump = creases(z, th[None], SLEEVE_FOLDS)
        bump = bump + 0.045 * gauss(z - 1.135, 0.040) * (1 - inner) ** 2
        bump += 0.045 * gauss(z - 1.352, 0.020) * np.abs(np.cos(th)[None])  # cabeça da manga, cheia depois da costura
        return 1 + bump

    for side in (1, -1):
        bind(rig.arm(side))
        P = tube("Blazer", path * (side, 1, 1), radii, lin(BLAZER), "jacket", seg=26, n=52, bump=folds)
        sleeve = surface(P, P.mean(axis=1, keepdims=True), wrap=True)
        # A costura da cava fica onde a manga sai do paletó. Na axila ela sairia no meio do braço: ali não há.
        hole = []
        for column in P.transpose(1, 0, 2):
            out = [p for p in column[3:] if (Vector(p) - (hit := torso.find_nearest(Vector(p)))[0]).dot(hit[1]) > 0.0025]
            hole.append(out[0] if out and out[0][2] > 1.300 else None)
        start = next(i for i in range(len(hole)) if hole[i - 1] is None and hole[i] is not None)
        arc = [p for p in hole[start:] + hole[:start] if p is not None]
        seam("Blazer", arc, sleeve, lin(BLAZER), "jacket", width=0.0050, dark=0.46, n=36, soft=0.90)
        # Manga de duas folhas: a costura de trás desce da cava, pelo cotovelo, até os botões.
        seam("Blazer", P[6:-1, 5 if side > 0 else 8], sleeve, lin(BLAZER), "jacket", width=0.0038, dark=0.64, n=38, lift=0.0013, soft=0.84)
        d = rig.hand_frame(side)[:, 0]
        w = path[-1] * (side, 1, 1)
        tube("Shirt", [w - d * 0.02, w + d * 0.004, w + d * 0.0215, w + d * 0.0245], [(0.0335, 0.0375), (0.0345, 0.0385), (0.0345, 0.0385), (0.0325, 0.0365)],
             lin(SHIRT), "cloth", seg=20, n=8)
        # Bainha e quatro botões em sequência na manga, do lado de fora e atrás.
        ring_ = lambda up, q: [w - d * up + (0.05 * math.cos(a) * side, 0.05 * math.sin(a), 0) for a in q]
        turn = np.linspace(0, 2 * np.pi, 25)
        seam("Blazer", ring_(0.010, turn), sleeve, lin(BLAZER), "jacket", width=0.0022, dark=0.55, n=40, close=True)
        for up in (0.020, 0.033, 0.046, 0.059):
            at, normal, *_ = sleeve.find_nearest(Vector(ring_(up, [1.0])[0]))
            at, normal = np.array(at), np.array(normal)
            u = unit(np.cross(normal, d))
            v = np.cross(normal, u)
            a = np.linspace(0, 2 * np.pi, 12, endpoint=False)[:, None]
            loft("Blazer", [at + normal * h + r * (np.cos(a) * u + np.sin(a) * v) for r, h in ((0.0058, 0), (0.0058, 0.0030), (0.004, 0.0040))],
                 lin(BUTTON), "leather", caps=(False, True), ref=at - normal * 0.02)
        build_hand(side)


#     a      center  half   back    front
PALM = np.array([
    (-0.022, 0.000, 0.0265, 0.0190, 0.0190), (0.000, 0.000, 0.0265, 0.0180, 0.0180),
    (0.014, 0.001, 0.0300, 0.0176, 0.0184), (0.035, 0.0010, 0.0372, 0.0172, 0.0172),
    (0.060, 0.0000, 0.0416, 0.0162, 0.0156), (0.085, -0.001, 0.0415, 0.0144, 0.0138),
    (0.110, -0.002, 0.0398, 0.0120, 0.0130)])

# Rings along a finger: bone lengths from the knuckle (1 and 2 are its joints) plus an
# offset in meters, then the radii across, toward the back and toward the palm.
FINGER_RINGS = (  # cheios na base, finos na ponta, com os nós marcados
    (0.76, 0, 0.0097, 0.0098, 0.0104), (1, -0.0070, 0.0092, 0.0094, 0.0094), (1, 0, 0.0098, 0.0106, 0.0078),
    (1, 0.0070, 0.0088, 0.0088, 0.0090), (1.5, 0, 0.0082, 0.0076, 0.0094), (2, -0.0055, 0.0077, 0.0072, 0.0076),
    (2, 0, 0.0081, 0.0080, 0.0067), (2, 0.0055, 0.0074, 0.0067, 0.0076), (2.45, 0, 0.0072, 0.0060, 0.0082),
    (2.76, 0, 0.0061, 0.0048, 0.0067), (2.94, 0, 0.0038, 0.0030, 0.0040))
THUMB_RINGS = (
    (0.86, 0, 0.0136, 0.0120, 0.0124), (1, 0, 0.0124, 0.0118, 0.0104), (1, 0.0070, 0.0114, 0.0104, 0.0104),
    (1.5, 0, 0.0106, 0.0094, 0.0100), (2, -0.0055, 0.0106, 0.0090, 0.0090), (2, 0, 0.0110, 0.0092, 0.0082),
    (2, 0.0055, 0.0108, 0.0084, 0.0090), (2.45, 0, 0.0106, 0.0074, 0.0096), (2.76, 0, 0.0090, 0.0060, 0.0080),
    (2.94, 0, 0.0060, 0.0038, 0.0050))


def palm_point(a, v, back):
    """Surface of the palm, in the hand's own axes (rig.py): `v` goes from 1 at the thumb
    side to -1 at the little finger, over the back of the hand or over the palm."""
    center, half, behind, front = pchip(PALM[:, 0], PALM[:, 1:], [a])[0]
    b, round_ = center + half * v, (1 - min(abs(v), 1.0) ** 2.3) ** (1 / 2.3)
    if back:
        return np.array((a, b, -behind * round_))
    e = front * round_
    e += 0.0090 * gauss(a - 0.040, 0.024) * gauss(b - 0.017, 0.013)  # ball of the thumb
    e += 0.0035 * gauss(a - 0.046, 0.028) * gauss(b + 0.022, 0.011)  # heel of the hand
    e -= 0.0030 * gauss(a - 0.066, 0.020) * gauss(b + 0.002, 0.014)  # hollow
    return np.array((a, b, e))


def build_hand(side):
    """One continuous skin with straight fingers; the rig curls them (POSE-001 to -003).

    The palm is a tube of 28 columns whose far end splits into four loops of ten points,
    one per finger. The thumb grows out of a hole in its side.
    """
    n = rig.side_name(side)
    fingers = list(rig.FINGERS)
    at = np.array([rig.FINGERS[k][0] for k in fingers])
    size = np.array([rig.FINGERS[k][4] for k in fingers])
    V, F, W, T = [], [], [], []  # points, faces, weights by bone, tints

    def vert(p, w, tint=(1, 1, 1)):
        V.append(np.asarray(p, float))
        W.append(w)
        T.append(tint)
        return len(V) - 1

    def between(k):
        """Weights of the skin shared by fingers k - 1 and k."""
        return {f"{n}{fingers[k - 1]}1": 0.3, f"{n}{fingers[k]}1": 0.3, f"{n}Hand": 0.4}

    def base(k, w):
        return {f"{n}{fingers[k]}1": w, f"{n}Hand": 1 - w}

    # Borders between the fingers, and how far the skin joins each pair.
    edge = np.array([at[0, 1] + 0.0103, *(at[:-1, 1] + at[1:, 1]) / 2, at[3, 1] - 0.0090])
    web = np.array([0, *((at[:-1, 0] + at[1:, 0]) / 2 + (0.0255, 0.0250, 0.0215))])

    def end(i, back):
        """Point `i` of the 13 along the end of the palm, from the thumb side."""
        k, r = divmod(i, 3)
        out = -1 if back else 1
        if r:
            p = (at[k, 0] + (0.007 if back else 0.021 * size[k]), edge[k] + (edge[k + 1] - edge[k]) * r / 3,
                 at[k, 2] + out * 0.0112 * size[k])
            return np.array(p), base(k, 0.55)
        if k in (0, 4):
            m = min(k, 3)
            return np.array((at[m, 0] + (0.005 if back else 0.014), edge[k], at[m, 2] + out * 0.0062)), base(m, 0.45)
        return np.array((web[k] - 0.006, edge[k], -0.0030) if back else (web[k], edge[k], 0.0070)), between(k)

    def border(m, b):
        return np.array((at[m, 0] + 0.010, b, at[m, 2] + 0.0005)), base(m, 0.5)

    # Columns: the thumb side, the back of the hand, the little finger side, the palm.
    across = [math.cos(math.pi * (i + 1) / 14) for i in range(13)]
    columns = [(*border(0, edge[0] + 0.0012), 1.0, True), *((*end(i, True), across[i], True) for i in range(13)),
               (*border(3, edge[4] - 0.0012), -1.0, True), *((*end(i, False), across[i], False) for i in range(12, -1, -1))]
    grid = []
    for t in np.linspace(0, 1, 11):
        row = []
        for last, w_last, v, back in columns:
            a = -0.022 + (last[0] + 0.022) * t
            center, half = pchip(PALM[:, 0], PALM[:, 1:3], [a])[0]
            drift = float(smooth(0.45, 0.95, t))  # columns end where the fingers are
            p = palm_point(a, v * (1 - drift) + drift * np.clip((last[1] - center) / half, -1, 1), back)
            fit = float(smooth(0.80, 1.0, t))
            p = p * (1 - fit) + last * fit
            knuckle = 0.0
            if back:
                k = int(np.argmin(np.abs(at[:, 1] - p[1])))
                knuckle = float(gauss(p[0] - at[k, 0], 0.010) * gauss(p[1] - at[k, 1], 0.0065))
                p[2] -= (1 - fit) * (0.0040 * size[k] * knuckle + 0.0014 * gauss(p[1] - at[k, 1], 0.004) * smooth(0.035, 0.07, p[0]))
            w = {f"{n}Hand": 1.0}
            if t > 0.85:
                share = 1.0 if t == 1 else 0.20 if back else 0.10
                w = {bone: x * share for bone, x in w_last.items()}
                w[f"{n}Hand"] += 1 - share
            fore = float(1 - smooth(-0.006, 0.022, a))
            thumb = float((0.10 if back else 0.42) * gauss(p[0] - 0.048, 0.022) * gauss(p[1] - 0.034, 0.018))
            w = {bone: x * (1 - fore) * (1 - thumb) for bone, x in w.items()}
            w.update({f"{n}LowerArm": fore, f"{n}Thumb1": (1 - fore) * thumb})
            tint = (1 - 0.02 * knuckle, 1 - 0.09 * knuckle, 1 - 0.10 * knuckle) if back else (1.02, 0.99, 0.99)
            row.append(vert(p, w, tint))
        grid.append(row)
    top, bottom, hole = 3, 6, (25, 26, 27, 0, 1)
    for r, (lower, upper) in enumerate(zip(grid, grid[1:])):
        for j in range(28):
            if not (top <= r < bottom and j in hole[:-1]):
                F.append((lower[j], lower[(j + 1) % 28], upper[(j + 1) % 28], upper[j]))

    def finger(name, loop, rings, hold, scale):
        """From a loop of the palm to a rounded tip. `hold` is how much the first ring
        follows the finger instead of the hand."""
        joints = rig.finger_joints(name)
        _, palm, toward = rig.finger_axes(name)
        lengths = np.linalg.norm(np.diff(joints, axis=0), axis=1)
        dirs = np.diff(joints, axis=0) / lengths[:, None]
        count = len(loop)
        angle, order, previous = 2 * np.pi * np.arange(count) / count, None, loop
        for x, off, wide, behind, front in rings:
            i = min(int(x), 2)
            center = joints[i] + dirs[i] * (x - i) * lengths[i] + (dirs[i - 1] if off < 0 else dirs[i]) * off
            along = unit(dirs[i] + dirs[i - 1]) if x == i else dirs[i]
            p, q = unit(palm - along * (palm @ along)), unit(toward - along * (toward @ along))
            s, c = np.sin(angle), np.cos(angle)  # 0 = the thumb side, 90 degrees = the back
            P = center + scale * (wide * c[:, None] * q - (np.where(s > 0, behind, front) * s)[:, None] * p)
            if order is None:  # start the ring where it meets the loop best
                turns = [np.roll(np.arange(count)[::o], k) for o in (1, -1) for k in range(count)]
                order = min(turns, key=lambda o: ((P[o] - np.array([V[j] for j in loop])) ** 2).sum())
                w = {f"{n}{name}1": hold, f"{n}Hand": 1 - hold}
            elif x == i:
                late = 0.5 if off == 0 else 0.12 if off < 0 else 0.88
                w = {f"{n}{name}{i}": 1 - late, f"{n}{name}{i + 1}": late}
            else:
                w = {f"{n}{name}{i + 1}": 1.0}
            ring = []
            for j in order:
                tint = (1, 1, 1)
                if x == i and off == 0:  # redder over the joints, darker in their creases
                    tint = (0.95, 0.84, 0.82) if s[j] > 0.3 else (0.92, 0.86, 0.85)
                elif x > 2.3:
                    tint = (1.16, 1.12, 1.16) if s[j] > 0.75 else (1.02, 0.91, 0.89)  # nail, fingertip
                ring.append(vert(P[j], w, tint))
            F.extend((previous[j], previous[j + 1 - count], ring[j + 1 - count], ring[j]) for j in range(count))
            previous = ring
        tip = vert(joints[3], {f"{n}{name}3": 1.0}, (1.02, 0.95, 0.94))
        F.extend((previous[j], previous[j + 1 - count], tip) for j in range(count))

    last = grid[-1]
    webs = [vert((web[k] - 0.0015, edge[k], 0.0020), between(k)) for k in (1, 2, 3)]
    middle = [last[0], *webs, last[14]]
    for k, name in enumerate(fingers):
        back, front = last[1 + 3 * k : 5 + 3 * k], last[24 - 3 * k : 28 - 3 * k]
        finger(name, [middle[k], *back, middle[k + 1], *front], FINGER_RINGS, 0.97, size[k])
    inner = range(top + 1, bottom)
    loop = [grid[top][j] for j in hole] + [grid[r][hole[-1]] for r in inner]
    loop += [grid[bottom][j] for j in hole[::-1]] + [grid[r][hole[0]] for r in inner[::-1]]
    finger("Thumb", loop, THUMB_RINGS, 0.90, 1.0)

    # Soften the places where the palm, the fingers and the thumb meet.
    near = [set() for _ in V]
    for f in F:
        for i, j in zip(f, f[1:] + f[:1]):
            near[i].add(j)
            near[j].add(i)
    V, weights, soft = np.array(V), np.zeros((len(V), len(rig.NAMES))), np.zeros(len(V))
    for i, w in enumerate(W):
        for bone, x in w.items():
            weights[i, rig.COLUMN[bone]] = x
    for i in (*grid[-2], *grid[-3], *last, *webs, *loop):
        soft[[i, *near[i]]] = 0.35
    soft[loop] = 0.6
    for _ in range(4):
        for i, rate in ((i, r) for i, r in enumerate(soft) if r and near[i]):
            around = list(near[i])
            V[i] += rate * (V[around].mean(0) - V[i])
            weights[i] += 0.175 * (weights[around].mean(0) - weights[i])

    P = rig.hand_point(side, V)
    bind(lambda _: weights)
    add("Hands", P, outward(P[None], F, rig.hand_point(side, (0.06, 0, 0))), lin(SKIN) * np.array(T), "skin")


def build_shirt_and_tie():
    bind(rig.torso)
    # Only the chest opening and the neck are ever visible.
    z = np.linspace(1.12, 1.474, 16)
    th = np.linspace(-1.25, 1.25, 20)
    loft("Shirt", [ring(zz, *row[:5], th) for zz, row in zip(z, torso_at(z, 0.013))], lin(SHIRT), "cloth", wrap=False)
    z = np.linspace(1.43, 1.474, 4)
    th = np.linspace(0, 2 * np.pi, 32, endpoint=False)
    loft("Shirt", [ring(zz, *row[:5], th) for zz, row in zip(z, torso_at(z, 0.015))], lin(SHIRT), "cloth", caps=(False, True))

    # Standing collar with points, above the blazer collar (OUTFIT-003).
    top = resample([(0, 0.070, 1.512), (0.043, 0.053, 1.511), (0.060, 0.012, 1.504),
                    (0.054, -0.028, 1.494), (0.034, -0.051, 1.487), (0.007, -0.0600, 1.4810)], 14)
    out = resample([(0, 0.073, 1.484), (0.048, 0.056, 1.482), (0.068, 0.012, 1.476),
                    (0.065, -0.034, 1.458), (0.055, -0.060, 1.438), (0.040, -0.0720, 1.418)], 14)
    s = np.linspace(0, 1, 5)
    half = top[:, None] * (1 - s)[None, :, None] + out[:, None] * s[None, :, None]
    half[..., 1] -= 0.004 * np.sin(np.pi * s)[None] * smooth(5, 12, np.arange(14))[:, None]
    P = np.vstack([mirrored(half)[:0:-1], half])
    loft("Shirt", P, lin(SHIRT), "cloth", wrap=False, thick=0.0035, ref=np.array([0, 0, 1.47]))
    seam("Shirt", P[:, -1] + (P[:, 0] - P[:, -1]) * 0.14, surface(P, np.array([0, 0, 1.47])), lin(SHIRT), "cloth",
         width=0.0016, dark=0.72, n=56, lift=0.0005)
    # O pé da gola fecha em volta do pescoço, por trás do nó.
    th = np.linspace(0, 2 * np.pi, 32, endpoint=False)
    band = [np.stack([0.0565 * np.sin(th), 0.0120 - np.where(np.cos(th) > 0, 0.0610, 0.0560) * np.cos(th), 1.4600 + up - 0.012 * np.cos(th)], -1)
            for up in (0.0, 0.016, 0.0325)]
    loft("Shirt", band, lin(SHIRT) * 0.96, "cloth")

    build_tie()


def build_tie():
    """Nó simples e tira num fluxo só (OUTFIT-001): a tira nasce dentro da boca do nó, quase no plano da
    frente dele, já com a covinha, e desce até encostar no peito."""
    # Nó. As primeiras linhas viram para trás, sob a gola, e as últimas para dentro da boca.
    n = 28
    th = np.linspace(0, 2 * np.pi, n, endpoint=False)  # 0 = a frente; +X é a esquerda dele
    front = np.maximum(np.cos(th), 0)
    P = []
    for z, w, d, y in resample([  # altura, meia largura, meia profundidade, centro em y
            (1.4835, 0.0120, 0.0030, -0.0480), (1.4835, 0.0170, 0.0060, -0.0520), (1.4790, 0.0192, 0.0084, -0.0560),
            (1.4690, 0.0180, 0.0102, -0.0605), (1.4580, 0.0150, 0.0104, -0.0650), (1.4500, 0.0128, 0.0094, -0.0680),
            (1.4465, 0.0119, 0.0080, -0.0688), (1.4475, 0.0104, 0.0062, -0.0688), (1.4530, 0.0090, 0.0045, -0.0670)], 22):
        down = (1.4835 - z) / 0.037
        x = w * spow(np.sin(th), 0.85) + 0.0010
        # A volta que cruza a frente do nó: um volume em diagonal, cheio em cima e assentado embaixo.
        across = (x / 0.017) * 0.55 + (down - 0.52) * 1.5
        wrap = 0.0024 * (1 - smooth(-0.06, 0.12, across)) - 0.0012 * gauss(across - 0.17, 0.10)
        dip = 0.0034 * gauss(x - 0.0012, 0.0042) * smooth(0.45, 1.0, down)  # a covinha já começa na boca
        yy = y - d * spow(np.cos(th), 0.85) - front * (wrap - dip)
        P.append(np.stack([x, yy, z - 0.0020 * np.sin(th) * down], -1))
    loft("Tie", P, lin(TIE), "satin")

    # Tira: altura, meia largura e a frente em y. O começo fica dentro do nó.
    keys = np.array([(1.4560, 0.0086, -0.0700), (1.4470, 0.0104, -0.0742), (1.4330, 0.0142, -0.0787), (1.4000, 0.0204, -0.0880),
                     (1.3600, 0.0246, -0.1005), (1.3200, 0.0277, -0.1090), (1.2400, 0.0326, -0.1095), (1.1500, 0.0360, -0.0945)])
    zs = np.concatenate([np.linspace(1.456, 1.385, 15), np.linspace(1.372, 1.15, 14)])
    k = pchip(-keys[:, 0], keys, -zs)
    s = np.linspace(-1, 1, 17)
    x = k[:, 1:2] * s[None] + 0.0010
    high = smooth(1.355, 1.440, k[:, 0:1])  # 1 junto ao nó, 0 onde a tira já está assentada
    chest = front_y(0.0, k[:, 0], 0.013)[:, None]
    # Junto ao nó a tira sai franzida e arredondada, com as bordas voltando para a camisa.
    back = (chest - 0.002 - k[:, 2:3]) * (0.42 + 0.34 * high) * np.abs(s[None]) ** (2.6 - 0.6 * high)
    pleat = 0.0042 * gauss(s[None], 0.20 + 0.10 * (1 - high)) * high ** 0.7
    pleat = pleat - 0.0013 * high * (gauss(np.abs(s[None]) - 0.42, 0.16))
    pleat = pleat + 0.0010 * high * gauss(s[None] - 0.74, 0.10)  # uma prega só de um lado
    P = np.stack([x, k[:, 2:3] + back + pleat, np.broadcast_to(k[:, 0:1], x.shape)], -1)
    ref = np.array([0, 0.1, 1.3])
    loft("Tie", P, lin(TIE), "satin", wrap=False, thick=0.0035, ref=ref)


# --- trousers and shoes ------------------------------------------------------


CROTCH = 0.800  # height at which the trousers split into two legs

#    z      outer x inner x front  back
TROUSER = np.array(
    [
        (1.030, 0.134, 0.000, 0.085, 0.095),
        (0.930, 0.151, 0.000, 0.089, 0.109),
        (0.860, 0.158, 0.000, 0.090, 0.111),
        (CROTCH, 0.163, 0.000, 0.091, 0.108),
        (0.740, 0.163, 0.008, 0.089, 0.099),
        (0.660, 0.159, 0.018, 0.083, 0.088),
        (0.580, 0.154, 0.026, 0.076, 0.076),
        (0.500, 0.150, 0.033, 0.069, 0.065),
        (0.420, 0.147, 0.036, 0.059, 0.063),
        (0.320, 0.146, 0.039, 0.051, 0.068),
        (0.200, 0.148, 0.042, 0.047, 0.072),
        (0.120, 0.150, 0.044, 0.048, 0.076),
        (0.070, 0.151, 0.044, 0.053, 0.082),
    ]
)


def build_trousers():
    """Straight legs as wide as the blazer's hem at the thigh, breaking once over the shoe.

    Each side is one surface. Below the crotch a row is a closed ring that starts and ends
    at the inseam; above it the ring opens into half of the hips, from the front seam to
    the back one, so the front of the rise reads between the blazer's skirts.
    """
    u = np.linspace(0, 1, 29)  # columns 7 and 21 are the front and back creases
    th = 2 * np.pi * u - np.pi / 2  # 0 = the front crease, like ring()
    s, c = np.sin(th), np.cos(th)
    rows = np.concatenate([np.linspace(1.03, 0.87, 5), np.linspace(0.845, 0.72, 8), np.linspace(0.69, 0.40, 15),
                           np.linspace(0.37, 0.20, 6), np.linspace(0.175, 0.07, 9)])
    for side in (1, -1):
        bind(rig.trousers)
        P, centers = [], []
        lean = th + 0.5 * (side < 0)  # the two legs do not crease alike
        for z in rows:
            xo, xi, f, b = pchip(-TROUSER[:, 0], TROUSER[:, 1:], [-z])[0]
            cy = (b - f) / 2
            center = np.array([(xo + xi) / 2, cy, z])
            leg = ring(z, (xo - xi) / 2, (f + b) / 2, (f + b) / 2, cy, 2.15, th) + (center[0], 0, 0)
            fold = creases(z + 0.012 * (side < 0), lean, LEG_FOLDS)
            # One break over the instep: the front caves in and then bulges onto the shoe.
            fold += 0.085 * (gauss(z - 0.098, 0.020) - gauss(z - 0.142, 0.024)) * smooth(0.1, 0.9, np.cos(lean - 0.2))
            fold += 0.032 * np.sin(z * 110 + 2 * np.sin(lean)) * gauss(z - 0.16, 0.05) * smooth(0.4, -0.4, c)
            # Pressed creases, front and back, fading at the seat.
            press = smooth(0.84, 0.66, z)
            fold += 0.075 * gauss(np.sin(th / 2), 0.12) * press + 0.015 * gauss(np.cos(th / 2), 0.12) * press
            leg = leg + (leg - center) * fold[:, None]
            # The hem falls from the instep to the heel.
            leg[:, 2] += 0.014 * np.sign(c) * np.abs(c) ** 1.3 * smooth(0.20, 0.08, z)
            hips = ring(z, xo, (f + b) / 2, (f + b) / 2, cy, 2.3, np.pi * u)
            rise = float(smooth(CROTCH, 0.90, z))
            R = leg * (1 - rise) + hips * rise
            R[:, 0] = np.maximum(R[:, 0], 0)
            P.append(R * (side, 1, 1))
            centers.append(center * (side, 1, 1))
        # Turn the hem inward, up to the ankle, so nothing shows through the opening.
        hem = P[-1]
        mid = hem.mean(axis=0)
        P += [mid + (hem - mid) * (k, k, 1) + (0, 0, up) for k, up in ((0.94, 0.003), (0.60, 0.030))]
        P, centers = np.array(P), np.array(centers + centers[-1:] * 2)[:, None]
        # O vinco passado a ferro, pintado: um fio de luz na aresta e uma sombra leve de cada lado.
        off = np.minimum(np.abs(np.arange(29) - 7), np.abs(np.arange(29) - 21))
        ironed = smooth(0.90, 0.70, P[..., 2].mean(axis=1))[:, None]
        tone = 1 + ironed * np.interp(off, [0, 1, 2, 4], [0.15, -0.07, -0.05, 0.0])[None]
        # E a sombra entre as pernas, onde a luz de trás batia numa face plana.
        tone = tone * (1 - 0.45 * gauss(P[..., 2] - 0.775, 0.060) * gauss(np.minimum(u, 1 - u), 0.13)[None])
        color = lin(TROUSERS) * tone[..., None]
        # Three strips that share no vertices: the edges between them are the hard creases.
        for strip in (slice(0, 8), slice(7, 22), slice(21, 29)):
            loft("Trousers", P[:, strip], color[:, strip].reshape(-1, 3), "cloth", wrap=False, ref=centers)
        build_shoe(side)


def build_shoe(side):
    """Plain low-cut black shoe with a tapered toe; the ankle is black too (G-08)."""
    bind(rig.foot(side))
    A = np.linspace(0, 2 * np.pi, 18, endpoint=False)
    up = np.maximum(np.sin(A), 0)
    rows = resample([  # y, half-width, height, x shift
        (0.078, 0.010, 0.030, 0.0), (0.074, 0.026, 0.060, 0.0), (0.050, 0.036, 0.082, 0.0),
        (0.010, 0.037, 0.092, 0.0), (-0.030, 0.037, 0.086, -0.001), (-0.075, 0.042, 0.062, -0.002),
        (-0.120, 0.044, 0.047, -0.003), (-0.160, 0.037, 0.037, -0.006), (-0.188, 0.024, 0.029, -0.008),
        (-0.202, 0.008, 0.018, -0.009)], 19)
    ang = math.radians(9)  # toes slightly out
    rot = np.array([[math.cos(ang), -math.sin(ang), 0], [math.sin(ang), math.cos(ang), 0], [0, 0, 1]])
    upper, sole = [], []
    for y, w, h, xs in rows:
        spring = 0.006 * float(smooth(-0.12, -0.20, y)) if y > -0.2 else 0.006
        x = spow(np.cos(A), 0.8)
        upper.append(np.stack([w * x + xs, np.full(len(A), y), 0.012 + spring + (h - 0.012) * up**0.75], -1))
        sole.append(np.stack([(w + 0.004) * x + xs, np.full(len(A), y * 1.02), spring + 0.015 * (up > 0)], -1))
    place = lambda G: np.array(G) @ rot.T * (side, 1, 1) + (0.097 * side, 0, 0)
    upper, sole = place(upper), place(sole)
    loft("Shoes", upper, lin(LEATHER), "leather", caps=(True, True))
    edge = np.where((up > 0)[None, :, None], lin(WELT), lin(LEATHER) * 0.6) * np.ones((len(sole), 1, 1))
    loft("Shoes", sole, edge.reshape(-1, 3), "leather", caps=(True, True))
    # Biqueira, o corte da gáspea e quatro cadarços sobre o peito do pé.
    skin = surface(upper, upper.mean(axis=1, keepdims=True), wrap=True)

    def on_top(points):
        """Pontos (x, y) vistos de cima, no espaço de um sapato reto, pousados no couro."""
        return [np.array(skin.ray_cast(Vector(p), Vector((0, 0, -1)))[0]) for p in place([(x, y, 0.2) for x, y in points])]

    seam("Shoes", on_top([(x, -0.150 + 0.018 * (x / 0.036) ** 2) for x in np.linspace(-0.036, 0.030, 9)]), skin, lin(LEATHER), "leather",
         width=0.0032, dark=0.2, n=18, lift=0.0012)
    for x in (1, -1):
        seam("Shoes", on_top([(0.012 * x - 0.002, -0.112), (0.016 * x - 0.002, -0.085), (0.018 * x, -0.055)]), skin, lin(LEATHER), "leather",
             width=0.0028, dark=0.2, n=9, lift=0.0012)
    for i, y in enumerate((-0.104, -0.092, -0.080, -0.068)):
        lace = [p + (0, 0, 0.0012) for p in on_top([(x - 0.002, y + 0.0030 * (-1) ** i * x / 0.013) for x in (-0.014, 0, 0.014)])]
        tube("Shoes", lace, [0.0022] * 3, lin(WELT), "cloth", seg=5, n=5, ref_dir=(0, 0, 1))
    tube("Shoes", [(0.096 * side, 0.016, 0.05), (0.096 * side, 0.012, 0.13)], [(0.034, 0.040)] * 2,
         lin(LEATHER), "cloth", seg=14, n=3)


# --- head (CHAR-001 front, CHAR-002 right profile) ---------------------------

#    front    back   half-w  z front z back  exponent
HEAD = np.array([
    (-0.022, 0.066, 0.0550, 1.420, 1.440, 2.0),
    (-0.032, 0.064, 0.0495, 1.465, 1.490, 2.0),
    (-0.044, 0.064, 0.0480, 1.499, 1.533, 2.0),
    (-0.060, 0.067, 0.0468, 1.5045, 1.548, 1.95),
    (-0.0765, 0.070, 0.0462, 1.5075, 1.558, 1.85),
    (-0.0850, 0.074, 0.0500, 1.5160, 1.567, 1.80),
    (-0.0892, 0.084, 0.0592, 1.541, 1.580, 1.92),
    (-0.0912, 0.096, 0.0650, 1.570, 1.600, 2.02),
    (-0.0915, 0.104, 0.0692, 1.600, 1.622, 2.08),
    (-0.0920, 0.108, 0.0722, 1.630, 1.642, 2.15),
    (-0.0940, 0.108, 0.0734, 1.655, 1.662, 2.08),
    (-0.0890, 0.104, 0.0732, 1.688, 1.690, 2.02),
    (-0.0760, 0.091, 0.0665, 1.716, 1.716, 2.0),
    (-0.0500, 0.060, 0.0460, 1.736, 1.736, 2.0),
    (-0.0020, 0.006, 0.0020, 1.743, 1.743, 2.0),
])

# Measured by eye and consistent across CHAR-001, -002 and -003: from the eyes to
# the chin, the nose ends at about 40% and the mouth sits at about 58%, so the nose
# is short and the chin is long. The face narrows from the cheekbones to the chin.
EYE_Z, EYE_X, MOUTH_Z = 1.628, 0.0315, 1.5565


def face_offset(x, z):
    """Forward displacement of the face (meters), in front view."""
    ax = np.abs(x)
    blob = lambda x0, z0, sx, sz: gauss(ax - x0, sx) * gauss(z - z0, sz)
    f = np.zeros_like(x)
    # Nose: a wide base, a flat front plane that opens toward a round tip, and wings (CHAR-002).
    # O plano no lugar da aresta evita que a luz corte a ponte ao meio, como uma coluna.
    under = z - 0.0034 * smooth(0.003, 0.0135, ax) * smooth(1.600, 1.586, z)
    prof = pchip([1.570, 1.5745, 1.5790, 1.585, 1.591, 1.599, 1.612, 1.626, 1.638, 1.650],
                 [0.0, 0.0050, 0.0150, 0.0216, 0.0222, 0.0188, 0.0082, 0.0006, 0.0000, 0.0], under)
    ridge = pchip([1.571, 1.587, 1.600, 1.625, 1.650], [0.0100, 0.0104, 0.0080, 0.0068, 0.0095], z)
    base = pchip([1.571, 1.587, 1.610, 1.650], [0.0138, 0.0148, 0.0146, 0.0165], z)
    flat = 0.38 - 0.24 * smooth(1.606, 1.590, z)
    f += prof * (flat * np.exp(-((x / ridge) ** 4)) + (1 - flat) * gauss(x, base))
    f += 0.0022 * gauss(x, 0.0080) * gauss(z - 1.5865, 0.0070)
    f += 0.0104 * blob(0.0143, 1.5842, 0.0050, 0.0062)  # asa
    f -= 0.0017 * blob(0.0222, 1.5860, 0.0036, 0.0075)  # o sulco que a separa da bochecha
    f -= 0.0010 * blob(0.0105, 1.5925, 0.0030, 0.0045)
    # Órbita: funda junto ao nariz e sob a sobrancelha, rasa para fora; a arcada passa por cima.
    f -= 0.0050 * blob(0.0200, 1.6320, 0.0090, 0.0095)
    f -= 0.0032 * blob(0.0360, 1.6330, 0.0140, 0.0085)
    f -= 0.0030 * blob(0.0490, 1.6290, 0.0060, 0.0080)
    f += 0.0030 * blob(0.0300, 1.6480, 0.0200, 0.0062)
    f += 0.0012 * gauss(x, 0.0120) * gauss(z - 1.6500, 0.0080)  # glabela
    f -= 0.0014 * blob(0.0270, 1.6130, 0.0120, 0.0040)  # a pálpebra de baixo acaba aqui
    # Testa: um plano na frente que dobra para as têmporas.
    f += 0.0016 * blob(0.0280, 1.6720, 0.0150, 0.0130)
    # Maçã do rosto, a face cheia embaixo dela e o sulco leve do nariz à boca.
    f += 0.0036 * blob(0.0440, 1.6020, 0.0150, 0.0130)
    f += 0.0020 * blob(0.0290, 1.5960, 0.0090, 0.0100)
    f += 0.0016 * blob(0.0420, 1.5760, 0.0160, 0.0150)
    fold = ax - pchip([1.545, 1.556, 1.570, 1.586], [0.0345, 0.0325, 0.0280, 0.0220], z)
    f -= 0.0005 * gauss(fold, 0.0036) * smooth(1.546, 1.558, z) * smooth(1.592, 1.580, z)
    f += 0.0010 * gauss(fold - 0.0060, 0.0050) * smooth(1.548, 1.560, z) * smooth(1.594, 1.582, z)
    # Boca: o volume dos dentes, os lábios em gomos, a linha funda e os cantos presos.
    f += 0.0100 * gauss(x, 0.026) * gauss(z - 1.5560, 0.0175)
    f += 0.0052 * gauss(x, 0.0182) * gauss(z - 1.5620, 0.0050)
    f += 0.0014 * blob(0.0048, 1.5630, 0.0038, 0.0030)
    f += 0.0068 * gauss(x, 0.0172) * gauss(z - 1.5488, 0.0060)
    f += 0.0011 * blob(0.0070, 1.5490, 0.0060, 0.0040)
    f -= 0.0030 * gauss(x, 0.0205) * gauss(z - MOUTH_Z + 0.0004, 0.0014)
    f -= 0.0034 * blob(0.0265, MOUTH_Z + 0.0008, 0.0032, 0.0036)
    f += 0.0021 * blob(0.0320, MOUTH_Z - 0.0002, 0.0042, 0.0078)
    f += 0.0008 * blob(0.0230, MOUTH_Z - 0.0092, 0.0060, 0.0036)  # o fim do lábio de baixo se apoia aqui
    # Filtro: um sulco entre duas cristas, do nariz ao arco do lábio.
    f += (0.0012 * blob(0.0048, 1.5698, 0.0023, 0.0046) - 0.0014 * gauss(x, 0.0029) * gauss(z - 1.5698, 0.0048))
    # Queixo: a dobra sob o lábio, a almofada e a face que vira logo para os lados.
    f -= 0.0016 * gauss(x, 0.018) * gauss(z - 1.5380 - 0.8 * x**2 / 0.018, 0.0046)
    f += 0.0044 * gauss(x, 0.0165) * gauss(z - 1.5205, 0.0100)
    f -= 0.0010 * blob(0.0310, 1.5290, 0.0110, 0.0110)
    return f


def side_offset(y, z):
    """O mesmo para os lados: a têmpora recua e o osso da maçã avança um pouco (metros, para fora)."""
    f = -0.0036 * gauss(y + 0.050, 0.020) * gauss(z - 1.6540, 0.0190)
    f += 0.0014 * gauss(y + 0.036, 0.026) * gauss(z - 1.6060, 0.0120)
    return f


def head_points(k, th):
    """Bare head surface at ring key `k` and angle `th` (broadcast together)."""
    k, th = np.broadcast_arrays(np.asarray(k, float), np.asarray(th, float))
    kr = k.ravel()
    F, B, A, zf, zb, n = pchip(np.arange(len(HEAD)), HEAD, kr).T
    s, c = np.sin(th.ravel()), np.cos(th.ravel())
    cy = np.where(kr < 13, np.clip(0.012, F + 0.02, np.maximum(B - 0.02, F + 0.02)), (F + B) / 2)
    x = A * spow(s, 2 / n)
    y = cy - np.where(c >= 0, cy - F, B - cy) * spow(c, 2 / n)
    # Junto ao maxilar a linha corre quase na horizontal desde o queixo e só sobe no ângulo.
    bend = 1 + 0.25 * smooth(0.5, 3.6, kr) * smooth(8.0, 6.0, kr)
    z = zf + (zb - zf) * np.clip((y - F) / (B - F), 0, 1) ** bend
    # De frente o queixo é redondo: a borda de baixo sobe para os lados.
    z = z + 0.0085 * smooth(0.006, 0.044, np.abs(x)) * smooth(2.6, 4.0, kr) * smooth(8.0, 5.0, kr) * smooth(0.03, -0.02, y)
    # O maxilar sobe aos poucos até o lóbulo, sem canto: atrás dele a pele recua para o pescoço.
    behind = smooth(-0.014, 0.034, y) * smooth(1.600, 1.550, z) * smooth(2.5, 3.5, kr)
    x = x * (1 - behind) + 0.0480 * spow(s, 1.0) * behind
    x = x + s * side_offset(y, z) * smooth(3.6, 4.6, kr)
    y = y - face_offset(x, z) * smooth(0.0, 0.5, c) * smooth(3.2, 4.0, kr)
    return np.stack([x, y, z], -1).reshape(k.shape + (3,))


def row_at(z):
    """Ring key whose front point is at height z."""
    k = np.linspace(4, 12, 400)
    return np.interp(z, pchip(np.arange(len(HEAD)), HEAD[:, 3], k), k)


def hairline(th):
    """Ring key where hair starts: straight front, temple corner, side fade, nape."""
    return pchip([0, 0.62, 0.80, 0.94, 1.08, 1.35, 1.75, 2.2, 2.75, np.pi],
                 [11.30, 11.20, 10.70, 9.85, 9.0, 7.9, 6.4, 5.2, 4.25, 4.15], np.abs(th))


def temple(z):
    """Até onde o cabelo raspado vem para a frente (-y) na altura z: a linha da testa desce, faz o canto na têmpora e
    recua para a costeleta. Quem a desenha nítida é o site (scene/face.ts): mude nos dois."""
    line = 0.0420 + 0.68 * np.clip(z - 1.6580, 0, 0.0320) + 0.0600 * smooth(1.688, 1.702, z) + 0.0018 * gauss(z - 1.6545, 0.0035)
    return 0.0285 + (line - 0.0285) * smooth(1.6455, 1.6535, z) - 0.15 * np.clip(1.6500 - z, 0, 0.0200)


# --- the eye: lids of real thickness over an eyeball ---
# O globo é uma superfície de revolução em torno do eixo da pálpebra (LID_Y, EYE_Z): qualquer que seja o raio em
# cada x, a pálpebra gira sobre ele sem atravessá-lo. A íris é pintada pelo site (scene/face.ts), que a move.
EYE_IN, EYE_OUT = 0.0155, 0.0486
LID_Y = rig.BONES["LeftLid"][1][1]
LID_THICK = 0.0016
EYE_FOLD = 0.0027  # altura da dobra acima da borda da pálpebra, no meio do olho


def eye_opening(s):
    """x e as alturas das bordas de cima e de baixo; `s` vai do canto de dentro (0) ao de fora (1)."""
    s = np.clip(np.asarray(s, float), 0, 1)
    base = EYE_Z - 0.0009 + 0.0014 * s
    up = base + 0.0074 * np.sin(np.pi * s**0.86) ** 0.82
    low = base - 0.0052 * np.sin(np.pi * s**1.10) ** 0.9
    return EYE_IN + (EYE_OUT - EYE_IN) * s, up, low


def globe(x):
    """Raio do globo em |x|: a frente dele acompanha o rosto, recuada nos dois cantos."""
    front = pchip([0.0100, 0.0155, 0.0220, 0.0300, 0.0370, 0.0430, 0.0486, 0.0520],
                  [-0.0752, -0.0774, -0.0802, -0.0812, -0.0790, -0.0738, -0.0668, -0.0630], np.abs(x))
    return LID_Y - front


def on_globe(x, z, out):
    """y do globo, afastado `out`, em (x, z)."""
    r = globe(x) + out
    return LID_Y - np.sqrt(np.maximum(r**2 - (z - EYE_Z) ** 2, (0.35 * r) ** 2))


def lid_turn(x):
    """Quanto a pálpebra de cima gira, em |x|, para a borda pousar na de baixo (radianos)."""
    _, up, low = eye_opening((np.abs(x) - EYE_IN) / (EYE_OUT - EYE_IN))
    r = globe(x) + LID_THICK
    return np.maximum(np.arcsin((up - EYE_Z) / r) - np.arcsin((low - EYE_Z) / r), 0)


def follow_lid(x):
    """Peso do osso da pálpebra na borda, em |x|."""
    return np.minimum(lid_turn(x) / math.radians(rig.LID_CLOSED), 1)


def lid_out(x):
    """Quanto a pálpebra fica à frente do globo: a mistura linear de ossos encolhe o arco onde o peso não é 0 nem 1,
    e sem essa folga o globo a furaria ao fechar."""
    w, r = follow_lid(x), globe(x)
    kept = np.sqrt(1 - 4 * w * (1 - w) * math.sin(math.radians(rig.LID_CLOSED / 2)) ** 2)
    return (r + LID_THICK) / kept - r


def eye_fold(s):
    """Altura da dobra da pele sobre a pálpebra, acima da borda dela: nada nos cantos."""
    return EYE_FOLD * np.sin(np.pi * np.clip(np.asarray(s, float), 0, 1) ** 0.80) ** 0.55


def eye_patch(side, border, front):
    """A pele em volta do olho: anéis que vão da borda da grade do rosto (`border`, em ordem, começando no canto de
    dentro e passando por cima; a primeira metade é a de cima) até a dobra, em cima, e até a borda da pálpebra,
    embaixo. A de cima é outra peça (`upper_lid`), que sai de trás da dobra. Devolve pontos, cor e peso da
    pálpebra, de fora para dentro."""
    count, top = border["at"].shape[0], border["top"]
    u = np.concatenate([np.linspace(0, 1, top, endpoint=False), np.linspace(1, 0, count - top, endpoint=False)])
    s = 0.45 * u + 0.55 * (1 - np.cos(np.pi * u)) / 2
    upper = np.arange(count) < top
    ex, up, low = eye_opening(s)
    ez = np.where(upper, up + eye_fold(s), low)
    # A dobra passa por fora da pálpebra; embaixo a pele é a própria pálpebra.
    out = np.where(upper, lid_out(ex) + 0.0009, LID_THICK)
    bx, bz = np.abs(border["at"][:, 0]), border["at"][:, 2]
    reach = np.hypot(bx - ex, bz - ez)
    rise = (bz - ez) / reach  # 1 = para cima, -1 = para baixo, 0 = para os cantos
    high, deep = np.clip(rise, 0, 1), np.clip(-rise, 0, 1)
    P, tint, lid = [], [], []
    for t in np.linspace(1, 0, 11)[1:] ** 1.75:
        x, z, d = ex + (bx - ex) * t, ez + (bz - ez) * t, reach * t
        a = 0.0002 + 0.0008 * deep
        b = 0.0040 + 0.0006 * high + 0.0060 * deep
        k = smooth(0, 1, (d - a) / (b - a))
        y = on_globe(x, z, out) * (1 - k) + front(x, z) * k
        # Por cima, a pele nunca fica atrás da pálpebra que se esconde ali.
        cover = np.where(upper, on_globe(x, z, lid_out(np.minimum(x, EYE_OUT)) + 0.0007), y)
        P.append(np.stack([x * side, y + np.minimum(cover - y, 0) * smooth(1.0, 0.8, t) * smooth(EYE_OUT + 0.0050, EYE_OUT, x), z], -1))
        # Sombra quente onde o cílio de baixo nasce, só na metade de fora.
        lash = np.where(upper, 0, smooth(0.40, 0.85, s) * gauss(d, 0.0008))
        crease = np.where(upper, gauss(d, 0.0010), 0)
        tint.append(1 - lash[:, None] * np.array([0.55, 0.62, 0.62]) - crease[:, None] * np.array([0.24, 0.34, 0.34]))
        lid.append(np.where(upper, 0.14 * follow_lid(x) * (1 - smooth(0.0, 0.0050, d)), 0))
    # A dobra vira para trás, por cima da pálpebra; a borda de baixo vira para o globo, clara e rosada.
    last = P[-1]
    for q, (above, below) in enumerate(((0.0005, 0.0009), (0.0002, 0.0001))):
        r = globe(ex) + np.where(upper, lid_out(ex) + above, below)
        z = np.where(upper, last[:, 2] + (q + 1) * 0.0008 * eye_fold(s) / EYE_FOLD, EYE_Z + (ez - EYE_Z) * r / (globe(ex) + LID_THICK))
        P.append(np.stack([last[:, 0], LID_Y - np.sqrt(np.maximum(r**2 - (z - EYE_Z) ** 2, (0.35 * r) ** 2)), z], -1))
        tint.append(np.where(upper[:, None], np.array([0.66, 0.53, 0.51]), np.array([1.02, 0.86, 0.82])))
        lid.append(lid[9])
    return np.array(P), np.array(tint), np.array(lid)


def upper_lid(side):
    """A pálpebra de cima: uma casca rente ao globo, que se esconde atrás da dobra e desce inteira ao fechar."""
    s = np.linspace(0, 1, 40)
    s = 0.5 * s + 0.5 * (1 - np.cos(np.pi * s)) / 2
    x, up, _ = eye_opening(s)
    r = globe(x) + lid_out(x)
    edge = np.arcsin(np.clip((up - EYE_Z) / r, -1, 1))
    # Do que precisa girar, mais a altura da dobra: fechada, ela ainda começa atrás da dobra.
    turn = lid_turn(x) + eye_fold(s) / r + 0.10
    P, tint = [], []
    for k, (out, along) in enumerate(((-0.0015, 0.0), (-0.0006, 0.0), (0.0, 0.0), (0.0, 0.05), (0.0, 0.11), (0.0, 0.19),
                                      (0.0, 0.30), (0.0, 0.48), (0.0, 0.68), (0.0, 0.90), (0.0, 1.12))):
        a = np.minimum(edge + along * turn, math.radians(84))
        P.append(np.stack([x * side, LID_Y - (r + out) * np.cos(a), EYE_Z + (r + out) * np.sin(a)], -1))
        root = np.array([0.16, 0.12, 0.11]) if k < 3 else np.array([0.80, 0.70, 0.69]) + 0.09 * min(1, along / 0.30) - 0.26 * smooth(0.45, 1.0, along)
        tint.append(np.tile(root, (len(s), 1)))
    # O canal alfa em 1 diz ao site que aqui não se pinta sobrancelha nem sombra: em repouso ela está atrás da dobra.
    color = np.hstack([lin(SKIN) * np.array(tint).reshape(-1, 3), np.ones((len(P) * len(s), 1))])
    bind(rig.lid(side, np.tile(follow_lid(x), len(P))))
    loft("Head", P, color, "skin", wrap=False, ref=np.array([0.0315 * side, LID_Y, EYE_Z]), shade=0.0)


def build_head():
    u = np.linspace(-1, 1, 112, endpoint=False)
    th = np.pi * (0.36 * u + 0.64 * u**3)  # denser at the face
    # Rows are dense where the features are, sparse on the neck and under the hat.
    k = np.concatenate([[0, 1, 1.6, 2, 2.4, 2.8, 3.2, 3.6], row_at(np.linspace(1.508, 1.535, 14)),
                        row_at(np.linspace(1.5366, 1.602, 42)), row_at(np.linspace(1.6040, 1.656, 25)),
                        np.linspace(10.4, 12, 9), [12.5, 13, 13.5, 14]])
    K, TH = np.meshgrid(k, th, indexing="ij")
    P = head_points(K, TH)
    m, n = P.shape[:2]
    # A superfície do rosto vista de frente, para as pálpebras se apoiarem nela.
    fine = head_points(*np.meshgrid(np.linspace(3.8, 12, 420), np.linspace(-1.35, 1.35, 420), indexing="ij"))
    face = BVHTree.FromPolygons([Vector(v) for v in fine.reshape(-1, 3)], grid_faces(420, 420, False))
    front = lambda x, z: np.array([face.ray_cast(Vector((a, -1, b)), Vector((0, 1, 0)))[0].y for a, b in zip(x, z)])

    # Degradê: da pele ao cabelo, na têmpora e na nuca (CHAR-002). A cor é do site; aqui fica só a densidade.
    span = 0.55 + 2.5 * smooth(0.72, 1.25, np.abs(TH)) + 1.3 * smooth(1.5, 2.4, np.abs(TH))
    dens = smooth(0, 1, (K - hairline(TH)) / span)
    # À frente da orelha a densidade só depende da altura e passa um pouco da linha da têmpora, que o site recorta.
    ahead, z = -P[..., 1], P[..., 2]
    burn = pchip([1.6280, 1.6340, 1.6450, 1.6550, 1.6640], [0, 0.25, 0.55, 0.85, 1], z)
    burn = burn * (1 - smooth(0.0050, 0.0120, ahead - temple(z)))
    near = smooth(-0.008, 0.012, ahead) * smooth(0.66, 0.80, np.abs(TH))
    dens = dens * (1 - near) + burn * near
    # Narinas: a pele entra para cima e para trás.
    hole = gauss(np.abs(P[..., 0]) - 0.0074, 0.0033) * gauss(P[..., 2] - 1.5776, 0.0028) * smooth(0, 0.6, np.cos(TH))
    P[..., 2] += 0.0026 * hole
    P[..., 1] += 0.0046 * hole
    # O cabelo raspado tem corpo: afasta a cabeça da pele aos poucos.
    away = P - np.array([0, 0.012, 1.64])
    away /= np.linalg.norm(away, axis=-1, keepdims=True)
    P = P + away * (0.0024 * smooth(0.45, 1.0, dens) * smooth(12.5, 11.5, K))[..., None]
    x, z = P[..., 0], P[..., 2]
    # Sombra sob o maxilar, pintada: separa o rosto do pescoço em qualquer luz.
    jaw = smooth(4.95, 4.05, K) * (0.45 + 0.55 * smooth(0.8, 3.4, K)) * smooth(1.75, 1.10, np.abs(TH))
    tint = 1 - jaw[..., None] * np.array([0.24, 0.29, 0.31]) - hole[..., None] * np.array([0.36, 0.50, 0.52])

    V, C, D, L = [P.reshape(-1, 3)], [tint.reshape(-1, 3)], [dens.ravel()], [np.zeros((m * n, 2))]
    F = grid_faces(m, n, True)
    base = m * n
    row = [int(np.argmin(np.abs(P[:, n // 2, 2] - q))) for q in (1.6075, 1.6535)]
    level = P[(row[0] + row[1]) // 2, :, 0]
    gone = set()
    for i, side in enumerate((1, -1)):
        col = sorted(int(np.argmin(np.abs(level[n // 4 : 3 * n // 4] - q * side))) + n // 4 for q in (0.0095, 0.0570))
        inner, outer = col if side > 0 else col[::-1]
        step = 1 if outer > inner else -1
        # A borda do buraco, começando no canto de dentro: sobe, atravessa, desce até o canto de fora e volta por baixo.
        mid = [int(np.argmin(np.abs(P[row[0] : row[1] + 1, c, 2] - q))) + row[0]
               for c, q in ((inner, eye_opening(0)[1]), (outer, eye_opening(1)[1]))]
        ring = [(r, inner) for r in range(mid[0], row[1])] + [(row[1], c) for c in range(inner, outer, step)]
        ring += [(r, outer) for r in range(row[1], mid[1], -1)]
        top = len(ring)
        ring += [(r, outer) for r in range(mid[1], row[0], -1)] + [(row[0], c) for c in range(outer, inner, -step)]
        ring += [(r, inner) for r in range(row[0], mid[0])]
        at = np.array([r * n + c for r, c in ring])
        gone |= {(r, c) for r in range(row[0], row[1]) for c in range(min(col), max(col))}
        G, tone, lid = eye_patch(side, {"at": V[0][at], "top": top}, front)
        count = len(ring)
        index = np.vstack([at, base + np.arange(G.shape[0] * count).reshape(-1, count)])
        for a, b in zip(index, index[1:]):
            q = [(a[j], a[(j + 1) % count], b[(j + 1) % count], b[j]) for j in range(count)]
            F += [tuple(int(v) for v in (f if side < 0 else f[::-1])) for f in q]
        base += G.shape[0] * count
        follow = np.zeros((lid.size, 2))
        follow[:, i] = lid.ravel()
        V.append(G.reshape(-1, 3))
        C.append(tone.reshape(-1, 3))
        D.append(np.zeros(lid.size))
        L.append(follow)
    F = [f for q, f in enumerate(F) if q >= (m - 1) * n or divmod(q, n) not in gone]
    # A tampa, no alto e embaixo.
    ends = [len(np.vstack(V)), len(np.vstack(V)) + 1]
    V.append(np.array([P[0].mean(0), P[-1].mean(0)]))
    C.append(np.ones((2, 3)))
    D.append(np.array([0.0, 1.0]))
    L.append(np.zeros((2, 2)))
    F += [((j + 1) % n, j, ends[0]) for j in range(n)] + [((m - 1) * n + j, (m - 1) * n + (j + 1) % n, ends[1]) for j in range(n)]
    V, C, D, L = np.vstack(V), np.vstack(C), np.concatenate(D), np.vstack(L)
    body = [f for f in F if len(f) == 4 and max(f) < m * n]
    if sum(np.dot(np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]), V[f[0]] - (0, 0.012, V[f[0]][2])) for f in body[::7]) < 0:
        F = [f if max(f) >= m * n else f[::-1] for f in F]
    bind(lambda q: rig.face(q, L))
    add("Head", V, F, np.hstack([lin(SKIN) * C, 0.9 * D[:, None]]), "skin")

    for side in (1, -1):
        build_eye(side)
        upper_lid(side)
        bind(rig.skull)
        build_ear(side)


def build_eye(side):
    """O globo, que o site pinta, e os cílios, que seguem a pálpebra."""
    # O globo vai um pouco além da abertura, por baixo das pálpebras. O 1 no canal alfa diz ao site que é ele.
    s = np.linspace(-0.05, 1.04, 18)
    x = EYE_IN + (EYE_OUT - EYE_IN) * s
    _, up, low = eye_opening(s)
    r = globe(x)
    a = np.arcsin(np.clip((low - 0.0040 - EYE_Z) / r, -0.96, 0.96))
    b = np.arcsin(np.clip((up + 0.0050 - EYE_Z) / r, -0.96, 0.96))
    t = np.linspace(0, 1, 13)[None]
    angle = a[:, None] * (1 - t) + b[:, None] * t
    P = np.stack([np.repeat(x[:, None], 13, 1) * side, LID_Y - r[:, None] * np.cos(angle), EYE_Z + r[:, None] * np.sin(angle)], -1)
    bind(rig.skull)
    loft("Face", P, np.append(lin(EYE_WHITE), 1.0) * np.ones((P.shape[0] * 13, 1)), "eye", wrap=False, ref=np.array([0.0315 * side, 0.0, EYE_Z]))

    # Cílios de cima: uma cunha que nasce na borda, engrossa para fora e termina em pontas desiguais, com uma
    # ponta curta depois do canto. Em perfil ela aparece à frente do olho.
    s = np.linspace(0.02, 1, 46)
    x, z, _ = eye_opening(s)
    r = globe(x)
    thick = 0.0004 + 0.0011 * smooth(0.05, 0.62, s) - 0.0007 * smooth(0.80, 1, s)
    long = (0.0006 + 0.0030 * smooth(0.15, 0.75, s) - 0.0010 * smooth(0.90, 1, s)) * (0.80 + 0.20 * np.where(np.arange(46) % 3 == 1, 1, -1))
    follow = follow_lid(x)
    tip = np.array([(0.0004, -0.0001, 0.70), (0.0009, -0.0001, 0.40), (0.0015, 0.0000, 0.06)])  # x, z, escala
    x, z = np.append(x, x[-1] + tip[:, 0]), np.append(z, z[-1] + tip[:, 1])
    r, follow = np.append(r + lid_out(x[:46]), globe(EYE_OUT + tip[:, 0]) + LID_THICK), np.append(follow, [0, 0, 0])
    thick, long = np.append(thick, thick[-1] * tip[:, 2]), np.append(long, long[-1] * tip[:, 2])

    def at(out, dz, ahead=0.0):
        """Ponto afastado `out` da pálpebra, `dz` acima da borda e `ahead` à frente."""
        zz = z + dz
        return np.stack([x * side, LID_Y - np.sqrt(np.maximum((r + out) ** 2 - (zz - EYE_Z) ** 2, 1e-6)) - ahead, zz], -1)

    G = [at(0.0001, thick), at(0.0005, 0.35 * thick), at(0.0005, 0.10 * thick + 0.32 * long, long), at(0.0003, -0.10 * thick), at(-0.0010, 0.0000)]
    bind(rig.lid(side, np.tile(follow, 5)))
    loft("Face", np.array(G), lin(HAIR) * 1.5, "eye", wrap=False, ref=np.array([0.0315 * side, 0.0, EYE_Z - 0.004]))


def ear_relief(s, t, r, a):
    """Relevo da orelha em metros, para fora. `s` vai da frente (-1) a trás (1), `t` do lóbulo (-1) ao topo (1);
    `r` e `a` são os mesmos pontos em polar, com r = 1 no contorno."""
    blob = lambda s0, t0, ws, wt: np.exp(-(((s - s0) / ws) ** 2 + ((t - t0) / wt) ** 2))
    deg = np.degrees(a)
    # Hélice: o rolo do contorno, da raiz na frente, por cima, até morrer no lóbulo.
    along = smooth(-62, -20, deg) * (1 - smooth(172, 196, deg))
    out = 0.0038 * gauss(r - 0.90, 0.082) * along
    out = out - 0.0036 * gauss(r - 0.765, 0.052) * smooth(-45, -10, deg) * (1 - smooth(120, 160, deg))  # escafa
    # Anti-hélice: a crista de dentro, que se abre em dois ramos para cima.
    ridge = gauss(r - 0.590, 0.082) * smooth(-75, -40, deg) * (1 - smooth(48, 80, deg))
    fork = np.maximum(blob(-0.20, 0.44, 0.30, 0.070), blob(-0.02, 0.66, 0.22, 0.080))
    out = out + 0.0039 * np.maximum(ridge, 0.75 * fork)
    # Concha, cortada pela raiz da hélice, e a cavidade mais funda atrás do trago.
    out = out - 0.0050 * np.exp(-(((s + 0.10) / 0.40) ** 2 + ((t + 0.02) / 0.36) ** 2) ** 1.6)
    out = out + 0.0032 * blob(-0.52, 0.12, 0.34, 0.100)
    out = out - 0.0014 * blob(-0.36, -0.14, 0.16, 0.13)
    out = out + 0.0056 * blob(-0.74, -0.14, 0.19, 0.18)  # trago
    out = out + 0.0028 * blob(-0.02, -0.46, 0.26, 0.13)  # antitrago
    out = out - 0.0012 * blob(-0.46, -0.44, 0.16, 0.13)  # incisura entre os dois
    return out + 0.0022 * blob(-0.18, -0.78, 0.40, 0.17)  # lóbulo cheio


def build_ear(side):
    """Hélice, anti-hélice, concha, trago e lóbulo; a parte de trás se afasta da cabeça."""
    n = 56
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)  # 0 = para trás, subindo no sentido anti-horário
    turn = np.where(a > np.pi * 1.25, a - 2 * np.pi, a)  # -135 a 225 graus: a emenda fica no lóbulo, à frente
    c, sn = np.cos(a), np.sin(a)
    # Contorno: largo em cima e atrás, quase reto na frente, lóbulo redondo e mais estreito.
    wide = 1 + 0.10 * np.maximum(sn, 0) - 0.30 * np.maximum(-sn, 0) ** 1.5
    S = spow(c, 0.92) * wide * np.where(c < 0, 0.80, 1.0) - 0.16 * np.maximum(-sn, 0) ** 2
    T = spow(sn, 0.96)
    tilt = math.radians(-18)
    ahead = smooth(0.45, 0.95, -c)
    G, shade = [], []
    rings = [(0.80, -0.0075), (0.92, -0.0060), (0.99, -0.0025)] + [(r, 0.0) for r in (1.0, 0.975, 0.935, 0.895, 0.855, 0.815, 0.775, 0.735, 0.69, 0.645, 0.60, 0.555, 0.51, 0.46, 0.40, 0.33, 0.24, 0.13)]
    for i, (r, behind) in enumerate(rings):
        s, t = S * r, T * r
        relief = ear_relief(s, t, np.full(n, r), turn) if i > 2 else ear_relief(S, T, np.ones(n), turn) + behind
        depth = 0.0072 + 1.05 * relief - 0.0105 * ahead * smooth(0.70, 0.98, r)  # a frente entra na bochecha
        depth = depth - 0.0040 * np.maximum(-t, 0) ** 1.5  # o lóbulo encosta mais
        ey, ez = s * 0.0190, t * 0.0335
        yy = 0.0110 + ey * math.cos(tilt) - ez * math.sin(tilt)
        zz = 1.6180 + ey * math.sin(tilt) + ez * math.cos(tilt)
        G.append(np.stack([(0.0684 + depth + 0.24 * yy + 0.15 * (zz - 1.612)) * side, yy, zz], -1))
        shade.append(np.clip(1.0 + 120 * np.minimum(relief if i > 2 else 0 * relief, 0) + 16 * np.maximum(relief if i > 2 else 0 * relief, 0), 0.34, 1.06))
    shade = np.array(shade)[..., None]
    # Mais quente onde a pele é fina (borda e lóbulo) e no fundo da concha.
    warm = lin(SKIN) * np.array([1.0, 0.92, 0.90]) * shade ** np.array([0.8, 1.25, 1.35])
    loft("Head", np.array(G), warm.reshape(-1, 3), "skin", caps=(False, True), ref=np.array([0.03 * side, 0.02, 1.62]))


def build_hair():
    """Fuller top over faded sides, in swept locks; has to work without the hat (CHAR-001)."""
    bind(rig.skull)
    th = np.linspace(-np.pi, np.pi, 80, endpoint=False)
    edge = pchip([0, 0.60, 0.82, 1.1, 1.6, 2.2, np.pi], [11.40, 11.36, 11.0, 10.6, 10.2, 9.5, 9.1], np.abs(th))
    side = smooth(0.7, 1.3, np.abs(th))
    edge = edge + (1 - side) * (0.05 * np.sin(th * 13) + 0.04 * np.sin(th * 23 + 1))
    dark, light = lin(HAIR), lin(HAIR_LIGHT)
    P, C = [], []
    for si in np.linspace(0, 1, 20):
        k = edge + (13.95 - edge) * si**0.9
        base = head_points(k, th)
        n = np.cross(head_points(k, th + 0.02) - base, head_points(np.minimum(k + 0.08, 14), th) - base)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        n = np.where((n * (base - [0, 0.01, 1.64])).sum(1, keepdims=True) < 0, -n, n)
        rise = smooth(0.0, 1, si / (0.16 + 0.74 * side))  # flush with the fade at the sides
        # A borda nasce por baixo da pele e sai rente ao degradê: sem degrau.
        t = -0.0012 * (1 - smooth(0, 0.16, si)) + rise * (0.003 + 0.004 * np.cos(th) ** 2 + 0.011 * smooth(0.25, 0.9, si))
        t = t + rise * 0.009 * gauss(th, 0.75) * (1 - 0.45 * smooth(0.5, 1, si))  # fuller front
        # Locks sweep back and toward the subject's left: rounded ridges, sharp grooves.
        x, y = base[:, 0], base[:, 1]
        across = (x - 0.45 * y + 0.006 * np.sin(y * 55 + x * 30)) / 0.0150
        ridge = np.abs(np.sin(np.pi * across)) ** 0.7
        lock = np.floor(across)
        tip = np.mod((y + 0.1) / 0.055 + 0.37 * lock, 1.0)  # staggered tips
        size = (1 - 0.65 * side) * (1 - 0.6 * smooth(0.85, 1, si))
        Q = base + n * (t + rise * size * (0.0068 * (ridge - 0.5) + 0.0040 * (tip - 0.5)))[:, None]
        Q[:, 2] += rise * 0.004 * np.cos(th) * (1 - 0.95 * smooth(0.55, 0.95, si))
        P.append(Q)
        mix = np.clip(rise * (0.15 + 0.85 * ridge**2 * (0.5 + 0.5 * tip)) * (1 - 0.6 * side), 0, 1)[:, None]
        C.append(dark * (1 - mix) + light * mix)
    loft("Hair", P, np.array(C).reshape(-1, 3), "hair", caps=(False, True), ref=np.array([0, 0.01, 1.62]))

    # Mechas da franja: poucas, desiguais, saem do volume e afinam até a testa. `x0` é a ponta.
    for x0, drop, thick, lean, tone in ((-0.046, -0.003, 0.0080, 0.020, 0.15), (-0.033, -0.001, 0.0100, 0.026, 0.40), (-0.016, -0.004, 0.0096, 0.028, 0.15),
                                        (0.000, 0.000, 0.0112, 0.028, 0.45), (0.019, -0.004, 0.0100, 0.024, 0.2), (0.036, -0.004, 0.0084, 0.014, 0.35)):
        z0 = 1.7010 - 2.0 * x0**2 - drop
        y0 = float(head_points(row_at(z0), math.asin(np.clip(x0 / 0.072, -1, 1)))[1]) + 4.0 * x0**2
        path = [(x0, y0 - 0.0012, z0), (x0 + 0.10 * lean, y0 - 0.0022, z0 + 0.010), (x0 + 0.35 * lean, y0 + 0.0004, z0 + 0.022),
                (x0 + 0.70 * lean, y0 + 0.008, 1.7270), (x0 + lean, y0 + 0.024, 1.7365)]
        tube("Hair", path, [(0.0016, 0.0010), (0.80 * thick, 0.0036), (thick, 0.0056), (0.95 * thick, 0.0058), (0.3 * thick, 0.0020)],
             dark + (light - dark) * tone, "hair", seg=8, n=11, ref_dir=(0, -0.5, 0.9))


# --- hat, a separate prop (OUTFIT-003 side, OUTFIT-002 top and band) ---------

HAT_ORIGIN = rig.BONES["Hat"][1]
HAT_TILT = math.radians(rig.HAT_TILT)


def sweatband(a, b, s, c):
    """A carneira: a tira de couro por dentro da copa, que encosta na cabeça e fecha a fresta vista de baixo. O
    contorno de dentro vem da cabeça e do cabelo, 1,5 mm dentro deles."""
    parts = [p for name in ("Head", "Hair") for p in PARTS[name]]
    V, F, *_ = merge(parts)
    head = BVHTree.FromPolygons(V.tolist(), F)
    place = Matrix.Translation(HAT_ORIGIN) @ Matrix.Rotation(HAT_TILT, 4, "X")
    way = [(place.to_3x3() @ Vector((x * a, y * b, 0))).normalized() for x, y in zip(s, c)]

    def touching(z):
        middle = place @ Vector((0, 0, z))
        out = [head.ray_cast(middle + d * 0.16, -d)[0] for d in way]
        r = np.array([(q - middle).length if q else 0.07 for q in out])
        full = np.hypot(s * a, c * b)
        return np.minimum((r + np.roll(r, 1) + np.roll(r, -1)) / 3 - 0.0015, full - 0.0010) / full

    rows = []
    for z, near in ((0.0006, 0.04), (0.0022, 0.55), (0.0060, 1.0), (0.0140, 1.0), (0.0300, 0.75)):
        k = 1 + (touching(z) - 1) * near
        rows.append(np.stack([a * s * k, b * c * k, np.full(len(s), z)], -1))
    loft("Hat", rows, lin(SWEATBAND), "band", ref=np.array([rows[0] * (3, 3, 1)]).reshape(1, -1, 3))


def build_hat():
    """Local coordinates: origin at the center of the head opening."""
    bind(rig.skull)
    th = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    s, c = np.sin(th), -np.cos(th)  # th = 0 at the front (-Y)
    ai, bi = 0.0838, 0.1072
    ao, bo = 0.1560, 0.1740

    def brim(t, lift):
        a, b = ai + (ao - ai) * t, bi + (bo - bi) * t
        z = t**2 * (0.016 * s**2 + 0.012 * np.clip(c, 0, 1) ** 2 - 0.006 * np.clip(-c, 0, 1) ** 2) - 0.004 * t
        return np.stack([a * s, b * c, z + lift], -1)

    rows = [brim(t, 0.0) for t in np.linspace(0, 1, 7)]
    underside = len(rows)
    rows.append(brim(1.012, 0.002))
    rows += [brim(t, 0.0042) for t in np.linspace(1, 0.02, 8)]
    crown = resample([
        (0.0838, 0.1072, 0.006), (0.0836, 0.1074, 0.030), (0.0828, 0.1066, 0.060), (0.0800, 0.1010, 0.085),
        (0.0745, 0.0905, 0.102), (0.0635, 0.0780, 0.1125), (0.0440, 0.0560, 0.1155), (0.0220, 0.0290, 0.1150),
        (0.002, 0.003, 0.1150)], 20)
    for a, b, z in crown:
        x, y = a * s, b * c
        # Front pinch, then the lengthwise crease along the top; the back stays rounder.
        x = x * (1 - 0.25 * smooth(0.02, 0.085, -y) * smooth(0.058, 0.105, z))
        crease = 0.0170 * gauss(x, 0.026) * smooth(0.095, 0.115, z) * (1 - smooth(0.055, 0.095, np.abs(y + 0.01)))
        slope = (0.004 * smooth(0.0, 0.08, y) - 0.010 * smooth(0.02, 0.1, -y)) * smooth(0.05, 0.11, z)
        rows.append(np.stack([x, y, z - crease + slope], -1))
    # The inside of the crown, seen when the hat is off.
    inside = [row * (0.965, 0.965, 1) - (0, 0, 0.004) for row in rows[-1:-21:-2]]
    P = np.array(inside + rows)
    underside += len(inside)
    m, n = P.shape[:2]
    weave = 1 + 0.030 * np.where(np.add.outer(np.arange(m), np.arange(n)) % 2 == 0, 1, -1)
    weave = weave * np.where(np.arange(m) < underside, 1.04, 1.0)[:, None]
    rim = np.arange(m) - underside
    weave = weave * np.where((rim >= -1) & (rim <= 1), 0.62, 1.0)[:, None]  # o viés da borda, mais escuro
    col = np.clip(lin(STRAW) * weave[..., None], 0, 1)
    loft("Hat", P, col.reshape(-1, 3), "straw", caps=(True, True), ref=np.array([0, 0, 0.02]))
    sweatband(ai, bi, s, c)
    B = []
    for z, g in ((0.005, 0.0), (0.006, 0.0025), (0.019, 0.0027), (0.033, 0.0025), (0.034, 0.0)):
        a, b = pchip(crown[:10, 2], crown[:10, :2], [z])[0]
        B.append(np.stack([(a + g) * s, (b + g) * c, np.full(len(th), z)], -1))
    loft("Hat", B, lin(BAND), "band", ref=np.array([0, 0, 0.017]))
    ribbon = surface(np.array(B), np.array([0, 0, 0.017]), wrap=True)
    for z in (0.0095, 0.0295):  # pesponto da fita
        loop = [(0.12 * math.sin(a), -0.14 * math.cos(a), z) for a in np.linspace(0, 2 * np.pi, 33)]
        seam("Hat", loop, ribbon, lin(BAND), "band", width=0.0014, dark=3.2, n=48, lift=0.0008, close=True)
    # Flat bow on the subject's left.
    u, v = np.meshgrid(np.linspace(-1, 1, 7), np.linspace(-1, 1, 4), indexing="ij")
    ty = 0.010 + 0.026 * u
    tz = 0.019 + 0.0150 * v * (0.45 + 0.55 * np.abs(u) ** 0.8)
    tx = 0.0868 * np.sqrt(np.maximum(0.2, 1 - (ty / 0.112) ** 2)) + 0.0025 + 0.0030 * np.abs(u)
    loft("Hat", np.stack([tx, ty, tz], -1), lin(BAND) * 1.5, "band", wrap=False, thick=0.004, ref=np.array([0, 0, 0.02]))


# --- assembly ----------------------------------------------------------------

# Cada material é uma chamada de desenho a mais (duas com sombra). `satin` são os lábios e a gravata,
# `cloth` a camisa, a calça e a meia.
ROUGHNESS = {"skin": 0.68, "eye": 0.95, "satin": 0.48, "hair": 0.55, "jacket": 0.90, "cloth": 0.92, "leather": 0.38,
             "straw": 0.85, "band": 0.75}


def materials():
    out = {}
    for name, rough in ROUGHNESS.items():
        m = bpy.data.materials.new(f"character-{name}")
        m.use_nodes = True
        m.use_backface_culling = True
        nt = m.node_tree
        b = next(x for x in nt.nodes if x.type == "BSDF_PRINCIPLED")
        b.inputs["Roughness"].default_value = rough
        attr = nt.nodes.new("ShaderNodeVertexColor")
        attr.layer_name = "Color"
        nt.links.new(attr.outputs["Color"], b.inputs["Base Color"])
        out[name] = m
    return out


def merge(parts):
    """One mesh out of many, without the vertices no face uses. A part has one material, or one per face."""
    V, F, C, M, W, slots, base = [], [], [], [], [], [], 0
    for v, f, c, mat, w, _ in parts:
        per_face = [mat] * len(f) if isinstance(mat, str) else mat
        slots += [m for m in dict.fromkeys(per_face) if m not in slots]
        V.append(v)
        C.append(c)
        W.append(w)
        F += [tuple(int(i) + base for i in q) for q in f]
        M += [slots.index(m) for m in per_face]
        base += len(v)
    V, C, W = np.vstack(V), np.vstack(C), np.vstack(W)
    used = np.zeros(len(V), bool)
    used[[i for f in F for i in f]] = True
    new = np.cumsum(used) - 1
    return V[used], [tuple(int(new[i]) for i in f) for f in F], C[used], M, W[used], slots


def occlusion(V, F, rays=40, reach=0.16, strength=0.62):
    """Per-vertex ambient occlusion, baked into the vertex colors. Deterministic."""
    bvh = BVHTree.FromPolygons(V.tolist(), F)
    D = np.random.default_rng(7).normal(size=(rays, 3))
    D /= np.linalg.norm(D, axis=1, keepdims=True)
    out = np.ones(len(V))
    for i, (p, n) in enumerate(zip(V, vertex_normals(V, F))):
        d = D + n * 1.02
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        origin = Vector(p + n * 0.0025)
        hits = 0.0
        for q in d:
            dist = bvh.ray_cast(origin, Vector(q), reach)[3]
            if dist is not None:
                hits += 1 - 0.6 * dist / reach
        out[i] = 1 - strength * hits / rays
    return out


def painted_folds(V, F, on):
    """Tom por vértice que desenha as dobras do pano, como pintadas: o fundo mais escuro e quente, a crista mais
    clara. Vem da curvatura, menos a do corpo por baixo. `on`: quanto em cada vértice."""
    E = np.array(sorted({(min(e), max(e)) for f in F for e in zip(f, f[1:] + f[:1])}))
    n = np.bincount(E.ravel(), minlength=len(V)).astype(float).clip(1)

    def around_mean(x):
        out = np.zeros_like(x)
        np.add.at(out, E[:, 0], x[E[:, 1]])
        np.add.at(out, E[:, 1], x[E[:, 0]])
        return out / (n if x.ndim == 1 else n[:, None])

    step = np.linalg.norm(V[E[:, 0]] - V[E[:, 1]], axis=1) ** 2
    size = (np.bincount(E[:, 0], step, len(V)) + np.bincount(E[:, 1], step, len(V))) / n
    bend = np.clip(((V - around_mean(V)) * vertex_normals(V, F)).sum(1) * 4 / np.maximum(size, 1e-9), -90, 90)
    fine = (bend + around_mean(bend)) / 2
    body = fine
    for _ in range(14):
        body = (body + around_mean(body)) / 2
    fold = (fine - body) * on
    dark, light = np.clip(-fold / 26, 0, 1)[:, None], np.clip(fold / 38, 0, 1)[:, None]
    return 1 - dark * np.array([0.44, 0.52, 0.54]) + light * np.array([0.22, 0.20, 0.17])


def assemble():
    """Armature `Character` with one skinned mesh, and the hat on its own bone."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = materials()
    arm_ob = rig.build_armature()
    hat = PARTS.pop("Hat")
    for name, parts in (("Body", [p for group in PARTS.values() for p in group]), ("HatMesh", hat)):
        V, F, C, M, W, slots = merge(parts)
        me = bpy.data.meshes.new(name)
        me.from_pydata(V.tolist(), [], F)
        me.polygons.foreach_set("material_index", M)
        for s in slots:
            me.materials.append(mats[s])
        # The hat is removable, so it never darkens the head and is shaded on its own.
        ao = occlusion(V, F, strength=0.4 if name == "HatMesh" else 0.58)
        col = C.copy()
        # O AO deixava a esclera cinza, borrava o pescoço (#206) e riscava o encontro do cabelo com o degradê.
        soft = np.ones(len(V))
        for f, m in zip(F, M):
            soft[list(f)] = {"eye": 0.25, "skin": 0.55, "hair": 0.45}.get(slots[m], 1.0)
        soft *= np.concatenate([np.full(len(np.unique([i for f in part[1] for i in f])), part[5]) for part in parts])
        ao = 1 - soft * (1 - ao)
        # Só nos panos grandes: numa aba de bolso ou na gola não há corpo por baixo para descontar.
        cloth = np.concatenate([np.full(len(np.unique([i for f in faces for i in f])),
                                        {"jacket": 1.0, "cloth": 0.65}.get(str(mat), 0.0) * (np.ptp(v, axis=0).max() > 0.45))
                                for v, faces, _, mat, *_ in parts])
        col[:, :3] = np.clip(C[:, :3] * ao[:, None] * painted_folds(V, F, cloth), 0, 1)
        attr = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        attr.data.foreach_set("color", col.ravel())
        me.color_attributes.active_color = attr
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        if name == "Body":
            rig.bind_skin(ob, arm_ob, W)
        else:
            ob.parent, ob.parent_type, ob.parent_bone = arm_ob, "BONE", "Hat"
            bpy.context.view_layer.update()
            ob.matrix_world = Matrix.Translation(HAT_ORIGIN) @ Matrix.Rotation(HAT_TILT, 4, "X")
        # Smooth, but keep cloth and shoe edges crisp at hard angles.
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(58))
        # Pele não tem quina: no relevo da orelha elas riscavam a luz de contorno do amanhecer.
        if "skin" in slots:
            skin = {tuple(sorted(e)) for q, m in zip(F, M) if slots[m] == "skin" for e in zip(q, q[1:] + q[:1])}
            for e in me.edges:
                if e.use_edge_sharp and tuple(sorted(e.vertices)) in skin:
                    e.use_edge_sharp = False
            soften_face(me, W)
    bpy.context.view_layer.update()
    return arm_ob


def soften_face(me, W):
    """Normais do rosto a meio caminho das de um ovo: a sombra cai em formas limpas, sem riscar o nariz e a
    bochecha a cada relevo. A forma não muda."""
    skin = [m.name for m in me.materials].index("character-skin")
    head = W[:, list(rig.BONES).index("Head")]
    co = np.array([v.co for v in me.vertices])
    x, y, z = co.T
    egg = unit(np.stack([x / 0.070**2, (y - 0.012) / 0.107**2, 0.5 * (z - 1.600) / 0.120**2], -1))
    w = (0.55 * smooth(0.3, 0.9, head) * smooth(-0.010, -0.045, y) * smooth(0.068, 0.056, np.abs(x))
         * smooth(1.528, 1.545, z) * smooth(1.690, 1.665, z))
    w = w * (1 - 0.60 * gauss(x, 0.036) * gauss(z - 1.562, 0.026)) + 0.25 * w / 0.55 * smooth(1.650, 1.662, z)
    N = np.array([n.vector for n in me.corner_normals])
    for q in me.polygons:
        if q.material_index == skin:
            for c in q.loop_indices:
                v = me.loops[c].vertex_index
                N[c] = N[c] * (1 - w[v]) + egg[v] * w[v]
    me.normals_split_custom_set([tuple(n) for n in unit(N)])


def export(path):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(path), export_format="GLB", use_selection=True, export_yup=True,
        export_skins=True,
        export_animations=True, export_animation_mode="NLA_TRACKS", export_force_sampling=True, export_optimize_animation_size=True,
        export_optimize_animation_keep_anim_armature=False, export_optimize_animation_keep_anim_object=False,
        export_influence_nb=4, export_texcoords=False,
        export_vertex_color="ACTIVE", export_extras=False, export_cameras=False, export_lights=False)


# --- review renders -----------------------------------------------------------


def render_views(out_dir, arm_ob, only=""):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 24
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.use_stamp = False
    world = bpy.data.worlds.new("review")
    sc.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.62, 0.66, 0.62, 1)
    bg.inputs[1].default_value = 0.65
    for loc, power, size in (((-2.5, -3, 3.4), 170, 2.0), ((2.8, -2, 2.0), 45, 2.5), ((0.5, 3, 3), 90, 1.5)):
        light = bpy.data.lights.new("review", "AREA")
        light.energy, light.size = power, size
        o = bpy.data.objects.new("review", light)
        o.location = loc
        o.rotation_euler = (Vector((0, 0, 1.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(o)
    cam = bpy.data.objects.new("review", bpy.data.cameras.new("review"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.lens = 85

    def shot(name, deg, target_z, dist, size, hat=True, rise=0.0, y=0.0):
        # 0 = front; positive turns toward the subject's right side (-X).
        if only and not name.startswith(tuple(only.split(","))):
            return
        a = math.radians(deg)
        target = Vector((0, y, target_z))
        cam.location = target + Vector((-math.sin(a) * dist, -math.cos(a) * dist, rise))
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.resolution_x, sc.render.resolution_y = size
        bpy.data.objects["HatMesh"].hide_render = not hat
        sc.render.filepath = os.path.join(os.path.abspath(out_dir), name + ".png")
        bpy.ops.render.render(write_still=True)

    views = (("front", 0), ("right-profile", 90), ("three-quarter", 40), ("back", 180))
    for n, deg in views:
        shot(f"body-{n}", deg, 0.92, 5.0, (480, 860))
    for n, deg in views[:3]:
        shot(f"head-{n}", deg, 1.63, 1.45, (640, 640))
        shot(f"head-no-hat-{n}", deg, 1.62, 1.3, (640, 640), hat=False)
    for pose in rig.POSES:
        rig.apply_pose(arm_ob, pose)
        if pose == "supine":
            shot("pose-supine", 96, 0.22, 5.0, (1120, 520), rise=1.5, y=0.82)
        elif pose == "head-turn":
            shot("pose-head-turn", 0, 1.45, 2.6, (640, 640))
            shot("pose-head-turn-left", -60, 1.45, 2.6, (640, 640))
        else:
            for n, deg in (("right", 90), ("left", -50)):
                shot(f"pose-{pose}-{n}", deg, 0.92, 5.0, (560, 860))
    rig.apply_pose(arm_ob)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--glb")
    ap.add_argument("--renders")
    ap.add_argument("--only", default="", help="comma-separated prefixes of the renders to make")
    args = ap.parse_args(argv)
    for step in (build_head, build_hair, build_hat, build_blazer, build_sleeves, build_shirt_and_tie, build_trousers):
        step()
    arm_ob = assemble()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    print("CHARACTER triangles", {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes},
          "bones", len(rig.BONES))
    if args.renders:
        render_views(args.renders, arm_ob, args.only)
    if args.glb:
        animation.bake(arm_ob)
        export(args.glb)


main()
