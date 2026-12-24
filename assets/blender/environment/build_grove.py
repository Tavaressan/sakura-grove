"""Builds the Sakura Grove lakeside environment and exports it as one GLB.

Run from the repository root (Blender 4.2 or later; authored on 5.3.0):

    blender --background --factory-startup --python-exit-code 1 \
        --python assets/blender/environment/build_grove.py

The hero sakura is not here: build_sakura.py makes it, with `sapling_tree` and the mesh
tools of this file, which build_tanabata.py and build_ume.py use too. Everything is
generated from code with a fixed seed: no external asset, texture or photograph is read. All coordinates below are in *scene space*, the space of
src/components/experience/scene/layout.ts (1 unit = 1 m, +Y up, camera looks
toward -Z). They are converted to Blender's Z-up space only when a mesh is made,
and the glTF exporter converts them back.

Repeated vegetation is exported as one prototype mesh per group plus an
EXT_mesh_gpu_instancing block added after the export (see `add_instancing`).
"""

import itertools
import json
import math
import struct
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "assets" / "source-models" / "environment" / "grove-environment.glb"
SEED = 23
rng = np.random.default_rng(SEED)

# --- Contract with scene/layout.ts ------------------------------------------
CHARACTER = np.array([1.45, 0.0, -0.45])
SAKURA = np.array([3.4, 0.0, -2.6])
LAKE_LEVEL = -0.4
RISE_CENTER = np.array([11.5, -6.8])  # x, z
RISE_RADII = np.array([7.6, 6.2])
RISE_HEIGHT = 2.3
LYING = np.array([10.6, 2.2, -6.6])  # middle of the level spot on the crown where the character lies


def path_x(z):
    t = (9.0 - z) / 25.0
    return -0.4 + 2.0 * t + np.sin(t * math.pi * 2) * 0.9


# --- Color -------------------------------------------------------------------
def rgb(hex_color):
    """sRGB hex to linear RGB."""
    h = hex_color.lstrip("#")
    c = np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def mix(a, b, t):
    t = np.asarray(t, dtype=float)
    if t.ndim:
        t = t[..., None]
    return np.asarray(a) * (1 - t) + np.asarray(b) * t


def smooth(e0, e1, x):
    t = np.clip((np.asarray(x, dtype=float) - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


# --- Value noise -------------------------------------------------------------
_table = rng.random((64, 64))


def noise(x, y):
    x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)

    def g(i, j):
        return _table[i % 64, j % 64]

    top = g(xi, yi) * (1 - fx) + g(xi + 1, yi) * fx
    bottom = g(xi, yi + 1) * (1 - fx) + g(xi + 1, yi + 1) * fx
    return top * (1 - fy) + bottom * fy


def fbm(x, y, octaves=4):
    total, amplitude, norm = 0.0, 1.0, 0.0
    for o in range(octaves):
        total = total + noise(np.asarray(x) * 2**o + o * 17.3, np.asarray(y) * 2**o + o * 9.1) * amplitude
        norm += amplitude
        amplitude *= 0.5
    return total / norm


# --- Lake outline (x, z) -----------------------------------------------------
# Wide near shore, narrowing between wooded banks to a low far bank (ENV-001),
# with an arm reaching east behind the rise so the rise overlooks the water.
_LAKE = np.array([
    (-17, -10.5), (-11, -9.2), (-6, -9.6), (-1, -10.2), (4, -11.6), (8, -13.2), (13, -13.8),
    (19, -12.6), (27, -11.5), (37, -13), (47, -18), (50, -27), (42, -35), (32, -41),
    (24, -49), (18, -60), (10, -68), (2, -69), (-2, -62), (-3, -52), (-5, -44),
    (-9, -38), (-10, -31), (-9, -25), (-13, -20), (-19, -16),
], dtype=float)


def chaikin(points, rounds=2):
    for _ in range(rounds):
        nxt = np.roll(points, -1, axis=0)
        points = np.stack([points * 0.75 + nxt * 0.25, points * 0.25 + nxt * 0.75], 1).reshape(-1, 2)
    return points


LAKE = chaikin(_LAKE)


def lake_distance(x, z):
    """Signed distance to the shoreline: negative over water."""
    p = np.stack([np.ravel(x), np.ravel(z)], 1).astype(float)
    a, b = LAKE, np.roll(LAKE, -1, axis=0)
    ab = b - a
    ap = p[:, None] - a[None]
    t = np.clip((ap * ab).sum(2) / (ab * ab).sum(1), 0, 1)
    d = np.sqrt(((ap - t[..., None] * ab) ** 2).sum(2)).min(1)
    cross = ((a[:, 1] > p[:, 1:2]) != (b[:, 1] > p[:, 1:2])) & (
        p[:, 0:1] < ab[:, 0] * (p[:, 1:2] - a[:, 1]) / np.where(ab[:, 1] == 0, 1e-9, ab[:, 1]) + a[:, 0]
    )
    inside = cross.sum(1) % 2 == 1
    return np.where(inside, -d, d).reshape(np.shape(x))


def lake_distance_at(x, z):
    return float(lake_distance(np.array([x]), np.array([z]))[0])


# --- Terrain -----------------------------------------------------------------
def path_distance(x, z):
    """Horizontal distance to the path centerline; the path ends at the shore."""
    zc = np.clip(z, -11.2, 12)
    return np.hypot(np.asarray(x) - path_x(zc), np.asarray(z) - zc)


def rise_radius(x, z):
    r = np.hypot((np.asarray(x) - RISE_CENTER[0]) / RISE_RADII[0], (np.asarray(z) - RISE_CENTER[1]) / RISE_RADII[1])
    # Warped outline, so it reads as a swell in the land instead of a dome.
    return r + smooth(0.15, 0.6, r) * (fbm(np.asarray(x) * 0.22 + 50, np.asarray(z) * 0.22 + 21, 3) - 0.5) * 0.7


def height(x, z):
    x, z = np.asarray(x, dtype=float), np.asarray(z, dtype=float)
    d = lake_distance(x, z)
    flat = np.minimum.reduce([
        path_distance(x, z) - 1.2,
        np.hypot(x - CHARACTER[0], z - CHARACTER[2]) - 2.5,
        np.hypot(x - SAKURA[0], z - SAKURA[2]) - 1.2,
    ])
    rough = smooth(0, 3.5, flat)
    h = rough * (fbm(x * 0.16 + 5, z * 0.16) - 0.5) * 0.7
    h = h + rough * (noise(x * 0.9, z * 0.9) - 0.5) * 0.07
    # Field falling gently away to the east (ENV-003).
    h = h - smooth(16, 42, x) * 0.5 * smooth(-12, -4, z)
    # Grassy rise overlooking the lake.
    h = h + RISE_HEIGHT * (1 - smooth(0.08, 1.0, rise_radius(x, z)))
    # A man lying down needs level ground: the crown is flat around the spot.
    h = h + (LYING[1] - h) * smooth(3.4, 1.7, np.hypot(x - LYING[0], z - LYING[2]))
    # Wooded banks and the land beyond them.
    far = np.maximum(smooth(-17, -34, z), np.maximum(smooth(-15, -34, x), smooth(40, 66, x)))
    h = h + far * smooth(1, 26, d) * (1.6 + 2.6 * fbm(x * 0.05, z * 0.05 + 3))
    # Ground dips under the water across the last couple of meters.
    return np.where(
        d > 0,
        LAKE_LEVEL + 0.02 + (h - LAKE_LEVEL) * smooth(-0.3, 2.6, d),
        LAKE_LEVEL - 0.5 * smooth(0, 1.6, -d),
    )


GRASS_DARK, GRASS, GRASS_SUN = rgb("#46602f"), rgb("#667f3a"), rgb("#8f9e4a")
DRY, EARTH, EARTH_DARK, WET = rgb("#a3975a"), rgb("#a98762"), rgb("#86694c"), rgb("#62543f")

# Trunks near the visitor (x, z, radius): the ground is darkened under them. This
# is contact shade, not a cast shadow, so it stays valid at any time of day.
OPEN_TREES = [(19.2, -11.6, 0.6, 1.05), (20.5, -5.5, 2.6, 0.95), (25, 4.5, 4.4, 1.15)]
SMALL_SAKURAS = [
    (-4.6, -7.4, 0.4, 1.15), (-9.8, -5.2, 2.2, 1.0), (7.6, -4.4, 4.0, 1.1), (9.6, 5.2, 1.2, 1.35), (15.5, -2.2, 5.1, 1.3), (-8.4, 3.6, 3.3, 1.2),
]
OVERHANG = (-7.4, -7.0)
SHADE = [(SAKURA[0], SAKURA[2], 2.6), (*OVERHANG, 3.2)] + [(x, z, 1.5 * k) for x, z, _, k in SMALL_SAKURAS] + [(x, z, 2.2) for x, z, _, _ in OPEN_TREES]


def ground_color(x, z):
    broad = fbm(x * 0.22 + 11, z * 0.22 + 4)
    fine = noise(x * 2.3, z * 2.3)
    # Beyond the finely tessellated area only broad variation survives; small
    # patches would smear into streaks across the larger triangles.
    near = smooth(24, 16, np.abs(x - 3)) * smooth(17, 10, np.abs(z + 4))
    fine = mix(0.5, fine[..., None], near)[..., 0]
    broad = mix(0.5, broad[..., None], np.maximum(near, 0.35))[..., 0]
    c = mix(GRASS, GRASS_SUN, smooth(0.45, 0.72, broad))
    c = mix(c, GRASS_DARK, smooth(0.46, 0.2, broad) * 0.8)
    c = mix(c, DRY, smooth(0.55, 0.8, noise(x * 0.5 + 8, z * 0.5)) * smooth(0.35, 0.8, fine) * 0.6 * near)
    # Tall bright band on the rise flank, shorter drier grass on its crown.
    r = rise_radius(x, z)
    c = mix(c, GRASS_SUN, smooth(1.05, 0.75, r) * 0.65)
    c = mix(c, DRY, smooth(0.42, 0.12, r) * 0.5)
    # Worn earth: the main path plus the bare patches that spill off it.
    wobble = (fbm(x * 0.9, z * 0.9 + 2) - 0.5) * 1.3
    worn = smooth(1.15, 0.45, path_distance(x, z) + wobble)
    spill = smooth(3.4, 1.0, path_distance(x, z)) * smooth(0.6, 0.74, noise(x * 0.75 + 31, z * 1.1))
    roots = smooth(1.5, 0.3, np.hypot(x - SAKURA[0], z - SAKURA[2]) + wobble) * 0.7
    c = mix(c, mix(EARTH, EARTH_DARK, fine), np.clip(worn + spill * 0.8 + roots, 0, 1))
    d = lake_distance(x, z)
    c = mix(c, WET, smooth(0.9, 0.05, d) * 0.85)
    for sx, sz, sr in SHADE:
        c = c * (1 - 0.34 * smooth(sr, 0.2, np.hypot(x - sx, z - sz) + (fine - 0.5) * 0.8))[..., None]
    c = c * (0.93 + 0.14 * fine)[..., None]
    # Banks under the trees are in shade.
    c = mix(c, rgb("#34472b"), smooth(1.5, 7, d) * np.maximum(smooth(-19, -30, z), smooth(-15, -24, x)) * 0.9)
    return c


# --- Mesh builder ------------------------------------------------------------
class Mesh:
    def __init__(self):
        self.v, self.n, self.c, self.f = [], [], [], []
        self.uv = []  # só exportado por quem pede (`to_blender(uv=True)`)

    def add(self, verts, faces, color, normals, uv=(0, 0)):
        base = len(self.v)
        verts = np.asarray(verts, dtype=float)
        self.uv.extend(np.broadcast_to(np.asarray(uv, dtype=float), (len(verts), 2)))
        self.v.extend(verts)
        self.c.extend(np.broadcast_to(np.asarray(color, dtype=float), verts.shape))
        self.n.extend(np.broadcast_to(np.asarray(normals, dtype=float), verts.shape))
        self.f.extend([tuple(int(i) + base for i in f) for f in faces])
        return self

    def merge(self, other, scale=1.0, offset=(0, 0, 0), yaw=0.0, tint=1.0):
        scale = np.broadcast_to(np.asarray(scale, dtype=float), (3,))
        cy, sy = math.cos(yaw), math.sin(yaw)
        rot = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
        v = (np.array(other.v) * scale) @ rot.T + np.asarray(offset)
        n = unit((np.array(other.n) / scale) @ rot.T)
        return self.add(v, other.f, np.array(other.c) * tint, n)


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def frame(d):
    d = unit(d)
    ref = np.array([0, 1, 0]) if abs(d[1]) < 0.9 else np.array([1, 0, 0])
    a = unit(np.cross(d, ref))
    return a, np.cross(d, a)


def tube(mesh, points, radii, color, sides=6, cap=False):
    """Tapered tube along a polyline; bark darkens slightly on the underside.

    `cap` closes the far end: without it the sky shows through where a branch
    leaves at an angle.
    """
    points, radii = np.asarray(points, dtype=float), np.asarray(radii)
    k = len(points)
    verts, norms, cols, uv = [], [], [], []
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]) / max(0.07, 5.5 * radii.max())
    tangent = np.gradient(points, axis=0)
    a, _ = frame(tangent[0])
    for i in range(k):
        t = unit(tangent[i])
        a = unit(a - t * np.dot(a, t))
        b = np.cross(t, a)
        for s in range(sides):
            ang = 2 * math.pi * s / sides
            n = a * math.cos(ang) + b * math.sin(ang)
            verts.append(points[i] + n * radii[i])
            norms.append(n)
            # Ida e volta: um tubo fino não tem emenda onde repetir um vértice.
            uv.append((1 - abs(1 - 2 * s / sides), along[i]))
            cols.append(np.asarray(color) * (0.86 + 0.2 * n[1] + 0.12 * rng.random()))
    faces = []
    for i in range(k - 1):
        for s in range(sides):
            p, q = i * sides + s, i * sides + (s + 1) % sides
            faces.append((p, q, q + sides, p + sides))
    if cap:
        tip, last = len(verts), (k - 1) * sides
        t = unit(tangent[-1])
        verts.append(points[-1] + t * radii[-1] * 0.8)
        norms.append(t)
        cols.append(np.asarray(color))
        uv.append((0, along[-1]))
        faces += [(last + s, last + (s + 1) % sides, tip) for s in range(sides)]
    mesh.add(verts, faces, cols, norms, uv)


def polyline(points, per=3):
    """Catmull-Rom through hand-placed control points."""
    p = np.asarray(points, dtype=float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        for j in range(per):
            t = j / per
            out.append(0.5 * (
                2 * p[i] + (p[i + 1] - p[i - 1]) * t
                + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t**2
                + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t**3
            ))
    out.append(p[-2])
    return np.array(out)


ICO_V = unit(np.array([
    (-1, 1.618, 0), (1, 1.618, 0), (-1, -1.618, 0), (1, -1.618, 0), (0, -1, 1.618), (0, 1, 1.618),
    (0, -1, -1.618), (0, 1, -1.618), (1.618, 0, -1), (1.618, 0, 1), (-1.618, 0, -1), (-1.618, 0, 1),
]))
ICO_F = [
    (0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
    (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1),
]


def fibonacci(n):
    i = np.arange(n) + 0.5
    y = 1 - 2 * i / n
    r = np.sqrt(1 - y * y)
    th = i * math.pi * (1 + 5**0.5)
    return np.stack([r * np.cos(th), y, r * np.sin(th)], 1)


def clump(leaves, size, dark, light, core=0.6, tilt=0.9, aspect=2.0, squash=1.0, jitter=0.25, lift=0.45):
    """Unit-radius foliage clump: small dark core plus a shell of leaf diamonds.

    Normals point away from the clump center and slightly up, so a cloud of flat
    leaves shades like one soft volume while its outline stays leafy. Leaves are
    single-sided and face outward (a back face would be lit from the wrong side).
    """
    m = Mesh()
    if core:
        v = ICO_V * core * (1 + (rng.random((12, 1)) - 0.5) * 0.6)
        m.add(v, ICO_F, mix(dark, light, np.clip(ICO_V[:, 1] * 0.2 + 0.12, 0, 1)), unit(ICO_V + (0, lift, 0)))
    for d in fibonacci(leaves):
        d = unit(d + rng.normal(0, 0.16, 3))
        p = d * (1.08 - jitter * rng.random())
        face = unit(d + rng.normal(0, tilt * 0.55, 3))
        a, b = frame(face)
        ang = rng.random() * math.tau
        u = a * math.cos(ang) + b * math.sin(ang)
        w = np.cross(face, u)
        s = size * (0.7 + 0.6 * rng.random())
        quad = [p - u * s, p - w * s / aspect, p + u * s, p + w * s / aspect]
        if np.dot(np.cross(quad[1] - quad[0], quad[2] - quad[0]), d) < 0:
            quad = quad[::-1]
        shade = np.clip(0.5 + 0.5 * p[1] + rng.normal(0, 0.14), 0, 1)
        m.add(quad, [(0, 1, 2, 3)], mix(dark, light, shade), unit(d + (0, lift, 0)))
    m.v = [np.array(v) * (1, squash, 1) for v in m.v]
    return m


# --- Branching ---------------------------------------------------------------
class Tree:
    def __init__(self):
        self.mesh = Mesh()
        self.sites = []  # (position, branch depth): where blossom or leaves go

    def grow(self, p, d, length, radius, depth, color, spread=0.6, up=0.15, shrink=0.75, site_step=0.17):
        steps = 4
        pts, rad = [np.array(p, dtype=float)], [radius]
        d = unit(d)
        for i in range(steps):
            d = unit(d + rng.normal(0, 0.14, 3) + np.array([0, up, 0]) * 0.35)
            pts.append(pts[-1] + d * length / steps)
            rad.append(radius * (1 - 0.42 * (i + 1) / steps))
        if depth == 0:
            rad[-1] = radius * 0.25
        tube(self.mesh, pts, rad, color, sides=3 if depth == 0 else 4 if depth == 1 else 6, cap=depth > 0)
        if depth <= 1:
            n = max(1, int(length / site_step))
            for i in range(n):
                t = (i + 0.4 + 0.5 * rng.random()) / n * steps * 0.999
                k = int(t)
                q = pts[k] + (pts[k + 1] - pts[k]) * (t - k)
                self.sites.append((q + rng.normal(0, 0.05, 3), depth))
        if depth == 0:
            return
        children = 2 + int(rng.random() < 0.45)
        roll = rng.random() * math.tau
        for c in range(children):
            a, b = frame(d)
            ang = roll + c * math.tau / children + rng.normal(0, 0.3)
            side = a * math.cos(ang) + b * math.sin(ang)
            s = spread * (0.65 + 0.6 * rng.random())
            self.grow(
                pts[-1] if c < 2 else pts[2], d * math.cos(s) + side * math.sin(s), length * shrink * (0.8 + 0.4 * rng.random()),
                rad[-1] * (0.92 if c == 0 else 0.75), depth - 1, color, spread, up, shrink, site_step,
            )


SAKURA_BARK = rgb("#57423e")
BARK_WARM, BARK_PALE, BARK_DARK = rgb("#75604c"), rgb("#a89579"), rgb("#4a3d31")


def hero_sakura():
    t = Tree()
    trunk = polyline([(0.05, -0.2, 0), (0.0, 0.35, 0.02), (-0.14, 0.95, -0.05), (0.02, 1.5, 0.04)])
    tube(t.mesh, trunk, np.interp(np.linspace(0, 1, len(trunk)), [0, 0.18, 0.6, 1], [0.56, 0.33, 0.25, 0.14]), SAKURA_BARK, 10, cap=True)
    # Two trunks from a low fork, then uneven limbs: never a symmetric umbrella.
    left = polyline([(-0.12, 0.6, 0), (-0.2, 1.25, 0.0), (-0.45, 1.85, 0.1), (-0.75, 2.5, 0.05)])
    right = polyline([(-0.1, 0.6, 0), (0.06, 1.35, 0), (0.4, 1.95, -0.15), (0.6, 2.75, -0.2)])
    for pts, r0, r1 in ((left, 0.2, 0.12), (right, 0.21, 0.13)):
        tube(t.mesh, pts, np.linspace(r0, r1, len(pts)), SAKURA_BARK, 7, cap=True)
    limbs = [
        ((-0.45, 1.85, 0.1), (-1.0, 0.38, 0.55), 1.15, 0.085, 2),
        ((-0.75, 2.5, 0.05), (-0.75, 0.75, 0.0), 1.35, 0.11, 3),
        ((-0.75, 2.5, 0.05), (0.1, 0.9, 0.65), 1.25, 0.10, 3),
        ((0.4, 1.95, -0.15), (0.75, 0.4, 0.75), 1.3, 0.09, 2),
        ((0.6, 2.75, -0.2), (1.0, 0.5, 0.15), 1.35, 0.105, 3),
        ((0.6, 2.75, -0.2), (0.15, 1.0, -0.35), 1.45, 0.11, 3),
        ((0.4, 1.95, -0.15), (0.35, 0.5, -1.0), 1.25, 0.085, 2),
    ]
    for p, d, length, r, depth in limbs:
        t.grow(p, d, length, r, depth, SAKURA_BARK, spread=0.55, up=0.14, shrink=0.72, site_step=0.1)
    return t


def small_sakura():
    t = Tree()
    trunk = polyline([(0, -0.15, 0), (0.06, 0.4, 0.02), (-0.04, 0.9, 0)])
    tube(t.mesh, trunk, np.linspace(0.17, 0.11, len(trunk)), SAKURA_BARK, 6, cap=True)
    for k in range(5):
        a = k * math.tau / 5 + 0.3 * rng.random()
        t.grow(
            (-0.04, 0.9 - 0.12 * (k % 3), 0), (math.cos(a), 0.75 + 0.5 * rng.random(), math.sin(a)), 0.85, 0.06, 2,
            SAKURA_BARK, spread=0.5, up=0.2, shrink=0.75, site_step=0.15,
        )
    return t


# Just above the raised finger of the LookAtSakura clip, for a character standing
# at CHARACTER and turned by CHARACTER_FACING_Y (scene/layout.ts).
BLOSSOM_FACE = (1.63, 1.64, -0.71)
# A flor ali fica virada a meio caminho entre os olhos dele e a câmera do waypoint `profile`
# (camera/waypoints.ts), que o vê apontar para ela (#132).
EYES = CHARACTER + np.array([0, 1.6, 0])
PROFILE_CAMERA = np.array([4.013, 1.47, 3.118])


# The limb that ends at face height in front of the character: control points and side shoots.
LOW_BRANCH = [(2.68, 2.42, -2.55), (2.64, 2.66, -2.2), (2.52, 2.7, -1.82), (2.36, 2.62, -1.48), (2.16, 2.42, -1.18), (1.9, 2.07, -0.92), BLOSSOM_FACE]
LOW_SHOOTS = [(8, (0.5, 0.8, 0.4), 0.6), (12, (-0.3, 0.8, 0.5), 0.7), (15, (0.5, 0.4, 0.8), 0.6), (18, (-0.4, 0.8, 0.3), 0.45), (21, (0.2, 0.1, 0.9), 0.35)]


def low_branch(points=LOW_BRANCH, root_radius=0.07):
    """Long low limb of the hero sakura ending at face height in front of the
    character, who stands facing the tree (POSE-001, C-04). Scene space."""
    t = Tree()
    pts = polyline(points, 4)
    tube(t.mesh, pts, np.interp(np.linspace(0, 1, len(pts)), [0, 0.5, 1], [root_radius, 0.034, 0.009]), SAKURA_BARK, 6)
    for at, d, length in LOW_SHOOTS:
        t.grow(pts[at], d, length, 0.018, 1, SAKURA_BARK, spread=0.5, up=0.15, shrink=0.65, site_step=0.09)
    for k in (-1, -1, -1, -2, -2, -3, -4, -5, -6, -7, -9, -11):
        t.sites.append((pts[k] + rng.normal(0, 0.04, 3), 0))
    return t


# --- Hero sakura: Sapling's Hill Cherry (#71) -------------------------------------------
# The hero is made by the Sapling Tree Gen add-on (GPL-3.0-or-later), from its Hill Cherry
# preset (GPL-3.0-only), as tested in docs/investigations/sapling-tree-d.md. Only its wood and
# the places of its flowers are kept: the flower is ours, and so is the bark color.
SAPLING = "bl_ext.blender_org.sapling_tree_gen"
SAPLING_VERSION = "1.3.0"
HERO_HEIGHT = 6.0
HERO_YAW = math.radians(250)
# A point of the trunk, which sets the foot of the hero: the Tanabata branch grew from it until #106.
TRUNK_POINT = SAKURA + np.array([0.2, 1.72, -0.06])
FLOWER_HEART, FLOWER_PETAL, FLOWER_EDGE = rgb("#e07f9e"), rgb("#fdeef1"), rgb("#f7cfda")  # as build_tanabata.py
STALK, TWIG = rgb("#7d8a45"), rgb("#6b4a42")  # as build_tanabata.py
BLENDER_TO_SCENE = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], dtype=float)
SAPLING_FLOWER_VERTS = 46  # each of Sapling's flowers, in order


def sapling_tree():
    """Generates the hero with Sapling, keeps its wood, flowers and skeleton (scene axes, foot at
    the origin, not yet turned) and removes everything Sapling made from the file."""
    import addon_utils

    addon_utils.enable(SAPLING, default_set=False, persistent=False, handle_error=None)
    if not hasattr(bpy.ops.curve, "tree_add"):
        raise RuntimeError(f"Install Sapling Tree Gen {SAPLING_VERSION} from extensions.blender.org ({SAPLING})")
    package = Path(sys.modules[SAPLING].__file__).parent
    manifest = (package / "blender_manifest.toml").read_text()
    if f'version = "{SAPLING_VERSION}"' not in manifest:
        raise RuntimeError(f"Sapling Tree Gen {SAPLING_VERSION} is required: another version makes another tree")
    import ast

    settings = ast.literal_eval((package / "presets" / "hill_cherry.py").read_text().split("\n\n", 1)[1].strip())
    # Made at its height, so its flowers keep their real size; scaleV keeps the preset's ratio.
    # resU and bevelRes thin the tubes of the wood and leave the skeleton as it is.
    settings.update(resU=1, bevelRes=0, scale=HERO_HEIGHT, scaleV=HERO_HEIGHT * settings["scaleV"] / settings["scale"])
    if bpy.ops.curve.tree_add(do_update=True, **settings) != {"FINISHED"}:
        raise RuntimeError("Sapling did not make the tree")

    graph = bpy.context.evaluated_depsgraph_get()

    def mesh_of(name):
        o = bpy.data.objects[name].evaluated_get(graph)
        m = o.to_mesh()
        m.calc_loop_triangles()
        v, n = np.zeros(len(m.vertices) * 3), np.zeros(len(m.vertices) * 3)
        m.vertices.foreach_get("co", v)
        m.vertices.foreach_get("normal", n)
        t = np.zeros(len(m.loop_triangles) * 3, dtype=np.int64)
        m.loop_triangles.foreach_get("vertices", t)
        o.to_mesh_clear()
        return v.reshape(-1, 3) @ BLENDER_TO_SCENE.T, n.reshape(-1, 3) @ BLENDER_TO_SCENE.T, t.reshape(-1, 3)

    k = HERO_HEIGHT / bpy.data.objects["tree"].dimensions[2]
    wood_v, wood_n, wood_t = mesh_of("tree")
    flower_v = mesh_of("blossoms")[0]
    curves = bpy.data.objects["tree_curves"].data
    skeleton = np.array([p.position[:] for p in curves.points]) @ BLENDER_TO_SCENE.T * k
    radii = np.array([p.radius for p in curves.points]) * k
    spans = np.array([(c.first_point_index, c.points_length) for c in curves.curves])
    first = curves.curves[0]
    trunk = skeleton[first.first_point_index : first.first_point_index + first.points_length]

    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    if bpy.data.materials or bpy.data.images or bpy.data.meshes:
        raise RuntimeError("Sapling left data in the file")
    return {"wood": (wood_v * k, wood_n, wood_t), "flowers": flower_v * k, "skeleton": (skeleton, radii), "spans": spans, "trunk": trunk}


def flower_fits(verts):
    """Sapling's flowers are copies of one mesh: the rotation, scale and center of each against
    the first, by Kabsch (best rotation in the least-squares sense)."""
    f = verts.reshape(-1, SAPLING_FLOWER_VERTS, 3)
    centers = f.mean(1)
    x = f - centers[:, None]
    first = x[0]
    u, sv, vt = np.linalg.svd(np.einsum("vi,fvj->fij", first, x))
    d = np.tile(np.eye(3), (len(f), 1, 1))
    d[:, 2, 2] = np.sign(np.linalg.det(vt.transpose(0, 2, 1) @ u.transpose(0, 2, 1)))
    rot = vt.transpose(0, 2, 1) @ d @ u.transpose(0, 2, 1)
    scale = (sv * d.diagonal(axis1=1, axis2=2)).sum(1) / (first**2).sum()
    error = np.abs(np.einsum("f,fij,vj->fvi", scale, rot, first) - x).max()
    if error > 1e-4:
        raise RuntimeError(f"Sapling's flowers are not copies of one mesh (error {error:.6f} m)")
    return first, rot, scale, centers


def hero_flower(first):
    """Our flower, a lighter build_tanabata.flower: five notched, cupped petals, pink heart to
    pale edge, 60 triangles. Placed where Sapling's first flower is, at its size."""
    m = Mesh()
    for k in range(5):
        t = k * math.tau / 5
        u, w, z = np.array([math.cos(t), math.sin(t), 0]), np.array([-math.sin(t), math.cos(t), 0]), np.array([0, 0, 1.0])
        # Out from the heart: r, half width, lift, and how far from the pink of the heart.
        rows = [(0.06, 0.04, 0.0, 0.0), (0.5, 0.38, 0.15, 0.6), (0.88, 0.33, 0.26, 1.0)]
        points = [(r, side * half, lift - (0.05 if side == 0 else 0), tone, side) for r, half, lift, tone in rows for side in (-1, 0, 1)]
        points += [(1.0, -0.15, 0.29, 1.0, -0.5), (0.9, 0, 0.25, 1.0, 0), (1.0, 0.15, 0.29, 1.0, 0.5)]  # the notch
        verts = [u * r + w * across + z * lift for r, across, lift, _, _ in points]
        cols = [mix(mix(FLOWER_HEART, FLOWER_PETAL, min(1, tone * 1.5)), FLOWER_EDGE, 0.55 * tone * abs(side)) for _, _, _, tone, side in points]
        norms = [unit(z - u * 0.3 * tone - w * side * 0.35) for _, _, _, tone, side in points]
        faces = [(j * 3 + i, (j + 1) * 3 + i, (j + 1) * 3 + i + 1, j * 3 + i + 1) for j in range(3) for i in range(2)]
        m.add(verts, faces, cols, norms)
    # Into the frame of Sapling's first flower: its plane, the side it opens to, its radius.
    e1, e2, normal = np.linalg.svd(first - first.mean(0))[2]
    if first[0] @ normal > 0:  # vertex 0 is the heart, behind the cup
        normal = -normal
    e2 = np.cross(normal, e1)
    flat = (first - first[0]) - np.outer((first - first[0]) @ normal, normal)
    frame_ = np.array([e1, e2, normal])
    m.v = list(first[0] + np.linalg.norm(flat, axis=1).max() * np.asarray(m.v) @ frame_)
    m.n = list(np.asarray(m.n) @ frame_)
    return m, normal


def quat_of(r):
    """Rotation matrix to glTF quaternion (x, y, z, w)."""
    q = Matrix(r.tolist()).to_quaternion()
    return (q.x, q.y, q.z, q.w)


def axis_angle(axis, angle):
    return np.array(Matrix.Rotation(angle, 3, axis.tolist()))


def rotation_between(a, b):
    return np.array(Vector(a.tolist()).rotation_difference(Vector(b.tolist())).to_matrix())


def yaw_matrix(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def hero_twig(skeleton, radii):
    """The limb the character points at, grown from the hero's limb nearest to where LOW_BRANCH
    starts; its other points and its tip (BLOSSOM_FACE) stay. Scene space."""
    fit = (radii >= 0.02) & (skeleton[:, 1] > 1.9) & (skeleton[:, 1] < 2.9)
    cand, cand_r = skeleton[fit], radii[fit]
    i = np.argmin(np.linalg.norm(cand - LOW_BRANCH[0], axis=1) + np.linalg.norm(cand - LOW_BRANCH[1], axis=1))
    # No thicker than the limb it grows from.
    return low_branch([tuple(cand[i])] + LOW_BRANCH[1:], min(0.8 * cand_r[i], 0.07))


def triangles(faces):
    return [(f[0], f[i], f[i + 1]) for f in faces for i in range(1, len(f) - 1)]


# How far a flower may be pushed (m): its own radius. Past that it would float beside its branch.
PUSH_REACH, PUSH_STEP = 0.06, 0.003
# As direções para as quais uma flor pode girar em torno do coração, da mais próxima à mais longe.
FACINGS = fibonacci(240)


def outline(flower, heart, facing, inner=0.24, sides=24):
    """A concha da flor como superfície fechada (#132): um anel de cerca de um quarto do raio até a
    ponta das pétalas, sobre a concha, e uma tampa na altura da borda. Um galho que passa por eles
    aparece atravessando a flor mesmo sem tocar pétala: entre duas delas, pelo coração ou pela frente
    dele. Só fica livre o caminho de trás até o coração, por onde a flor se prende."""
    v = np.array(flower.v) - heart
    lift = v @ facing
    across = np.linalg.norm(v - np.outer(lift, facing), axis=1)
    radius = across.max()
    rim = float(np.median(lift[across > 0.8 * radius]))
    a, b = frame(facing)
    # Por fora do contorno redondo, não por dentro.
    ring = np.array([a * math.cos(t) + b * math.sin(t) for t in np.linspace(0, math.tau, sides, endpoint=False)]) / math.cos(math.pi / sides)
    verts = np.vstack([
        heart + ring * radius + facing * rim, heart + (ring * radius + facing * rim) * inner,
        [heart + facing * rim],
    ])
    faces = [f for k in range(sides) for f in ((sides + k, k, (k + 1) % sides), (sides + k, (k + 1) % sides, sides + (k + 1) % sides))]
    faces += [(2 * sides, k, (k + 1) % sides) for k in range(sides)]
    return verts, faces


def clear_of_wood(arrays, flower, heart, facing, wood, ignore=None):
    """Solta cada flor que um galho atravessa, nas pétalas ou na face (`outline`): primeiro girando-a
    em torno do coração, o mínimo que a solte, para ela ficar onde nasceu; depois, como no #106,
    empurrando-a pelo caminho mais curto (primeiro para onde ela abre) até PUSH_REACH; e descarta as
    poucas que nada solta. Trabalha sobre as instâncias já embaralhadas, então nada do que sai do
    gerador muda. `ignore(heart, facing)`, se dado, diz que madeira pode tocar a flor naquele lugar
    (o próprio pedúnculo) e para que direções ela pode girar.
    Devolve os novos arrays e as contagens: cortadas antes e depois, giradas, empurradas, descartadas."""
    rim, rim_faces = outline(flower, heart, facing)
    shape = np.vstack([np.array(flower.v), rim])
    faces = triangles(flower.f) + [tuple(i + len(flower.v) for i in f) for f in rim_faces]
    around = fibonacci(60)

    def cut(verts, own=()):
        pairs = BVHTree.FromPolygons(verts.tolist(), faces, all_triangles=True).overlap(wood)
        return any(w not in own for _, w in pairs)

    def matrix(quat):
        x, y, z, w = quat.tolist()
        return np.array(Quaternion((w, x, y, z)).to_matrix())

    def placed(at, scale, turn):
        return (shape * scale) @ turn.T + at

    out = {k: v.copy() for k, v in arrays.items()}
    keep, before, turned, pushed = np.ones(len(out["TRANSLATION"]), dtype=bool), 0, 0, 0
    for i, (at, scale, quat) in enumerate(zip(out["TRANSLATION"], out["SCALE"], out["ROTATION"])):
        turn = matrix(quat)
        held = at + turn @ (heart * scale)
        own, allowed = ignore(held, turn @ facing) if ignore else ((), None)
        if not cut(placed(at, scale, turn), own):
            continue
        before += 1
        ahead = turn @ facing
        found = None
        for g in sorted(FACINGS, key=lambda g: -g @ ahead):
            if allowed is not None and not allowed(g):
                continue
            new = rotation_between(ahead, g) @ turn
            if not cut(placed(held - new @ (heart * scale), scale, new), own):
                found = new
                break
        if found is not None:
            out["TRANSLATION"][i] = held - found @ (heart * scale)
            out["ROTATION"][i] = quat_of(found)
            turned += 1
            continue
        if ignore is None:  # flor com pedúnculo não é empurrada para fora dele
            verts = placed(at, scale, turn)
            for step in np.arange(PUSH_STEP, PUSH_REACH + 1e-9, PUSH_STEP):
                d = next((d for d in (ahead, *around) if not cut(verts + d * step)), None)
                if d is not None:
                    out["TRANSLATION"][i] += d * step
                    pushed += 1
                    break
            else:
                keep[i] = False
        else:
            keep[i] = False
    out = {k: v[keep] for k, v in out.items()}
    # Contadas de novo a partir do que é exportado.
    after = 0
    for at, scale, quat in zip(out["TRANSLATION"], out["SCALE"], out["ROTATION"]):
        turn = matrix(quat)
        own = ignore(at + turn @ (heart * scale), turn @ facing)[0] if ignore else ()
        after += cut(placed(at, scale, turn), own)
    return out, {"cut_before": before, "turned": turned, "pushed": pushed, "dropped": int((~keep).sum()), "cut_after": after}


# --- Flores com pedúnculo onde a câmera chega perto (#143) -------------------------------------
# Uma flor da árvore herói vira a flor do galho do Tanabata (pedúnculo, cálice, estames), num esporão do
# próprio galho, se em algum ponto do caminho da câmera (journey.py) o raio dela na tela passa de NEAR_PX
# pixels do aparelho numa das telas de SCREENS (largura, altura, densidade de pixels). 21 px: o pedúnculo
# tem 0,095 do raio da flor de largura, então chega a 2 px; mais fino que isso ele não se lê como linha.
NEAR_PX = 21
SCREENS = ((1440, 900, 1), (390, 844, 2))
# As proporções de build_tanabata.Branch.spur, em raios da flor (19 mm lá): o esporão e o pedúnculo.
SPUR_LENGTH, SPUR_RADII = 0.42, (0.116, 0.079)
STALK_LENGTH, STALK_RADII, STALK_DROOP = (0.95, 1.58), (0.047, 0.042), 0.12
# Do galho ao coração, quando a flor fica onde está (em raios dela).
STALK_REACH = (0.6, 2.0)
# Até onde (m) uma flor já posta pode encostar no pedúnculo ou na concha da seguinte.
NEIGHBORHOOD = 0.6
UP = np.array([0, 1.0, 0])


def cup(flower, heart, facing, faces=None):
    """A flor como `clear_of_wood` a testa: os triângulos dela (ou só `faces`) e a concha fechada (`outline`)."""
    rim, rim_faces = outline(flower, heart, facing)
    faces = triangles(flower.f) if faces is None else faces
    return np.vstack([np.array(flower.v), rim]), faces + [tuple(i + len(flower.v) for i in f) for f in rim_faces]


def morton(cell):
    """O índice de uma célula (três inteiros não negativos) na curva Z."""
    out = 0
    for bit in range(21):
        for axis in range(3):
            out |= ((int(cell[axis]) >> bit) & 1) << (3 * bit + axis)
    return out


def into_cone(f, axis, least=0.3):
    """`f`, girada o mínimo para ficar a no máximo acos(least) de `axis`: a flor de frente para longe do
    pedúnculo, como em build_tanabata.free_of_stalks."""
    c = f @ axis
    if c >= least:
        return f
    side = f - axis * c
    side = frame(axis)[0] if np.linalg.norm(side) < 1e-6 else unit(side)
    return unit(axis * least + side * math.sqrt(1 - least**2))


def stalk_routes(h, f, size, bvh, tree, verts, normals, pick):
    """Por onde o pedúnculo de uma flor de coração `h`, virada para `f`, pode ir, do mais natural ao menos:
    (ponto do galho, direção do esporão, coração, raio do galho ali).
    Primeiro com a flor onde está: de um ponto do galho a um a um e meio raio dela, por trás dela, de onde
    se chega ao coração sem passar por madeira. Depois, se nenhum serve, ela sai do ponto do galho mais
    perto, de um esporão para fora, num pedúnculo do galho do Tanabata, em várias direções."""

    def thickness(p, n):
        hit = bvh.ray_cast((p - n * 1e-4).tolist(), (-n).tolist())
        return hit[3] / 2 if hit[0] is not None else 0.01

    near = []
    for x, k, dist in tree.find_range(h.tolist(), STALK_REACH[1] * size):
        if dist < STALK_REACH[0] * size:
            continue
        p = np.array(x)
        d = (h - p) / dist
        if d @ normals[k] < 0.2:  # sai do galho, não por dentro dele
            continue
        hit = bvh.ray_cast((p + d * 1e-4).tolist(), d.tolist(), dist)
        if hit[0] is not None:
            continue
        near.append((abs(dist / size - 1.15) - 0.5 * min(d @ f, 0.3), k, p, d))
    for _, k, p, d in sorted(near, key=lambda c: (c[0], c[1]))[:16]:
        yield p, d, h, thickness(p, normals[k])

    loc, normal, _, dist = bvh.find_nearest(h.tolist())
    w = np.array(loc)
    out = unit(h - w) if dist > 0.1 * size else unit(np.array(normal))
    yield from spur_out(w, out, thickness(w, unit(np.array(normal))), size, pick)


def spur_out(w, out, twig, size, pick):
    """Do ponto `w` do galho, um esporão na direção `out` e o pedúnculo dele em várias direções."""
    tip = w + out * SPUR_LENGTH * size
    a, b = frame(out)
    roll, reach = pick.uniform(0, math.tau), pick.uniform(*STALK_LENGTH) * size
    for spread in (0.8, 0.45, 1.1):
        for m in range(8):
            t = roll + m * math.tau / 8
            d = unit(out + (a * math.cos(t) + b * math.sin(t)) * spread)
            for length in (reach, STALK_LENGTH[0] * size):
                yield w, out, tip + d * length + UP * (-STALK_DROOP * length), twig


# Quando nenhum caminho de `stalk_routes` deixa um papel livre (#155): o esporão sai de pontos do mesmo galho
# até ALONG_REACH raios da flor, ALONG_SPURS deles, do mais perto ao mais longe.
ALONG_REACH, ALONG_SPURS = 4.0, 12


def along_twig(h, size, bvh, tree, normals, pick):
    """A flor de coração `h` mudada de lugar ao longo do próprio galho: caminhos como os de `stalk_routes`."""
    near = sorted(tree.find_range(h.tolist(), ALONG_REACH * size), key=lambda c: (c[2], c[1]))
    for x, k, _ in near[:: max(1, len(near) // ALONG_SPURS)]:
        w, n = np.array(x), normals[k]
        hit = bvh.ray_cast((w - n * 1e-4).tolist(), (-n).tolist())
        yield from spur_out(w, n, hit[3] / 2 if hit[0] is not None else 0.01, size, pick)


def joined(parts):
    """Um BVH de várias malhas (vértices, triângulos)."""
    verts, faces, base = [], [], 0
    for v, f in parts:
        faces += [(a + base, b + base, c + base) for a, b, c in f]
        verts.append(np.asarray(v))
        base += len(v)
    return BVHTree.FromPolygons(np.vstack(verts).tolist(), faces, all_triangles=True)


def overlaps(verts, faces, bvh):
    return BVHTree.FromPolygons(np.asarray(verts).tolist(), faces, all_triangles=True).overlap(bvh)


# Os papéis do #wishes (#155): no quadro do #wishes, em cada tela de WISHES_SCREENS (largura, altura), nenhuma
# flor com pedúnculo nem pedúnculo cobre a silhueta de um papel, nem por trás. A silhueta é a folha parada
# (build_tanabata.PAPERS, WIDTH, HEIGHT), com PAPER_ROOM de folga dos lados e embaixo para o balanço do vento
# (Tanabata.tsx: até 0,045 rad num cordão de até 0,375 m) e CURL de profundidade para a curva da folha, e o
# cordão, do alto do galho à folha, CORD_ROOM para cada lado: uma flor sobre o nó também esconde o papel.
WISHES_SCREENS = ((1440, 900), (390, 844), (360, 640))
PAPER_ROOM, CURL, CORD_ROOM = 0.015, 0.025, 0.012


def hull(points):
    """O fecho convexo de pontos 2D (cadeia monótona)."""
    pts = sorted(set(map(tuple, np.round(points, 9))))
    if len(pts) < 3:
        return np.array(pts).reshape(-1, 2)

    def half(seq):
        out = []
        for p in seq:
            while len(out) >= 2 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(p)
        return out[:-1]

    return np.array(half(pts) + half(pts[::-1]))


def apart(a, b):
    """Se dois polígonos convexos 2D não se tocam: algum lado de um os separa."""
    for poly in (a, b):
        for k in range(len(poly)):
            e = poly[(k + 1) % len(poly)] - poly[k]
            n = np.array([-e[1], e[0]])
            pa, pb = a @ n, b @ n
            if pa.max() < pb.min() or pb.max() < pa.min():
                return True
    return len(a) == 0 or len(b) == 0


def paper_views(paper_at):
    """Uma função que diz se pontos da cena cobrem, no quadro do #wishes de alguma tela, a silhueta de um
    papel pendurado ou do cordão dele. `paper_at`: o centro e o raio do galho do Tanabata num x (build_tanabata.limb)."""
    import build_tanabata
    import journey

    corners = []
    for x, cord, yaw in build_tanabata.PAPERS:
        center, r = paper_at(x)
        turn = yaw_matrix(math.radians(yaw) + build_tanabata.YAW)
        w, low = build_tanabata.WIDTH / 2 + PAPER_ROOM, -cord - build_tanabata.HEIGHT - PAPER_ROOM
        sheet = np.array([(a, b, c) for a in (-w, w) for b in (-cord, low) for c in (-CURL, CURL)])
        string = np.array([(a, b, c) for a in (-CORD_ROOM, CORD_ROOM) for b in (2 * r, -cord) for c in (-r - CORD_ROOM, r + CORD_ROOM)])
        corners += [local @ turn.T + center - (0, r, 0) for local in (sheet, string)]
    views = []
    for width, height_ in WISHES_SCREENS:
        w = next(w for w in journey.waypoints_for(width / height_) if w["id"] == "wishes")
        eye, target = np.array(w["position"], float), np.array(w["target"], float)
        ahead = unit(target - eye)
        right = unit(np.cross(ahead, UP))
        up = np.cross(right, ahead)
        ty = math.tan(math.radians(journey.vertical_fov(w["fov"], w.get("minHfov", 0), width / height_)) / 2)

        def screen(points, eye=eye, ahead=ahead, right=right, up=up, ty=ty, aspect=width / height_):
            rel = np.asarray(points) - eye
            z = rel @ ahead
            rel, z = rel[z > 0.1], z[z > 0.1]
            return np.stack([rel @ right / (z * ty * aspect), rel @ up / (z * ty)], 1)

        views.append((screen, [hull(screen(c)) for c in corners]))

    def covers(points):
        for screen, papers in views:
            shape = hull(screen(points))
            if len(shape) and any(not apart(shape, p) for p in papers):
                return True
        return False

    return covers


def stalked_flowers(groups, flower, solid, others, pointed, covers_paper):
    """Troca pela flor do Tanabata (`flower`, de frente para +Y, coração na origem) as flores dos `groups`
    que a câmera vê de perto (NEAR_PX), cada uma na ponta de um pedúnculo que sai de um esporão do seu
    galho (`stalk_routes`). `groups`: (nome, instâncias, protótipo, coração, frente, madeira do grupo).
    `others`: formas já postas que nenhum pedúnculo pode atravessar (as flores e botões do Tanabata).
    `pointed`: (grupo, translação, coração, frente) da flor para a qual ele aponta, que vai sempre e fica
    onde está, de frente para onde está.
    Cada flor tenta os caminhos de `stalk_routes` em ordem e fica com o primeiro em que a concha dela não
    toca madeira, o próprio esporão nem o pedúnculo de outra, e o pedúnculo dela não atravessa flor alguma;
    se nenhum serve, é tirada. Se o caminho escolhido cobre um papel no #wishes (`covers_paper`, #155), ela
    procura de novo, com um gerador só dela, um que não cubra. Devolve as instâncias que ficam leves, as com
    pedúnculo, os segmentos de cada uma (por dono) e o relatório."""
    import journey

    pick = np.random.default_rng(143)  # gerador próprio: nada do que já foi posto muda
    petals = [f for f in triangles(flower.f) if min(flower.v[i][1] for i in f) > -0.2]  # sem o cálice
    near_v, near_f = cup(flower, np.zeros(3), UP, petals)
    near_radius = np.linalg.norm(np.array(flower.v)[:, [0, 2]], axis=1).max()

    light, chosen, report = {}, [], {}
    for g, (name, arrays, proto, heart, facing, wood) in enumerate(groups):
        v = np.array(proto.v) - heart
        radius = np.linalg.norm(v - np.outer(v @ facing, facing), axis=1).max()
        turns = [np.array(Quaternion((w, x, y, z)).to_matrix()) for x, y, z, w in arrays["ROTATION"].tolist()]
        scale = arrays["SCALE"][:, 0].astype(float)
        hearts = np.array([at + t @ (heart * k) for at, t, k in zip(arrays["TRANSLATION"], turns, scale)])
        near = np.zeros(len(hearts), dtype=bool)
        stretches = [{} for _ in hearts]
        for width, height_, ratio in SCREENS:
            px, where = journey.largest_on_screen(hearts, radius * scale, width, height_, ratio)
            near |= px >= NEAR_PX
            for i in np.flatnonzero(px >= NEAR_PX):
                stretches[i][where[i]] = max(stretches[i].get(where[i], 0), px[i])
        if pointed and pointed[0] == name:
            near[np.all(np.abs(arrays["TRANSLATION"] - pointed[1]) < 1e-5, axis=1)] = True
        by_stretch = {}
        for i in np.flatnonzero(near):
            s = max(stretches[i], key=stretches[i].get) if stretches[i] else "pointed"
            by_stretch[s] = by_stretch.get(s, 0) + 1
        report[name] = {"flowers": len(hearts), "near": int(near.sum()), "by_stretch": by_stretch}
        light[name] = {k: a[~near] for k, a in arrays.items()}
        to_y = rotation_between(UP, facing)
        for i in np.flatnonzero(near):
            chosen.append((g, i, hearts[i], turns[i] @ facing, turns[i] @ to_y, radius * scale[i], arrays["_COLOR_0"][i]))

    # O que nenhum pedúnculo pode atravessar e não se move: as flores leves e `others`.
    still = []
    for name, arrays, proto, heart, facing, _ in groups:
        v, f = cup(proto, heart, facing)
        for at, k, q in zip(light[name]["TRANSLATION"], light[name]["SCALE"], light[name]["ROTATION"]):
            x, y, z, w = q.tolist()
            still.append(((v * k) @ np.array(Quaternion((w, x, y, z)).to_matrix()).T + at, f))
    still = joined(still + list(others))
    woods = [BVHTree.FromPolygons(np.array(w.v).tolist(), triangles(w.f), all_triangles=True) for *_, w in groups]
    # Pontos da casca, um por centímetro quadrado, com a normal: de onde um pedúnculo pode sair.
    wood_v, wood_n, trees = [], [], []
    for *_, w in groups:
        v, n, t = np.array(w.v), np.array(w.n), np.array(triangles(w.f))
        area = np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1) / 2
        k = np.repeat(np.arange(len(t)), pick.poisson(area * 1e4))
        a, b = pick.random(len(k)), pick.random(len(k))
        flip = a + b > 1
        a[flip], b[flip] = 1 - a[flip], 1 - b[flip]
        weights = np.stack([1 - a - b, a, b], 1)
        wood_v.append(np.einsum("kj,kjd->kd", weights, v[t[k]]))
        wood_n.append(unit(np.einsum("kj,kjd->kd", weights, n[t[k]])))
        trees.append(KDTree(len(k)))
        for j, x in enumerate(wood_v[-1]):
            trees[-1].insert(x.tolist(), j)
        trees[-1].balance()

    placed = []  # (grupo, coração, translação, rotação, escala, tinta, concha, segmentos, malha deles)
    placed_hearts = np.zeros((len(chosen), 3))
    dropped = moved = rerouted = paper_dropped = 0
    # A flor para a qual ele aponta primeiro: as outras se desviam dela.
    chosen.sort(key=lambda c: not (pointed and groups[c[0]][0] == pointed[0] and np.allclose(groups[c[0]][1]["TRANSLATION"][c[1]], pointed[1], atol=1e-5)))
    for n, (g, i, h, f, to_f, size, tint) in enumerate(chosen):
        s = size / near_radius
        if n == 0 and pointed:
            # O coração na ponta do galho, ou o mínimo à frente dela que deixe a flor inteira; o cálice
            # fica na ponta, que é o pedúnculo dela.
            _, _, tip, toward = pointed
            spin = pick.uniform(0, math.tau)
            r = axis_angle(toward, spin) @ rotation_between(UP, toward)
            for ahead in np.arange(0, 0.0301, 0.002):
                shell = (near_v * s) @ r.T + tip + toward * ahead
                if not overlaps(shell, near_f, solid):
                    break
            else:
                raise RuntimeError("The flower at the tip of the low limb is cut by the wood")
            placed_hearts[len(placed)] = tip + toward * ahead
            placed.append((g, tip + toward * ahead, tip + toward * ahead, r, s, tint, shell, [], None))
            continue
        def route(pick, clear_of_papers):
            routes = stalk_routes(h, f, size, woods[g], trees[g], wood_v[g], wood_n[g], pick)
            if clear_of_papers:
                routes = itertools.chain(routes, along_twig(h, size, woods[g], trees[g], wood_n[g], pick))
            for p_, d, end, twig in routes:
                spur_r = [min(a * size, 0.8 * twig) for a in SPUR_RADII]
                tip = p_ + d * SPUR_LENGTH * size
                g_ = into_cone(f, unit(end - tip))
                r = rotation_between(f, g_) @ to_f
                shell = (near_v * s) @ r.T + end
                if overlaps(shell, near_f, solid):
                    continue
                segs = [(np.array([p_ - d * spur_r[0], tip]), spur_r, TWIG), (np.array([tip, end]), [x * size for x in STALK_RADII], STALK)]
                if overlaps(shell, near_f, joined([built_stalk(segs[:1])])):  # o próprio esporão
                    continue
                sv, sf = built_stalk(segs)
                if overlaps(sv, sf, still):
                    continue
                close = [placed[j] for j in np.flatnonzero(np.linalg.norm(placed_hearts[: len(placed)] - end, axis=1) < NEIGHBORHOOD)]
                if close and overlaps(sv, sf, joined([(p[6], near_f) for p in close])):
                    continue
                stalks = [p[8] for p in close if p[8]]
                if stalks and overlaps(shell, near_f, joined(stalks)):
                    continue
                if clear_of_papers and (covers_paper(shell) or covers_paper(sv)):
                    continue
                return (g, end, end, r, s, tint, shell, segs, (sv, sf))
            return None

        found = route(pick, False)
        # Só quem cobre um papel procura de novo, com um gerador próprio: o de todas segue como antes.
        if found is not None and (covers_paper(found[6]) or covers_paper(found[8][0])):
            found = route(np.random.default_rng((155, n)), True)
            rerouted += 1
            paper_dropped += found is None
        if found is not None:
            moved += bool(np.linalg.norm(found[1] - h) > 1e-6)
        if found is None:
            dropped += 1
            continue
        placed_hearts[len(placed)] = found[1]
        placed.append(found)

    # Em ordem de lugar (curva Z numa grade de 2 cm), que comprime melhor que a do gerador; ninguém as afina.
    cell = np.floor((np.array([p[1] for p in placed]) + 50) / 0.02).astype(np.int64)
    placed = [placed[j] for j in np.argsort([morton(c) for c in cell], kind="stable")]
    stalked = {
        "TRANSLATION": np.array([p[2] for p in placed], dtype="<f4"),
        "SCALE": np.array([[p[4]] * 3 for p in placed], dtype="<f4"),
        "ROTATION": np.array([quat_of(p[3]) for p in placed], dtype="<f4"),
        "_COLOR_0": np.array([p[5] for p in placed], dtype="<f4"),
    }
    report["stalked"] = {"kept": len(placed), "moved": moved, "dropped": dropped}
    report["papers"] = {"rerouted": rerouted, "dropped": paper_dropped}
    return light, stalked, [(p[0], p[7]) for p in placed], report


def unit_stalk():
    """O pedaço de pedúnculo instanciado: um tubo reto de 3 lados, de raio 1, de (0, 0, 0) a (0, 1, 0), branco,
    fechado por uma tampa plana na ponta (a de `tube` é um bico, que a escala esticaria)."""
    m = Mesh()
    tube(m, [(0, 0, 0), (0, 1, 0)], [1, 1], np.ones(3), 3)
    m.add([(0, 1, 0)], [], np.ones(3), (0, 1, 0))
    m.f += [(3 + s, 3 + (s + 1) % 3, 6) for s in range(3)]
    m.c = [np.ones(3)] * len(m.v)
    return m


def stalk_pieces(segments):
    """Cada trecho reto dos segmentos (pontos, raios, cor) como (início, escala, rotação, cor): uma instância
    de `unit_stalk`, com o raio médio do trecho."""
    out = []
    for points, radii, color in segments:
        for k in range(len(points) - 1):
            d = points[k + 1] - points[k]
            r = (radii[k] + radii[k + 1]) / 2
            out.append((points[k], np.array([r, np.linalg.norm(d), r]), rotation_between(UP, unit(d)), color))
    return out


def built_stalk(segments):
    """Os triângulos dos esporões e pedúnculos de uma flor como vão no arquivo: um tubo reto por trecho."""
    proto = unit_stalk()
    v, f = np.array(proto.v), triangles(proto.f)
    verts, faces = [], []
    for at, scale, turn, _ in stalk_pieces(segments):
        faces += [tuple(i + len(verts) * len(v) for i in t) for t in f]
        verts.append((v * scale) @ turn.T + at)
    return np.vstack(verts), faces


def stalks_as_built(segments):
    """Todos os esporões e pedúnculos, e o dono de cada triângulo: a ordem da flor, no pedúnculo que entra no
    coração dela; -2 no esporão, que nem a própria flor pode tocar."""
    verts, faces, owner, base = [], [], [], 0
    for j, (_, segs) in enumerate(segments):
        for k, seg in enumerate(segs):
            v, f = built_stalk([seg])
            faces += [tuple(i + base for i in t) for t in f]
            owner += [j if k == len(segs) - 1 else -2] * len(f)
            verts.append(v)
            base += len(v)
    return np.vstack(verts), faces, np.array(owner)


def cut_by_wood_or_stalks(shapes, stalk_v, stalk_f, stalk_owner):
    """Quantas flores, por grupo, a madeira ou o pedúnculo de outra flor corta. `shapes`: (grupo, vértices,
    faces, dono, madeira), com dono -1 para as que não têm pedúnculo aqui."""
    stalks = BVHTree.FromPolygons(stalk_v.tolist(), stalk_f, all_triangles=True)
    out = {}
    for group, v, f, own, wood in shapes:
        b = BVHTree.FromPolygons(np.asarray(v).tolist(), f, all_triangles=True)
        hit = bool(b.overlap(wood)) or any(stalk_owner[j] != own for _, j in b.overlap(stalks))
        out[group] = out.get(group, 0) + hit
    return out


def overhang_tree():
    """Dark foreground tree whose limbs lean over the upper left (ENV-001)."""
    t = Tree()
    trunk = polyline([(0, -0.3, 0), (0.1, 1.4, 0), (-0.1, 3.0, 0.1), (0.3, 4.4, 0)])
    tube(t.mesh, trunk, np.linspace(0.48, 0.24, len(trunk)), BARK_DARK, 8, cap=True)
    arms = [
        ((0, 2.6, 0.1), (1.0, 0.55, 0.15), 1.7, 0.16), ((0.2, 3.9, 0), (0.95, 0.5, 0.5), 1.7, 0.15),
        ((0.3, 4.4, 0), (0.5, 0.9, -0.4), 1.7, 0.15), ((0.3, 4.4, 0), (-0.6, 0.9, 0.3), 1.6, 0.14),
        ((0.1, 3.5, 0), (-0.9, 0.5, -0.5), 1.5, 0.13), ((0.2, 4.1, 0), (0.6, 0.4, -0.9), 1.5, 0.12),
    ]
    for p, d, length, r in arms:
        t.grow(p, d, length, r, 2, BARK_DARK, spread=0.5, up=0.02, shrink=0.8, site_step=0.45)
    return t


def open_tree():
    """Tall pale trunk with an open, spreading crown (ENV-003)."""
    t = Tree()
    trunk = polyline([(0, -0.3, 0), (0.15, 2.2, 0), (-0.1, 4.6, 0.1), (0.25, 6.6, 0)])
    tube(t.mesh, trunk, np.linspace(0.3, 0.14, len(trunk)), BARK_PALE, 7, cap=True)
    arms = [
        ((0.0, 3.6, 0.0), (1.0, 0.55, 0.3), 1.6, 0.10), ((0, 4.6, 0.1), (-1.0, 0.6, 0.2), 1.8, 0.11),
        ((0.1, 5.4, 0), (0.3, 0.6, 1.0), 1.5, 0.09), ((0.15, 5.8, 0), (0.2, 0.6, -1.0), 1.5, 0.09),
        ((0.25, 6.6, 0), (0.7, 0.8, 0.1), 1.5, 0.10), ((0.25, 6.6, 0), (-0.5, 0.9, -0.2), 1.5, 0.10),
    ]
    for p, d, length, r in arms:
        t.grow(p, d, length, r, 2, BARK_PALE, spread=0.5, up=0.06, shrink=0.8, site_step=0.5)
    return t


# --- Tree line prototypes (one mesh each, instanced) --------------------------
PINE_DARK, PINE_LIGHT = rgb("#263a2a"), rgb("#52683c")
LEAF_DARK, LEAF_LIGHT = rgb("#3a5230"), rgb("#7c8f45")
OLIVE_DARK, OLIVE_LIGHT = rgb("#48562f"), rgb("#8f9655")


def araucaria():
    """Tall tufted conifer: bare trunk, upswept candelabra limbs (ENV-004)."""
    m = Mesh()
    trunk = polyline([(0, -0.5, 0), (0.1, 5, 0), (0, 10, 0.1), (0.1, 13.6, 0)], 2)
    tube(m, trunk, np.linspace(0.34, 0.12, len(trunk)), BARK_DARK, 6)
    tuft = clump(16, 0.46, PINE_DARK, PINE_LIGHT, core=0.45, aspect=3.2, squash=0.8, tilt=1.0)
    tiers = [(6.4, 3.4, 4), (7.8, 4.2, 5), (9.2, 4.1, 6), (10.6, 3.5, 6), (11.9, 2.6, 5), (13.0, 1.5, 4)]
    for j, (y, reach, count) in enumerate(tiers):
        for k in range(count):
            a = k * math.tau / count + j * 0.7 + rng.normal(0, 0.2)
            r = reach * (0.78 + 0.35 * rng.random())
            lift = 1.5 + 0.25 * r * rng.random()
            u = np.array([math.cos(a), 0, math.sin(a)])
            pts = [np.array([0, y, 0]), u * r * 0.45 + (0, y + 0.12, 0), u * r * 0.82 + (0, y + lift * 0.5, 0), u * r + (0, y + lift, 0)]
            tube(m, pts, [0.09, 0.07, 0.055, 0.04], BARK_DARK, 3)
            m.merge(tuft, 0.8 + 0.28 * rng.random(), pts[-1], rng.random() * math.tau)
            if r > 2.6:
                m.merge(tuft, 0.5 + 0.2 * rng.random(), pts[2] + (0, 0.15, 0), rng.random() * math.tau)
    m.merge(tuft, (1.5, 1.1, 1.5), (0.1, 14.6, 0))
    return m


def lobed(lobes, dark, light, trunk_top, bark, trunk_r, leaves=20, squash=0.8):
    m = Mesh()
    trunk = polyline([(0, -0.5, 0), (0.15, trunk_top * 0.5, 0.05), (0, trunk_top, 0)], 2)
    tube(m, trunk, np.linspace(trunk_r, trunk_r * 0.5, len(trunk)), bark, 5)
    variants = [clump(leaves, 0.42, dark, light, core=0.7, aspect=2.3, squash=squash, tilt=1.0) for _ in range(3)]
    for i, (x, y, z, r) in enumerate(lobes):
        start = np.array([0, trunk_top * 0.8, 0])
        tube(m, [start, (start + (x, y, z)) / 2 + (0, -0.2, 0), (x, y, z)], [trunk_r * 0.45, trunk_r * 0.3, 0.04], bark, 3)
        m.merge(variants[i % 3], (r, r * (0.85 + 0.2 * rng.random()), r), (x, y, z), rng.random() * math.tau, 0.85 + 0.3 * rng.random())
    return m


def spreading_tree():
    """Broad, flat-topped open crown (ENV-004)."""
    lobes = [(math.cos(a) * r, 5.6 + h, math.sin(a) * r, s) for a, r, h, s in [
        (0.2, 3.1, 0.1, 1.35), (1.3, 2.4, 0.6, 1.2), (2.3, 3.4, -0.2, 1.3), (3.4, 2.7, 0.5, 1.4), (4.4, 3.2, 0.0, 1.2),
        (5.4, 2.6, 0.7, 1.3), (0.9, 0.8, 1.1, 1.5), (3.9, 1.0, 1.0, 1.3)]]
    return lobed(lobes, OLIVE_DARK, OLIVE_LIGHT, 4.2, BARK_WARM, 0.26, squash=0.6)


def round_tree():
    """Dense rounded mass that reaches almost to the ground (ENV-001 banks)."""
    lobes = [(0.1, 4.6, 0, 1.6), (1.3, 3.5, 0.5, 1.6), (-1.4, 3.3, 0.3, 1.5), (0.2, 3.2, 1.4, 1.5), (-0.2, 3.6, -1.3, 1.5),
             (1.7, 1.9, -0.6, 1.4), (-1.5, 1.6, 0.4, 1.5)]
    return lobed(lobes, LEAF_DARK, LEAF_LIGHT, 2.6, BARK_DARK, 0.3, squash=0.95)


def tall_tree():
    """Slim eucalyptus-like tree with stacked, offset foliage (ENV-001, ENV-003)."""
    lobes = [(0.9, 5.2, 0.3, 0.95), (-1.0, 6.3, -0.2, 1.05), (0.7, 7.3, -0.6, 1.15), (-0.5, 8.3, 0.5, 1.1), (0.9, 8.9, 0.3, 1.0),
             (0.0, 10.0, -0.1, 1.05), (-1.1, 8.9, -0.7, 0.75)]
    return lobed(lobes, OLIVE_DARK, LEAF_LIGHT, 8.2, BARK_PALE, 0.2, squash=0.75)


def grass_tuft(blades, width, dark, light, lean=0.5):
    """Single-triangle blades, emitted on both sides with an up-facing normal so
    they light like the ground they stand on."""
    m = Mesh()
    for i in range(blades):
        a = i * math.tau / blades + rng.normal(0, 0.4)
        u = np.array([math.cos(a), 0, math.sin(a)])
        w = np.array([-u[2], 0, u[0]])
        base = u * 0.16 * rng.random()
        h = 0.6 + 0.4 * rng.random()
        verts = [base - w * width, base + w * width, base + u * lean * h * 0.8 + (0, h, 0)]
        m.add(verts, [(0, 1, 2)], [dark, dark, light], unit(np.array([0, 1, 0]) + u * 0.25))
        m.add(verts[::-1], [(0, 1, 2)], [light, dark, dark], unit(np.array([0, 1, 0]) + u * 0.25))
    return m


def stone():
    v = ICO_V * (0.8 + 0.4 * rng.random((12, 1))) * (1, 0.55, 0.8)
    return Mesh().add(v, ICO_F, rgb("#8d887c"), unit(ICO_V * (1, 1.4, 1)))


def petal():
    return Mesh().add([(-1, 0, 0), (0, 0.2, -0.6), (1, 0, 0), (0, 0.12, 0.6)], [(0, 3, 2, 1)], rgb("#f1c3cf"), (0, 1, 0))


def shore_rail():
    """Low rustic log rail on the left of the near bank (ENV-001)."""
    m = Mesh()
    xs = np.linspace(-12.6, -2.2, 6)
    zs = np.array([-8.0, -7.75, -7.7, -7.8, -8.0, -8.25])
    ys = height(xs, zs)
    top = np.stack([xs, ys + 0.62, zs], 1)
    for p, y in zip(top, ys):
        tube(m, [(p[0], y - 0.2, p[2]), (p[0], y + 0.7, p[2])], [0.075, 0.065], BARK_WARM * 0.8, 6)
    for a, b in zip(top[:-1], top[1:]):
        d = unit(b - a) * 0.15
        tube(m, [a - d, (a + b) / 2 - (0, 0.03, 0), b + d], [0.06, 0.055, 0.06], BARK_WARM, 6)
    return m


def compact(m):
    used = sorted({i for f in m.f for i in f})
    remap = {o: k for k, o in enumerate(used)}
    out = Mesh()
    out.v, out.c, out.n = ([src[i] for i in used] for src in (m.v, m.c, m.n))
    out.f = [tuple(remap[i] for i in f) for f in m.f]
    return out


def terrain():
    xs = np.unique(np.round(np.concatenate([np.linspace(-95, -16, 18), np.arange(-15, 20.1, 0.52), np.linspace(21, 100, 20)]), 3))
    zs = np.unique(np.round(np.concatenate([np.linspace(-105, -18, 22), np.arange(-17, 8.1, 0.52), np.linspace(9, 60, 12)]), 3))
    gx, gz = np.meshgrid(xs, zs)
    x, z = gx.ravel(), gz.ravel()
    e = 0.2
    n = unit(np.stack([height(x - e, z) - height(x + e, z), np.full_like(x, 2 * e), height(x, z - e) - height(x, z + e)], 1))
    d = lake_distance(x, z).reshape(gx.shape)
    w = len(xs)
    faces = []
    for j in range(len(zs) - 1):
        for i in range(w - 1):
            if d[j : j + 2, i : i + 2].max() < -2.2:  # deep under water: never seen
                continue
            p = j * w + i
            faces.append((p, p + w, p + w + 1, p + 1))
    return compact(Mesh().add(np.stack([x, height(x, z), z], 1), faces, ground_color(x, z), n))


def lake():
    """Flat water. Vertex color carries the daylight value structure: pale open
    water, darker and greener along the wooded banks, with soft ripple bands."""
    xs, zs = np.linspace(-24, 56, 72), -np.concatenate([np.linspace(8, 20, 22), np.linspace(21, 74, 46)])
    gx, gz = np.meshgrid(xs, zs)
    x, z = gx.ravel(), gz.ravel()
    d = lake_distance(x, z)
    c = mix(rgb("#8fb3bd"), rgb("#b9d2d4"), smooth(-12, -48, z))
    bank = smooth(8.5, 0.5, -d) * np.maximum(smooth(-16, -26, z), 0.25)
    c = mix(c, rgb("#587360"), bank * 0.85)
    ripple = noise(x * 0.12, z * 1.1) * 0.6 + noise(x * 0.3 + 9, z * 2.3) * 0.4
    c = c * (0.9 + 0.22 * ripple)[:, None]
    w = len(xs)
    dd = d.reshape(gx.shape)
    faces = []
    for j in range(len(zs) - 1):
        for i in range(w - 1):
            if dd[j : j + 2, i : i + 2].min() > 1.5:
                continue
            p = j * w + i
            faces.append((p, p + 1, p + w + 1, p + w))
    return compact(Mesh().add(np.stack([x, np.full_like(x, LAKE_LEVEL), z], 1), faces, c, (0, 1, 0)))


def hills():
    """Three overlapping ridges with built-in aerial perspective (unlit)."""
    m = Mesh()
    rows = [(112, 9, 5, "#7f9a86", "#93a98c", 3), (140, 13, 8, "#96aeb0", "#a6bab2", 7), (172, 20, 10, "#b3c6cf", "#c0d0d3", 13)]
    n = 140
    a = np.linspace(0, math.tau, n + 1)
    for radius, base, amp, top, low, seed in rows:
        # Low gap straight down the lake so the horizon stays open.
        gap = 1 - 0.62 * np.exp(-((np.angle(np.exp(1j * (a + math.pi / 2 - 0.05))) / 0.38) ** 2))
        h = (base * 0.55 + amp * fbm(np.cos(a) * 4 + seed + 8, np.sin(a) * 4 + seed + 8)) * gap
        x, z = np.cos(a) * radius, np.sin(a) * radius - 10
        v = np.concatenate([np.stack([x, np.full_like(x, -6), z], 1), np.stack([x, h * 0.5, z], 1), np.stack([x, h, z], 1)])
        tints = (rgb(low), mix(rgb(low), rgb(top), 0.5), rgb(top))
        c = np.concatenate([np.tile(t, (n + 1, 1)) for t in tints])
        faces = []
        for r in range(2):
            for i in range(n):
                p = r * (n + 1) + i
                faces.append((p, p + 1, p + n + 2, p + n + 1))
        m.add(v, faces, c, (0, 1, 0))
    return m


def sky():
    """Afternoon dome (unlit): pale warm horizon, clear blue above, broken soft
    cloud (ENV-003). Neutral daylight only; dusk belongs to a later chapter."""
    radius, nu, nv = 230, 108, 38
    el = np.concatenate([[-0.12], np.linspace(0, 1, nv) ** 1.35 * (math.pi / 2)])
    az = np.linspace(0, math.tau, nu + 1)
    ga, ge = np.meshgrid(az, el)
    a, e = ga.ravel(), ge.ravel()
    v = np.stack([np.cos(e) * np.cos(a), np.sin(e), np.cos(e) * np.sin(a)], 1)
    t = np.clip(np.sin(e), 0, 1)
    c = mix(rgb("#f4ead0"), rgb("#a9d2ee"), smooth(0.0, 0.2, t))
    c = mix(c, rgb("#4c93d8"), smooth(0.15, 0.75, t))
    # Clouds: noise projected on a plane overhead, so they compress at the horizon.
    p = v / (np.maximum(v[:, 1:2], 0) + 0.22)
    # Rotated and warped, so the noise lattice never shows as straight cloud edges.
    px, pz = (p[:, 0] * 0.8 - p[:, 2] * 0.6) * 1.7, (p[:, 0] * 0.6 + p[:, 2] * 0.8) * 1.7
    px, pz = px + 0.9 * fbm(px + 3, pz + 40, 3), pz + 0.9 * fbm(px + 44, pz + 7, 3)
    dens = fbm(px + 31, pz + 12, 5)
    cover = smooth(0.52, 0.66, dens) * smooth(0.02, 0.14, t) * 0.92
    c = mix(c, mix(rgb("#d9e2ee"), rgb("#ffffff"), smooth(0.53, 0.66, dens)), cover)
    w = nu + 1
    faces = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(len(el) - 1) for i in range(nu)]
    return Mesh().add(v * radius, faces, c, -v)


# --- Placement ---------------------------------------------------------------
class Scatter:
    """Instances of one prototype. Order is shuffled, so lowering
    InstancedMesh.count at runtime thins the group evenly."""

    def __init__(self):
        self.items = []

    def put(self, pos, scale=1.0, yaw=None, tint=1.0, quat=None):
        if quat is None:
            yaw = rng.random() * math.tau if yaw is None else yaw
            quat = (0.0, math.sin(yaw / 2), 0.0, math.cos(yaw / 2))
        as3 = [np.broadcast_to(np.asarray(a, dtype=float), (3,)) for a in (pos, scale, tint)]
        self.items.append((as3[0], as3[1], np.asarray(quat, dtype=float), as3[2]))

    def arrays(self):
        order = rng.permutation(len(self.items))
        cols = [np.array([self.items[i][k] for i in order], dtype="<f4") for k in range(4)]
        return {"TRANSLATION": cols[0], "SCALE": cols[1], "ROTATION": cols[2], "_COLOR_0": cols[3]}


def tilted_quat(tilt=0.35):
    """Random yaw plus a small tilt, so lifted normals keep pointing up."""
    yaw = rng.random() * math.tau
    q = np.array([rng.normal(0, tilt * 0.5), math.sin(yaw / 2), rng.normal(0, tilt * 0.5), math.cos(yaw / 2)])
    return q / np.linalg.norm(q)


def ground(x, z, sink=0.0):
    return np.array([x, float(height(np.array([x]), np.array([z]))[0]) - sink, z])


def warm_tint(spread=0.12):
    v = 1 + rng.normal(0, spread)
    return np.array([v * (1 + rng.normal(0, 0.05)), v, v * (1 - abs(rng.normal(0, 0.07)))])


def haze(p, tint):
    """Mild built-in value lift with distance; scene fog does the rest."""
    return tint * (1 + 0.25 * smooth(25, 75, math.hypot(p[0], p[2] - 6)))


def rotate_yaw(p, yaw):
    cy, sy = math.cos(yaw), math.sin(yaw)
    return np.array([p[0] * cy + p[2] * sy, p[1], -p[0] * sy + p[2] * cy])


# --- Blender side --------------------------------------------------------------
def material(name, rough=1.0, double=False, unlit=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    col = nt.nodes.new("ShaderNodeVertexColor")
    col.layer_name = "Color"
    if unlit:
        # The glTF exporter reads a Background shader as KHR_materials_unlit.
        sh = nt.nodes.new("ShaderNodeBackground")
        nt.links.new(col.outputs["Color"], sh.inputs["Color"])
        nt.links.new(sh.outputs["Background"], out.inputs["Surface"])
    else:
        sh = nt.nodes.new("ShaderNodeBsdfPrincipled")
        sh.inputs["Roughness"].default_value = rough
        sh.inputs["Metallic"].default_value = 0.0
        nt.links.new(col.outputs["Color"], sh.inputs["Base Color"])
        nt.links.new(sh.outputs["BSDF"], out.inputs["Surface"])
    m.use_backface_culling = not double
    return m


def to_blender(mesh, name, mat, uv=False):
    v, n = np.array(mesh.v), unit(np.array(mesh.n))
    data = bpy.data.meshes.new(name)
    data.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], mesh.f)
    attr = data.color_attributes.new("Color", "BYTE_COLOR", "POINT")
    c = np.clip(np.array(mesh.c), 0, 1)
    attr.data.foreach_set("color", np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel())
    data.polygons.foreach_set("use_smooth", np.ones(len(data.polygons), dtype=bool))
    if uv:
        loops = np.zeros(len(data.loops), dtype=np.int64)
        data.loops.foreach_get("vertex_index", loops)
        data.uv_layers.new(name="UVMap").data.foreach_set("uv", np.array(mesh.uv, dtype=np.float32)[loops].ravel())
    data.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1).tolist())
    data.materials.append(mat)
    data.update()
    return data


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    groups, instances, stats = {}, {}, {}

    mats = {
        "ground": material("Env_Ground"),
        "grass": material("Env_Grass"),
        "leaf": material("Env_Foliage"),
        "bark": material("Env_Bark"),
        "blossom": material("Env_Blossom", rough=0.9),
        "water": material("Env_Water", rough=0.22),
        "horizon": material("Env_Horizon", double=True, unlit=True),
    }

    def link(name, data, parent, at=(0, 0, 0)):
        o = bpy.data.objects.new(name, data)
        o.location = (at[0], -at[2], at[1])
        o.parent = parent
        scene.collection.objects.link(o)
        return o

    def group(name):
        if name not in groups:
            groups[name] = link(name, None, None)
        return groups[name]

    def place(parent, name, data, at=(0, 0, 0), scatter=None):
        link(name, data, group(parent), at)
        if scatter is not None:
            instances[name] = scatter.arrays()
        stats[name] = (sum(len(p.vertices) - 2 for p in data.polygons), len(scatter.items) if scatter else 1)

    # Terrain, water, horizon
    place("Terrain", "Terrain_Ground", to_blender(terrain(), "Terrain_Ground", mats["ground"]))
    place("Lake", "Lake_Water", to_blender(lake(), "Lake_Water", mats["water"]))
    place("Horizon", "Horizon_Hills", to_blender(hills(), "Horizon_Hills", mats["horizon"]))
    place("Horizon", "Horizon_Sky", to_blender(sky(), "Horizon_Sky", mats["horizon"]))

    # Sakura -------------------------------------------------------------------
    pink_d, pink_l = rgb("#eaa6bd"), rgb("#ffe9ee")
    clump(32, 0.26, pink_d, pink_l, core=0.0, aspect=1.2, tilt=0.8, jitter=0.45, lift=0.8)  # the old hero's blossom, dropped (below)
    blossom_lite = to_blender(clump(18, 0.36, pink_d, pink_l, core=0.0, aspect=1.2, tilt=0.8, jitter=0.45, lift=0.8), "Blossom_Cluster_Lite", mats["blossom"])

    def bloom(scatter, sites, origin, keep, r0, r1, yaw=0.0, scale=1.0):
        for p, depth in sites:
            if rng.random() > keep * (1.0 if depth == 0 else 0.7):
                continue
            s = (r0 + (r1 - r0) * rng.random() ** 1.6) * scale
            tint = mix(np.array([1.0, 0.84, 0.9]), np.array([1.05, 1.0, 1.0]), rng.random()) * (0.94 + 0.1 * rng.random())
            scatter.put(rotate_yaw(p * scale, yaw) + origin, s * (0.85 + 0.3 * rng.random(3)), tint=tint, quat=tilted_quat())

    # The hero this script used to draw, and its low limb, are still drawn from the generator and
    # dropped, so that everything placed after them keeps its place. The hero is now Sapling's,
    # placed at the end.
    for make, origin, keep, r0, r1 in ((hero_sakura, SAKURA, 0.86, 0.09, 0.23), (low_branch, np.zeros(3), 0.85, 0.05, 0.1)):
        s = Scatter()
        bloom(s, make().sites, origin, keep, r0, r1)
        s.arrays()

    small = small_sakura()
    wood, flowers = Scatter(), Scatter()
    for x, z, yaw, k in SMALL_SAKURAS:
        o = ground(x, z)
        wood.put(o, k, yaw)
        bloom(flowers, small.sites, o, 0.85, 0.08, 0.2, yaw, k)
    place("Sakura", "Sakura_Grove_Wood", to_blender(small.mesh, "Sakura_Grove_Wood", mats["bark"], uv=True), scatter=wood)
    place("Sakura", "Sakura_Grove_Blossoms", blossom_lite, scatter=flowers)

    petals = Scatter()
    for _ in range(260):
        a, r = rng.random() * math.tau, 3.6 * math.sqrt(rng.random())
        x, z = SAKURA[0] + math.cos(a) * r, SAKURA[2] + math.sin(a) * r + 0.4
        petals.put(ground(x, z, -0.012), 0.03 + 0.03 * rng.random())
    place("Sakura", "Sakura_FallenPetals", to_blender(petal(), "Sakura_Petal", mats["blossom"]), scatter=petals)

    # Near and middle-ground trees ------------------------------------------------
    leaf = to_blender(clump(38, 0.28, LEAF_DARK, LEAF_LIGHT, core=0.34, aspect=2.6, squash=0.62, jitter=0.6, tilt=1.1), "Leaf_Clump", mats["leaf"])
    near_leaves = Scatter()

    def dress(sites, origin, yaw, k, r0, r1, tint):
        for p, depth in sites:
            r = (r0 + (r1 - r0) * rng.random()) * k * (1 if depth == 0 else 0.75)
            near_leaves.put(rotate_yaw(p * k, yaw) + origin, (r, r * (0.8 + 0.3 * rng.random()), r), tint=tint * warm_tint(0.08))

    big = overhang_tree()
    o = ground(*OVERHANG)
    place("Trees", "Trees_Overhang_Wood", to_blender(big.mesh, "Trees_Overhang_Wood", mats["bark"]), o)
    dress(big.sites, o, 0.0, 1.0, 0.45, 0.8, np.array([0.85, 0.9, 0.85]))
    op, open_wood = open_tree(), Scatter()
    for x, z, yaw, k in OPEN_TREES:
        o = ground(x, z)
        open_wood.put(o, k, yaw)
        dress(op.sites, o, yaw, k, 0.5, 0.9, np.array([1.1, 1.1, 1.0]))
    place("Trees", "Trees_Open_Wood", to_blender(op.mesh, "Trees_Open_Wood", mats["bark"]), scatter=open_wood)
    place("Trees", "Trees_Near_Leaves", leaf, scatter=near_leaves)

    # Tree line --------------------------------------------------------------------
    line = {k: Scatter() for k in ("Araucaria", "Spreading", "Round", "Tall")}

    def tree(kind, x, z, k):
        p = ground(x, z, 0.1)
        line[kind].put(p, k * np.array([1, 0.92 + 0.16 * rng.random(), 1]), tint=haze(p, warm_tint(0.1)))

    # Hand-placed silhouettes first: they define the skyline.
    for kind, x, z, k in [
        ("Araucaria", -12.6, -33.5, 1.0), ("Araucaria", -17.5, -27, 0.72), ("Araucaria", 29, -56, 1.05), ("Araucaria", 56, -14, 0.95),
        ("Spreading", -14.0, -22.5, 1.0), ("Spreading", -7.5, -48, 1.15), ("Spreading", 21, -62, 1.25), ("Spreading", 49, -36, 1.2),
        ("Spreading", 55, 3, 1.2), ("Tall", -10.5, -42, 0.95), ("Tall", -6.0, -58, 1.0), ("Tall", 35, -49, 1.05), ("Tall", 37.5, -46, 0.85),
        ("Tall", 53, -8, 0.95), ("Tall", 47, 9, 0.85), ("Round", -16, -19.5, 0.8), ("Round", -12.2, -27, 0.75), ("Round", 27, -50, 1.1),
        ("Round", 45, -39, 1.1),
    ]:
        tree(kind, x, z, k)
    # Then an irregular bank of vegetation around the water and the east field.
    tries, placed = 0, 0
    while placed < 175 and tries < 12000:
        tries += 1
        x, z = rng.uniform(-42, 72), rng.uniform(-88, 22)
        d = lake_distance_at(x, z)
        far_bank = z < -19 and 1.8 < d < (9 if rng.random() < 0.75 else 20)
        left_wood = x < -15.5 and z < 6 and d > 1.8
        east_wood = x > 44 and d > 2
        if not (far_bank or left_wood or east_wood):
            continue
        # Open gap straight down the lake: low shrubs only.
        if -3 < x < 13 and z < -60:
            if rng.random() < 0.4:
                tree("Round", x, z, rng.uniform(0.35, 0.6))
                placed += 1
            continue
        if fbm(np.array([x * 0.08]), np.array([z * 0.08]))[0] < 0.42:
            continue
        kind = rng.choice(["Round"] * 5 + ["Spreading", "Tall"])
        tree(str(kind), x, z, rng.uniform(0.6, 1.15) * (0.8 if z > -30 and x < 0 else 1.0))
        placed += 1
    for kind, build in (("Araucaria", araucaria), ("Spreading", spreading_tree), ("Round", round_tree), ("Tall", tall_tree)):
        name = f"TreeLine_{kind}"
        place("Trees", name, to_blender(build(), name, mats["leaf"]), scatter=line[kind])

    # Undergrowth ------------------------------------------------------------------
    bush = to_blender(clump(40, 0.3, LEAF_DARK, OLIVE_LIGHT, core=0.58, aspect=2.2, squash=0.85, jitter=0.35, tilt=1.3), "Undergrowth_Bush", mats["leaf"])
    bushes = Scatter()
    for x, z, r in [
        (-5.9, -8.2, 0.75), (-6.7, -8.0, 0.55), (-3.4, -8.9, 0.4), (-10.6, -7.2, 0.8), (-9.2, -4.4, 0.6), (6.6, -11.2, 0.6), (5.6, -10.6, 0.4),
        (12.8, -11.6, 0.5), (17.4, -9.4, 0.7), (18.4, -7.2, 0.55), (15.0, -0.6, 0.45), (9.0, 4.6, 0.5), (-7.6, 3.2, 0.45), (-12.4, -2.2, 0.9),
        (-13.2, 0.4, 0.8), (21, -10.2, 0.8), (24, 3.4, 0.8), (-11.6, -8.0, 0.7),
    ]:
        for _ in range(3):
            k = r * rng.uniform(0.55, 1.0)
            p = ground(x + rng.normal(0, r * 0.7), z + rng.normal(0, r * 0.5))
            bushes.put(p + (0, k * 0.45, 0), (k * 1.15, k, k), tint=warm_tint(0.12))
    tries = 0
    while len(bushes.items) < 130 and tries < 4000:  # fringe along the far shoreline
        tries += 1
        x, z = rng.uniform(-20, 52), rng.uniform(-72, -17)
        if 0.3 < lake_distance_at(x, z) < 1.8:
            k = rng.uniform(0.7, 1.7)
            p = ground(x, z)
            bushes.put(p + (0, k * 0.4, 0), (k * 1.4, k * 0.8, k), tint=haze(p, warm_tint(0.12)))
    place("Vegetation", "Undergrowth_Bushes", bush, scatter=bushes)

    tuft = to_blender(grass_tuft(7, 0.045, rgb("#546e31"), rgb("#9fac52")), "Grass_Tuft", mats["grass"])
    short, tall, reeds = Scatter(), Scatter(), Scatter()
    tries = 0
    while len(short.items) < 2100 and tries < 40000:
        tries += 1
        x, z = rng.uniform(-13, 19), rng.uniform(-12, 5.2)
        pd = float(path_distance(np.array([x]), np.array([z]))[0])
        if lake_distance_at(x, z) < 0.8 or pd < 0.95 or math.hypot(x - CHARACTER[0], z - CHARACTER[2]) < 1.0:
            continue
        if noise(np.array([x * 0.55]), np.array([z * 0.55 + 40]))[0] < 0.4:
            continue
        # Keep the copy corner of the hero frame low and quiet.
        k = rng.uniform(0.07, 0.13) if x < -0.2 and z > 0.4 else rng.uniform(0.1, 0.24)
        short.put(ground(x, z, 0.02), (k * 1.5, k, k * 1.5), tint=warm_tint(0.12))
    tries = 0
    while len(tall.items) < 620 and tries < 30000:
        tries += 1
        x, z = rng.uniform(4, 26), rng.uniform(-13, 5)
        d = lake_distance_at(x, z)
        on_flank = 0.5 < float(rise_radius(x, z)) < 1.02 and noise(np.array([x * 0.6]), np.array([z * 0.6]))[0] > 0.35
        if d < 0.3 or math.hypot(x - SAKURA[0], z - SAKURA[2]) < 2 or not (on_flank or d < 1.6):
            continue
        tall.put(ground(x, z, 0.03), rng.uniform(0.28, 0.5), tint=warm_tint(0.1) * np.array([1.0, 1.0, 0.9]))
    # Short dry grass on the crown, where the character will lie.
    for _ in range(260):
        a, r = rng.random() * math.tau, 3.2 * math.sqrt(rng.random())
        k = rng.uniform(0.06, 0.13)
        short.put(ground(10.6 + math.cos(a) * r, -6.6 + math.sin(a) * r, 0.015), (k * 1.6, k, k * 1.6), tint=warm_tint(0.12) * (1.1, 1.0, 0.85))
    # Foreground plane: a ragged corner of taller grass, right of the hero frame.
    for _ in range(90):
        x, z = rng.uniform(2.7, 5.2), rng.uniform(-0.6, 1.6)
        tall.put(ground(x, z, 0.03), rng.uniform(0.14, 0.3) * (0.7 + 0.25 * (x - 2.7)), tint=warm_tint(0.1) * 0.9)
    tries = 0
    while len(reeds.items) < 210 and tries < 30000:
        tries += 1
        x, z = rng.uniform(-16, 22), rng.uniform(-17, -8)
        if not -0.35 < lake_distance_at(x, z) < 0.7 or abs(x - path_x(-11.2)) < 1.4:
            continue
        if noise(np.array([x * 0.45 + 3]), np.array([z * 0.45]))[0] < 0.42:
            continue
        k = rng.uniform(0.45, 0.85)
        reeds.put(ground(x, z, 0.05), (k * 0.8, k, k * 0.8), tint=warm_tint(0.1))
    place("Vegetation", "Grass_Short", tuft, scatter=short)
    place("Vegetation", "Grass_Tall", tuft, scatter=tall)
    reed = to_blender(grass_tuft(7, 0.02, rgb("#4e6634"), rgb("#a8ad62"), lean=0.25), "Shore_Reed", mats["grass"])
    place("Vegetation", "Shore_Reeds", reed, scatter=reeds)

    stones = Scatter()
    for _ in range(70):
        z = rng.uniform(-11, 6)
        x = float(path_x(z)) + rng.choice([-1, 1]) * rng.uniform(0.6, 1.5)
        stones.put(ground(x, z, 0.015), rng.uniform(0.02, 0.07), tint=warm_tint(0.1))
    place("Terrain", "Terrain_Stones", to_blender(stone(), "Terrain_Stone", mats["bark"]), scatter=stones)
    place("Terrain", "Shore_Rail", to_blender(shore_rail(), "Shore_Rail", mats["bark"]))

    # Markers (empty nodes) -----------------------------------------------------------
    lie = ground(LYING[0], LYING[2])
    for name, at in (
        ("Marker_Character", CHARACTER), ("Marker_LyingPose", lie), ("Marker_LyingView_Target", (0.0, 1.2, -60.0)),
        ("Marker_Blossom_Face", BLOSSOM_FACE),
    ):
        link(name, None, group("Markers"), at)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", export_yup=True, export_apply=False, export_animations=False,
        export_normals=True, export_tangents=False, export_texcoords=True, export_materials="EXPORT",
        export_vertex_color="ACTIVE", export_cameras=False, export_lights=False, export_extras=False,
    )
    add_instancing(OUTPUT, instances)

    print("VETOR_RESULT " + json.dumps({
        "ok": True,
        "file": OUTPUT.relative_to(ROOT).as_posix(),
        "bytes": OUTPUT.stat().st_size,
        "drawn_triangles": sum(t * n for t, n in stats.values()),
        "unique_triangles": sum(t for t, _ in stats.values()),
        "draw_calls": len(stats),
        "nodes": {k: {"triangles": t, "instances": n} for k, (t, n) in stats.items()},
        "lying_marker": [round(float(a), 3) for a in lie],
    }))


def add_instancing(path, instances):
    """Adds EXT_mesh_gpu_instancing attributes to the named nodes of a GLB."""
    raw = path.read_bytes()
    json_len = struct.unpack_from("<I", raw, 12)[0]
    gltf = json.loads(raw[20 : 20 + json_len])
    start = 20 + json_len
    blob = bytearray(raw[start + 8 : start + 8 + struct.unpack_from("<I", raw, start)[0]])
    by_name = {n.get("name"): n for n in gltf["nodes"]}
    for name, arrays in instances.items():
        attributes = {}
        for key, values in arrays.items():
            blob.extend(b"\0" * (-len(blob) % 4))
            data = values.astype("<f4").tobytes()
            gltf["bufferViews"].append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data)})
            blob.extend(data)
            gltf["accessors"].append({
                "bufferView": len(gltf["bufferViews"]) - 1, "componentType": 5126, "count": len(values),
                "type": "VEC4" if values.shape[1] == 4 else "VEC3",
            })
            attributes[key] = len(gltf["accessors"]) - 1
        by_name[name].setdefault("extensions", {})["EXT_mesh_gpu_instancing"] = {"attributes": attributes}
    for field in ("extensionsUsed", "extensionsRequired"):
        gltf[field] = sorted(set(gltf.get(field, [])) | {"EXT_mesh_gpu_instancing"})
    blob.extend(b"\0" * (-len(blob) % 4))
    gltf["buffers"] = [{"byteLength": len(blob)}]
    text = json.dumps(gltf, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    path.write_bytes(
        struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(text) + 8 + len(blob))
        + struct.pack("<II", len(text), 0x4E4F534A) + text
        + struct.pack("<II", len(blob), 0x004E4942) + bytes(blob)
    )


if __name__ == "__main__":
    main()
