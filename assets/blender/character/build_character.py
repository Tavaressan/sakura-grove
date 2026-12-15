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
SKIN = "#d3a17d"
LIP_UPPER = "#b4735f"
LIP_LOWER = "#bf8270"
MOUTH = "#7f4a3d"
HAIR = "#1d1714"
HAIR_LIGHT = "#362a24"
BLAZER = "#5a4b3f"  # owner decision on C-01: neutral dark brown
BLAZER_TRIM = "#645447"
SHIRT = "#f3f0e8"
TIE = "#2a2e31"
TROUSERS = "#76797f"  # a little cool: the afternoon light warms it
LEATHER = "#1a1715"
STRAW = "#ece2c8"
BAND = "#211d1b"
BUTTON = "#8a5f42"
EYE_WHITE = "#e9e2d6"
IRIS = "#3a2417"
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

PARTS = {}  # object name -> list of (verts, faces, colors, material, weights)
BIND = rig.torso  # weight function given to the parts being built


def bind(weights):
    global BIND
    BIND = weights


def add(obj, verts, faces, color, mat):
    verts = np.asarray(verts, float).reshape(-1, 3)
    col = np.asarray(color, float)
    if col.ndim == 1:
        col = np.repeat(col[None], len(verts), axis=0)
    PARTS.setdefault(obj, []).append((verts, faces, col, mat, BIND(verts)))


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


def loft(obj, P, color, mat, wrap=True, caps=(False, False), thick=0.0, ref=None, lining=None):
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
    bind(rig.torso)
    P = []
    for z, a, f, b, cy, n in resample(TORSO, 42):
        w = min(v_edge(z) if z >= V_BOTTOM else skirt_edge(z), a * 0.95)
        lap = 0.012 * smooth(0.94, 1.05, z) * (1 - smooth(1.155, 1.19, z))
        t_right = math.asin((w / a) ** (n / 2))
        t_left = math.asin((abs(w - lap) / a) ** (n / 2)) * np.sign(w - lap)
        # From the left front edge (+X), around the back, to the right front edge.
        th = np.linspace(t_left, 2 * np.pi - t_right, 56)
        R = ring(z, a, f, b, cy, n, th)
        d = R - np.array([0, cy, z])
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        off = 0.33 * lap * (1 - smooth(0.0, 0.25, th - t_left))  # left over right
        off = off - 0.0035 * gauss(th - np.pi, 0.07) * smooth(0.79, 1.0, z)  # back seam
        # Soft drag folds toward the fastened button and loose cloth at the hip.
        front = gauss(np.minimum(th, 2 * np.pi - th) - 0.75, 0.5)
        off += 0.0026 * front * gauss(z - 1.06, 0.09) * np.sin(z * 110 + 5 * np.cos(th))
        off += 0.003 * np.sin(th * 5 + 1.0) * (1 - smooth(0.80, 0.98, z))
        P.append(R + d * off[:, None])
    P = np.array(P)
    front = np.minimum(np.arange(56), np.arange(56)[::-1])[None]
    lining = (P[..., 2] < 0.87) | (P[..., 2] > 1.43) | (front < 6)
    loft("Blazer", P, lin(BLAZER), "cloth", wrap=False, thick=0.005, lining=lining)

    # Lapels: notched, rolling from the top button (OUTFIT-001, OUTFIT-003).
    for side in (1, -1):
        t = np.linspace(0, 1, 18)
        s = np.linspace(0, 1, 7)
        z0 = V_BOTTOM - 0.012 + (1.392 - V_BOTTOM + 0.012) * t
        width = pchip([0, 0.12, 0.5, 0.85, 1.0], [0.006, 0.022, 0.052, 0.074, 0.080], t)
        x = v_edge(z0)[:, None] + width[:, None] * s[None] - 0.003
        z = z0[:, None] + 0.003 * s[None] * t[:, None] ** 4
        y = front_y(x, z) - (0.007 + 0.005 * np.sin(np.pi * s * 0.75)[None])
        P = np.stack([x * side, y, z], -1)
        loft("Blazer", P, lin(BLAZER_TRIM), "cloth", wrap=False, thick=0.004, ref=np.array([0, 0.1, 1.28]))

    # Collar: top edge on the neck side, outer edge resting on the shoulders.
    top = resample(
        [(0, 0.081, 1.490), (0.050, 0.063, 1.489), (0.073, 0.020, 1.480),
         (0.074, -0.020, 1.462), (0.066, -0.054, 1.432), (0.054, -0.086, 1.384)], 18)
    out = resample(
        [(0, 0.103, 1.452), (0.070, 0.084, 1.452), (0.112, 0.024, 1.463),
         (0.121, -0.026, 1.446), (0.114, -0.064, 1.430), (0.099, -0.086, 1.412)], 18)
    out[-7:, 1] = np.minimum(out[-7:, 1], front_y(out[-7:, 0], out[-7:, 2]) - 0.012)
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
        a = np.linspace(0, 2 * np.pi, 10, endpoint=False)
        y = float(front_y(x, z)) - 0.004
        rings = [np.stack([x + r * np.cos(a), np.full(10, y - d), z + r * np.sin(a)], -1)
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
        bind(rig.arm(side))
        full = resample(path * (side, 1, 1), 26)
        rad = resample(radii, 26)
        z = full[:, 2]  # elbow and forearm creases
        crease = 1 + 0.045 * np.sin(z * 140) * gauss(z - 1.14, 0.06) + 0.03 * np.sin(z * 150) * gauss(z - 0.95, 0.04)
        tube("Blazer", full, rad * crease[:, None], lin(BLAZER), "cloth", seg=16, n=26)
        d = rig.hand_frame(side)[:, 0]
        w = full[-1]
        tube("Shirt", [w - d * 0.02, w + d * 0.006, w + d * 0.024], [(0.034, 0.038)] * 3, lin(SHIRT), "cloth", seg=16, n=4)
        build_hand(side)


#     a      center  half   back    front
PALM = np.array([
    (-0.022, 0.000, 0.0265, 0.0190, 0.0190), (0.000, 0.000, 0.0265, 0.0180, 0.0180),
    (0.014, 0.001, 0.0285, 0.0172, 0.0180), (0.035, 0.0015, 0.0345, 0.0165, 0.0165),
    (0.060, 0.0005, 0.0390, 0.0155, 0.0150), (0.085, -0.001, 0.0395, 0.0140, 0.0135),
    (0.110, -0.002, 0.0390, 0.0120, 0.0130)])

# Rings along a finger: bone lengths from the knuckle (1 and 2 are its joints) plus an
# offset in meters, then the radii across, toward the back and toward the palm.
FINGER_RINGS = (
    (0.76, 0, 0.0093, 0.0092, 0.0096), (1, -0.0060, 0.0091, 0.0094, 0.0090), (1, 0, 0.0094, 0.0098, 0.0078),
    (1, 0.0060, 0.0089, 0.0090, 0.0086), (1.5, 0, 0.0084, 0.0080, 0.0090), (2, -0.0050, 0.0082, 0.0078, 0.0079),
    (2, 0, 0.0083, 0.0079, 0.0071), (2, 0.0050, 0.0080, 0.0073, 0.0078), (2.45, 0, 0.0077, 0.0067, 0.0086),
    (2.76, 0, 0.0068, 0.0057, 0.0074), (2.94, 0, 0.0046, 0.0037, 0.0048))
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
    e += 0.0075 * gauss(a - 0.040, 0.024) * gauss(b - 0.017, 0.013)  # ball of the thumb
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
                p[2] -= (1 - fit) * (0.0026 * size[k] * knuckle + 0.0009 * gauss(p[1] - at[k, 1], 0.004) * smooth(0.035, 0.07, p[0]))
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
                    tint = (0.97, 0.90, 0.89) if s[j] > 0.3 else (0.96, 0.94, 0.94)
                elif x > 2.3:
                    tint = (1.10, 1.06, 1.08) if s[j] > 0.9 else (1.02, 0.95, 0.94)  # nail, fingertip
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
                    (0.054, -0.028, 1.493), (0.033, -0.055, 1.484), (0.005, -0.069, 1.477)], 14)
    out = resample([(0, 0.073, 1.484), (0.048, 0.056, 1.482), (0.068, 0.012, 1.476),
                    (0.064, -0.034, 1.458), (0.052, -0.066, 1.440), (0.034, -0.088, 1.422)], 14)
    s = np.linspace(0, 1, 5)
    half = top[:, None] * (1 - s)[None, :, None] + out[:, None] * s[None, :, None]
    half[..., 1] -= 0.004 * np.sin(np.pi * s)[None] * smooth(5, 12, np.arange(14))[:, None]
    P = np.vstack([mirrored(half)[:0:-1], half])
    loft("Shirt", P, lin(SHIRT), "cloth", wrap=False, thick=0.0035, ref=np.array([0, 0, 1.47]))

    # Tie: a four-in-hand knot, then the blade with a dimple under it (OUTFIT-001).
    th = np.linspace(0, 2 * np.pi, 14, endpoint=False)
    knot = resample([  # z, half-width, half-depth, y
        (1.482, 0.0110, 0.0050, -0.0600), (1.478, 0.0165, 0.0080, -0.0640), (1.468, 0.0168, 0.0100, -0.0700),
        (1.456, 0.0140, 0.0098, -0.0765), (1.448, 0.0115, 0.0080, -0.0810), (1.445, 0.0090, 0.0055, -0.0815)], 10)
    P = [np.stack([w * spow(np.sin(th), 0.75) + 0.0015, y - d * spow(np.cos(th), 0.75), np.full(14, z)], -1) for z, w, d, y in knot]
    loft("Tie", P, lin(TIE) * 1.15, "cloth", caps=(True, True))
    keys = np.array([  # z, half-width, offset from the shirt
        (1.449, 0.0105, 0.030), (1.436, 0.0135, 0.022), (1.40, 0.0185, 0.013), (1.32, 0.0255, 0.010),
        (1.24, 0.0315, 0.008), (1.15, 0.0360, 0.003)])
    zs = np.linspace(1.449, 1.15, 20)
    k = pchip(-keys[:, 0], keys, -zs)
    s = np.linspace(-1, 1, 9)
    x = k[:, 1:2] * s[None]
    dimple = 0.0035 * gauss(s[None], 0.25) * gauss(k[:, 0:1] - 1.43, 0.028)
    y = front_y(0.0, k[:, 0], 0.013)[:, None] - k[:, 2:3] * (1 - 0.45 * np.abs(s[None]) ** 2.5) + dimple
    P = np.stack([x, y, np.broadcast_to(k[:, 0:1], x.shape)], -1)
    loft("Tie", P, lin(TIE), "cloth", wrap=False, thick=0.004, ref=np.array([0, 0.1, 1.3]))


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
            behind = 0.35 + 0.65 * smooth(0.3, -0.6, c)
            fold = (0.035 * np.sin(z * 85 + 2.2 * np.cos(lean)) * gauss(z - 0.48, 0.075) * behind
                    + 0.030 * np.sin(z * 75 - 2.5 * lean) * gauss(z - 0.765, 0.045))
            # One break over the instep: the front caves in and then bulges onto the shoe.
            fold += 0.085 * (gauss(z - 0.098, 0.020) - gauss(z - 0.142, 0.024)) * smooth(0.1, 0.9, np.cos(lean - 0.2))
            fold += 0.020 * np.sin(z * 110 + 2 * np.sin(lean)) * gauss(z - 0.16, 0.05) * smooth(0.4, -0.4, c)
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
        # Three strips that share no vertices: the edges between them are the hard creases.
        for strip in (slice(0, 8), slice(7, 22), slice(21, 29)):
            loft("Trousers", P[:, strip], lin(TROUSERS), "cloth", wrap=False, ref=centers)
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
    for G in (upper, sole):
        G = np.array(G) @ rot.T * (side, 1, 1) + (0.097 * side, 0, 0)
        loft("Shoes", G, lin(LEATHER), "leather", caps=(True, True))
    tube("Shoes", [(0.096 * side, 0.016, 0.05), (0.096 * side, 0.012, 0.13)], [(0.034, 0.040)] * 2,
         lin(LEATHER), "cloth", seg=14, n=3)


# --- head (CHAR-001 front, CHAR-002 right profile) ---------------------------

#    front    back   half-w  z front z back  exponent
HEAD = np.array([
    (-0.022, 0.066, 0.0560, 1.420, 1.440, 2.0),
    (-0.034, 0.064, 0.0510, 1.465, 1.490, 2.0),
    (-0.045, 0.064, 0.0500, 1.490, 1.533, 2.0),
    (-0.065, 0.067, 0.0495, 1.5030, 1.552, 2.0),
    (-0.086, 0.070, 0.0510, 1.5075, 1.560, 1.9),
    (-0.0960, 0.074, 0.0525, 1.517, 1.566, 1.85),
    (-0.0960, 0.084, 0.0575, 1.541, 1.580, 1.9),
    (-0.0945, 0.096, 0.0640, 1.570, 1.600, 2.05),
    (-0.0935, 0.104, 0.0700, 1.600, 1.622, 2.1),
    (-0.0920, 0.108, 0.0728, 1.630, 1.642, 2.2),
    (-0.0945, 0.108, 0.0740, 1.655, 1.662, 2.25),
    (-0.0915, 0.104, 0.0735, 1.688, 1.690, 2.2),
    (-0.0780, 0.091, 0.0670, 1.716, 1.716, 2.1),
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
    f = np.zeros_like(x)
    # Nose: a narrow ridge over a wide base, so the bridge melts into the cheeks
    # instead of reading as a column; rounded tip and wings (CHAR-002).
    prof = pchip([1.571, 1.5755, 1.5795, 1.585, 1.590, 1.597, 1.611, 1.626, 1.640, 1.652],
                 [0.0, 0.0050, 0.0160, 0.0240, 0.0256, 0.0228, 0.0155, 0.0085, 0.0040, 0.0], z)
    ridge = pchip([1.571, 1.587, 1.600, 1.625, 1.650], [0.0100, 0.0098, 0.0078, 0.0064, 0.0090], z)
    base = pchip([1.571, 1.587, 1.610, 1.650], [0.0150, 0.0165, 0.0155, 0.0180], z)
    f += prof * (0.62 * gauss(x, ridge) + 0.38 * gauss(x, base))
    f += 0.0075 * gauss(ax - 0.0135, 0.0052) * gauss(z - 1.5845, 0.0062)
    f -= 0.0018 * gauss(ax - 0.0215, 0.0040) * gauss(z - 1.5850, 0.0080)
    # Eye sockets, brow ridge, eyeball.
    f -= 0.0070 * gauss(ax - 0.029, 0.0175) * gauss(z - 1.6320, 0.0120)
    f += 0.0022 * gauss(ax - 0.029, 0.021) * gauss(z - 1.6510, 0.0080)
    f += 0.0046 * gauss(ax - EYE_X, 0.0125) * gauss(z - EYE_Z, 0.0090)
    # Cheeks, the soft hollow under them, muzzle, lips, chin.
    f += 0.0034 * gauss(ax - 0.041, 0.016) * gauss(z - 1.597, 0.014)
    f -= 0.0016 * gauss(ax - 0.046, 0.014) * gauss(z - 1.556, 0.018)
    f += 0.0070 * gauss(x, 0.027) * gauss(z - 1.558, 0.021)
    f += 0.0066 * gauss(x, 0.0175) * gauss(z - 1.5628, 0.0062)
    f -= 0.0014 * gauss(x, 0.0035) * gauss(z - 1.5700, 0.0050)
    f += 0.0062 * gauss(x, 0.0160) * gauss(z - 1.5490, 0.0066)
    f -= 0.0024 * gauss(x, 0.0230) * gauss(z - MOUTH_Z, 0.0021)
    f -= 0.0022 * gauss(ax - 0.0275, 0.0042) * gauss(z - MOUTH_Z - 0.001, 0.0050)
    f -= 0.0026 * gauss(x, 0.019) * gauss(z - 1.5380, 0.0055)
    f += 0.0066 * gauss(x, 0.0190) * gauss(z - 1.5210, 0.0105)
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


def row_at(z):
    """Ring key whose front point is at height z."""
    k = np.linspace(4, 12, 400)
    return np.interp(z, pchip(np.arange(len(HEAD)), HEAD[:, 3], k), k)


def hairline(th):
    """Ring key where hair starts: straight front, temple corner, side fade, nape."""
    return pchip([0, 0.62, 0.80, 1.05, 1.35, 1.75, 2.2, np.pi],
                 [11.48, 11.42, 10.95, 9.5, 8.2, 7.2, 6.2, 5.0], np.abs(th))


def build_head():
    u = np.linspace(-1, 1, 68, endpoint=False)
    th = np.pi * (0.36 * u + 0.64 * u**3)  # denser at the face
    # Rows are dense where the features are, sparse on the neck and under the hat.
    k = np.concatenate([[0, 1, 1.6, 2, 2.4, 2.8, 3.2, 3.6], row_at(np.linspace(1.508, 1.532, 8)),
                        row_at(np.linspace(1.535, 1.600, 24)), row_at(np.linspace(1.6045, 1.656, 13)),
                        np.linspace(10.4, 12, 7), [12.5, 13, 13.5, 14]])
    K, TH = np.meshgrid(k, th, indexing="ij")
    P = head_points(K, TH)
    skin, hair = lin(SKIN), lin(HAIR)
    x, z = P[..., 0], P[..., 2]
    face = smooth(0, 0.6, np.cos(TH))
    # Soft warmth on cheeks, nose and under the lower lip's edge.
    warm = face * (0.55 * gauss(np.abs(x) - 0.040, 0.018) * gauss(z - 1.592, 0.016)
                   + 0.6 * gauss(x, 0.012) * gauss(z - 1.588, 0.010))
    col = skin * (1 + warm[..., None] * np.array([0.03, -0.17, -0.19]))
    # Nostrils and the shadow under the nose.
    under = face * gauss(np.abs(x) - 0.0075, 0.0055) * gauss(z - 1.5765, 0.0028)
    col = col * (1 - 0.5 * under[..., None])
    # Side fade: skin to hair over the temple and nape (CHAR-002).
    span = 0.25 + 1.7 * smooth(0.75, 1.3, np.abs(TH)) + 0.8 * smooth(1.6, 2.6, np.abs(TH))
    dens = smooth(0, 1, (K - hairline(TH)) / span)[..., None]
    col = col * (1 - dens) + hair * dens
    bind(rig.head_and_neck)
    V, F = loft("Head", P, col.reshape(-1, 3), "skin")
    bind(rig.skull)
    bvh = BVHTree.FromPolygons([Vector(v) for v in V], F)

    def project(x, z, off):
        hit = bvh.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))[0]
        return (x, (hit.y if hit else -0.09) - off, z)

    def strip(upper, lower, off, color, mat, cols=3, tint=None):
        """Band between two curves (x, z) in front view, wrapped onto the face.

        `off` is the clearance from the skin: one value, or one per column.
        """
        s = np.linspace(0, 1, cols)
        off = np.broadcast_to(off, (cols,))
        G = [[project(*(np.array(a) * (1 - t) + np.array(b) * t), o) for t, o in zip(s, off)] for a, b in zip(upper, lower)]
        c = lin(color)
        if tint is not None:
            c = (c * np.asarray(tint)[None, :, None] * np.ones((len(G), 1, 1))).reshape(-1, 3)
        loft("Face", np.array(G), c, mat, wrap=False, ref=np.array([0, 0.05, 1.6]))

    for side in (1, -1):
        build_eye(side, strip, project)
        build_ear(side)

    # Lips: full, closed, with the corners just above the center line.
    s = np.linspace(-1, 1, 19)
    mx = 0.0245 * s
    mid = MOUTH_Z - 0.0012 + 0.0034 * np.abs(s) ** 2.2 + 0.0007 * gauss(s, 0.30)
    top = mid + 0.0094 * (1 - np.abs(s) ** 1.7) - 0.0015 * gauss(s, 0.15)
    bot = mid - 0.0116 * (1 - np.abs(s) ** 2.1)
    strip(list(zip(mx, top)), list(zip(mx, mid)), (0.0002, 0.0008, 0.0010, 0.0004), LIP_UPPER, "skin", cols=4, tint=(1.06, 1, 0.95, 0.85))
    strip(list(zip(mx, mid)), list(zip(mx, bot)), (0.0004, 0.0012, 0.0012, 0.0002), LIP_LOWER, "skin", cols=4, tint=(0.88, 1.04, 1.04, 0.98))
    line = 0.0008 * (1 - 0.6 * np.abs(s))
    strip(list(zip(mx, mid + line)), list(zip(mx, mid - line)), 0.0011, MOUTH, "skin", cols=2)


def build_eye(side, strip, project):
    """Open, relaxed eye: the lids cover the top of the iris and touch its bottom."""
    s = np.linspace(0, 1, 15)
    ex = (0.0160 + 0.0320 * s) * side
    base = EYE_Z - 0.0010 + 0.0020 * s
    lid = base + 0.0074 * np.sin(np.pi * s**0.92) ** 0.8
    low = base - 0.0050 * np.sin(np.pi * s**1.08) ** 0.9
    strip(list(zip(ex, lid)), list(zip(ex, low)), 0.0005, EYE_WHITE, "skin", cols=4, tint=(0.72, 0.97, 1.0, 0.9))

    # Iris rings (dark rim, brown, pupil) clipped to the lids, and a small glint.
    cx, cz, r0 = EYE_X, EYE_Z + 0.0008, 0.0077
    a = np.linspace(0, 2 * np.pi, 20, endpoint=False)

    def disc(radii, colors, off, dx=0.0, dz=0.0):
        G = []
        for r in radii:
            px, pz = cx + dx + r * np.cos(a), cz + dz + r * np.sin(a)
            pz = np.clip(pz, np.interp(px, np.abs(ex), low) + 0.0003, np.interp(px, np.abs(ex), lid) - 0.0002)
            G.append([project(q * side, w, off) for q, w in zip(px, pz)])
        loft("Face", np.array(G), np.repeat(colors, len(a), axis=0), "skin", caps=(False, True), ref=np.array([cx * side, 0.1, cz]))

    iris, pupil = lin(IRIS), lin(PUPIL)
    disc((r0, r0 * 0.86, r0 * 0.60, r0 * 0.46, r0 * 0.2), [pupil * 1.6, iris, iris * 1.25, pupil, pupil], 0.0009)
    disc((0.0014, 0.0007), [lin("#f4efe6")] * 2, 0.0013, dx=-0.0026 * side, dz=0.0030)

    # Upper lid and lash line. Both follow the lid bone: the fold above the eye holds the
    # skin that unrolls over it, so its rows spread out as the bone turns down.
    fold = np.sin(np.pi * np.clip(0.06 + 0.90 * s, 0, 1)) ** 0.7
    rows = np.linspace(0, 1, 9)
    turn, joint = math.radians(rig.LID_CLOSED), rig.BONES[rig.side_name(side) + "Lid"][1]

    def lowered(p, w):
        y, z = p[1] - joint[1], p[2] - joint[2]
        return (p[0], p[1] + w * (y * math.cos(turn) - z * math.sin(turn) - y),
                p[2] + w * (y * math.sin(turn) + z * math.cos(turn) - z))

    # Each point of the edge follows the bone just enough to land on the lower lid.
    edge = np.array([(a - b) / (a - lowered(project(x, a, 0.0019), 1)[2]) for x, a, b in zip(ex, lid, low)])
    edge = np.clip(edge, 0, 1)
    W = np.outer(edge, rows**1.2)

    def clear(x, z, w, off, gap):
        """Point on the face, far enough out to clear the eye both closed and half closed."""
        for k in (w, 0.5 * w):
            q = lowered(project(x, z, off), k)
            off += max(0.0, gap - (project(x, q[2], 0)[1] - q[1]))
        return project(x, z, off)

    G = [[clear(ex[i], lid[i] + 0.0048 * fold[i] * (1 - t) - 0.0002 * t, W[i, j],
                float(np.interp(t, [0, 0.33, 0.66, 1], [0.0001, 0.0011, 0.0019, 0.0019])), 0.0017 * min(1, 3 * t))
          for j, t in enumerate(rows)] for i in range(len(s))]
    shade = np.interp(rows, [0, 0.33, 0.66, 1], [0.86, 0.97, 0.96, 0.82])
    bind(rig.lid(side, W.ravel()))
    loft("Face", np.array(G), (lin(SKIN) * shade[None, :, None] * np.ones((len(s), 1, 1))).reshape(-1, 3), "skin",
         wrap=False, ref=np.array([0, 0.05, 1.6]))
    lash = 0.0020 * np.sin(np.pi * (0.10 + 0.78 * s)) + 0.0006 * s
    bind(rig.lid(side, np.repeat(edge, 2)))
    G = [[clear(ex[i], lid[i] + k * lash[i], edge[i], 0.0024, 0.0024) for k in (0.55, -0.45)] for i in range(len(s))]
    loft("Face", np.array(G), lin(HAIR), "hair", wrap=False, ref=np.array([0, 0.05, 1.6]))
    bind(rig.skull)
    strip(list(zip(ex, low + 0.0003)), list(zip(ex, low - 0.0026 * fold)), (0.0012, 0.0010, 0.0001), SKIN, "skin", tint=(0.88, 0.98, 0.95))

    # Straight dark brow (CHAR-001) with a relaxed, slightly raised inner end.
    s = np.linspace(0, 1, 14)
    bx = (0.0125 + 0.0395 * s) * side
    bz = 1.6488 + 0.0024 * np.sin(np.pi * np.minimum(s / 1.35, 1)) - 0.0030 * smooth(0.66, 1, s)
    bt = 0.0041 * (1 - 0.72 * smooth(0.45, 1, s)) * (0.40 + 0.60 * smooth(0, 0.20, s))
    strip(list(zip(bx, bz + bt)), list(zip(bx, bz - bt)), (0.0007, 0.0024, 0.0024, 0.0007), HAIR, "hair", cols=4, tint=(1.5, 1.1, 1.1, 1.3))


def build_ear(side):
    """Helix rim, inner fold, bowl, tragus and lobe; the back stands off the head."""
    n = 28
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)  # 0 = toward the back, counter-clockwise up
    top, low = np.maximum(np.sin(a), 0), np.maximum(-np.sin(a), 0)
    front = smooth(0.25, 0.95, -np.cos(a))
    lobe = smooth(0.55, 0.95, low)
    tilt = math.radians(-13)
    G, shade = [], []
    #            r    out     shade
    for r, out, dark in ((0.94, -0.004, 1.0), (1.00, 0.003, 1.0), (1.04, 0.0085, 1.0), (1.00, 0.0120, 1.02), (0.90, 0.0122, 1.0),
                         (0.81, 0.0085, 0.80), (0.69, 0.0100, 0.94), (0.57, 0.0090, 0.90), (0.44, 0.0055, 0.74), (0.20, 0.0045, 0.64)):
        inner = 1 - smooth(0.7, 0.95, r)
        depth = out * (1 - lobe * inner) + 0.0080 * lobe * inner
        depth = depth * (1 - 0.45 * low**1.5) * (1 - 0.15 * top)
        depth = depth - 0.0055 * front * (r > 0.95)  # the rim sinks into the cheek
        depth = depth + 0.0020 * front * gauss(r - 0.57, 0.12) * (1 - top)  # tragus
        wide = 0.0172 * (1 + 0.16 * top - 0.26 * low**2)
        ey = r * np.cos(a) * wide * (1 - 0.18 * (np.cos(a) < 0))
        ez = r * np.sin(a) * 0.0295
        yy = 0.0125 + ey * math.cos(tilt) - ez * math.sin(tilt)
        zz = 1.6090 + ey * math.sin(tilt) + ez * math.cos(tilt)
        G.append(np.stack([(0.0688 + 0.8 * depth + 0.22 * yy + 0.15 * (zz - 1.60)) * side, yy, zz], -1))
        shade.append(dark + (1 - dark) * lobe * 0.9)
    warm = lin(SKIN) * np.array([1.0, 0.90, 0.88])
    loft("Head", np.array(G), (np.array(shade)[..., None] * warm).reshape(-1, 3), "skin", caps=(False, True),
         ref=np.array([0.03 * side, 0.02, 1.61]))


def build_hair():
    """Fuller top over faded sides, in swept locks; has to work without the hat (CHAR-001)."""
    bind(rig.skull)
    th = np.linspace(-np.pi, np.pi, 80, endpoint=False)
    edge = pchip([0, 0.60, 0.82, 1.1, 1.6, 2.2, np.pi], [11.40, 11.36, 11.0, 10.6, 10.2, 9.5, 9.1], np.abs(th))
    edge = edge + 0.05 * np.sin(th * 13) + 0.04 * np.sin(th * 23 + 1)
    side = smooth(0.7, 1.3, np.abs(th))
    dark, light = lin(HAIR), lin(HAIR_LIGHT)
    P, C = [], []
    for si in np.linspace(0, 1, 20):
        k = edge + (13.95 - edge) * si**0.9
        base = head_points(k, th)
        n = np.cross(head_points(k, th + 0.02) - base, head_points(np.minimum(k + 0.08, 14), th) - base)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        n = np.where((n * (base - [0, 0.01, 1.64])).sum(1, keepdims=True) < 0, -n, n)
        rise = smooth(0.0, 1, si / (0.16 + 0.34 * side))  # flush with the fade at the sides
        t = 0.0004 + rise * (0.003 + 0.004 * np.cos(th) ** 2 + 0.011 * smooth(0.25, 0.9, si))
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

    # Short locks along the fringe: they lie on the mass and break its straight edge.
    for j, x0 in enumerate(np.linspace(-0.048, 0.038, 9)):
        z0 = 1.6995 - 2.0 * x0**2 + 0.0025 * math.sin(j * 2.3)
        y0 = float(head_points(row_at(z0), math.asin(np.clip(x0 / 0.072, -1, 1)))[1]) + 4.0 * x0**2
        up = 0.002 * math.sin(j * 1.7 + 0.6)
        path = [(x0 - 0.002, y0 + 0.004, z0), (x0, y0 - 0.0040, z0 + 0.008), (x0 + 0.004, y0 - 0.0050, z0 + 0.020 + up),
                (x0 + 0.009, y0 + 0.008, z0 + 0.032 + up), (x0 + 0.014, y0 + 0.024, z0 + 0.037 + up)]
        tube("Hair", path, [0.0020, 0.0056, 0.0072, 0.0068, 0.002], dark + (light - dark) * (0.25 + 0.45 * (j % 2)), "hair",
             seg=8, n=9, ref_dir=(0, -0.5, 0.9))


# --- hat, a separate prop (OUTFIT-003 side, OUTFIT-002 top and band) ---------

HAT_ORIGIN = (0.0, 0.006, 1.686)
HAT_TILT = math.radians(-6)  # front of the brim higher than the back


def build_hat():
    """Local coordinates: origin at the center of the head opening."""
    bind(rig.skull)
    th = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    s, c = np.sin(th), -np.cos(th)  # th = 0 at the front (-Y)
    ai, bi = 0.0900, 0.1110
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
    # The inside of the crown, seen when the hat is off.
    inside = [row * (0.965, 0.965, 1) - (0, 0, 0.004) for row in rows[-1:-21:-2]]
    P = np.array(inside + rows)
    underside += len(inside)
    m, n = P.shape[:2]
    weave = 1 + 0.018 * np.where(np.add.outer(np.arange(m), np.arange(n)) % 2 == 0, 1, -1)
    weave = weave * np.where(np.arange(m) < underside, 1.04, 1.0)[:, None]
    col = np.clip(lin(STRAW) * weave[..., None], 0, 1)
    loft("Hat", P, col.reshape(-1, 3), "straw", caps=(True, True), ref=np.array([0, 0, 0.02]))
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
    """One mesh out of many, without the vertices no face uses."""
    V, F, C, M, W, slots, base = [], [], [], [], [], [], 0
    for v, f, c, mat, w in parts:
        if mat not in slots:
            slots.append(mat)
        V.append(v)
        C.append(c)
        W.append(w)
        F += [tuple(int(i) + base for i in q) for q in f]
        M += [slots.index(mat)] * len(f)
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
        col = np.ones((len(V), 4))
        col[:, :3] = np.clip(C * ao[:, None], 0, 1)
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
    bpy.context.view_layer.update()
    return arm_ob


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
