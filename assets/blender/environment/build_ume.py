"""Builds the ume (Japanese plum) over him on the rise, with white flowers, as its own GLB (#196).

Run from the repository root (Blender 4.2 or later; authored on 5.3.0):

    blender --background --factory-startup --python-exit-code 1 \
        --python assets/blender/environment/build_ume.py

then `npm run models:optimize`. It writes assets/source-models/environment/ume.glb.

This is the tree the owner chose on 2026-12-23, V1 of #175, unpruned (docs/review/m06-16, m06-21, m06-22):
- the wood of spike #156 (docs/investigations/dawn-spike/build_ume.py, its `Ume` and `ume_tree`), a short leaning
  trunk and limbs that zigzag, with upright one-year shoots;
- flowers of its own: round petals with no notch and long stamens, sitting on the shoots in ones to threes,
  kept clear of the wood and of one another.

Shoots of the year, in flower, are added all along the limbs (`shoots`). The limbs are drawn twice: `ume_tree` keeps the draws of #192's build_ume192.py, so the tree is the samples'
V1, and `wood_of` makes the wood that is seen over the same lines. The tools come from build_sakura.py.

Scene space, 1 unit = 1 m, +Y up, the foot at the origin: the page places it (`UME_PLACE` in scene/layout.ts,
the same numbers as X, Z, SCALE and YAW below; change both). Nodes: `Ume_Wood`, whose bark is painted at runtime
(scene/backdrop/bark.ts), and instanced `Ume_Blossoms_1..8` (5 to 8, the same
clusters made simpler, where the camera stays far: Ume.tsx draws the others with them too, from afar).

O modelo publicado foi gerado com o caminho da câmera do commit fcfc659 (journey.py): `to_camera` decide que
brotos ficam, e com o caminho de hoje sai outra árvore (412 flores a mais). Para refazer a mesma, use aquele.
"""

import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(HERE))

import bpy  # noqa: E402
import build_grove as grove  # noqa: E402
import build_sakura as sakura  # noqa: E402
import journey  # noqa: E402
import numpy as np  # noqa: E402
from build_grove import Mesh, Scatter, frame, mix, rgb, smooth, unit  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402

OUTPUT = ROOT / "assets" / "source-models" / "environment" / "ume.glb"
# Where the page puts it: x, z, scale, the turn around +Y (degrees, from +Z to +X), and the ground's height there
# (Terrain_Ground under (x, z)); the foot sits 5 cm into the ground.
X, Z, SCALE, YAW, GROUND = 9.2, -7.6, 1.6, 210.0, 2.2037

grove.rng = rng = np.random.default_rng(156)  # the spike's seed: the wood draws from build_grove's generator too

UP = np.array([0, 1.0, 0])
# Light: the painted texture multiplies them.
BARK, SHOOT, MOSS = rgb("#8f8078"), rgb("#7c7a58"), rgb("#8d9a55")
# White to a faint warm white at the edge, the heart a faint green (the "green calyx" ume), yellow anthers.
PETAL, EDGE, HEART = rgb("#fbf8f1"), rgb("#ffffff"), rgb("#dfe3b8")
STAMEN, ANTHER, CALYX = rgb("#f4f0dc"), rgb("#e2b947"), rgb("#7d3a3a")
MUSCLE, KNOBS = sakura.value_noise(7, 4, 64), sakura.value_noise(8, 11, 64)
pick = np.random.default_rng(169)  # the flowers' own generator: the wood's draws stay the spike's

# Every limb of `ume_tree`: its points, their radii and the sides it was drawn with (9 the trunk, 3 the shoots).
limbs = []


def tube(mesh, pts, rad, color, sides=6, cap=False):
    limbs.append((np.asarray(pts, float), np.asarray(rad, float), sides))
    return grove.tube(mesh, pts, rad, color, sides, cap)


def rotate(v, axis, angle):
    """Rodrigues: v turned by `angle` around `axis`."""
    axis = unit(axis)
    return v * math.cos(angle) + np.cross(axis, v) * math.sin(angle) + axis * np.dot(axis, v) * (1 - math.cos(angle))


class Ume:
    def __init__(self):
        self.mesh = Mesh()
        self.shoots = []  # (points, radius) of the one-year shoots
        self.spurs = []  # (position, direction) of the short spurs on older wood (drawn, not used)

    def limb(self, p, d, length, radius, depth, kink=0.5):
        """A limb that zigzags: every node turns it the other way, around its own side axis."""
        steps = 4
        pts, rad = [np.array(p, dtype=float)], [radius]
        d = unit(d)
        side, _ = frame(d)
        sign = 1 if rng.random() < 0.5 else -1
        for i in range(steps):
            sign = -sign
            d = unit(rotate(d, side, sign * kink * rng.uniform(0.6, 1.1)) + np.array([0, 0.12, 0]))
            side = rotate(side, d, rng.normal(0, 0.6))
            pts.append(pts[-1] + d * length / steps)
            rad.append(radius * (1 - 0.45 * (i + 1) / steps))
        tube(self.mesh, pts, rad, BARK, sides=7 if depth >= 2 else 5 if depth == 1 else 4, cap=True)
        if depth <= 1:
            for k in range(1, len(pts)):
                if rng.random() < 0.7:
                    self.spurs.append((pts[k] + rng.normal(0, 0.01, 3), unit(rng.normal(0, 1, 3) + (0, 0.5, 0))))
        if depth == 0:
            # The straight shoots of the year, upright, from the last nodes.
            for k in (len(pts) - 1, len(pts) - 2, len(pts) - 3):
                if k == len(pts) - 1 or rng.random() < 0.45:
                    up = unit(np.array([0, 1.0, 0]) + rng.normal(0, 0.3, 3) + d * 0.7)
                    n = rng.uniform(0.16, 0.38)
                    shoot = np.array([pts[k] + up * n * t for t in np.linspace(0, 1, 4)])
                    tube(self.mesh, shoot, np.linspace(rad[k] * 0.7, 0.0025, 4), BARK, sides=3)
                    self.shoots.append((shoot, rad[k] * 0.5))
            return
        children = 2 + int(rng.random() < 0.5)
        for c in range(children):
            a, b = frame(d)
            ang = rng.random() * math.tau
            out = unit(d * math.cos(0.7) + (a * math.cos(ang) + b * math.sin(ang)) * math.sin(0.7))
            at = pts[-1] if c == 0 else pts[rng.integers(2, len(pts))]
            self.limb(at, out, length * rng.uniform(0.6, 0.78), rad[-1] * (0.95 if c == 0 else 0.75), depth - 1, kink * 1.05)


def ume_tree():
    t = Ume()
    # A short trunk that leans and twists, then four scaffold limbs.
    trunk = grove.polyline([(0, -0.15, 0), (0.1, 0.3, 0.03), (0.26, 0.6, -0.06), (0.2, 0.85, 0.08)])
    tube(t.mesh, trunk, np.interp(np.linspace(0, 1, len(trunk)), [0, 0.2, 1], [0.2, 0.15, 0.12]), BARK, 9, cap=True)
    for k in range(4):
        a = k * math.tau / 4 + rng.normal(0, 0.35)
        d = np.array([math.cos(a), rng.uniform(0.35, 0.75), math.sin(a)])
        t.limb(trunk[-1 - (k % 2) * 2], d, rng.uniform(1.1, 1.4), 0.085, 3, kink=0.5)
    return t


def world_of(p):
    """The page's placement: scaled, turned by YAW around +Y, set on the ground."""
    return np.asarray(p) * SCALE @ grove.yaw_matrix(math.radians(YAW)).T + (X, GROUND - 0.05, Z)


def local_of(p):
    return (np.asarray(p) - (X, GROUND - 0.05, Z)) @ grove.yaw_matrix(math.radians(YAW)) / SCALE


# --- What is seen: the wood ------------------------------------------------------
def fluted(out, points):
    """The twisted, muscled trunk of an old ume, and the flare of its foot, as a share of its radius."""
    y = points[:, 1][:, None]
    angle = np.arctan2(out[..., 2], out[..., 0]) + 1.7 * np.maximum(y, 0)
    k = 1 + 0.13 * np.cos(3 * angle + 0.6) + 0.08 * np.cos(5 * angle + 2.1)
    k += 0.2 * MUSCLE((angle / math.tau) % 1, y * 4 + 9) + 0.1 * KNOBS((angle / math.tau) % 1, y * 9 + 9)
    foot = np.exp(-np.maximum(y + 0.05, 0) / 0.13)
    return k + foot * (0.28 + 0.4 * np.maximum(0, np.cos(5 * angle + 2.1)))


def mossy(c, v, n):
    """Moss on what looks up, near the ground, and dark where the trunk meets it."""
    y = v[..., 1:2]
    damp = smooth(0.95, 0.0, y) * smooth(-0.1, 0.8, n[..., 1:2] - 0.5 * n[..., 2:3])
    return mix(c, MOSS, 0.65 * damp[..., 0]) * (0.6 + 0.4 * smooth(-0.05, 0.25, y))


# By the sides of a limb: the gap between its shoots, their least and greatest length, and how much of the
# limb stays bare at its start.
SHOOTS = {7: (0.13, 0.16, 0.42, 0.45), 5: (0.075, 0.14, 0.38, 0.1), 4: (0.07, 0.1, 0.3, 0.05)}
CAMERA = np.vstack([[journey.sample(x, journey.waypoints_for(a))[0] for x in np.linspace(0, 1, 1200)] for a in (1.6, 0.46)])


def to_camera(p):
    """How near the camera's path comes to a point of the scene (m)."""
    return float(np.linalg.norm(CAMERA - p, axis=1).min())


def shoots(line, thick, gap, least, most, bare):
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    x, side = bare * along[-1] + pick.uniform(0, gap), pick.uniform(0, math.tau)
    while x < along[-1]:
        p = np.array([np.interp(x, along, line[:, k]) for k in range(3)])
        r = float(np.interp(x, along, thick))
        i = min(int(np.searchsorted(along, x)), len(line) - 1)
        axis = unit(line[i] - line[i - 1])
        x += gap * pick.uniform(0.7, 1.4)
        side += 2.4 + pick.normal(0, 0.4)
        a, b = frame(axis)
        d = unit(a * math.cos(side) + b * math.sin(side) + axis * 0.5 + UP * 0.45)
        step = pick.uniform(least, most) / 5
        points = [p]
        for _ in range(5):
            d = unit(d + pick.normal(0, 0.16, 3) + UP * 0.08)
            points.append(points[-1] + d * step)
        points = np.array(points)
        if points[-1][1] < p[1] - 0.04 or min(to_camera(q) for q in world_of(points)) < 1.7:
            continue
        yield points, np.linspace(min(0.0065, 0.6 * r), 0.0018, 6)


def wood_of():
    """The limbs of `ume_tree` made again over the same lines, so the crown keeps the shape the stars, the
    names and the sun were placed around: rounder, swelling where they leave one another, with UVs."""
    mesh, lines = Mesh(), []
    for i, (p, r, sides) in enumerate(limbs):
        if sides == 9:
            line, thick = sakura.resampled(p, r, 0.03)
            thick = thick * 1.12
            sakura.limb(mesh, line, thick, 40, BARK, fluted, mossy, own=i)
        else:
            parent = min((sakura.nearest_on(l, k, p[0]) for l, k, _ in lines), key=lambda g: g[0])[1]
            line, thick = sakura.resampled(p, r, 0.045 if sides > 4 else 0.07)
            thick = np.minimum(thick * (1.12 if sides > 4 else 1), 0.9 * parent)
            knots = sakura.value_noise(500 + i, 4, 32)
            lumpy = (lambda out, pts, knots=knots, phase=i * 0.7: 1 + 0.3 * knots(np.linspace(0, 1, out.shape[1])[None] % 1, np.arange(len(pts))[:, None] * 0.5 + phase)) if sides > 4 else None
            color = BARK if sides > 4 else mix(SHOOT, BARK, 0.6 if sides == 4 else 0.0)
            sakura.limb(mesh, line, sakura.swollen(line, thick, parent), {7: 14, 5: 9, 4: 6, 3: 4}[sides], color, lumpy, mossy if sides == 7 else None, own=i)
        lines.append((line, thick, sides))
    # The flowering shoots an old ume puts out all along its limbs: they make the crown.
    for line, thick, sides in list(lines):
        if sides not in SHOOTS:
            continue
        for shoot, thin in shoots(line, thick, *SHOOTS[sides]):
            sakura.limb(mesh, shoot, thin, 4, mix(SHOOT, BARK, 0.35), own=len(lines))
            lines.append((shoot, thin, 3))
    return mesh, lines


# --- What is seen: the flowers -----------------------------------------------------
NEAR = 3.6  # the camera's distance (m) from which a flower may be simpler
FLOWER = 0.036  # radius (m) in the scene, on a tree drawn at 1.6 times its size


def flower(near=True):
    """An ume flower that faces +Y, of radius 1: five round petals that overlap, with no notch, and a crown
    of long stamens. From afar (not `near`), flat petals and a few stamens as one yellow heart."""
    m = Mesh()
    if not near:
        for k in range(5):
            t = k * math.tau / 5
            u, w = np.array([math.cos(t), 0, math.sin(t)]), np.array([-math.sin(t), 0, math.cos(t)])
            m.add([u * 0.06, u * 0.62 - w * 0.43 + UP * 0.2, u * 0.98 - w * 0.2 + UP * 0.42, u * 0.98 + w * 0.2 + UP * 0.42, u * 0.62 + w * 0.43 + UP * 0.2],
                  [(0, 4, 3, 2, 1)], [mix(HEART, PETAL, 0.5), PETAL, EDGE, EDGE, PETAL], [unit(UP - u * 0.2)] * 5)
        ring = [np.array([math.cos(t), 0, math.sin(t)]) for t in np.linspace(0, math.tau, 6)[:-1]]
        m.add([p * 0.2 + UP * 0.3 for p in ring], [(4, 3, 2, 1, 0)], mix(STAMEN, ANTHER, 0.6), UP)
        m.add([-UP * 0.2] + [p * 0.24 + UP * 0.04 for p in ring], [(0, 1 + s, 1 + (s + 1) % 5) for s in range(5)], CALYX, [-UP] + ring)
        return m
    for k in range(5):
        t = k * math.tau / 5
        u, w = np.array([math.cos(t), 0, math.sin(t)]), np.array([-math.sin(t), 0, math.cos(t)])
        lift = 0.03 * (k % 2)  # one over the next
        rows = [(0.08, 0.05, 0.0, 0.0), (0.42, 0.36, 0.1, 0.6), (0.74, 0.44, 0.26, 1.0), (0.96, 0.25, 0.42, 1.0)]
        verts, cols, norms = [], [], []
        for r, half, up, tone in rows:
            for s in (-1, 0, 1):
                verts.append(u * (r + (0.05 if s == 0 else 0) * tone) + w * s * half + UP * (up + lift - (0.05 if s == 0 else 0)))
                cols.append(mix(mix(HEART, PETAL, min(1, 1.5 * tone)), EDGE, 0.5 * abs(s) * tone))
                norms.append(unit(UP - u * 0.45 * r - w * s * 0.45))
        m.add(verts, [(j * 3 + i, j * 3 + i + 1, (j + 1) * 3 + i + 1, (j + 1) * 3 + i) for j in range(3) for i in range(2)], cols, norms)
    for k in range(13):
        t = k * math.tau / 13 + pick.normal(0, 0.12)
        u, w = np.array([math.cos(t), 0, math.sin(t)]), np.array([-math.sin(t), 0, math.cos(t)])
        end = u * pick.uniform(0.3, 0.62) + UP * pick.uniform(0.42, 0.6)
        m.add([u * 0.04 - w * 0.018, u * 0.04 + w * 0.018, end], [(0, 1, 2)], STAMEN, UP)
        m.add([end - w * 0.045, end + u * 0.05, end + w * 0.045, end - u * 0.03 + UP * 0.04], [(0, 1, 2, 3)], ANTHER, UP)
    ring = [np.array([math.cos(t), 0, math.sin(t)]) for t in np.linspace(0, math.tau, 6)[:-1]]
    m.add([-UP * 0.2] + [p * 0.24 + UP * 0.04 for p in ring], [(0, 1 + s, 1 + (s + 1) % 5) for s in range(5)], CALYX, [-UP] + ring)
    return m


def cluster(flowers, buds):
    """What a node opens, along +Y from the bark, in meters: a flower or a few, sitting on the shoot, and
    round buds. No petal crosses another flower's (tried until so). Twice: as seen from near, and the same
    with the simple flower."""
    for _ in range(600):
        m, simple, solids = Mesh(), Mesh(), []
        for k in range(flowers + buds):
            opened = k < flowers
            t = k * math.tau / max(1, flowers + buds) + pick.normal(0, 0.3)
            s = 0 if flowers + buds == 1 else pick.uniform(0.75, 1.2)
            d = unit(UP * math.cos(s) + np.array([math.cos(t), 0, math.sin(t)]) * math.sin(s))
            r = grove.axis_angle(d, pick.uniform(0, math.tau)) @ grove.rotation_between(UP, d)
            if opened:
                proto, size, at = flower(), FLOWER * pick.uniform(0.9, 1.08), d * pick.uniform(0.022, 0.044)
            else:
                proto, size, at = Mesh(), pick.uniform(0.0105, 0.014), d * 0.015
                proto.add(grove.ICO_V, grove.ICO_F, mix(CALYX, PETAL, smooth(-0.5, 0.1, grove.ICO_V[:, 1])), grove.ICO_V)
            v = np.array(proto.v) * size @ r.T + at
            for mesh, p in ((m, proto), (simple, flower(near=False) if opened else proto)):
                mesh.add(np.array(p.v) * size @ r.T + at, p.f, p.c, unit(np.array(p.n) @ r.T + 0.35 * d))
            solids.append(BVHTree.FromPolygons(v.tolist(), grove.triangles(proto.f), all_triangles=True))
        if not any(solids[i].overlap(solids[j]) for i in range(len(solids)) for j in range(i)):
            return m, simple
    raise RuntimeError("No cluster without crossed petals")


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ume_tree()
    sakura.rng = np.random.default_rng(1961)
    wood, lines = wood_of()
    turn = grove.yaw_matrix(math.radians(YAW))
    solid = BVHTree.FromPolygons(world_of(wood.v).tolist(), grove.triangles(wood.f), all_triangles=True)

    near, simple = zip(*(cluster(*c) for c in ((1, 2), (2, 1), (3, 0), (1, 0))))
    kinds = near + simple
    shapes = [(np.array(m.v), grove.triangles(m.f)) for m in kinds]
    groups = [Scatter() for _ in kinds]
    placed, places, dropped = [], np.zeros((0, 3)), 0
    for line, thick, sides in lines:
        if sides == 9:
            continue
        line = world_of(line)
        along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
        axis = unit(np.gradient(line, axis=0))
        # Every node of the shoots, fewer on older wood.
        gap = {3: 0.045, 4: 0.055, 5: 0.09, 7: 0.17}[sides]
        s, side = pick.uniform(0.3, 1) * gap + (0.4 * along[-1] if sides == 7 else 0), pick.uniform(0, math.tau)
        while s < along[-1]:
            p = np.array([np.interp(s, along, line[:, k]) for k in range(3)])
            x = unit(np.array([np.interp(s, along, axis[:, k]) for k in range(3)]))
            r = float(np.interp(s, along, thick)) * SCALE
            s += gap * pick.uniform(0.75, 1.3)
            side += 2.4 + pick.normal(0, 0.3)
            far = 0 if to_camera(p) < NEAR else 4
            k = far + int(pick.choice(3, p=(0.3, 0.4, 0.3)))
            for attempt in range(24):
                a, b = frame(x)
                t = side + attempt * 0.63
                out = unit(a * math.cos(t) + b * math.sin(t) + x * 0.25)
                if attempt == 16:
                    k = far + 3  # a single flower, where there is no room for more
                at, size = p + out * r, pick.uniform(0.9, 1.12)
                rot = grove.axis_angle(out, pick.uniform(0, math.tau)) @ grove.rotation_between(UP, out)
                tree = BVHTree.FromPolygons((shapes[k][0] * size @ rot.T + at).tolist(), shapes[k][1], all_triangles=True)
                close = np.flatnonzero(np.linalg.norm(places - at, axis=1) < 0.2)
                if tree.overlap(solid) or any(tree.overlap(placed[j]) for j in close):
                    continue
                placed.append(tree)
                places = np.vstack([places, at])
                tint = mix((0.96, 0.96, 0.92), (1.03, 1.02, 1.03), pick.random())
                # In the tree's own space: the page scales and turns it.
                groups[k].put(local_of(at), size / SCALE, tint=tint, quat=grove.quat_of(turn.T @ rot))
                break
            else:
                dropped += 1

    scene = bpy.context.scene
    bark, blossom = grove.material("Ume_Bark"), grove.material("Ume_Blossom", rough=0.9, double=True)
    stats, instances = {}, {}
    grove.rng = np.random.default_rng(1690)  # Scatter.arrays shuffles with build_grove's generator

    def place(name, mesh, mat, scatter=None, uv=False):
        data = grove.to_blender(mesh, name, mat, uv)
        scene.collection.objects.link(bpy.data.objects.new(name, data))
        if scatter:
            instances[name] = scatter.arrays()
            instances[name]["_LIMB"] = sakura.on_limbs(lines, instances[name]["TRANSLATION"])
        stats[name] = {"triangles": sum(len(p.vertices) - 2 for p in data.polygons), "instances": len(scatter.items) if scatter else 1}

    place("Ume_Wood", wood, bark, uv=True)
    for k, (m, g) in enumerate(zip(kinds, groups), 1):
        place(f"Ume_Blossoms_{k}", m, blossom, g)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", export_yup=True, export_apply=False, export_animations=False,
        export_normals=True, export_tangents=False, export_texcoords=True, export_materials="EXPORT",
        export_vertex_color="ACTIVE", export_attributes=True, export_cameras=False, export_lights=False, export_extras=False,
    )
    grove.add_instancing(OUTPUT, instances, {"Ume_Wood": {"limbs": sakura.wind_limbs(lines)}})
    print("VETOR_RESULT " + json.dumps({
        "file": str(OUTPUT), "placement": [X, Z, SCALE, YAW, GROUND], "bytes": OUTPUT.stat().st_size, "nodes": stats,
        "drawn_triangles": sum(s["triangles"] * s["instances"] for s in stats.values()), "clusters_dropped": dropped,
    }))


if __name__ == "__main__":
    main()
