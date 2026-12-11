"""Prototype sakura trees for the evaluation in sakura-tree-evaluation.md (issue #53).

Not production: nothing imports it and it writes only to the path it is given.

    blender --background --factory-startup --python-exit-code 1 \
        --python docs/implementation/evidence/sakura-tree-prototype.py -- /tmp/prototype.glb

It keeps the limbs and blossom sites of the hero in build_grove.py, vertex for vertex,
and changes three things: the trunk tubes, the blossom cluster, and the small sakuras
(three shapes instead of one). Everything is generated; no asset or texture is read.
"""

import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "assets/blender/environment"))

import bpy  # noqa: E402
import build_grove as g  # noqa: E402
import numpy as np  # noqa: E402

OUTPUT = Path(sys.argv[sys.argv.index("--") + 1])


# --- Grouped blossoms -----------------------------------------------------------
def rosettes(count, radius, petals, dark, light, heart):
    """A round cluster of open five-petal flowers: one mesh, no texture, no alpha.

    Every flower is a cupped star of `petals` kites, so its outline is notched like a
    sakura's and not a square; the normals are those of the whole cluster.
    """
    m = g.Mesh()
    for d in g.fibonacci(count):
        d = g.unit(d + g.rng.normal(0, 0.18, 3))
        at = d * (1.0 - 0.42 * g.rng.random())
        a, b = g.frame(g.unit(d + g.rng.normal(0, 0.45, 3)))
        axis = np.cross(a, b)
        if np.dot(axis, d) < 0:
            a, b, axis = b, a, -axis
        size = radius * (0.75 + 0.5 * g.rng.random())
        tone = g.mix(dark, light, np.clip(0.55 + 0.4 * at[1] + g.rng.normal(0, 0.15), 0, 1))
        verts, cols, faces = [at], [g.mix(tone, heart, 0.6)], []
        start = g.rng.random() * math.tau
        for k in range(petals):
            def point(turn, r, lift):
                t = start + (k + turn) * math.tau / petals
                return at + (a * math.cos(t) + b * math.sin(t)) * r * size + axis * lift * size
            i = len(verts)
            verts += [point(-0.36, 0.78, 0.2), point(0.0, 1.0, 0.3), point(0.36, 0.78, 0.2)]
            cols += [tone] * 3
            faces.append((0, i, i + 1, i + 2))
        m.add(verts, faces, cols, g.unit(d + (0, 0.8, 0)))
    return m


PINK_D, PINK_L, HEART = g.rgb("#eaa6bd"), g.rgb("#ffe9ee"), g.rgb("#d98aa3")


def cluster():
    return rosettes(13, 0.34, 5, PINK_D, PINK_L, HEART)


def cluster_lite():
    return rosettes(7, 0.46, 5, PINK_D, PINK_L, HEART)


def bloom(scatter, sites, origin, yaw=0.0, scale=1.0):
    """`sites`: (position, radius). Tips carry big clusters, twigs small ones."""
    for p, r in sites:
        tint = g.mix(np.array([1.0, 0.86, 0.91]), np.array([1.04, 1.0, 1.0]), g.rng.random()) * (0.94 + 0.1 * g.rng.random())
        scatter.put(g.rotate_yaw(np.asarray(p) * scale, yaw) + origin, r * scale * (0.85 + 0.3 * g.rng.random(3)), tint=tint, quat=g.tilted_quat())


# --- Wood -----------------------------------------------------------------------
def bark_tube(mesh, points, radii, sides, flutes=0.0, flare=0.0):
    """A tapered tube with lobed, uneven section: roots and flutes at the base fade upward."""
    points, radii = np.asarray(points, float), np.asarray(radii, float)
    k = len(points)
    tangent = np.gradient(points, axis=0)
    a, _ = g.frame(tangent[0])
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
    phase = g.rng.random(3) * math.tau
    verts, norms, cols = [], [], []
    for i in range(k):
        t = g.unit(tangent[i])
        a = g.unit(a - t * np.dot(a, t))
        b = np.cross(t, a)
        up = length[i] / length[-1]
        for s in range(sides):
            ang = math.tau * s / sides
            lobes = math.sin(5 * ang + phase[0] + up * 1.4) * 0.6 + math.sin(3 * ang + phase[1] - up) * 0.4
            r = radii[i] * (1 + flutes * lobes * (1 - 0.7 * up) + flare * max(lobes, 0) * max(0, 1 - up * 4) ** 2)
            n = a * math.cos(ang) + b * math.sin(ang)
            verts.append(points[i] + n * r)
            norms.append(n + 0.35 * flutes * lobes * n)
            cols.append(g.SAKURA_BARK * (0.8 + 0.18 * n[1] + 0.5 * flutes * lobes + 0.16 * g.rng.random()))
    faces = [(i * sides + s, i * sides + (s + 1) % sides, (i + 1) * sides + (s + 1) % sides, (i + 1) * sides + s)
             for i in range(k - 1) for s in range(sides)]
    tip = len(verts)
    verts.append(points[-1] + g.unit(tangent[-1]) * radii[-1])
    norms.append(g.unit(tangent[-1]))
    cols.append(g.SAKURA_BARK)
    faces += [((k - 1) * sides + s, (k - 1) * sides + (s + 1) % sides, tip) for s in range(sides)]
    mesh.add(verts, faces, cols, g.unit(norms))


class Sakura:
    """Leaders that keep going and thin out, with laterals along them (not forks at blunt ends)."""

    SIDES = {3: 7, 2: 5, 1: 4, 0: 3}

    def __init__(self, gap=0.2, small=(0.07, 0.13), big=(0.14, 0.22), bare=0.35, up=0.16, spread=0.95, keep=0.8):
        self.keep = keep
        self.mesh = g.Mesh()
        self.sites = []
        self.gap, self.small, self.big, self.bare, self.up, self.spread = gap, small, big, bare, up, spread

    def limb(self, p, d, length, radius, order):
        steps = 4 + 2 * order
        d = g.unit(d)
        pts, kink = [np.array(p, float)], g.rng.normal(0, 1, 3)
        for i in range(steps):
            t = (i + 1) / steps
            kink = 0.5 * kink + g.rng.normal(0, 1, 3)
            # Outward first, then up at the tips: a sakura's open, rising habit.
            d = g.unit(d + kink * 0.13 + np.array([0, self.up * (0.2 + t), 0]))
            d[1] = max(d[1], -0.1)  # tips may level out, never dive
            pts.append(pts[-1] + d * length / steps)
        pts = np.array(pts)
        taper = np.linspace(1, 0, len(pts)) ** 0.8
        radii = 0.006 + (radius - 0.006) * taper
        bark_tube(self.mesh, pts, radii, self.SIDES[order], 0.05 if order > 1 else 0.0)

        def along(t):
            k = min(int(t * steps), steps - 1)
            f = t * steps - k
            return pts[k] + (pts[k + 1] - pts[k]) * f, g.unit(pts[k + 1] - pts[k]), radii[k] + (radii[k + 1] - radii[k]) * f

        if order <= 1:
            n = max(2, int(length / self.gap))
            for i in range(n):
                t = self.bare + (1 - self.bare) * (i + g.rng.random()) / n
                if g.rng.random() < self.keep:
                    q, _, _ = along(t)
                    lo, hi = self.big if order == 0 and t > 0.72 else self.small
                    self.sites.append((q + g.rng.normal(0, 0.03, 3), lo + (hi - lo) * g.rng.random()))
            self.sites.append((pts[-1], self.big[0] + (self.big[1] - self.big[0]) * g.rng.random()))
        if order == 0:
            return
        count = {3: 5, 2: 4, 1: 3}[order]
        roll = g.rng.random() * math.tau
        for i in range(count):
            t = 0.28 + 0.66 * (i + 0.2 + 0.6 * g.rng.random()) / count
            q, along_d, r = along(t)
            a, b = g.frame(along_d)
            roll += 2.4  # golden angle: no two laterals on the same side in a row
            side = a * math.cos(roll) + b * math.sin(roll)
            open_by = self.spread * (0.7 + 0.5 * g.rng.random())
            self.limb(q, along_d * math.cos(open_by) + side * math.sin(open_by), length * (0.66 - 0.28 * t) * (0.8 + 0.4 * g.rng.random()), max(r * 0.72, 0.012), order - 1)


def hero():
    """The production hero: same limbs and sites, vertex for vertex. Only its three trunk tubes are
    rebuilt (no blunt stump in the fork) and its sites get the new clusters."""
    # Replay what build_grove.main() draws from its generator before the hero, so that the limbs
    # come out the same. A change there that draws more or less changes this tree.
    g.terrain(), g.lake(), g.hills(), g.sky()
    g.clump(32, 0.26, PINK_D, PINK_L, core=0.0, aspect=1.2, tilt=0.8, jitter=0.45, lift=0.8)
    g.clump(18, 0.36, PINK_D, PINK_L, core=0.0, aspect=1.2, tilt=0.8, jitter=0.45, lift=0.8)
    original, calls, trunks = g.tube, [], []

    def tube(mesh, points, radii, color, sides=6, cap=False):
        calls.append(1)
        if len(calls) <= 3:
            trunks.append(np.asarray(points))
            mesh = g.Mesh()
        original(mesh, points, radii, color, sides, cap)

    g.tube = tube
    tree = g.hero_sakura()
    g.tube = original
    t = Sakura()
    t.mesh = tree.mesh
    g.rng = np.random.default_rng(53)
    _, left, right = trunks
    trunk = g.polyline([(0.05, -0.2, 0), (0.0, 0.35, 0.02), (-0.12, 0.8, -0.04), (-0.06, 1.2, 0.0)], 4)
    bark_tube(t.mesh, trunk, np.interp(np.linspace(0, 1, len(trunk)), [0, 0.2, 0.6, 1], [0.5, 0.34, 0.27, 0.16]), 14, 0.09, 0.55)
    for pts, r0, r1 in ((left, 0.2, 0.115), (right, 0.21, 0.125)):
        bark_tube(t.mesh, pts, np.linspace(r0, r1, len(pts)), 9, 0.06)
    for p, depth in tree.sites:
        if g.rng.random() < 0.86 * (1.0 if depth == 0 else 0.7):
            t.sites.append((p, 0.12 + 0.15 * g.rng.random() ** 1.6))
    return t


# Same generator, three habits: (seed, height of the fork, limbs, outward, limb length, radius, upward pull)
SECONDARY = {
    "Spread": (101, 0.85, 4, 1.25, 1.55, 0.085, 0.1),   # low and wide
    "Upright": (214, 1.15, 4, 0.5, 1.75, 0.085, 0.28),  # vase
    "Lean": (333, 0.9, 3, 0.9, 1.6, 0.085, 0.16),       # bends toward the light
}


def secondary(seed, fork, limbs, outward, length, radius, up):
    g.rng = np.random.default_rng(seed)
    t = Sakura(gap=0.42, small=(0.1, 0.16), big=(0.15, 0.24), up=up, bare=0.45, keep=0.3)
    lean = 0.35 if limbs == 3 else 0.06
    trunk = g.polyline([(0, -0.15, 0), (0.05, fork * 0.45, 0.02), (lean, fork, 0)], 3)
    bark_tube(t.mesh, trunk, np.linspace(0.2, 0.11, len(trunk)), 8, 0.07, 0.35)
    base = g.rng.random() * math.tau
    for k in range(limbs):
        a = base + k * math.tau / limbs + g.rng.normal(0, 0.25)
        out = outward * (0.75 + 0.5 * g.rng.random())
        t.limb((lean, fork - 0.1 * (k % 2), 0), (math.cos(a) * out + lean, 0.8, math.sin(a) * out), length * (0.8 + 0.35 * g.rng.random()), radius, 2)
    return t


# --- Export ---------------------------------------------------------------------
def export(hero, secondaries):
    bark, pink = g.material("Env_Bark"), g.material("Env_Blossom", rough=0.9)
    g.rng = np.random.default_rng(7)
    instances, stats = {}, {}

    def add(node, data, at=(0, 0, 0), scatter=None):
        o = bpy.data.objects.new(node, data)
        o.location = (at[0], -at[2], at[1])
        bpy.context.scene.collection.objects.link(o)
        if scatter:
            instances[node] = scatter.arrays()
        tris = sum(len(p.vertices) - 2 for p in data.polygons)
        stats[node] = [tris, len(scatter.items) if scatter else 1]

    add("Sakura_Hero_Wood", g.to_blender(hero.mesh, "Sakura_Hero_Wood", bark), g.SAKURA)
    s = g.Scatter()
    bloom(s, hero.sites, g.SAKURA)
    add("Sakura_Hero_Blossoms", g.to_blender(cluster(), "Blossom_Cluster", pink), scatter=s)
    flowers = g.Scatter()
    kinds = list(secondaries)
    woods = {k: g.Scatter() for k in kinds}
    for i, (x, z, yaw, k) in enumerate(g.SMALL_SAKURAS):
        kind = kinds[i % len(kinds)]
        o = g.ground(x, z)
        woods[kind].put(o, k, yaw)
        bloom(flowers, secondaries[kind].sites, o, yaw, k)
    for kind in kinds:
        add(f"Sakura_Grove_{kind}", g.to_blender(secondaries[kind].mesh, f"Sakura_Grove_{kind}", bark), scatter=woods[kind])
    add("Sakura_Grove_Blossoms", g.to_blender(cluster_lite(), "Blossom_Cluster_Lite", pink), scatter=flowers)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", export_yup=True, export_apply=False, export_animations=False, export_normals=True,
        export_texcoords=False, export_vertex_color="ACTIVE", export_cameras=False, export_lights=False,
    )
    g.add_instancing(OUTPUT, instances)
    print("RESULT", json.dumps({
        "bytes": OUTPUT.stat().st_size, "drawn_triangles": sum(a * b for a, b in stats.values()), "nodes": stats,
    }))


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    export(hero(), {k: secondary(*a) for k, a in SECONDARY.items()})
