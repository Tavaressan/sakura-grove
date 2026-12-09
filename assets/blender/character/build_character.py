"""Build the M02 character blockout and export it as GLB. (Blender >= 4.2)

Run from the repository root:

  blender --background --factory-startup --python-exit-code 1 \
    --python assets/blender/character/build_character.py -- \
    --glb public/models/character/vitor-character.glb [--renders <dir>]

Every shape is generated here, so this script is the source of the asset: there is
no .blend to keep in sync. The reference photographs are never read. They were
inspected by eye and the numbers below are the result; logical reference IDs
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

# --- palette (sRGB). Section 5 of the matrix: plan wording, not a photo pick. ---
SKIN = "#d3a17d"
LIP_UPPER = "#ad6a58"
LIP_LOWER = "#b97462"
MOUTH = "#6b3a30"
HAIR = "#1d1714"
BLAZER = "#5a4b3f"  # owner decision on C-01: neutral dark brown
BLAZER_TRIM = "#645447"
SHIRT = "#f3f0e8"
TIE = "#2a2e31"
TROUSERS = "#c9b48e"
LEATHER = "#1a1715"
STRAW = "#ece2c8"
BAND = "#211d1b"
BUTTON = "#8a5f42"
EYE_WHITE = "#e9e2d6"
IRIS = "#2a1a12"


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


def spow(v, p):
    return np.sign(v) * np.abs(v) ** p


# --- mesh helpers -----------------------------------------------------------

PARTS = {}  # object name -> list of (verts, faces, colors, material)


def add(obj, verts, faces, color, mat):
    verts = np.asarray(verts, float).reshape(-1, 3)
    col = np.asarray(color, float)
    if col.ndim == 1:
        col = np.repeat(col[None], len(verts), axis=0)
    PARTS.setdefault(obj, []).append((verts, faces, col, mat))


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


def loft(obj, P, color, mat, wrap=True, caps=(False, False), thick=0.0, ref=None):
    """Surface through a grid of points P[row, column]. Optional caps and thickness."""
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
        faces = faces + [tuple(i + k for i in reversed(f)) for f in faces] + rim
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
    add(obj, V, faces, color, mat)
    return V, faces


def ring(z, a, f, b, cy, n, th):
    """Horizontal superellipse: th = 0 at the front (-Y), +X is the subject's left."""
    s, c = np.sin(th), np.cos(th)
    x = a * spow(s, 2 / n)
    y = cy - np.where(c >= 0, f, b) * spow(c, 2 / n)
    return np.stack([x, y, np.broadcast_to(z, x.shape)], -1)


def tube(obj, path, radii, color, mat, seg=12, n=12, ref_dir=(0, 1, 0)):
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
    P = (
        path[:, None]
        + U[:, None] * (np.cos(th)[None] * radii[:, :1])[..., None]
        + V[:, None] * (np.sin(th)[None] * radii[:, 1:])[..., None]
    )
    loft(obj, P, color, mat, caps=(True, True))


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


def skirt_edge(z):
    """Half-width of the cutaway below the fastened button, with rounded corners."""
    base = 0.022 * np.clip((1.03 - z) / 0.235, 0, 1) ** 1.2
    return base + 0.045 * smooth(0.0, 1.0, (0.845 - z) / 0.05) ** 1.6


def build_blazer():
    P = []
    for z, a, f, b, cy, n in resample(TORSO, 48):
        w = min(v_edge(z) if z >= V_BOTTOM else skirt_edge(z), a * 0.95)
        lap = 0.012 * smooth(0.94, 1.05, z) * (1 - smooth(1.155, 1.19, z))
        t_right = math.asin((w / a) ** (n / 2))
        t_left = math.asin((abs(w - lap) / a) ** (n / 2)) * np.sign(w - lap)
        # From the left front edge (+X), around the back, to the right front edge.
        th = np.linspace(t_left, 2 * np.pi - t_right, 60)
        R = ring(z, a, f, b, cy, n, th)
        d = R - np.array([0, cy, z])
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        off = 0.33 * lap * (1 - smooth(0.0, 0.25, th - t_left))  # left over right
        off = off - 0.0035 * gauss(th - np.pi, 0.07) * smooth(0.79, 1.0, z)  # back seam
        # Soft drag folds toward the fastened button and loose cloth at the hip.
        front = gauss(np.minimum(th, 2 * np.pi - th) - 0.75, 0.5)
        off += 0.0022 * front * gauss(z - 1.06, 0.09) * np.sin(z * 120 + 5 * np.cos(th))
        off += 0.003 * np.sin(th * 5 + 1.0) * (1 - smooth(0.80, 0.98, z))
        P.append(R + d * off[:, None])
    loft("Blazer", P, lin(BLAZER), "cloth", wrap=False, thick=0.005)

    # Lapels: notched, rolling from the top button (OUTFIT-001, OUTFIT-003).
    for side in (1, -1):
        t = np.linspace(0, 1, 18)
        s = np.linspace(0, 1, 7)
        z0 = V_BOTTOM - 0.012 + (1.392 - V_BOTTOM + 0.012) * t
        width = pchip([0, 0.12, 0.5, 0.85, 1.0], [0.006, 0.022, 0.054, 0.076, 0.083], t)
        x = v_edge(z0)[:, None] + width[:, None] * s[None] - 0.003
        z = z0[:, None] + 0.016 * s[None] * t[:, None] ** 4  # outer tip points up
        y = front_y(x, z) - (0.007 + 0.005 * np.sin(np.pi * s * 0.75)[None])
        P = np.stack([x * side, y, z], -1)
        loft("Blazer", P, lin(BLAZER_TRIM), "cloth", wrap=False, thick=0.004, ref=np.array([0, 0.1, 1.28]))

    # Collar: top edge on the neck side, outer edge resting on the shoulders.
    top = resample(
        [(0, 0.081, 1.490), (0.050, 0.063, 1.489), (0.073, 0.020, 1.480),
         (0.074, -0.020, 1.462), (0.067, -0.052, 1.436), (0.055, -0.085, 1.392)], 18)
    out = resample(
        [(0, 0.103, 1.452), (0.070, 0.084, 1.452), (0.112, 0.024, 1.463),
         (0.120, -0.026, 1.444), (0.110, -0.066, 1.424), (0.097, -0.088, 1.404)], 18)
    out[-7:, 1] = np.minimum(out[-7:, 1], front_y(out[-7:, 0], out[-7:, 2]) - 0.010)
    top[-5:, 1] = np.minimum(top[-5:, 1], front_y(top[-5:, 0], top[-5:, 2]) - 0.008)
    s = np.linspace(0, 1, 6)
    half = top[:, None] * (1 - s)[None, :, None] + out[:, None] * s[None, :, None]
    half[..., 2] += 0.010 * np.sin(np.pi * s)[None]
    half[..., 1] -= 0.004 * np.sin(np.pi * s)[None] * smooth(6, 14, np.arange(18))[:, None]
    P = np.vstack([mirrored(half)[:0:-1], half])
    loft("Blazer", P, lin(BLAZER_TRIM), "cloth", wrap=False, thick=0.005, ref=np.array([0, 0.0, 1.40]))

    # Flap pockets, chest welt, three buttons with the middle one fastened (C-03).
    for side in (1, -1):
        flap = np.array([(0.062, 0.955), (0.152, 0.965), (0.154, 0.922), (0.063, 0.912)]) * (side, 1)
        patch(flap, 0.006)
    patch(np.array([(0.078, 1.275), (0.128, 1.283), (0.129, 1.267), (0.079, 1.259)]), 0.005)
    for z in (1.145, 1.06, 0.975):
        x = 0.002 + (skirt_edge(z) + 0.006 if z < 1.03 else 0)
        a = np.linspace(0, 2 * np.pi, 12, endpoint=False)
        y = float(front_y(x, z)) - 0.004
        rings = [np.stack([x + r * np.cos(a), np.full(12, y - d), z + r * np.sin(a)], -1)
                 for r, d in ((0.0085, 0), (0.0085, 0.004), (0.006, 0.0055))]
        loft("Blazer", rings, lin(BUTTON), "leather", caps=(False, True), ref=np.array([x, y + 0.02, z]))


def patch(q, off):
    """Four-corner patch drawn in front view, wrapped onto the blazer front."""
    u = np.linspace(0, 1, 10)[None, :, None]
    v = np.linspace(0, 1, 4)[:, None, None]
    xz = (q[0] * (1 - u) + q[1] * u) * (1 - v) + (q[3] * (1 - u) + q[2] * u) * v
    P = np.stack([xz[..., 0], front_y(xz[..., 0], xz[..., 1]) - off, xz[..., 1]], -1)
    loft("Blazer", P, lin(BLAZER_TRIM), "cloth", wrap=False, thick=off * 0.9, ref=np.array([0, 0.1, 1.1]))


def build_sleeves():
    path = np.array([
        (0.135, 0.008, 1.384), (0.158, 0.008, 1.381), (0.178, 0.006, 1.356), (0.191, 0.006, 1.260),
        (0.207, 0.010, 1.150), (0.218, -0.006, 1.020), (0.226, -0.032, 0.905)])
    radii = np.array([(0.046, 0.056), (0.053, 0.066), (0.054, 0.068), (0.051, 0.061),
                      (0.046, 0.053), (0.042, 0.047), (0.039, 0.042)])
    for side in (1, -1):
        full = resample(path * (side, 1, 1), 26)
        rad = resample(radii, 26)
        z = full[:, 2]  # elbow and forearm creases
        crease = 1 + 0.045 * np.sin(z * 150) * gauss(z - 1.14, 0.05) + 0.03 * np.sin(z * 170) * gauss(z - 0.95, 0.04)
        tube("Blazer", full, rad * crease[:, None], lin(BLAZER), "cloth", seg=18, n=26)
        d = np.array([0.02 * side, -0.14, -1.0])
        d /= np.linalg.norm(d)
        w = full[-1]
        tube("Shirt", [w - d * 0.02, w + d * 0.006, w + d * 0.024], [(0.034, 0.038)] * 3, lin(SHIRT), "cloth", seg=18, n=4)
        build_hand(w + d * 0.018, d, side)


def build_hand(w, d, side):
    """Relaxed hand: palm toward the thigh, fingers half-curled (POSE-002, POSE-003)."""
    inw = np.array([-1.0 * side, 0, 0])
    inw -= d * (inw @ d)
    inw /= np.linalg.norm(inw)
    fwd = np.array([0, -1.0, 0])
    fwd -= d * (fwd @ d)
    fwd /= np.linalg.norm(fwd)
    c = lin(SKIN)

    def p(a, b, e=0.0):
        return w + d * a + fwd * b + inw * e

    tube("Hands", [p(0, 0), p(0.03, 0.002), p(0.062, 0.003), p(0.10, 0.001), p(0.112, 0.0)],
         [(0.023, 0.026), (0.020, 0.028), (0.017, 0.038), (0.014, 0.038), (0.010, 0.034)], c, "skin",
         seg=14, n=12, ref_dir=fwd)
    for k, (b, ln) in enumerate([(0.028, 0.072), (0.0095, 0.080), (-0.009, 0.075), (-0.027, 0.060)]):
        tube("Hands", [p(0.098, b, 0.001), p(0.098 + ln * 0.45, b * 1.02, 0.004 + 0.002 * k),
              p(0.098 + ln * 0.8, b * 0.98, 0.014 + 0.003 * k), p(0.098 + ln * 0.97, b * 0.95, 0.026 + 0.004 * k)],
             [0.0098, 0.0092, 0.0084, 0.005], c, "skin", seg=8, n=8, ref_dir=fwd)
    tube("Hands", [p(0.030, 0.022, 0.004), p(0.062, 0.042, 0.012), p(0.092, 0.050, 0.018), p(0.116, 0.048, 0.022)],
         [0.013, 0.0125, 0.0098, 0.005], c, "skin", seg=8, n=8, ref_dir=inw)


def build_shirt_and_tie():
    z = np.linspace(0.98, 1.474, 24)
    th = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    P = [ring(zz, *row[:5], th) for zz, row in zip(z, torso_at(z, 0.013))]
    loft("Shirt", P, lin(SHIRT), "cloth", caps=(False, True))

    # Standing collar with points, above the blazer collar (OUTFIT-003).
    top = resample([(0, 0.070, 1.512), (0.043, 0.053, 1.511), (0.060, 0.012, 1.504),
                    (0.054, -0.028, 1.493), (0.033, -0.055, 1.484), (0.005, -0.069, 1.477)], 14)
    out = resample([(0, 0.073, 1.484), (0.048, 0.056, 1.482), (0.068, 0.012, 1.476),
                    (0.064, -0.034, 1.458), (0.052, -0.066, 1.440), (0.034, -0.088, 1.422)], 14)
    s = np.linspace(0, 1, 5)
    half = top[:, None] * (1 - s)[None, :, None] + out[:, None] * s[None, :, None]
    half[..., 1] -= 0.004 * np.sin(np.pi * s)[None] * smooth(5, 12, np.arange(14))[:, None]
    P = np.vstack([mirrored(half)[:0:-1], half])
    loft("Shirt", P, lin(SHIRT), "cloth", wrap=False, thick=0.0035, ref=np.array([0, 0, 1.47]))

    # Tie: four-in-hand knot and blade (dark, OUTFIT-001).
    keys = np.array([  # z, half-width, offset from the shirt
        (1.484, 0.0190, 0.020), (1.474, 0.0200, 0.026), (1.452, 0.0140, 0.025), (1.446, 0.0110, 0.013),
        (1.438, 0.0140, 0.014), (1.40, 0.0190, 0.012), (1.32, 0.0260, 0.010), (1.24, 0.0320, 0.008),
        (1.15, 0.0360, 0.003)])
    zs = np.concatenate([np.linspace(1.484, 1.436, 13), np.linspace(1.425, 1.15, 14)])
    k = pchip(-keys[:, 0], keys, -zs)
    s = np.linspace(-1, 1, 9)
    x = k[:, 1:2] * s[None]
    y = front_y(0.0, k[:, 0], 0.013)[:, None] - k[:, 2:3] * (1 - 0.55 * np.abs(s[None]) ** 2.5)
    P = np.stack([x, y, np.broadcast_to(k[:, 0:1], x.shape)], -1)
    loft("Tie", P, lin(TIE), "cloth", wrap=False, thick=0.004, ref=np.array([0, 0.1, 1.3]))


# --- trousers and shoes ------------------------------------------------------


def build_trousers():
    th = np.linspace(0, 2 * np.pi, 32, endpoint=False)
    pelvis = resample([(0.790, 0.050, 0.030, 0.040, 0.000, 2.0), (0.815, 0.100, 0.058, 0.078, 0.002, 2.0), (0.86, 0.150, 0.084, 0.108, 0.004, 2.3),
                       (0.93, 0.152, 0.093, 0.106, 0.004, 2.3), (1.03, 0.134, 0.088, 0.092, 0.003, 2.3)], 10)
    loft("Trousers", [ring(*r, th) for r in pelvis], lin(TROUSERS), "cloth", caps=(True, False))
    #  z      cx     half-w front  back   cy
    leg = resample([
        (0.93, 0.076, 0.074, 0.088, 0.100, 0.004), (0.84, 0.080, 0.078, 0.089, 0.102, 0.004),
        (0.74, 0.083, 0.074, 0.083, 0.090, 0.002), (0.62, 0.085, 0.064, 0.074, 0.074, 0.000),
        (0.50, 0.088, 0.055, 0.063, 0.059, 0.000), (0.40, 0.091, 0.052, 0.053, 0.063, 0.005),
        (0.28, 0.094, 0.049, 0.048, 0.060, 0.009), (0.17, 0.096, 0.045, 0.047, 0.052, 0.010),
        (0.098, 0.096, 0.046, 0.051, 0.050, 0.010), (0.084, 0.096, 0.045, 0.050, 0.049, 0.010)], 40)
    for side in (1, -1):
        P = []
        for z, cx, a, f, b, cy in leg:
            R = ring(z, a, f, b, cy, 2.15, th)
            d = R - np.array([0, cy, z])
            fold = (0.030 * np.sin(z * 105 + 2 * np.cos(th)) * gauss(z - 0.47, 0.07)
                    + 0.035 * np.sin(z * 130 + 1.5 * np.sin(th + 1)) * gauss(z - 0.13, 0.055)
                    + 0.020 * np.sin(z * 70 + 3 * np.sin(th)) * gauss(z - 0.78, 0.06))
            R = R + d * fold[:, None]
            R[:, 0] += cx
            P.append(R * (side, 1, 1))
        # Turn the hem inward so the opening has an edge.
        c = np.array([0.096 * side, 0.010, 0])
        P.append((P[-1] - c) * (0.86, 0.86, 1) + c + (0, 0, 0.012))
        loft("Trousers", P, lin(TROUSERS), "cloth")
        build_shoe(side)


def build_shoe(side):
    """Plain low-cut black shoe with a tapered toe; the ankle is black too (G-08)."""
    A = np.linspace(0, 2 * np.pi, 22, endpoint=False)
    up = np.maximum(np.sin(A), 0)
    rows = resample([  # y, half-width, height, x shift
        (0.078, 0.010, 0.030, 0.0), (0.074, 0.026, 0.060, 0.0), (0.050, 0.036, 0.082, 0.0),
        (0.010, 0.037, 0.092, 0.0), (-0.030, 0.037, 0.086, -0.001), (-0.075, 0.042, 0.062, -0.002),
        (-0.120, 0.044, 0.047, -0.003), (-0.160, 0.037, 0.037, -0.006), (-0.188, 0.024, 0.029, -0.008),
        (-0.202, 0.008, 0.018, -0.009)], 22)
    ang = math.radians(9)  # toes slightly out
    rot = np.array([[math.cos(ang), -math.sin(ang), 0], [math.sin(ang), math.cos(ang), 0], [0, 0, 1]])
    upper, sole = [], []
    for y, w, h, xs in rows:
        spring = 0.006 * float(smooth(-0.12, -0.20, y)) if y > -0.2 else 0.006
        x = spow(np.cos(A), 0.8)
        upper.append(np.stack([w * x + xs, np.full(len(A), y), 0.012 + spring + (h - 0.012) * up**0.75], -1))
        sole.append(np.stack([(w + 0.004) * x + xs, np.full(len(A), y * 1.02), spring + 0.015 * (up > 0)], -1))
    for G in (upper, sole):
        G = np.array(G) @ rot.T * (side, 1, 1) + (0.097 * side, 0, 0)
        loft("Shoes", G, lin(LEATHER), "leather", caps=(True, True))
    tube("Shoes", [(0.096 * side, 0.016, 0.05), (0.096 * side, 0.012, 0.13)], [(0.034, 0.040)] * 2,
         lin(LEATHER), "cloth", seg=14, n=3)


# --- head (CHAR-001 front, CHAR-002 right profile) ---------------------------

#    front    back   half-w  z front z back  exponent
HEAD = np.array([
    (-0.046, 0.072, 0.060, 1.420, 1.440, 2.0),
    (-0.044, 0.064, 0.0535, 1.465, 1.490, 2.0),
    (-0.046, 0.064, 0.0530, 1.494, 1.535, 2.0),
    (-0.066, 0.068, 0.0565, 1.503, 1.552, 2.0),
    (-0.088, 0.071, 0.0565, 1.507, 1.560, 2.05),
    (-0.0965, 0.074, 0.0585, 1.517, 1.566, 2.1),
    (-0.0960, 0.084, 0.0635, 1.543, 1.580, 2.15),
    (-0.0950, 0.096, 0.0690, 1.573, 1.600, 2.2),
    (-0.0935, 0.104, 0.0745, 1.603, 1.622, 2.2),
    (-0.0915, 0.108, 0.0755, 1.632, 1.642, 2.25),
    (-0.0940, 0.108, 0.0760, 1.656, 1.662, 2.25),
    (-0.0905, 0.104, 0.0750, 1.688, 1.690, 2.2),
    (-0.0780, 0.091, 0.0670, 1.716, 1.716, 2.1),
    (-0.0500, 0.060, 0.0460, 1.736, 1.736, 2.0),
    (-0.0020, 0.006, 0.0020, 1.743, 1.743, 2.0),
])

EYE_Z, EYE_X, MOUTH_Z = 1.628, 0.0310, 1.5445


def face_offset(x, z):
    """Forward displacement of the face (meters), in front view."""
    ax = np.abs(x)
    f = np.zeros_like(x)
    # Nose: straight bridge, rounded tip, wings (CHAR-002).
    prof = pchip([1.560, 1.571, 1.577, 1.585, 1.600, 1.622, 1.640, 1.656],
                 [0.0, 0.004, 0.019, 0.0255, 0.0205, 0.0125, 0.0070, 0.0], z)
    width = pchip([1.560, 1.580, 1.600, 1.630, 1.656], [0.0120, 0.0120, 0.0105, 0.0090, 0.013], z)
    f += prof * gauss(x, width)
    f += 0.0060 * gauss(ax - 0.0125, 0.0055) * gauss(z - 1.5795, 0.0065)
    # Eye sockets, brow ridge, lids over the eyeball.
    f -= 0.0085 * gauss(ax - 0.030, 0.0175) * gauss(z - 1.630, 0.0125)
    f += 0.0030 * gauss(ax - 0.030, 0.022) * gauss(z - 1.651, 0.0085)
    f += 0.0040 * gauss(ax - EYE_X, 0.011) * gauss(z - EYE_Z, 0.0085)
    # Cheekbones, the hollow under them, muzzle, lips, chin.
    f += 0.0030 * gauss(ax - 0.044, 0.016) * gauss(z - 1.598, 0.015)
    f -= 0.0030 * gauss(ax - 0.044, 0.014) * gauss(z - 1.555, 0.018)
    f += 0.0045 * gauss(x, 0.026) * gauss(z - 1.547, 0.017)
    f += 0.0055 * gauss(x, 0.017) * gauss(z - 1.5505, 0.0052)
    f += 0.0060 * gauss(x, 0.0165) * gauss(z - 1.5375, 0.0058)
    f -= 0.0030 * gauss(x, 0.020) * gauss(z - MOUTH_Z, 0.0022)
    f -= 0.0035 * gauss(x, 0.018) * gauss(z - 1.5275, 0.0048)
    f += 0.0055 * gauss(x, 0.018) * gauss(z - 1.5145, 0.0095)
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
    z = zf + (zb - zf) * np.clip((y - F) / (B - F), 0, 1)
    y = y - face_offset(x, z) * smooth(0.0, 0.5, c) * smooth(3.2, 4.0, kr)
    return np.stack([x, y, z], -1).reshape(k.shape + (3,))


def hairline(th):
    """Ring key where hair starts: straight front, temple corner, side fade, nape."""
    return pchip([0, 0.62, 0.80, 1.05, 1.35, 1.75, 2.2, np.pi],
                 [11.62, 11.55, 11.0, 9.4, 8.0, 7.2, 6.2, 5.0], np.abs(th))


def build_head():
    u = np.linspace(-1, 1, 76, endpoint=False)
    th = np.pi * (0.42 * u + 0.58 * u**3)  # denser at the face
    k = np.concatenate([np.linspace(0, 3, 7)[:-1], np.linspace(3, 12, 50)[:-1], np.linspace(12, 14, 9)])
    K, TH = np.meshgrid(k, th, indexing="ij")
    P = head_points(K, TH)
    skin, hair = lin(SKIN), lin(HAIR)
    x, z = P[..., 0], P[..., 2]
    # Soft warmth on cheeks and nose.
    warm = smooth(0, 0.6, np.cos(TH)) * (
        0.35 * gauss(np.abs(x) - 0.040, 0.018) * gauss(z - 1.595, 0.016) + 0.4 * gauss(x, 0.012) * gauss(z - 1.585, 0.012))
    col = skin * (1 + warm[..., None] * np.array([0.04, -0.16, -0.18]))
    # Nostrils and the shadow under the nose.
    under = smooth(0, 0.6, np.cos(TH)) * gauss(np.abs(x) - 0.0075, 0.0065) * gauss(z - 1.5715, 0.0035)
    col = col * (1 - 0.55 * under[..., None])
    # Side fade: skin to hair over the temple and nape (CHAR-002).
    span = 0.25 + 1.7 * smooth(0.75, 1.3, np.abs(TH)) + 0.8 * smooth(1.6, 2.6, np.abs(TH))
    dens = smooth(0, 1, (K - hairline(TH)) / span)[..., None] * 0.94
    col = col * (1 - dens) + hair * dens
    V, F = loft("Head", P, col.reshape(-1, 3), "skin")
    bvh = BVHTree.FromPolygons([Vector(v) for v in V], F)

    def project(x, z, off):
        hit = bvh.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))[0]
        return (x, (hit.y if hit else -0.09) - off, z)

    def strip(upper, lower, off, color, mat, cols=3):
        """Band between two curves (x, z) in front view, wrapped onto the face."""
        s = np.linspace(0, 1, cols)
        G = [[project(*(np.array(a) * (1 - t) + np.array(b) * t), off) for t in s] for a, b in zip(upper, lower)]
        loft("Face", np.array(G), lin(color), mat, wrap=False, ref=np.array([0, 0.05, 1.6]))

    for side in (1, -1):
        s = np.linspace(0, 1, 13)
        ex = (0.0168 + 0.0284 * s) * side
        base = EYE_Z - 0.0008 + 0.0018 * s
        lid = base + 0.0064 * np.sin(np.pi * s) ** 0.8
        low = base - 0.0046 * np.sin(np.pi * s) ** 0.9
        strip(list(zip(ex, lid)), list(zip(ex, low)), 0.0006, EYE_WHITE, "skin")
        # Iris clipped by the lids.
        a = np.linspace(0, 1, 11)
        ix = (EYE_X - 0.0076 + 0.0152 * a) * side
        h = 0.0078 * np.sqrt(np.maximum(0, 1 - (2 * a - 1) ** 2))
        top = np.minimum(EYE_Z + 0.0006 + h, np.interp(np.abs(ix), np.abs(ex), lid))
        bot = np.maximum(EYE_Z + 0.0006 - h, np.interp(np.abs(ix), np.abs(ex), low))
        strip(list(zip(ix, top)), list(zip(ix, bot)), 0.0011, IRIS, "cloth")
        # Upper lash line and straight brow (CHAR-001).
        thick = 0.0030 * np.sin(np.pi * (0.12 + 0.80 * s))
        strip(list(zip(ex, lid + thick)), list(zip(ex, lid - 0.0004)), 0.0014, HAIR, "hair")
        bx = (0.0130 + 0.0375 * s) * side
        bz = 1.6485 + 0.0022 * smooth(0, 0.7, s) - 0.0040 * smooth(0.65, 1, s)
        bt = 0.0040 * (1 - 0.65 * smooth(0.45, 1, s)) * (0.75 + 0.25 * smooth(0, 0.15, s))
        strip(list(zip(bx, bz + bt)), list(zip(bx, bz - bt)), 0.0022, HAIR, "hair")

        # Ear: rim around a shallow bowl, tilted back.
        a = np.linspace(0, 2 * np.pi, 20, endpoint=False)
        tilt = math.radians(-14)
        G = []
        for r, out in ((1.0, 0.000), (1.05, 0.006), (0.96, 0.0100), (0.80, 0.0090), (0.60, 0.0040), (0.25, 0.0025)):
            ey = r * np.cos(a) * (0.0165 + 0.0025 * np.sin(a))
            ez = r * np.sin(a) * 0.0275
            yy = 0.0170 + ey * math.cos(tilt) - ez * math.sin(tilt)
            zz = 1.6130 + ey * math.sin(tilt) + ez * math.cos(tilt)
            xx = 0.0715 + out + 0.16 * (yy - 0.004) + 0.05 * (zz - 1.61)
            G.append(np.stack([xx * side, yy, zz], -1))
        shade = np.repeat(np.array([1, 1, 1, 0.95, 0.75, 0.6]), 20)[:, None]
        loft("Head", np.array(G), skin * shade, "skin", caps=(False, True), ref=np.array([0.03 * side, 0.02, 1.61]))

    # Lips and mouth line.
    s = np.linspace(-1, 1, 17)
    mx = 0.0245 * s
    mid = MOUTH_Z + 0.0018 * s**2 - 0.0006 * np.cos(s * 6) * (np.abs(s) < 0.55)
    top = mid + 0.0082 * (1 - np.abs(s) ** 1.6) - 0.0016 * gauss(s, 0.16)
    bot = mid - 0.0104 * (1 - np.abs(s) ** 2.0)
    strip(list(zip(mx, top)), list(zip(mx, mid)), 0.0005, LIP_UPPER, "skin", cols=4)
    strip(list(zip(mx, mid)), list(zip(mx, bot)), 0.0005, LIP_LOWER, "skin", cols=4)
    line = 0.0009 * (1 - 0.5 * np.abs(s))
    strip(list(zip(mx, mid + line)), list(zip(mx, mid - line)), 0.0010, MOUTH, "skin", cols=2)


def build_hair():
    """Fuller top over faded sides; has to work without the hat (CHAR-001)."""
    th = np.linspace(-np.pi, np.pi, 80, endpoint=False)
    edge = pchip([0, 0.60, 0.82, 1.1, 1.6, 2.2, np.pi], [11.55, 11.50, 11.05, 10.7, 10.35, 9.7, 9.3], np.abs(th))
    edge = edge + 0.10 * np.sin(th * 13) + 0.06 * np.sin(th * 23 + 1)
    P = []
    for si in np.linspace(0, 1, 18):
        k = edge + (13.95 - edge) * si**0.9
        base = head_points(k, th)
        n = np.cross(head_points(k, th + 0.02) - base, head_points(np.minimum(k + 0.08, 14), th) - base)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        n = np.where((n * (base - [0, 0.01, 1.64])).sum(1, keepdims=True) < 0, -n, n)
        rise = smooth(0.0, 0.22, si)
        t = 0.0015 + rise * (0.004 + 0.005 * np.cos(th) ** 2 + 0.013 * smooth(0.25, 0.9, si))
        t = t + rise * 0.009 * gauss(th, 0.75) * (1 - 0.45 * smooth(0.5, 1, si))  # fuller front
        fade = 1 - 0.95 * smooth(0.55, 0.95, si)
        clump = 0.0020 * np.sin(th * 8 + si * 7) + 0.0020 * np.sin(th * 15 - si * 11 + 0.7) + 0.0014 * np.sin(th * 27 + si * 19)
        Q = base + n * (t + rise * fade * clump)[:, None]
        Q[:, 2] += rise * 0.006 * np.cos(th) * fade
        P.append(Q)
    loft("Hair", P, lin(HAIR), "hair", caps=(False, True), ref=np.array([0, 0.01, 1.62]))


# --- hat, a separate prop (OUTFIT-003 side, OUTFIT-002 top and band) ---------

HAT_ORIGIN = (0.0, 0.006, 1.686)
HAT_TILT = math.radians(-6)  # front of the brim higher than the back


def build_hat():
    """Local coordinates: origin at the center of the head opening."""
    th = np.linspace(0, 2 * np.pi, 64, endpoint=False)
    s, c = np.sin(th), -np.cos(th)  # th = 0 at the front (-Y)
    ai, bi = 0.0900, 0.1110
    ao, bo = 0.1560, 0.1740

    def brim(t, lift):
        a, b = ai + (ao - ai) * t, bi + (bo - bi) * t
        z = t**2 * (0.016 * s**2 + 0.012 * np.clip(c, 0, 1) ** 2 - 0.006 * np.clip(-c, 0, 1) ** 2) - 0.004 * t
        return np.stack([a * s, b * c, z + lift], -1)

    rows = [brim(t, 0.0) for t in np.linspace(0, 1, 7)]
    rows.append(brim(1.012, 0.002))
    rows += [brim(t, 0.0042) for t in np.linspace(1, 0.02, 8)]
    crown = resample([
        (0.0900, 0.1110, 0.006), (0.0885, 0.1090, 0.030), (0.0860, 0.1050, 0.060), (0.0820, 0.0990, 0.085),
        (0.0760, 0.0910, 0.102), (0.0640, 0.0780, 0.1125), (0.0440, 0.0560, 0.1155), (0.0220, 0.0290, 0.1150),
        (0.002, 0.003, 0.1150)], 20)
    for a, b, z in crown:
        x, y = a * s, b * c
        # Front pinch, then the lengthwise crease along the top; the back stays rounder.
        x = x * (1 - 0.30 * smooth(0.02, 0.085, -y) * smooth(0.045, 0.105, z))
        crease = 0.0235 * gauss(x, 0.026) * smooth(0.095, 0.115, z) * (1 - smooth(0.055, 0.095, np.abs(y + 0.01)))
        slope = (0.004 * smooth(0.0, 0.08, y) - 0.010 * smooth(0.02, 0.1, -y)) * smooth(0.05, 0.11, z)
        rows.append(np.stack([x, y, z - crease + slope], -1))
    P = np.array(rows)
    m, n = P.shape[:2]
    weave = 1 + 0.035 * np.where(np.add.outer(np.arange(m), np.arange(n)) % 2 == 0, 1, -1)
    weave = weave * np.where(np.arange(m) < 7, 1.04, 1.0)[:, None]  # underside of the brim
    col = np.clip(lin(STRAW) * weave[..., None], 0, 1)
    loft("Hat", P, col.reshape(-1, 3), "straw", caps=(False, True), ref=np.array([0, 0, 0.02]))
    B = []
    for z, g in ((0.005, 0.0), (0.006, 0.0025), (0.019, 0.0027), (0.033, 0.0025), (0.034, 0.0)):
        a, b = pchip(crown[:10, 2], crown[:10, :2], [z])[0]
        B.append(np.stack([(a + g) * s, (b + g) * c, np.full(len(th), z)], -1))
    loft("Hat", B, lin(BAND), "cloth", ref=np.array([0, 0, 0.017]))
    # Flat bow on the subject's left.
    u, v = np.meshgrid(np.linspace(-1, 1, 7), np.linspace(-1, 1, 4), indexing="ij")
    ty = 0.010 + 0.022 * u
    tz = 0.019 + 0.0125 * v * (0.72 + 0.28 * np.abs(u))
    tx = 0.0930 * np.sqrt(np.maximum(0.2, 1 - (ty / 0.112) ** 2)) + 0.0015
    loft("Hat", np.stack([tx, ty, tz], -1), lin(BAND), "cloth", wrap=False, thick=0.004, ref=np.array([0, 0, 0.02]))


# --- assembly ----------------------------------------------------------------

ROUGHNESS = {"skin": 0.72, "hair": 0.62, "cloth": 0.92, "leather": 0.38, "straw": 0.85}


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
    V, F, C, M, slots, base = [], [], [], [], [], 0
    for v, f, c, mat in parts:
        if mat not in slots:
            slots.append(mat)
        V.append(v)
        C.append(c)
        F += [tuple(int(i) + base for i in q) for q in f]
        M += [slots.index(mat)] * len(f)
        base += len(v)
    return np.vstack(V), F, np.vstack(C), M, slots


def occlusion(V, F, occluders, rays=40, reach=0.16, strength=0.62):
    """Per-vertex ambient occlusion, baked into the vertex colors. Deterministic."""
    SV, SF, base = [], [], 0
    for v, f in occluders:
        SV += v.tolist()
        SF += [tuple(i + base for i in q) for q in f]
        base += len(v)
    bvh = BVHTree.FromPolygons(SV, SF)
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


def assemble():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = materials()
    link = bpy.context.scene.collection.objects.link
    root = bpy.data.objects.new("Character", None)
    link(root)
    meshes = {name: merge(parts) for name, parts in PARTS.items()}
    # The hat is removable, so it never darkens the head and is shaded on its own.
    body = [(V, F) for name, (V, F, *_) in meshes.items() if name != "Hat"]
    for name, (V, F, C, M, slots) in meshes.items():
        me = bpy.data.meshes.new(name)
        me.from_pydata(V.tolist(), [], F)
        me.polygons.foreach_set("material_index", M)
        for s in slots:
            me.materials.append(mats[s])
        ao = occlusion(V, F, [(V, F)], strength=0.4) if name == "Hat" else occlusion(V, F, body)
        col = np.ones((len(V), 4))
        col[:, :3] = np.clip(C * ao[:, None], 0, 1)
        attr = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        attr.data.foreach_set("color", col.ravel())
        me.color_attributes.active_color = attr
        me.update()
        ob = bpy.data.objects.new(name, me)
        link(ob)
        ob.parent = root
        if name == "Hat":
            ob.matrix_world = Matrix.Translation(HAT_ORIGIN) @ Matrix.Rotation(HAT_TILT, 4, "X")
        # Smooth, but keep cloth and shoe edges crisp at hard angles.
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(58))


def export(path):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=os.path.abspath(path), export_format="GLB", use_selection=True, export_yup=True,
        export_animations=False, export_texcoords=False, export_vertex_color="ACTIVE",
        export_extras=False, export_cameras=False, export_lights=False)


# --- review renders -----------------------------------------------------------


def render_views(out_dir):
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

    def shot(name, deg, target_z, dist, size, hat=True):
        # 0 = front; positive turns toward the subject's right side (-X).
        a = math.radians(deg)
        target = Vector((0, 0, target_z))
        cam.location = target + Vector((-math.sin(a) * dist, -math.cos(a) * dist, 0))
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.resolution_x, sc.render.resolution_y = size
        bpy.data.objects["Hat"].hide_render = not hat
        sc.render.filepath = os.path.join(os.path.abspath(out_dir), name + ".png")
        bpy.ops.render.render(write_still=True)

    views = (("front", 0), ("right-profile", 90), ("three-quarter", 40), ("back", 180))
    for n, deg in views:
        shot(f"body-{n}", deg, 0.92, 5.0, (480, 860))
    for n, deg in views[:3]:
        shot(f"head-{n}", deg, 1.63, 1.45, (640, 640))
        shot(f"head-no-hat-{n}", deg, 1.62, 1.3, (640, 640), hat=False)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--glb")
    ap.add_argument("--renders")
    args = ap.parse_args(argv)
    for step in (build_head, build_hair, build_hat, build_blazer, build_sleeves, build_shirt_and_tie, build_trousers):
        step()
    assemble()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    print("CHARACTER triangles", sum(len(p.vertices) - 2 for o in meshes for p in o.data.polygons))
    if args.glb:
        export(args.glb)
    if args.renders:
        render_views(args.renders)


main()
