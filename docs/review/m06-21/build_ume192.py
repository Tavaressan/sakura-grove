"""Issue #192: #175's build_ume175.py (docs/review/m06-16), with one change: PRUNE.

With PRUNE=<margin px>, a limb is not drawn, with every limb and shoot that grows from it, when some part of it
falls inside the header's name ("Vitor Tavares": 115.8 x 35.2 px at (48, 20.4) on 1440x900 and at (16, 20.4) on
390x844 and 360x640, from capture.mjs), grown by the margin, at Katawaredoki, #constellations or #horizon, with
the sample's cameras (HILL_CAM); PRUNE_VIEWS=katawaredoki,horizon leaves the night out, and PRUNE_SOUND=1 adds the
sound control's button (44 x 44 px at y 16, its left at 1294.6, 291.6 and 261.6 px). A one-year shoot in a box
goes alone.

The rest of the tree is #175's V1, limb for limb: a pruned limb is still drawn, into a mesh that is thrown away,
so that the random draws after it stay the same. The flowers on the remaining twigs are drawn again from the same
generator, so they sit at other places along the twigs.

    HILL_CAM='<json>' PRUNE=6 blender --background --factory-startup --python-exit-code 1 \
        --python docs/review/m06-21/build_ume192.py -- <out.glb> <x> <z> <scale> <yaw> <ground y>

Everything else is build_ume175.py's.
"""

import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
args = sys.argv[sys.argv.index("--") + 1 :]
OUTPUT, X, Z, SCALE, YAW, GROUND = Path(args[0]), *map(float, args[1:6])
sys.path[:0] = [str(ROOT / "assets" / "blender" / "environment"), str(ROOT / "docs" / "investigations" / "dawn-spike")]
sys.argv = [sys.argv[0], "--", str(OUTPUT)]  # build_ume reads its own arguments on import

import os  # noqa: E402

import bpy  # noqa: E402
import journey  # noqa: E402  stalked_flowers and paper_views import it too: the same module

FLOWER = float(os.environ.get("FLOWER", "1"))
PRUNE = os.environ.get("PRUNE")
# Which views the pruning looks at (comma-separated waypoint ids).
PRUNE_VIEWS = os.environ.get("PRUNE_VIEWS", "katawaredoki,constellations,horizon").split(",")
for w in journey.WAYPOINTS:
    pose = json.loads(os.environ.get("HILL_CAM") or "{}").get(w["id"])
    if pose:
        narrow = {**w.get("narrow", {}), **pose.get("narrow", {})}
        w.update({k: v for k, v in pose.items() if k != "narrow"}, narrow=narrow)
import build_grove as grove  # noqa: E402
import build_ume as ume  # noqa: E402
import numpy as np  # noqa: E402
from build_grove import Mesh, Scatter, frame, rgb, unit  # noqa: E402
from mathutils import Quaternion  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402

# White: petals white to a faint warm white at the edge, the heart a faint green (the "green calyx"
# ume), the stamens white with yellow anthers. The same tones as the spike's ume (build_ume.py).
WHITE = {"petal": "#fbf8f1", "edge": "#ffffff", "heart": "#dfe3b8", "stamen": "#f4f0dc", "anther": "#e2b947", "calyx": "#6e3433"}
HERO_PER_METRE = 16.23  # hero_density.py: 5,327 flowers on 328.2 m of Sapling's flowering twigs
DOWN, ROTATE = math.radians(45), math.radians(77)  # Sapling's hill_cherry: leafDownAngle, leafRotate
pick = np.random.default_rng(169)  # its own generator: the wood's draws stay the spike's


def world_of(p):
    """The page's placement (Ume.tsx): scaled, turned by YAW around +Y, set on the ground."""
    return np.asarray(p) * SCALE @ grove.yaw_matrix(math.radians(YAW)).T + (X, GROUND - 0.05, Z)


def local_of(p):
    return (np.asarray(p) - (X, GROUND - 0.05, Z)) @ grove.yaw_matrix(math.radians(YAW)) / SCALE


def matrix(q):
    x, y, z, w = (float(a) for a in q)
    return np.array(Quaternion((w, x, y, z)).to_matrix())


# The header's name on each screen (CSS px): width, height, left, top.
SCREENS = {"desktop": (1440, 900, 48, 1294.6), "phone": (390, 844, 16, 291.6), "small": (360, 640, 16, 261.6)}
NAME_W, NAME_H, NAME_TOP = 115.8, 35.2, 20.4
# The sound control's button (44 x 44 px at y 16), with PRUNE_SOUND=1.
SOUND, SOUND_TOP = 44, 16
PRUNE_SOUND = os.environ.get("PRUNE_SOUND") == "1"


def header_views():
    """Per screen and view (Katawaredoki, #constellations, #horizon): the camera's place, its axes, tan of half the fovs, the box."""
    views = []
    margin = float(PRUNE)
    for w, h, left, sound in SCREENS.values():
        aspect = w / h
        wps = journey.waypoints_for(aspect)
        for vid in PRUNE_VIEWS:
            at = next(x["at"] for x in wps if x["id"] == vid)
            position, target, fov, floor, _ = journey.sample(at, wps)
            ahead = unit(np.asarray(target) - position)
            right = unit(np.cross(ahead, [0, 1, 0]))
            up = np.cross(right, ahead)
            ty = math.tan(math.radians(journey.vertical_fov(fov, floor, aspect)) / 2)
            boxes = [(left - margin, NAME_TOP - margin, left + NAME_W + margin, NAME_TOP + NAME_H + margin)]
            if PRUNE_SOUND:
                boxes.append((sound - margin, SOUND_TOP - margin, sound + SOUND + margin, SOUND_TOP + SOUND + margin))
            for box in boxes:
                views.append((np.asarray(position), ahead, right, up, ty, ty * aspect, w, h, box))
    return views


def in_header(points, views):
    """Whether some point of a polyline (world space, 8 samples a segment) falls in a header box."""
    pts = np.asarray(points, float)
    t = np.linspace(0, 1, 8, endpoint=False)[:, None]
    dense = np.concatenate([a + (b - a) * t for a, b in zip(pts[:-1], pts[1:])] + [pts[-1:]])
    for position, ahead, right, up, ty, tx, w, h, (x0, y0, x1, y1) in views:
        rel = dense - position
        z = rel @ ahead
        ok = z > 0.1
        x = ((rel @ right) / np.maximum(z, 1e-6) / tx + 1) / 2 * w
        y = (1 - (rel @ up) / np.maximum(z, 1e-6) / ty) / 2 * h
        if np.any(ok & (x >= x0) & (x <= x1) & (y >= y0) & (y <= y1)):
            return True
    return False


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # The thinnest limbs (4 sides) and the shoots (3 sides), as build_ume draws them.
    twigs = []
    draw = ume.tube

    def tube(mesh, pts, rad, color, sides=6, cap=False):
        if sides in (3, 4):
            twigs.append((np.asarray(pts, float), np.asarray(rad, float)))
        return draw(mesh, pts, rad, color, sides, cap)

    ume.tube = tube
    pruned = {"limbs": 0, "shoots": 0}
    if PRUNE:
        views = header_views()
        limb = ume.Ume.limb
        state = {"cut": False, "fresh": False}

        def pruning_limb(self, *args, **kwargs):
            # A limb draws its own tube first, then its children: the tube decides for the whole subtree.
            before = state["cut"]
            state["fresh"] = True
            limb(self, *args, **kwargs)
            state["cut"] = before

        def pruning_tube(mesh, pts, rad, color, sides=6, cap=False):
            if state["fresh"]:  # the limb's own tube
                state["fresh"] = False
                if not state["cut"] and in_header([world_of(p) for p in pts], views):
                    state["cut"] = True
                    pruned["limbs"] += 1
            if state["cut"] or (sides == 3 and in_header([world_of(p) for p in pts], views)):
                pruned["shoots"] += sides == 3
                # Drawn into a mesh that is thrown away: build_grove.tube draws from the generator (the bark's
                # tint), and the limbs after this one must get the same draws as in #175's V1.
                return draw(Mesh(), pts, rad, color, sides, cap)
            return tube(mesh, pts, rad, color, sides, cap)

        ume.Ume.limb = pruning_limb
        ume.tube = pruning_tube
        tree = ume.ume_tree()
        ume.Ume.limb = limb
    else:
        tree = ume.ume_tree()
    ume.tube = draw

    sapling = grove.sapling_tree()
    first, _, size, _ = grove.flower_fits(sapling["flowers"])
    grove.FLOWER_HEART, grove.FLOWER_PETAL, grove.FLOWER_EDGE = rgb(WHITE["heart"]), rgb(WHITE["petal"]), rgb(WHITE["edge"])
    own_flower, facing = grove.hero_flower(first)
    heart = first[0]
    k = float(np.median(size)) * FLOWER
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
    # `others`: one tiny triangle 100 m under the ground, for when every flower is near and nothing else
    # would be in stalked_flowers' BVH of what no stalk may cross (it cannot be empty).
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
        "clear_of_wood": counts, "near": near_report, "cut": cut, "flower": FLOWER, "cam": os.environ.get("HILL_CAM") or None,
        "prune": PRUNE, "prune_views": PRUNE_VIEWS if PRUNE else None, "prune_sound": PRUNE_SOUND, "pruned": pruned,
    }))


if __name__ == "__main__":
    main()
