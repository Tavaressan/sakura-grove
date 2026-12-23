"""Builds the ume (Japanese plum) over him on the rise, with white flowers, as its own GLB (#196).

Run from the repository root (Blender 4.2 or later; authored on 5.3.0):

    blender --background --factory-startup --python-exit-code 1 \
        --python assets/blender/environment/build_ume.py

then `npm run models:optimize`. It writes assets/source-models/environment/ume.glb.

This is the tree the owner chose on 2026-12-23, V1 of #175, unpruned (docs/review/m06-16, m06-21, m06-22):
- the wood of spike #156 (docs/investigations/dawn-spike/build_ume.py, its `Ume` and `ume_tree`), a short leaning
  trunk and limbs that zigzag, with upright one-year shoots;
- the hero sakura's flower in white, at the hero's size (13.6 cm across) and the hero crown's density along the
  shoots and the thinnest limbs (#169), kept clear of the wood;
- near the camera's path (journey.py), the stalked flowers of the Tanabata branch, by the 21 device px rule of
  build_grove.stalked_flowers (#143).

It imports build_grove.py, build_tanabata.py and journey.py read-only, as build_tanabata.py does. The draws from
the generators are in the order of #192's build_ume192.py, so the tree is the samples' V1, vertex for vertex.

Scene space, 1 unit = 1 m, +Y up, the foot at the origin: the page places it (`UME_PLACE` in scene/layout.ts,
the same numbers as PLACE below; change both). Nodes: `Ume_Wood`, and instanced `Ume_Blossoms`,
`Ume_Blossoms_Stalked` and `Ume_Stalks`.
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
import journey  # noqa: E402  stalked_flowers imports it too: the same module
import build_grove as grove  # noqa: E402
import numpy as np  # noqa: E402
from build_grove import Mesh, Scatter, frame, mix, rgb, unit  # noqa: E402
from mathutils import Quaternion  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402

OUTPUT = ROOT / "assets" / "source-models" / "environment" / "ume.glb"
# Where the page puts it: x, z, scale, the turn around +Y (degrees, from +Z to +X), and the ground's height there
# (Terrain_Ground under (x, z)); the foot sits 5 cm into the ground.
X, Z, SCALE, YAW, GROUND = 9.2, -7.6, 1.6, 210.0, 2.2037

grove.rng = rng = np.random.default_rng(156)  # the spike's seed: the wood draws from build_grove's generator too

BARK, BARK_DARK = rgb("#4b3b35"), rgb("#2f2522")
# White: petals white to a faint warm white at the edge, the heart a faint green (the "green calyx" ume), the
# stamens white with yellow anthers.
WHITE = {"petal": "#fbf8f1", "edge": "#ffffff", "heart": "#dfe3b8", "stamen": "#f4f0dc", "anther": "#e2b947", "calyx": "#6e3433"}
HERO_PER_METRE = 16.23  # hero_density.py (#169): 5,327 flowers on 328.2 m of Sapling's flowering twigs
DOWN, ROTATE = math.radians(45), math.radians(77)  # Sapling's hill_cherry: leafDownAngle, leafRotate
pick = np.random.default_rng(169)  # the flowers' own generator: the wood's draws stay the spike's

# The thinnest limbs (4 sides) and the shoots (3 sides): the flowers grow along them.
twigs = []


def tube(mesh, pts, rad, color, sides=6, cap=False):
    if sides in (3, 4):
        twigs.append((np.asarray(pts, float), np.asarray(rad, float)))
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
        tube(self.mesh, pts, rad, mix(BARK_DARK, BARK, 0.4 + 0.15 * depth), sides=7 if depth >= 2 else 5 if depth == 1 else 4, cap=True)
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
    tube(t.mesh, trunk, np.interp(np.linspace(0, 1, len(trunk)), [0, 0.2, 1], [0.2, 0.15, 0.12]), BARK_DARK, 9, cap=True)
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


def matrix(q):
    x, y, z, w = (float(a) for a in q)
    return np.array(Quaternion((w, x, y, z)).to_matrix())


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    tree = ume_tree()

    sapling = grove.sapling_tree()
    first, _, size, _ = grove.flower_fits(sapling["flowers"])
    grove.FLOWER_HEART, grove.FLOWER_PETAL, grove.FLOWER_EDGE = rgb(WHITE["heart"]), rgb(WHITE["petal"]), rgb(WHITE["edge"])
    own_flower, facing = grove.hero_flower(first)
    heart = first[0]
    k = float(np.median(size))
    flat = (np.array(own_flower.v) - heart) - np.outer((np.array(own_flower.v) - heart) @ facing, facing)
    flower_radius = float(np.linalg.norm(flat, axis=1).max()) * k

    turn = grove.yaw_matrix(math.radians(YAW))
    blossoms = Scatter()
    twig_length = 0.0
    for pts, rad in twigs:
        seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        along = np.concatenate([[0], np.cumsum(seg)])
        length = along[-1] * SCALE  # metres, after the page's scale
        twig_length += length
        n = int(HERO_PER_METRE * length + pick.random())
        roll = pick.uniform(0, math.tau)
        for i in range(n):
            s = (i + pick.uniform(0.25, 0.75)) / n * along[-1]
            j = min(int(np.searchsorted(along, s, side="right")) - 1, len(seg) - 1)
            axis = unit(pts[j + 1] - pts[j])
            p = pts[j] + axis * (s - along[j])
            r = np.interp(s, along, rad)
            a, b = frame(axis)
            t = roll + i * ROTATE
            out = a * math.cos(t) + b * math.sin(t)
            d = unit(axis * math.cos(DOWN) + out * math.sin(DOWN))
            # In scene space: the heart just off the bark, the flower at the hero's real size.
            hw = world_of(p + out * (r + 0.3 * flower_radius / SCALE))
            dw = turn @ d
            rot = grove.axis_angle(dw, pick.uniform(0, math.tau)) @ grove.rotation_between(facing, dw)
            blossoms.put(hw - rot @ (heart * k), k, tint=0.93 + 0.14 * pick.random(), quat=grove.quat_of(rot))

    wood = Mesh()
    wood.add(world_of(tree.mesh.v), tree.mesh.f, tree.mesh.c, np.asarray(tree.mesh.n) @ turn.T)
    solid = BVHTree.FromPolygons(np.array(wood.v).tolist(), grove.triangles(wood.f), all_triangles=True)
    grove.rng = np.random.default_rng(1690)  # Scatter.arrays shuffles with build_grove's generator
    arrays = blossoms.arrays()
    total = len(arrays["TRANSLATION"])
    clear, counts = grove.clear_of_wood(arrays, own_flower, heart, facing, solid)
    if counts["cut_after"]:
        raise RuntimeError(f"{counts['cut_after']} flowers still cut by the wood")

    import build_tanabata  # sets build_grove's generator again; nothing above draws from it any more

    for name, key in (("PETAL", "petal"), ("PETAL_EDGE", "edge"), ("HEART", "heart"), ("STAMEN", "stamen"), ("ANTHER", "anther"), ("CALYX", "calyx")):
        setattr(build_tanabata, name, rgb(WHITE[key]))
    near_flower = build_tanabata.flower()
    groups = [("Ume_Blossoms", clear, own_flower, heart, facing, wood)]
    # `others`: one tiny triangle 100 m under the ground, for when every flower is near and nothing else would be
    # in stalked_flowers' BVH of what no stalk may cross (it cannot be empty).
    nothing = [(np.array([[0, -100, 0], [1e-3, -100, 0], [0, -100, 1e-3]]), [(0, 1, 2)])]
    light, stalked, segments, near_report = grove.stalked_flowers(groups, near_flower, solid, nothing, None, lambda points: False)

    cut = {}
    if segments:
        stalk_v, stalk_f, stalk_owner = grove.stalks_as_built(segments)
        near_v, near_f = grove.cup(near_flower, np.zeros(3), grove.UP, [t for t in grove.triangles(near_flower.f) if min(near_flower.v[i][1] for i in t) > -0.2])
        light_v, light_f = grove.cup(own_flower, heart, facing)
        shapes = []
        for name, arr, (v, f) in (("Ume_Blossoms", light["Ume_Blossoms"], (light_v, light_f)), ("Ume_Blossoms_Stalked", stalked, (near_v, near_f))):
            for j, (at, s, q) in enumerate(zip(arr["TRANSLATION"], arr["SCALE"], arr["ROTATION"])):
                shapes.append((name, (v * s[0]) @ matrix(q).T + at, f, j if name.endswith("Stalked") else -1, solid))
        cut = grove.cut_by_wood_or_stalks(shapes, stalk_v, stalk_f, stalk_owner)
        if any(cut.values()):
            raise RuntimeError(f"Flowers cut by wood or by another flower's stalk: {cut}")

    # Back to the tree's own space: the page scales and turns it.
    def to_local(arr):
        out = dict(arr)
        out["TRANSLATION"] = local_of(arr["TRANSLATION"]).astype("<f4")
        out["SCALE"] = (np.asarray(arr["SCALE"], float) / SCALE).astype("<f4")
        out["ROTATION"] = np.array([grove.quat_of(turn.T @ matrix(q)) for q in arr["ROTATION"]], dtype="<f4")
        return out

    instances = {}
    if len(light["Ume_Blossoms"]["TRANSLATION"]):  # none when the camera comes near every flower
        instances["Ume_Blossoms"] = to_local(light["Ume_Blossoms"])
    if len(stalked["TRANSLATION"]):
        instances["Ume_Blossoms_Stalked"] = to_local(stalked)
        pieces = [(at, sc, rot, col) for _, segs in segments for at, sc, rot, col in grove.stalk_pieces(segs)]
        instances["Ume_Stalks"] = to_local({
            "TRANSLATION": np.array([p[0] for p in pieces], dtype="<f4"),
            "SCALE": np.array([p[1] for p in pieces], dtype="<f4"),
            "ROTATION": np.array([grove.quat_of(p[2]) for p in pieces], dtype="<f4"),
            "_COLOR_0": np.array([p[3] for p in pieces], dtype="<f4"),
        })

    scene = bpy.context.scene
    bark = grove.material("Ume_Bark")
    blossom = grove.material("Env_Blossom", rough=0.9)  # the hero's flowers' material, light and stalked
    stats = {}

    def place(name, mesh, mat):
        data = grove.to_blender(mesh, name, mat)
        scene.collection.objects.link(bpy.data.objects.new(name, data))
        tris = sum(len(p.vertices) - 2 for p in data.polygons)
        stats[name] = {"triangles": tris, "instances": len(instances[name]["TRANSLATION"]) if name in instances else 1}

    place("Ume_Wood", tree.mesh, bark)
    if "Ume_Blossoms" in instances:
        place("Ume_Blossoms", own_flower, blossom)
    if "Ume_Blossoms_Stalked" in instances:
        place("Ume_Blossoms_Stalked", near_flower, blossom)
        place("Ume_Stalks", grove.unit_stalk(), bark)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", export_yup=True, export_apply=False, export_animations=False,
        export_normals=True, export_tangents=False, export_texcoords=False, export_materials="EXPORT",
        export_vertex_color="ACTIVE", export_cameras=False, export_lights=False, export_extras=False,
    )
    grove.add_instancing(OUTPUT, instances)
    print("VETOR_RESULT " + json.dumps({
        "file": str(OUTPUT), "placement": [X, Z, SCALE, YAW, GROUND], "bytes": OUTPUT.stat().st_size, "nodes": stats,
        "drawn_triangles": sum(s["triangles"] * s["instances"] for s in stats.values()),
        "twig_metres": round(twig_length, 2), "flowers_placed": total, "flower_radius_m": round(flower_radius, 4),
        "clear_of_wood": counts, "near": near_report, "cut": cut,
    }))


if __name__ == "__main__":
    main()
