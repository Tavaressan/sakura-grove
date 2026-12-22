"""Spike #156: an ume (Japanese plum) with white flowers, as its own GLB, for the prototype.

Run from the repository root (Blender 5.3.0):

    blender --background --factory-startup --python-exit-code 1 \
        --python docs/investigations/dawn-spike/build_ume.py -- <out.glb> [lite]

It imports build_grove.py as a module, read-only (Mesh, tube, material, to_blender,
add_instancing), as build_tanabata.py does, and changes nothing in it. Scene space: 1 unit = 1 m,
+Y up, the foot at the origin. The prototype (Ume.tsx) places, scales and turns copies of it.

What sets it apart from the sakura (build_grove.hero_flower, build_tanabata.flower):
- wood: a short leaning trunk and limbs that zigzag (a kink at every node), with straight
  upright one-year shoots at the ends, where the flowers are;
- flowers: five round petals without the notch, white with a faint green heart, a ring of long
  stamens, close against the shoot (almost no stalk) and no leaves.
With `lite`, the flowers are build_grove.clump blossom clusters, as on the small sakuras, in white.
"""

import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "assets" / "blender" / "environment"))

import bpy  # noqa: E402
import build_grove as grove  # noqa: E402
import numpy as np  # noqa: E402
from build_grove import Mesh, Scatter, frame, mix, rgb, tube, unit  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
OUTPUT = Path(args[0]) if args else Path("ume.glb")
LITE = "lite" in args
grove.rng = rng = np.random.default_rng(156)

BARK, BARK_DARK = rgb("#4b3b35"), rgb("#2f2522")
PETAL, PETAL_EDGE, HEART = rgb("#fbf8f1"), rgb("#ffffff"), rgb("#dfe3b8")
STAMEN, ANTHER, CALYX = rgb("#f4f0dc"), rgb("#e2b947"), rgb("#6e3433")
FLOWER_RADIUS = 0.016  # 3.2 cm across, a little over life size, like the Tanabata's 4 cm


def rotate(v, axis, angle):
    """Rodrigues: v turned by `angle` around `axis`."""
    axis = unit(axis)
    return v * math.cos(angle) + np.cross(axis, v) * math.sin(angle) + axis * np.dot(axis, v) * (1 - math.cos(angle))


class Ume:
    def __init__(self):
        self.mesh = Mesh()
        self.shoots = []  # (points, radius) of the one-year shoots that carry the flowers
        self.spurs = []  # (position, direction) of the short spurs on older wood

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
    # A short trunk that leans and twists, then three or four scaffold limbs.
    trunk = grove.polyline([(0, -0.15, 0), (0.1, 0.3, 0.03), (0.26, 0.6, -0.06), (0.2, 0.85, 0.08)])
    tube(t.mesh, trunk, np.interp(np.linspace(0, 1, len(trunk)), [0, 0.2, 1], [0.2, 0.15, 0.12]), BARK_DARK, 9, cap=True)
    for k in range(4):
        a = k * math.tau / 4 + rng.normal(0, 0.35)
        d = np.array([math.cos(a), rng.uniform(0.35, 0.75), math.sin(a)])
        t.limb(trunk[-1 - (k % 2) * 2], d, rng.uniform(1.1, 1.4), 0.085, 3, kink=0.5)
    return t


def ume_flower():
    """An open ume flower that faces +Y, of radius 1: five round petals, no notch, cupped."""
    m = Mesh()
    up = np.array([0, 1.0, 0])
    for k in range(5):
        t = k * math.tau / 5
        u, w = np.array([math.cos(t), 0, math.sin(t)]), np.array([-math.sin(t), 0, math.cos(t)])
        center, radius = 0.55, 0.45
        hub = u * 0.08
        outline = []
        for s in np.linspace(-2.5, 2.5, 8):  # around the round end of the petal
            q = u * (center + radius * math.cos(s)) + w * radius * math.sin(s)
            outline.append(q)
        verts = [hub] + outline
        lift = [0.0] + [0.24 * (np.linalg.norm(q) ** 1.5) for q in outline]
        verts = [v + up * h for v, h in zip(verts, lift)]
        cols = [HEART] + [mix(PETAL, PETAL_EDGE, 0.5 + 0.5 * math.cos(s / 2.5 * math.pi / 2)) for s in np.linspace(-2.5, 2.5, 8)]
        norms = [up] + [unit(up - u * 0.35 * np.linalg.norm(q)) for q in outline]
        faces = [(0, i + 1, i) for i in range(1, len(outline))]
        m.add(verts, faces, cols, norms)
    for k in range(10):
        t = k * math.tau / 10 + rng.normal(0, 0.15)
        u, w = np.array([math.cos(t), 0, math.sin(t)]), np.array([-math.sin(t), 0, math.cos(t)])
        r, h = rng.uniform(0.32, 0.5), rng.uniform(0.32, 0.45)
        end = u * r + up * h
        m.add([u * 0.04 - w * 0.015, u * 0.04 + w * 0.015, end], [(0, 1, 2)], [HEART, HEART, STAMEN], up)
        m.add([end - w * 0.035, end + u * 0.05, end + w * 0.035], [(0, 1, 2)], ANTHER, up)
    ring = [np.array([math.cos(t), 0, math.sin(t)]) for t in np.linspace(0, math.tau, 6)[:-1]]
    m.add([(0, -0.25, 0)] + [p * 0.16 + (0, 0.02, 0) for p in ring], [(0, 1 + s, 1 + (s + 1) % 5) for s in range(5)], CALYX, [(0, -1, 0)] + ring)
    return m


def facing(d):
    """Quaternion (x, y, z, w) that takes +Y to `d`, with a random spin around it."""
    d = unit(d)
    axis = np.cross([0, 1.0, 0], d)
    s = np.linalg.norm(axis)
    angle = math.atan2(s, d[1])
    axis = axis / s if s > 1e-9 else np.array([1.0, 0, 0])
    q1 = np.array([*(axis * math.sin(angle / 2)), math.cos(angle / 2)])
    spin = rng.uniform(0, math.tau)
    q0 = np.array([0, math.sin(spin / 2), 0, math.cos(spin / 2)])
    x1, y1, z1, w1 = q1
    x0, y0, z0, w0 = q0
    return np.array([
        w1 * x0 + x1 * w0 + y1 * z0 - z1 * y0,
        w1 * y0 - x1 * z0 + y1 * w0 + z1 * x0,
        w1 * z0 + x1 * y0 - y1 * x0 + z1 * w0,
        w1 * w0 - x1 * x0 - y1 * y0 - z1 * z0,
    ])


def flowers(tree):
    """Along each shoot, singly or in pairs, every few centimeters; a few on each spur."""
    group = Scatter()
    for shoot, r in tree.shoots:
        length = np.linalg.norm(shoot[-1] - shoot[0])
        axis = unit(shoot[-1] - shoot[0])
        for s in np.arange(0.02, length - 0.005, rng.uniform(0.028, 0.04)):
            for _ in range(1 + int(rng.random() < 0.35)):
                a, b = frame(axis)
                ang = rng.random() * math.tau
                out = a * math.cos(ang) + b * math.sin(ang)
                p = shoot[0] + axis * s + out * (r * 0.6 + FLOWER_RADIUS * 0.3)
                tint = mix((1.0, 0.97, 0.95), (1.0, 1.0, 1.0), rng.random())
                group.put(p, FLOWER_RADIUS * rng.uniform(0.85, 1.15), tint=tint, quat=facing(out + axis * 0.35 + (0, 0.2, 0)))
    for p, d in tree.spurs:
        for _ in range(rng.integers(1, 4)):
            q = p + rng.normal(0, 0.015, 3)
            group.put(q, FLOWER_RADIUS * rng.uniform(0.85, 1.15), tint=1.0, quat=facing(d + rng.normal(0, 0.4, 3)))
    return group


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    tree = ume_tree()
    wood_mat = grove.material("Ume_Bark")
    petal_mat = grove.material("Ume_Blossom", rough=0.9, double=True)
    shader = next(n for n in petal_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Emission Color"].default_value = (*(rgb("#fff6ea") * 0.12), 1)
    shader.inputs["Emission Strength"].default_value = 1
    stats, instances = {}, {}

    def place(name, mesh, mat, scatter=None):
        data = grove.to_blender(mesh, name, mat)
        scene.collection.objects.link(bpy.data.objects.new(name, data))
        tris = sum(len(p.vertices) - 2 for p in data.polygons)
        if scatter is not None:
            instances[name] = scatter.arrays()
        stats[name] = {"triangles": tris, "instances": len(scatter.items) if scatter else 1}

    place("Ume_Wood", tree.mesh, wood_mat)
    group = flowers(tree)
    if LITE:
        # As the small sakuras: one cluster of leaf diamonds per spur or shoot, in white.
        lite = Scatter()
        for shoot, _ in tree.shoots:
            lite.put((shoot[0] + shoot[-1]) / 2, (0.12, 0.2, 0.12), tint=1.0, quat=grove.tilted_quat())
        for p, _ in tree.spurs:
            lite.put(p, 0.1, tint=1.0, quat=grove.tilted_quat())
        place("Ume_Blossoms", grove.clump(18, 0.36, PETAL * 0.85, PETAL_EDGE, core=0.0, aspect=1.2, tilt=0.8, jitter=0.45, lift=0.8), petal_mat, lite)
    else:
        place("Ume_Blossoms", ume_flower(), petal_mat, group)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", export_yup=True, export_apply=False, export_animations=False,
        export_normals=True, export_tangents=False, export_texcoords=False, export_materials="EXPORT",
        export_vertex_color="ACTIVE", export_cameras=False, export_lights=False, export_extras=False,
    )
    grove.add_instancing(OUTPUT, instances)
    verts = np.array(tree.mesh.v)
    print("VETOR_RESULT " + json.dumps({
        "file": str(OUTPUT), "bytes": OUTPUT.stat().st_size, "nodes": stats,
        "drawn_triangles": sum(s["triangles"] * s["instances"] for s in stats.values()),
        "height": round(float(verts[:, 1].max()), 2),
        "spread": round(float(np.ptp(verts[:, [0, 2]], axis=0).max()), 2),
        "shoots": len(tree.shoots), "spurs": len(tree.spurs),
    }))


if __name__ == "__main__":
    main()
