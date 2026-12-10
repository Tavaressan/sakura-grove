"""Builds the branch of the hero sakura that carries the Tanabata papers, as its own GLB.

Run from the repository root (Blender 4.2 or later; authored on 5.3.0):

    blender --background --factory-startup --python-exit-code 1 \
        --python assets/blender/environment/build_tanabata.py

It shares the conventions and the mesh tools of build_grove.py (scene space, fixed
seed, vertex colors, no external asset), and starts on the trunk built there.

Nodes: `Tanabata_Wood`, `Tanabata_Blossoms` (instanced) and `Tanzaku_1` to
`Tanzaku_6`, left to right. Each paper has its origin where its cord leaves the
branch, so rotating the node swings it. The papers are blank: text is HTML.
"""

import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import bpy  # noqa: E402
import build_grove as grove  # noqa: E402
import numpy as np  # noqa: E402
from build_grove import ROOT, SAKURA, SAKURA_BARK, Mesh, Scatter, Tree, mix, rgb, tube, unit  # noqa: E402

OUTPUT = ROOT / "public" / "models" / "environment" / "tanabata.glb"
grove.rng = rng = np.random.default_rng(41)

# From the right trunk out to the visitor's side of the tree: at the right edge of the
# opening, out of the profile, and in front of the lake from the `wishes` waypoint
# (camera/waypoints.ts).
LIMB = np.array([
    SAKURA + (0.2, 1.72, -0.06), (3.9, 2.06, -2.2), (4.25, 2.32, -1.6), (4.65, 2.44, -0.98),
    (5.1, 2.43, -0.46), (5.6, 2.34, -0.08), (6.15, 2.23, 0.16), (6.75, 2.14, 0.28),
])
LIMB_RADII = ([0, 0.25, 0.6, 1], [0.1, 0.064, 0.034, 0.01])

# One per paper, as many as MAX_PROJECTS (src/content/projects/validate.ts); the
# scene hangs the first PROJECT_COUNT. x, cord length, yaw in degrees.
PAPERS = [(4.9, 0.28, 18), (5.2, 0.44, -4), (5.5, 0.22, 10), (5.8, 0.36, -14), (6.1, 0.17, 0), (6.4, 0.3, -18)]
WIDTH, HEIGHT = 0.18, 0.5
PAPER = rgb("#f6ede2")
BAND = rgb("#dba3ae")
CORD = rgb("#a4505c")


def limb_at(points, radii, x):
    """Center and radius of the limb at a given x."""
    xs = points[:, 0]
    return np.array([np.interp(x, xs, points[:, k]) for k in range(3)]), float(np.interp(x, xs, radii))


def sheet(mesh, top, curl, twist, tint):
    """A strip of paper hanging from `top`, gently bent, with a colored band near the
    top. Seen from both sides."""
    xs = np.linspace(-0.5, 0.5, 5)

    def point(u, v):  # u across (-0.5..0.5), v down (0..1)
        a = twist * (v - 0.2)
        z = curl * (4 * u * u - 0.4) * 0.022 + curl * 0.05 * v**3
        x = u * WIDTH
        return np.array([x * math.cos(a) + z * math.sin(a), -v * HEIGHT, z * math.cos(a) - x * math.sin(a)])

    def normal(u, v, e=0.01):
        return unit(np.cross(point(u + e, v) - point(u - e, v), point(u, v - e) - point(u, v + e)))

    # Each stretch has its own vertices, so the band keeps a crisp edge.
    for rows, color in (
        (np.linspace(0, 0.1, 2), PAPER), (np.array([0.1, 0.135]), BAND), (np.linspace(0.135, 1, 7), PAPER),
    ):
        verts, norms, cols = [], [], []
        for v in rows:
            for u in xs:
                verts.append(point(u, v) + top)
                norms.append(normal(u, v))
                edge = max(abs(u) * 2, abs(v - 0.5) * 2) ** 8  # a trace of wear at the edges
                cols.append(color * tint * (1 - 0.1 * edge) * (1 - 0.04 * rng.random()))
        w = len(xs)
        faces = [(j * w + i, (j + 1) * w + i, (j + 1) * w + i + 1, j * w + i + 1) for j in range(len(rows) - 1) for i in range(w - 1)]
        mesh.add(verts, faces, cols, norms)


def paper(direction, radius, cord):
    """One paper with its cord, hanging from the underside of the limb (the origin)."""
    m = Mesh()
    # The cord goes once around the branch.
    a = unit(np.cross(direction, (0, 1, 0)))
    b = np.cross(a, direction)
    ring = [np.array([0, radius, 0]) + (a * math.cos(t) + b * math.sin(t)) * (radius + 0.004) for t in np.linspace(0, math.tau, 11)]
    tube(m, ring, [0.006] * len(ring), CORD, 4)
    # A knot with two loose ends under it, then the cord down to the paper.
    m.add(grove.ICO_V * 0.013 + (0, -0.012, 0), grove.ICO_F, CORD, grove.ICO_V)
    for side, end in ((-1, 0.06), (1, 0.09)):
        tube(m, [(0, -0.012, 0.006), (side * 0.011, -0.03, 0.012), (side * 0.007, -end, 0.01)], [0.004, 0.0035, 0.003], CORD, 3)
    hole = 0.022
    for side in (-1, 1):  # through the paper and back up, as a loop
        tube(m, [(0, -0.01, 0), (0, -cord * 0.6, 0), (0, -cord + 0.012, side * 0.007), (0, -cord - hole, side * 0.003)], [0.0035] * 4, CORD, 3)
    tint = mix((1, 1, 1), (0.97, 0.95, 0.9), rng.random())
    sheet(m, np.array([0, -cord, 0]), rng.choice([-1, 1]) * rng.uniform(0.5, 1), rng.normal(0, 0.22), tint)
    return m


def limb(points, radii):
    t = Tree()
    tube(t.mesh, points, radii, SAKURA_BARK, 7, cap=True)
    for at, d, length in [
        (9, (0.2, 0.9, -0.5), 0.55), (14, (-0.2, 0.9, 0.35), 0.5), (19, (0.5, 0.8, -0.4), 0.6), (24, (0.3, 0.9, 0.3), 0.45), (28, (0.7, 0.6, -0.5), 0.5),
    ]:
        t.grow(points[at], d, length, 0.018, 1, SAKURA_BARK, spread=0.5, up=0.12, shrink=0.65, site_step=0.11)
    # A few flowers on the limb itself, over it so that they stay off the cords.
    for k in (17, 22, 27, 31, 33, 34, 35, 35):
        t.sites.append((points[k] + (0, 0.05, 0) + rng.normal(0, 0.03, 3), 0))
    return t


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bark, blossom, leaf = grove.material("Tanabata_Bark"), grove.material("Tanabata_Blossom", rough=0.9), grove.material("Tanabata_Paper", rough=0.95, double=True)
    triangles = {}

    def place(name, mesh, mat, at=(0, 0, 0), yaw=0.0):
        data = grove.to_blender(mesh, name, mat)
        o = bpy.data.objects.new(name, data)
        o.location = (at[0], -at[2], at[1])
        o.rotation_euler[2] = yaw
        bpy.context.scene.collection.objects.link(o)
        triangles[name] = sum(len(p.vertices) - 2 for p in data.polygons)

    points = grove.polyline(LIMB, 5)
    radii = np.interp(np.linspace(0, 1, len(points)), *LIMB_RADII)
    branch = limb(points, radii)
    place("Tanabata_Wood", branch.mesh, bark)

    flowers = Scatter()
    for p, depth in branch.sites:
        if rng.random() > (0.9 if depth == 0 else 0.6):
            continue
        tint = mix((1.0, 0.84, 0.9), (1.05, 1.0, 1.0), rng.random()) * (0.94 + 0.1 * rng.random())
        flowers.put(p, rng.uniform(0.05, 0.11) * (0.85 + 0.3 * rng.random(3)), tint=tint, quat=grove.tilted_quat())
    cluster = grove.clump(32, 0.26, rgb("#eaa6bd"), rgb("#ffe9ee"), core=0.0, aspect=1.2, tilt=0.8, jitter=0.45, lift=0.8)
    place("Tanabata_Blossoms", cluster, blossom)

    for i, (x, cord, yaw) in enumerate(PAPERS, 1):
        center, r = limb_at(points, radii, x)
        yaw = math.radians(yaw)
        ahead = limb_at(points, radii, x + 0.05)[0] - center
        # In the paper's own axes, which the node turns back.
        ahead = np.array([ahead[0] * math.cos(yaw) - ahead[2] * math.sin(yaw), ahead[1], ahead[0] * math.sin(yaw) + ahead[2] * math.cos(yaw)])
        place(f"Tanzaku_{i}", paper(unit(ahead), r, cord), leaf, center - (0, r, 0), yaw)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", export_yup=True, export_apply=False, export_animations=False,
        export_normals=True, export_tangents=False, export_texcoords=False, export_materials="EXPORT",
        export_vertex_color="ACTIVE", export_cameras=False, export_lights=False, export_extras=False,
    )
    grove.add_instancing(OUTPUT, {"Tanabata_Blossoms": flowers.arrays()})

    print("VETOR_RESULT " + json.dumps({
        "ok": True,
        "file": OUTPUT.relative_to(ROOT).as_posix(),
        "bytes": OUTPUT.stat().st_size,
        "triangles": triangles,
        "blossoms": len(flowers.items),
    }))


if __name__ == "__main__":
    main()
