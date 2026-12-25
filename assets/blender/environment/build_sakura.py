"""Builds the hero sakura of the grove as its own GLB.

Run from the repository root (Blender 4.2 or later; authored on 5.3.0):

    blender --background --factory-startup --python-exit-code 1 \
        --python assets/blender/environment/build_sakura.py

The tree is Sapling's Hill Cherry (tree D, chosen by the owner in #71): its skeleton comes from
Sapling Tree Gen 1.3.0 (`build_grove.sapling_tree`), and everything seen is made here. The skeleton
grows above the papers and the character (`grown`), the wood is an old cherry's (a thick, fluted
trunk with roots, limbs that swell where they leave it), and each spur opens an umbel of small
flowers instead of a single large one. It shares the conventions of build_grove.py: scene space,
fixed seed, vertex colors, no external asset. The bark's texture is painted at runtime
(scene/backdrop/bark.ts); this file only gives the wood its UVs.

Nodes: `Sakura_Hero_Wood`, `Sakura_Hero_Pointed` (the flower he points at), `Sakura_Hero_Clouds`
(places of the painted bunches), `Sakura_Hero_Blossoms` (instanced umbels) and `Sakura_Hero_Near_1..3`
(instanced umbels with stalks, stamens and buds, where the camera comes close).
"""

import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy  # noqa: E402
import build_grove as grove  # noqa: E402
import build_tanabata  # noqa: E402
import journey  # noqa: E402
import numpy as np  # noqa: E402
from build_grove import BLOSSOM_FACE, ROOT, SAKURA, TRUNK_POINT, Mesh, Scatter, frame, mix, rgb, smooth, unit  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
from mathutils.kdtree import KDTree  # noqa: E402

OUTPUT = ROOT / "assets" / "source-models" / "environment" / "sakura.glb"
SEED = 47
rng = np.random.default_rng(SEED)
UP = np.array([0, 1.0, 0])

# --- Wood -----------------------------------------------------------------------
# Light: the painted texture multiplies them (bark.ts).
BARK, YOUNG, MOSS = rgb("#a88f86"), rgb("#8a665c"), rgb("#8f9a56")
# Radius (m) of the trunk by height, up to its first fork; over it, TRUNK_GIRTH times Sapling's.
TRUNK = ([-0.2, 0.0, 0.2, 0.5, 0.95, 1.6], [0.33, 0.295, 0.25, 0.222, 0.205, 0.182])
TRUNK_GIRTH = 2.4
ROOTS = 7


def grown(p):
    """The skeleton (scene space) grown into a taller, wider crown. Below 2.7 m it stays as it is: the
    papers, the bird, the character's flower and their cameras were placed around those limbs."""
    p = np.array(p, dtype=float)
    y = p[:, 1]
    lift = np.maximum(0, y - 2.7)
    k = 1 + 0.3 * smooth(2.7, 4.6, y)
    out = p.copy()
    for i in (0, 2):
        out[:, i] = AXIS[i] + (p[:, i] - AXIS[i]) * k
    out[:, 1] = y + lift * 0.42 * smooth(2.7, 4.2, y)
    return out


# O galho da flor para a qual ele aponta: um ramo lateral que o Sapling já fez, sem outros nele, o que
# acaba mais perto dela (0,45 m) entre os que têm grossura para chegar lá.
POINTED_LIMB = 151


def reaching(skeleton, radii, spans, tip):
    """The skeleton with that limb turned at its own root, and stretched, until it ends at `tip`: the
    curve, the bends and the taper it grew with stay."""
    first, count = spans[POINTED_LIMB]
    at = slice(first, first + count)
    root, end = skeleton[first], skeleton[first + count - 1]
    if np.linalg.norm(end - tip) > 0.5:
        raise RuntimeError(f"Limb {POINTED_LIMB} ends {np.linalg.norm(end - tip):.2f} m from the flower: pick another")
    k = np.linalg.norm(tip - root) / np.linalg.norm(end - root)
    skeleton, radii = skeleton.copy(), radii.copy()
    skeleton[at] = root + (skeleton[at] - root) @ grove.rotation_between(unit(end - root), unit(tip - root)).T * k
    radii[at] *= k
    return skeleton, radii


def girth(r):
    """An old cherry's limbs are thick and its shoots are as thin as Sapling's."""
    return r * (1 + 1.25 * smooth(0.004, 0.036, r))


def value_noise(seed, cells_u, cells_v):
    """Smooth noise over (u, v), periodic in u (0..1)."""
    table = np.random.default_rng(seed).random((cells_u, cells_v))

    def at(u, v):
        x, y = u * cells_u, np.asarray(v, dtype=float)
        i, j = np.floor(x).astype(int), np.floor(y).astype(int)
        fx, fy = x - i, y - j
        fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        t = lambda a, b: table[a % cells_u, b % cells_v]  # noqa: E731
        return (t(i, j) * (1 - fx) + t(i + 1, j) * fx) * (1 - fy) + (t(i, j + 1) * (1 - fx) + t(i + 1, j + 1) * fx) * fy - 0.5

    return at


def limb(mesh, points, radii, sides, color, shape=None, tint=None, cap=True, own=None):
    """A limb with UVs: one turn (or more, on the trunk) of the painted bark around it. `shape(angle,
    ring points)` scales the radius of each vertex, and the normals follow it. `own`: which limb of the
    tree it is, for the wind (`wind_limbs`); without it the wood stays still, as the trunk."""
    points, radii = np.asarray(points, dtype=float), np.asarray(radii, dtype=float)
    n = len(points)
    tangent = unit(np.gradient(points, axis=0))
    a = np.zeros((n, 3))
    a[0] = frame(tangent[0])[0]
    for i in range(1, n):
        a[i] = unit(a[i - 1] - tangent[i] * np.dot(a[i - 1], tangent[i]))
    b = np.cross(tangent, a)
    t = np.linspace(0, math.tau, sides + 1)
    out = a[:, None] * np.cos(t)[None, :, None] + b[:, None] * np.sin(t)[None, :, None]
    r = np.repeat(radii[:, None], sides + 1, 1)
    if shape is not None:
        r = r * shape(out, points)
    v = points[:, None] + out * r[..., None]
    if shape is None:
        normal = out
    else:
        around = np.roll(v[:, :-1], -1, 1) - np.roll(v[:, :-1], 1, 1)
        around = np.concatenate([around, around[:, :1]], 1)
        normal = unit(np.cross(around, np.gradient(v, axis=0)))
        normal *= np.sign((normal * out).sum(-1, keepdims=True).mean())
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
    tile = float(np.clip(5.5 * radii.max(), 0.07, 0.9))
    turns = max(1, round(math.tau * float(np.median(radii)) / tile))
    uv = np.stack(np.broadcast_arrays(t[None] / math.tau * turns, along[:, None] / tile), -1) + (rng.random(), rng.random())
    c = np.broadcast_to(np.asarray(color, dtype=float).reshape(-1, 1, 3) if np.ndim(color) > 1 else color, v.shape)
    c = c * (0.86 + 0.16 * normal[..., 1:2])
    if tint is not None:
        c = tint(c, v, normal)
    w = sides + 1
    i, s = np.meshgrid(np.arange(n - 1), np.arange(sides), indexing="ij")
    q = (i * w + s).ravel()
    faces = np.stack([q, q + 1, q + 1 + w, q + w], 1).tolist()
    v, normal, c, uv = v.reshape(-1, 3), normal.reshape(-1, 3), c.reshape(-1, 3), uv.reshape(-1, 2)
    if cap:
        last = (n - 1) * w
        v = np.vstack([v, points[-1] + tangent[-1] * radii[-1]])
        normal, c, uv = np.vstack([normal, tangent[-1]]), np.vstack([c, c[-1]]), np.vstack([uv, uv[-1]])
        faces += [(last + s, last + s + 1, len(v) - 1) for s in range(sides)]
    mesh.add(v, faces, c, normal, uv)
    share = np.zeros(len(v)) if own is None else np.append(np.repeat(along / along[-1], w), 1.0)[: len(v)]
    mesh.limb.extend(np.column_stack([np.full(len(v), own or 0), np.round(share * 1000)]))


def trunk_shape():
    """Flutes that twist up the trunk, and the buttresses of its roots, as a share of its radius."""
    turn = np.sort(np.linspace(0, math.tau, ROOTS, endpoint=False) + rng.normal(0, 0.16, ROOTS))
    strength = rng.uniform(0.65, 1.1, ROOTS)
    knots, grain = value_noise(3, 5, 64), value_noise(4, 13, 64)

    def shape(out, points):
        angle = np.arctan2(out[..., 2], out[..., 0])
        y = points[:, 1][:, None]
        twisted = angle + 0.55 * np.maximum(y, 0)
        k = np.ones(angle.shape)
        for a, s in zip(turn, strength):
            d = (twisted - a + math.pi) % math.tau - math.pi
            ridge = np.exp(-((d / 0.3) ** 2))
            k += ridge * s * (0.95 * np.exp(-((np.maximum(y, -0.05) + 0.05) / 0.17)) + 0.13 * np.exp(-np.maximum(y, 0) / 0.9))
        u = (twisted / math.tau) % 1
        k += 0.17 * knots(u, y * 3.1 + 9) + 0.07 * grain(u, y * 5 + 9)
        return k

    return shape, turn


def swollen(points, radii, parent):
    """The collar of a limb: it widens into the one it leaves."""
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
    return radii * (1 + 0.42 * np.exp(-((np.maximum(0, along - 0.6 * parent) / (1.1 * parent + 1e-6)) ** 2)))


def resampled(points, radii, step):
    """Catmull-Rom through the skeleton, with a point about every `step`, and the radius at each."""
    per = 6
    line = grove.polyline(points, per) if len(points) > 2 else np.linspace(points[0], points[-1], per + 1)
    r = np.interp(np.linspace(0, len(points) - 1, len(line)), np.arange(len(points)), radii)
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    at = np.linspace(0, along[-1], max(2, int(round(along[-1] / step)) + 1))
    return np.stack([np.interp(at, along, line[:, k]) for k in range(3)], 1), np.interp(at, along, r)


def sprouts(line, r):
    """The short flowering shoots an old cherry puts out all along its limbs, over the low ones."""
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    x, side = rng.uniform(0.1, 0.4), rng.random() * math.tau
    while x < length[-1]:
        p = np.array([np.interp(x, length, line[:, k]) for k in range(3)])
        thick = float(np.interp(x, length, r))
        x += rng.uniform(0.16, 0.34)
        side += 2.4
        if p[1] < 2.75 or not 0.006 < thick < 0.075:
            continue
        i = min(int(np.searchsorted(length, x)), len(line) - 1)
        along = unit(line[i] - line[i - 1])
        a, b = frame(along)
        out = unit(p - (AXIS + UP * p[1]))
        d = unit(a * math.cos(side) + b * math.sin(side) + along * 0.45 + out * 0.35 + UP * 0.25)
        points, step = [p], rng.uniform(0.24, 0.52) / 5
        for _ in range(5):
            d = unit(d + rng.normal(0, 0.2, 3) - UP * 0.1)
            points.append(points[-1] + d * step)
        yield np.array(points), np.linspace(min(0.0055, 0.6 * thick), 0.0016, 6)


def nearest_on(line, r, p):
    a, d = line[:-1], np.diff(line, axis=0)
    t = np.clip(((p - a) * d).sum(1) / ((d * d).sum(1) + 1e-12), 0, 1)
    gap = np.linalg.norm(a + d * t[:, None] - p, axis=1)
    i = int(gap.argmin())
    return float(gap[i]), float(r[i] * (1 - t[i]) + r[i + 1] * t[i])


def wood_of(tree, clear):
    """The wood and the lines (points, radii) of its limbs. `clear(line)`: whether a shoot may stay."""
    skeleton, radii, spans = tree
    mesh, lines, pruned = Mesh(), [], 0
    shape, turn = trunk_shape()

    def old(c, v, n):
        # Moss on the shaded side of the foot; dark where the trunk meets the ground.
        y = v[..., 1:2]
        damp = smooth(0.85, 0.0, y) * smooth(-0.4, 0.7, -n[..., 2:3] + 0.5 * n[..., 1:2])
        return mix(c, MOSS * (0.8 + 0.3 * n[..., 1:2]), 0.6 * damp[..., 0]) * (0.62 + 0.38 * smooth(-0.05, 0.4, y))

    for i, (first, count) in enumerate(spans):
        if count < 2:
            continue
        p, r = skeleton[first : first + count], radii[first : first + count]
        if i == 0:
            line, thin = resampled(p, r, 0.045)
            line = np.vstack([line[0] - (0, 0.2, 0), line])
            r = np.concatenate([[thin[0]], thin * TRUNK_GIRTH])
            y = line[:, 1]
            r = np.where(y < TRUNK[0][-1], np.interp(y, *TRUNK), np.minimum(r, TRUNK[1][-1]))
            # No old trunk is a post: it leans one way and back below the fork.
            lean = np.sin(np.clip(y / 1.1, 0, 1) * math.pi) ** 2
            line = line + lean[:, None] * np.array([0.045, 0, 0.03])
            limb(mesh, line, r, 44, BARK, shape, old, own=0)
            lines.append((line, r))
            continue
        parent_gap, parent = min((nearest_on(l, k, p[0]) for l, k in lines if len(l) > 1), key=lambda g: g[0])
        big = girth(r)
        big = np.minimum(big, 0.86 * max(parent, 0.002))
        line, big = resampled(p, big, 0.06 if big.max() > 0.03 else 0.1 if big.max() > 0.008 else 0.13)
        if big.max() < 0.009 and not clear(line):
            pruned += 1
            continue
        lines.append((line, big))
        widest = big.max()
        if widest > 0.012:
            # A limb is not a pipe: it bends a little at every old node.
            sway = np.cumsum(rng.normal(0, 1, line.shape), axis=0)
            sway = np.stack([np.convolve(k, np.ones(5) / 5, "same") - np.convolve(k, np.ones(15) / 15, "same") for k in sway.T], 1) if len(line) > 15 else 0
            line = line + sway * min(0.008, 0.12 * widest)
        knots = value_noise(100 + i, 4, 32)
        lumpy = (lambda out, pts, knots=knots, phase=i * 0.7: 1 + 0.2 * knots(np.linspace(0, 1, out.shape[1])[None] % 1, np.arange(len(pts))[:, None] * 0.35 + phase)) if widest > 0.02 else None
        sides = 18 if widest > 0.08 else 12 if widest > 0.03 else 7 if widest > 0.012 else 5 if widest > 0.006 else 3
        color = mix(YOUNG, BARK, smooth(0.006, 0.04, big))
        limb(mesh, line, swollen(line, big, parent), sides, color, lumpy, own=len(lines) - 1)

    shoots = [new for line, r in lines[1:] for new in sprouts(line, r)]
    for line, r in shoots:
        if clear(line):
            lines.append((line, r))
            limb(mesh, line, r, 3, YOUNG, own=len(lines) - 1)

    # Roots that show above the ground, from the buttresses out: mostly buried, and no two alike.
    base = lines[0][0][1]
    for a in turn[rng.permutation(ROOTS)]:
        d = np.array([math.cos(a), 0, math.sin(a)])
        side = np.array([-d[2], 0, d[0]])
        reach, bend = rng.uniform(0.3, 0.95), rng.normal(0, 0.3)
        s = np.linspace(0, 1, 16)
        path = base + d * (0.16 + s * reach)[:, None] + side * (bend * reach * s**1.6 + 0.04 * np.sin(s * 7 + a) * s)[:, None]
        r = np.interp(s, [0, 0.35, 1], [0.15, 0.085, 0.03]) * rng.uniform(0.8, 1.15)
        path[:, 1] = 0.02 + np.interp(s, [0, 0.3, 0.8, 1], [0.02, -0.03, -0.022, -0.05]) + 0.012 * np.sin(s * 11 + a)
        limb(mesh, path, r, 12, BARK * 0.94, tint=old)
    return mesh, lines, pruned


# --- Wind -------------------------------------------------------------------------
def on_limbs(lines, points, bark=True):
    """The limb each point sits on, and how far along it (1/1000): the one whose bark is nearest, or, not
    on the `bark`, whose middle is."""
    points = np.asarray(points, dtype=float)
    limb_of, share, gap = np.zeros(len(points)), np.zeros(len(points)), np.full(len(points), np.inf)
    every = np.arange(len(points))
    for k, (line, r, *_) in enumerate(lines):
        if k == 0:
            continue  # no flower opens on the trunk
        a, d = line[:-1], np.diff(line, axis=0)
        along = np.concatenate([[0], np.cumsum(np.linalg.norm(d, axis=1))])
        t = np.clip(((points[:, None] - a) * d).sum(2) / ((d * d).sum(1) + 1e-12), 0, 1)
        away = np.linalg.norm(a + d * t[..., None] - points[:, None], axis=2)
        if bark:
            away = np.abs(away - (r[:-1] * (1 - t) + r[1:] * t))
        i = away.argmin(1)
        near = away[every, i] < gap
        gap[near] = away[every, i][near]
        limb_of[near] = k
        share[near] = ((along[i] + t[every, i] * (along[i + 1] - along[i])) / along[-1])[near]
    return np.column_stack([limb_of, np.round(share * 1000)])


def wind_limbs(lines):
    """What the wind needs of each limb (scene/treeWind.ts), as whole numbers: its root and the way to
    its tip (mm), its radius (0.01 mm), the limb it leaves (-1: the trunk) and how far along it (1/1000)."""
    out = []
    for k, (line, r, *_) in enumerate(lines):
        parent, share, best = -1, 0.0, np.inf
        for j, (other, _, *_) in enumerate(lines[:k]):
            a, d = other[:-1], np.diff(other, axis=0)
            t = np.clip(((line[0] - a) * d).sum(1) / ((d * d).sum(1) + 1e-12), 0, 1)
            gap = np.linalg.norm(a + d * t[:, None] - line[0], axis=1)
            i = int(gap.argmin())
            if gap[i] < best:
                along = np.concatenate([[0], np.cumsum(np.linalg.norm(d, axis=1))])
                parent, share, best = j, (along[i] + t[i] * (along[i + 1] - along[i])) / along[-1], gap[i]
        values = [*line[0] * 1000, *(line[-1] - line[0]) * 1000, r[0] * 100000, parent, share * 1000]
        out.extend(int(round(float(v))) for v in values)
    return out


# --- Flowers --------------------------------------------------------------------
HEART, PETAL, EDGE = rgb("#dd6f93"), rgb("#fff1f4"), rgb("#f8c6d4")
BUD = rgb("#df6d92")
FLOWER = 0.023  # radius of a flower (m): a little over the 3 to 4 cm across of a real one
# Device pixels of a flower's radius on the screen from which an umbel shows its stamens and buds.
NEAR_PX = 13


def simple_flower():
    """Five notched, cupped petals of radius 1, facing +Y: 20 triangles."""
    m = Mesh()
    for k in range(5):
        t = k * math.tau / 5
        u, w = np.array([math.cos(t), 0, math.sin(t)]), np.array([-math.sin(t), 0, math.cos(t)])
        # The heart is paler than the near flower's, or from afar the crown would turn a darker pink.
        heart = mix(HEART, PETAL, 0.2)
        rows = [(0.04, 0, 0.0), (0.58, -0.4, 0.2), (1.0, -0.2, 0.32), (0.86, 0, 0.2), (1.0, 0.2, 0.32), (0.58, 0.4, 0.2)]
        verts = [u * r + w * s + UP * h for r, s, h in rows]
        cols = [heart, mix(PETAL, EDGE, 0.1), mix(PETAL, EDGE, 0.55), mix(PETAL, EDGE, 0.25), mix(PETAL, EDGE, 0.55), mix(PETAL, EDGE, 0.1)]
        norms = [unit(UP - u * 0.35 * r - w * s * 0.5) for r, s, _ in rows]
        m.add(verts, [(0, i + 1, i) for i in range(1, 5)], cols, norms)
    return m


def oriented(proto, at, d, size, spin):
    """`proto` (facing +Y) moved to `at`, facing `d`: vertices and normals."""
    r = grove.axis_angle(d, spin) @ grove.rotation_between(UP, d)
    return np.array(proto.v) * size @ r.T + at, np.array(proto.n) @ r.T


def umbel_directions(count, spread):
    """Around +Y, one near the middle and the others about it."""
    roll = rng.random() * math.tau
    for k in range(count):
        t = roll + k * math.tau / max(1, count - 1) + rng.normal(0, 0.2)
        s = spread * (0.18 if k == count - 1 else rng.uniform(0.8, 1.15))
        yield unit(UP * math.cos(s) + np.array([math.cos(t), 0, math.sin(t)]) * math.sin(s))


def far_umbel():
    """Five flowers around a spur (at the origin, along +Y), in meters, each on a flat stalk. Lit as
    one soft ball."""
    m, proto = Mesh(), simple_flower()
    for d in umbel_directions(5, 1.25):
        end = d * rng.uniform(0.03, 0.038)
        v, n = oriented(proto, end, d, FLOWER * rng.uniform(0.92, 1.1), rng.random() * math.tau)
        side = frame(d)[0] * 0.0013
        m.add([-side, side, end + side, end - side], [(0, 1, 2, 3)], mix(build_tanabata.STALK, PETAL, 0.55), d)
        m.add(v, proto.f, np.array(proto.c) * rng.uniform(0.95, 1.03), unit(n + 0.9 * unit(v + UP * 0.012)))
    return m


def near_umbel(flowers, buds, spread=1.05):
    """As `far_umbel`, seen from a meter: the Tanabata branch's flower, each on its stalk, and buds.
    No petal of it touches another flower's stalk or petals (tried until so)."""
    for _ in range(400):
        m, solids = Mesh(), []
        grove.tube(m, [(0, -0.006, 0), (0, 0.004, 0), (0, 0.009, 0)], [0.0028, 0.0026, 0.0018], YOUNG, 5)
        for k, d in enumerate(umbel_directions(flowers + buds, spread)):
            opened = k >= buds
            length = rng.uniform(0.032, 0.046) if opened else rng.uniform(0.018, 0.028)
            tip = UP * 0.008
            end = tip + d * length - UP * 0.1 * length
            grove.tube(m, [tip, tip + d * length * 0.55, end], [0.0011, 0.0009, 0.001], build_tanabata.STALK, 4)
            proto = build_tanabata.flower() if opened else build_tanabata.bud()
            size = FLOWER * rng.uniform(0.9, 1.08) if opened else rng.uniform(0.0055, 0.0075)
            face = unit(d + rng.normal(0, 0.1, 3))
            v, n = oriented(proto, end + (face * size * 1.3 if not opened else 0), face, size, rng.random() * math.tau)
            m.add(v, proto.f, proto.c, unit(n + 0.45 * d))
            tris = grove.triangles(proto.f)
            solids.append(BVHTree.FromPolygons((v + face * 0.0006).tolist(), tris, all_triangles=True))
        if not any(solids[i].overlap(solids[j]) for i in range(len(solids)) for j in range(i)):
            return m
    raise RuntimeError("No umbel without crossed petals")


def around_twigs(lines):
    """Where the spurs grow: (place on the bark, the way out, radius of the limb there)."""
    out = []
    for line, r in lines[1:]:
        length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
        tangent = unit(np.gradient(line, axis=0))
        side, x = rng.random() * math.tau, rng.uniform(0.01, 0.05)
        while x < length[-1]:
            p = np.array([np.interp(x, length, line[:, k]) for k in range(3)])
            t = unit(np.array([np.interp(x, length, tangent[:, k]) for k in range(3)]))
            thick = float(np.interp(x, length, r))
            side += 2.4 + rng.normal(0, 0.35)
            if thick < 0.02:
                a, b = frame(t)
                d = unit(a * math.cos(side) + b * math.sin(side) + t * 0.3 + UP * 0.12)
                out.append((p + d * thick * 0.9, d, thick))
            x += rng.uniform(0.042, 0.068) * (1 if thick < 0.009 else 2.2)
        if r[-1] < 0.01:
            out.append((line[-1], tangent[-1], float(r[-1])))
    return out


def crown_shade(points):
    """How much light reaches each place in the crown (0..1): less with more flowers over it."""
    tree = KDTree(len(points))
    for i, p in enumerate(points):
        tree.insert(p.tolist(), i)
    tree.balance()
    over = np.array([sum(len(tree.find_range((p + d).tolist(), 0.3)) for d in ((0, 0.4, 0.15), (0, 0.85, 0.4))) for p in points], dtype=float)
    return 1 - np.clip(over / np.percentile(over, 92), 0, 1)


def camera_path():
    """The journey's camera on a wide and an upright screen."""
    return np.array([journey.sample(p, journey.waypoints_for(a))[0] for a in (1.6, 0.46) for p in np.linspace(0, 1, 1500)])


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # The Tanabata branch exactly as its own script makes it: these draws come first.
    branch, paper_at, _ = build_tanabata.limb()
    tanabata = build_tanabata.blossoms(branch)[0]
    grove.rng = build_tanabata.rng = rng

    sapling = grove.sapling_tree()
    turn = grove.yaw_matrix(grove.HERO_YAW)
    axis = turn @ np.array([np.interp(TRUNK_POINT[1], sapling["trunk"][:, 1], sapling["trunk"][:, i]) for i in range(3)])
    foot = np.array([TRUNK_POINT[0] - axis[0], SAKURA[1], TRUNK_POINT[2] - axis[2]])
    global AXIS
    AXIS = foot
    skeleton, radii = sapling["skeleton"]
    skeleton = skeleton @ turn.T + foot

    path = KDTree(3000)
    for i, p in enumerate(camera_path()):
        path.insert(p.tolist(), i)
    path.balance()

    def from_camera(p):
        return path.find(p.tolist())[2]

    covers = grove.paper_views(paper_at)
    papers = np.array(paper_at(5.3)[0])
    tangled = KDTree(len(branch.mesh.v))
    for i, p in enumerate(branch.mesh.v):
        tangled.insert(p.tolist(), i)
    tangled.balance()

    def clear(line):
        """Out of the camera's way, off the papers' branch, and not across a paper or its cord at `wishes`."""
        if min(from_camera(p) for p in line) < 0.16 or min(tangled.find(p.tolist())[2] for p in line) < 0.08:
            return False
        if np.linalg.norm(line - papers, axis=1).min() > 2.2:
            return True
        fine = np.stack([np.interp(np.linspace(0, len(line) - 1, 40), np.arange(len(line)), line[:, k]) for k in range(3)], 1)
        return not any(covers(np.array([p, p + (0.004, 0, 0), p + (0, 0.004, 0), q])) for p, q in zip(fine, fine[1:]))

    tip = np.array(BLOSSOM_FACE)
    wood, lines, pruned = wood_of((*reaching(grown(skeleton), radii, sapling["spans"], tip), sapling["spans"]), clear)
    sites = around_twigs(lines)
    # Clear of the camera, of his head and hand, of the bird, and of the papers' branch and flowers.
    bird = paper_at(build_tanabata.BIRD_X)[0] + UP * 0.09
    others = [*branch.mesh.v[::3], *[p for p, _, _ in branch.flowers + branch.buds]]
    theirs = KDTree(len(others))
    for i, p in enumerate(others):
        theirs.insert(np.asarray(p).tolist(), i)
    theirs.balance()
    keep = [
        s for s in sites
        if from_camera(s[0]) > 0.3 and np.linalg.norm(s[0] - tip) > 0.11 and np.linalg.norm(s[0] - grove.EYES) > 0.3
        and np.linalg.norm(s[0] - bird) > 0.22 and theirs.find(s[0].tolist())[2] > 0.075
    ]
    places = np.array([s[0] for s in keep])
    shade = crown_shade(places)

    near = np.zeros(len(places), dtype=bool)
    for width, height, ratio in grove.SCREENS:
        near |= journey.largest_on_screen(places, np.full(len(places), FLOWER), width, height, ratio, 6000)[0] >= NEAR_PX

    def tint(i):
        pale = mix(np.array([1.0, 0.86, 0.91]), np.ones(3), rng.random())
        return pale * (0.8 + 0.22 * shade[i]) * mix(np.array([1.0, 0.93, 0.97]), np.ones(3), shade[i])

    far = Scatter()
    for i in np.flatnonzero(~near):
        p, d, _ = keep[i]
        far.put(p, rng.uniform(0.92, 1.2), tint=tint(i), quat=grove.quat_of(grove.axis_angle(d, rng.random() * math.tau) @ grove.rotation_between(UP, d)))

    # Behind the flowers one can count, the mass of the others: painted bunches (scene/backdrop/foliage.ts),
    # as on the small cherries, only where the camera never comes close enough to see they are flat.
    clouds = Scatter()
    for line, r in lines[1:]:
        length = float(np.linalg.norm(np.diff(line, axis=0), axis=1).sum())
        for t in (rng.random(max(1, round(length / 0.3))) if r.max() < 0.02 else ()):
            p = line[min(int(t * len(line)), len(line) - 1)] + rng.normal(0, 0.05, 3)
            if p[1] > 2.35 and from_camera(p) > 1.5 and np.linalg.norm(p - papers) > 1.7:
                k = rng.uniform(0.09, 0.2)
                light = 0.8 + 0.2 * smooth(2.4, 5.5, p[1])
                clouds.put(p, k * (0.85 + 0.3 * rng.random(3)), tint=mix(np.array([1.0, 0.87, 1.0]), np.array([1.0, 0.97, 1.08]), rng.random()) * light, quat=grove.tilted_quat())

    # Near umbels: none is cut by wood, by the papers' branch or by a neighbor, and none covers a paper.
    kinds = [near_umbel(4, 1), near_umbel(3, 2), near_umbel(3, 0, 0.95)]
    solid = Mesh()
    for m in (wood, branch.mesh):
        solid.add(m.v, m.f, m.c, m.n)
    solid = BVHTree.FromPolygons(np.array(solid.v).tolist(), grove.triangles(solid.f), all_triangles=True)
    shapes = []
    for m in kinds:
        v, f = np.array(m.v), grove.triangles(m.f)
        shapes.append((v, [t for t in f if min(v[i][1] for i in t) > 0.012]))  # without the spur, which sits on the wood
    groups = [Scatter() for _ in kinds]
    placed, dropped = [], 0

    def fits(verts, faces, at):
        tree = BVHTree.FromPolygons(verts.tolist(), faces, all_triangles=True)
        if tree.overlap(solid) or any(tree.overlap(o) for q, o in placed if np.linalg.norm(q - at) < 0.17):
            return None
        return None if covers(verts) else tree

    # The flower he points at: its heart at the tip of the limb, halfway between his eyes and the camera.
    toward = unit(unit(grove.EYES - tip) + unit(grove.PROFILE_CAMERA - tip))
    pointed = build_tanabata.flower()
    for ahead in np.arange(0, 0.0301, 0.002):
        pv, pn = oriented(pointed, tip + toward * ahead, toward, FLOWER * 1.35, 0.4)
        petals = [t for t in grove.triangles(pointed.f) if min(pointed.v[i][1] for i in t) > -0.2]
        tree = BVHTree.FromPolygons(pv.tolist(), petals, all_triangles=True)
        if not tree.overlap(solid):
            break
    else:
        raise RuntimeError("The flower at the tip of its limb is cut by the wood")
    placed.append((tip, tree))

    for i in rng.permutation(np.flatnonzero(near)):
        p, d, _ = keep[i]
        for attempt in range(14):
            k = int(rng.integers(len(kinds)))
            lean = unit(d + rng.normal(0, 0.12 + 0.05 * attempt, 3))
            r = grove.axis_angle(lean, rng.random() * math.tau) @ grove.rotation_between(UP, lean)
            size = rng.uniform(0.92, 1.12)
            v, f = shapes[k]
            tree = fits(v * size @ r.T + p, f, p)
            if tree:
                placed.append((p, tree))
                groups[k].put(p, size, tint=tint(i), quat=grove.quat_of(r))
                break
        else:
            dropped += 1

    bark, blossom = grove.material("Sakura_Bark"), grove.material("Sakura_Blossom", rough=0.9, double=True)
    stats, instances = {}, {}

    def place(name, mesh, mat, scatter=None, uv=False):
        data = grove.to_blender(mesh, name, mat, uv)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, data))
        if scatter is not None:
            instances[name] = scatter.arrays()
            instances[name]["_LIMB"] = on_limbs(lines, instances[name]["TRANSLATION"], bark=name != "Sakura_Hero_Clouds")
        stats[name] = (sum(len(p.vertices) - 2 for p in data.polygons), len(scatter.items) if scatter else 1)

    place("Sakura_Hero_Wood", wood, bark, uv=True)
    pointed.v, pointed.n = list(pv), list(pn)
    place("Sakura_Hero_Pointed", pointed, blossom)
    place("Sakura_Hero_Blossoms", far_umbel(), blossom, far)
    place("Sakura_Hero_Clouds", grove.clump(1, 0.5, PETAL, PETAL, core=0.0), blossom, clouds)  # its shape is made at runtime
    for k, (m, g) in enumerate(zip(kinds, groups), 1):
        place(f"Sakura_Hero_Near_{k}", m, blossom, g)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", export_yup=True, export_apply=False, export_animations=False,
        export_normals=True, export_tangents=False, export_texcoords=True, export_materials="EXPORT",
        export_vertex_color="ACTIVE", export_attributes=True, export_cameras=False, export_lights=False, export_extras=False,
    )
    # The limb of the flower he touches holds its tip still in the wind.
    held = min(range(len(lines)), key=lambda k: np.linalg.norm(lines[k][0][-1] - tip))
    grove.add_instancing(OUTPUT, instances, {"Sakura_Hero_Wood": {"limbs": wind_limbs(lines), "held": held}})

    heights = np.array(wood.v)[:, 1]
    print("VETOR_RESULT " + json.dumps({
        "ok": True,
        "file": OUTPUT.relative_to(ROOT).as_posix(),
        "bytes": OUTPUT.stat().st_size,
        "drawn_triangles": sum(t * n for t, n in stats.values()),
        "nodes": {k: {"triangles": t, "instances": n} for k, (t, n) in stats.items()},
        "height": round(float(heights.max()), 2),
        "sites": len(sites), "kept": len(keep), "near_dropped": dropped, "shoots_pruned": pruned,
        "camera_to_wood": round(min(np.linalg.norm(camera_path()[:, None] - l[None, ::2], axis=2).min() for l, _ in lines), 3),
        "pointed": [round(float(a), 3) for a in tip + toward * ahead],
    }))


if __name__ == "__main__":
    main()
