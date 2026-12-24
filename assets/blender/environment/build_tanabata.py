"""Builds the branch of the hero sakura that carries the Tanabata papers, as its own GLB.

Run from the repository root (Blender 4.2 or later; authored on 5.3.0):

    blender --background --factory-startup --python-exit-code 1 \
        --python assets/blender/environment/build_tanabata.py

It shares the conventions and the mesh tools of build_grove.py (scene space, fixed
seed, vertex colors, no external asset), and grows from a limb of the tree built there. It is
seen from about a meter away, so unlike that tree it has real sizes: a branch as thick
as a finger, flowers of 4 cm and papers of 7.5 x 27 cm.

Nodes: `Tanabata_Wood`, `Tanabata_Blossoms` and `Tanabata_Buds` (instanced), and
`Tanzaku_1` to `Tanzaku_6`, left to right, each with its `Knot_N`. Each paper has its origin where
its cord leaves the branch, so rotating the node swings it; the knot around the branch does not turn. The papers are blank: text is HTML,
and each back, the logo or name of its project, is printed at runtime (scene/paperBacks.ts).
It prints where the bird stands, for `BIRD_POSITION` (scene/layout.ts).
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
from mathutils.bvhtree import BVHTree  # noqa: E402
from build_grove import ROOT, Mesh, Scatter, frame, mix, rgb, tube, unit  # noqa: E402

OUTPUT = ROOT / "assets" / "source-models" / "environment" / "tanabata.glb"
grove.rng = rng = np.random.default_rng(41)

# The branch is laid out along x and then put in its place, turned by YAW around PIVOT, the
# middle of the papers (place A of #106, docs/review/m05-3/REVIEW.md). Everything below is in
# the layout's axes; `in_place` and `facing_in_place` take it to scene space.
YAW = math.radians(-10)
PIVOT, PLACE = np.array([5.36, 0, -5.2]), np.array([5.0, 0.15, -4.4])
TURN = grove.yaw_matrix(YAW)


def in_place(p):
    return (np.asarray(p) - PIVOT) @ TURN.T + PLACE


def facing_in_place(d):
    return np.asarray(d) @ TURN.T


# It grows from the limb of the hero that reaches for the lake (scene space), and then goes
# across the view of the `wishes` and `companion` waypoints (camera/waypoints.ts), almost
# level, with the lake behind.
ROOT_ON_TREE = (np.array([3.7, 1.79, -3.62]) - PLACE) @ TURN + PIVOT
ACROSS = np.array([
    (4.52, 2.31, -4.93), (4.85, 2.29, -5.14), (5.1, 2.268, -5.2), (5.3, 2.262, -5.21), (5.55, 2.262, -5.19),
    (5.8, 2.247, -5.2), (6.05, 2.245, -5.25), (6.28, 2.222, -5.31), (6.5, 2.215, -5.38),
])
RISE = [ROOT_ON_TREE + (ACROSS[0] - ROOT_ON_TREE) * k + np.array([0, 0.07, 0]) * math.sin(math.pi * k) for k in (1 / 3, 2 / 3)]
LIMB = np.vstack([ROOT_ON_TREE, *RISE, ACROSS])
# Radius by x. It starts at 80% of the limb it grows from (26 mm).
LIMB_RADII = ([ROOT_ON_TREE[0], 4.3, 4.8, 5.1, 5.6, 6.0, 6.25, 6.5], [0.0208, 0.0175, 0.0125, 0.0095, 0.0088, 0.0085, 0.006, 0.0025])
STEP = 0.014  # between the rings of the bark

BIRD_X = 5.94
BIRD_ROOM = 0.085  # nothing grows this close to it

# One per paper, as many as MAX_PROJECTS (src/content/projects/validate.ts); the
# scene hangs the first PROJECT_COUNT. x, cord length, yaw in degrees.
PAPERS = [(5.05, 0.06, 14), (5.175, 0.105, -6), (5.3, 0.048, 9), (5.425, 0.088, -12), (5.55, 0.055, 5), (5.675, 0.09, -15)]
WIDTH, HEIGHT = 0.075, 0.27  # SHEET_WIDTH and SHEET_HEIGHT (scene/paperBacks.ts)
PAPER = rgb("#fff9ee")
BAND = rgb("#dba3ae")
CORD = rgb("#a4505c")

BARK, BARK_LIGHT, TWIG = rgb("#5a4540"), rgb("#8d766b"), rgb("#6b4a42")
STALK, CALYX = rgb("#7d8a45"), rgb("#9a4a52")
PETAL, PETAL_EDGE, HEART = rgb("#fdeef1"), rgb("#f7cfda"), rgb("#e07f9e")
STAMEN, ANTHER = rgb("#f3d3d6"), rgb("#e6b84f")
BUD, BUD_TIP = rgb("#d9658a"), rgb("#f0a6bd")


# --- Wood ----------------------------------------------------------------------
def resample(points, step):
    """The same line, with points every `step`."""
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))])
    at = np.linspace(0, length[-1], max(3, int(length[-1] / step) + 1))
    return np.stack([np.interp(at, length, points[:, k]) for k in range(3)], 1)


def bark(mesh, points, radii, color, sides):
    """A tube with the smooth, banded bark of a cherry: uneven, with pale lenticels."""
    tangent = unit(np.gradient(points, axis=0))
    a, _ = frame(tangent[0])
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]) / 0.11
    verts, norms, cols, uv = [], [], [], []
    for i, (p, r) in enumerate(zip(points, radii)):
        a = unit(a - tangent[i] * np.dot(a, tangent[i]))
        b = np.cross(tangent[i], a)
        r = r * (1 + rng.normal(0, 0.02))
        band = rng.random() < 0.3
        start = rng.random() * math.tau
        for s in range(sides):
            t = math.tau * s / sides
            n = a * math.cos(t) + b * math.sin(t)
            pale = 0.55 * rng.random() if band and math.cos(t - start) > 0.1 else 0.0
            verts.append(p + n * r)
            norms.append(n)
            uv.append((1 - abs(1 - 2 * s / sides), along[i]))  # as grove.tube
            cols.append(mix(color, BARK_LIGHT, pale) * (0.86 + 0.16 * n[1] + 0.14 * rng.random()))
    faces = [
        (i * sides + s, i * sides + (s + 1) % sides, (i + 1) * sides + (s + 1) % sides, (i + 1) * sides + s)
        for i in range(len(points) - 1) for s in range(sides)
    ]
    tip, last = len(verts), (len(points) - 1) * sides
    verts.append(points[-1] + tangent[-1] * radii[-1])
    norms.append(tangent[-1])
    cols.append(color)
    uv.append((0, along[-1]))
    faces += [(last + s, last + (s + 1) % sides, tip) for s in range(sides)]
    mesh.add(verts, faces, cols, norms, uv)


class Branch:
    def __init__(self):
        self.mesh = Mesh()
        self.flowers, self.buds = [], []  # (position, the way it faces, size)

    def spur(self, p, d, flowers, buds):
        """What a cherry opens at each node: a short spur and a handful of flowers, each
        on its own stalk."""
        d = unit(d)
        tip = p + d * 0.008
        bark(self.mesh, np.array([p, p + d * 0.004, tip]), [0.0022, 0.0021, 0.0015], TWIG, 4)
        a, b = frame(d)
        roll = rng.random() * math.tau
        for k in range(flowers + buds):
            t = roll + k * math.tau / (flowers + buds) + rng.normal(0, 0.25)
            opened = k < flowers
            out = unit(d + (a * math.cos(t) + b * math.sin(t)) * rng.uniform(0.55, 1.1))
            length = rng.uniform(0.018, 0.03) if opened else rng.uniform(0.01, 0.02)
            end = tip + out * length + (0, -0.12 * length, 0)
            tube(self.mesh, [tip, tip + out * length * 0.55, end], [0.0009, 0.0007, 0.0008], STALK, 3)
            face = unit(out + (0, 0.3, 0.55) + rng.normal(0, 0.2, 3))  # toward the light, and the visitor
            (self.flowers if opened else self.buds).append((end, face, rng.uniform(0.017, 0.021) if opened else rng.uniform(0.0045, 0.0065)))

    def twig(self, p, d, length, radius):
        """Nodes every few centimeters, where it bends a little; flowers on most."""
        nodes = max(3, int(length / 0.045))
        d, points = unit(d), [np.array(p, dtype=float)]
        side = rng.random() * math.tau
        for k in range(nodes):
            d = unit(d + rng.normal(0, 0.17, 3) + np.array([0, 0.08, 0]))
            points.append(points[-1] + d * length / nodes)
            if k == 0:
                continue
            a, b = frame(d)
            side += 2.4  # golden angle: no two on the same side in a row
            out = unit(a * math.cos(side) + b * math.sin(side) + d * 0.5)
            if k == nodes - 1:
                self.spur(points[-1], d, int(rng.integers(2, 4)), int(rng.integers(1, 3)))
            elif rng.random() < 0.75:
                self.spur(points[-1], out, int(rng.integers(1, 4)), int(rng.integers(0, 3)))
        line = resample(grove.polyline(points, 4), 0.016)
        bark(self.mesh, line, np.linspace(radius, 0.0014, len(line)), TWIG, 5)


def limb():
    """The branch, in place, and a function that gives its center and radius at an x."""
    line = resample(grove.polyline(LIMB, 8), STEP)
    # A branch is not a wire: it turns a little at every node.
    kinks = np.cumsum(rng.normal(0, 1, (len(line), 3)), axis=0)
    kinks = np.stack([np.convolve(k, np.ones(9) / 9, "same") - np.convolve(k, np.ones(31) / 31, "same") for k in kinks.T], 1)
    calm = np.minimum(1, np.abs(line[:, 0] - BIRD_X) / 0.15)  # level under the bird
    line = line + kinks * (0.0032, 0.0032, 0.0032) * calm[:, None]
    # Up close from there on; before, a few rings are enough.
    line = line[[k for k in range(len(line)) if line[k, 0] > 4.5 or k % 5 == 0]]
    radii = np.interp(line[:, 0], *LIMB_RADII)
    t = Branch()
    bark(t.mesh, line, radii, BARK, 10)

    def at(x):
        return np.array([np.interp(x, line[:, 0], line[:, k]) for k in range(3)]), float(np.interp(x, line[:, 0], radii))

    # Twigs: x, direction, length. They rise behind the papers and clear of the bird.
    for x, d, length in [
        (4.7, (-0.3, 0.9, 0.2), 0.3), (4.9, (0.6, 0.8, -0.2), 0.26), (5.1, (-0.35, 0.9, -0.25), 0.2), (5.24, (0.8, 0.6, -0.35), 0.24),
        (5.37, (-0.4, 0.85, -0.3), 0.16), (5.49, (0.75, 0.75, -0.2), 0.22), (5.64, (0.4, 0.9, -0.4), 0.18), (5.8, (-0.35, 0.85, -0.4), 0.17),
        (6.06, (0.75, 0.6, -0.4), 0.2), (6.12, (0.6, -0.1, 0.35), 0.14), (6.2, (0.7, 0.6, 0.1), 0.2), (6.3, (0.6, 0.2, -0.7), 0.18),
        (6.4, (0.8, 0.5, 0.3), 0.14),
    ]:
        p, r = at(x)
        t.twig(p, d, length, min(0.0042, r * 0.5))
    # And flowers on the branch itself, over it where a cord hangs.
    x = 4.62
    while x < 6.5:
        p, r = at(x)
        near = min(abs(x - paper[0]) for paper in PAPERS) < 0.035
        turn = rng.uniform(-0.9, 0.9) if near else rng.uniform(-2.2, 2.2)
        d = np.array([rng.normal(0, 0.25), math.cos(turn), math.sin(turn)])
        if abs(x - BIRD_X) > BIRD_ROOM:
            t.spur(p + unit(d) * r * 0.9, d, int(rng.integers(1, 4)), int(rng.integers(0, 3)))
        x += rng.uniform(0.03, 0.05)
    t.spur(line[-1], line[-1] - line[-3], 3, 2)
    clear = [k for k in range(len(line)) if abs(line[k, 0] - BIRD_X) < 0.2]
    slope = (line[clear[-1]] - line[clear[0]])
    t.mesh.v, t.mesh.n = list(in_place(t.mesh.v)), list(facing_in_place(t.mesh.n))
    for sites in (t.flowers, t.buds):
        sites[:] = [(in_place(p), facing_in_place(d), size) for p, d, size in sites]
    return t, lambda x: (in_place(at(x)[0]), at(x)[1]), facing_in_place(slope)


# --- Flowers --------------------------------------------------------------------
def flower():
    """An open cherry flower that faces +Y, of radius 1: five notched, cupped petals."""
    m = Mesh()
    for k in range(5):
        t = k * math.tau / 5
        u, w = np.array([math.cos(t), 0, math.sin(t)]), np.array([-math.sin(t), 0, math.cos(t)])
        droop = rng.uniform(-0.05, 0.07)

        def point(r, s, lift):
            return u * r + w * s + (0, lift + droop * r, 0)

        # Out from the heart: r, half width, lift, and how far from the pink of the heart.
        rows = [(0.05, 0.03, 0.0, 0.0), (0.3, 0.25, 0.1, 0.45), (0.6, 0.42, 0.2, 0.8), (0.87, 0.36, 0.27, 1.0)]
        verts, tones, across = [], [], []
        for r, half, lift, tone in rows:
            for s in (-1, 0, 1):
                verts.append(point(r, s * half, lift - (0.06 if s == 0 else 0)))
                tones.append(tone)
                across.append(s)
        verts += [point(1.0, -0.16, 0.29), point(0.91, 0, 0.25), point(1.0, 0.16, 0.29)]
        tones += [1.0, 1.0, 1.0]
        across += [-0.5, 0, 0.5]
        faces = [(j * 3 + i, (j + 1) * 3 + i, (j + 1) * 3 + i + 1, j * 3 + i + 1) for j in range(3) for i in range(2)]
        faces += [(9, 12, 13, 10), (10, 13, 14, 11)]
        cols = [mix(mix(HEART, PETAL, min(1, tone * 1.5)), PETAL_EDGE, 0.55 * tone * abs(s)) for tone, s in zip(tones, across)]
        # Faces the way of its cup, so that the five do not shade as one flat disc.
        norms = [unit(np.array([0, 1, 0]) - u * 0.3 * tone - w * s * 0.35) for tone, s in zip(tones, across)]
        m.add(verts, [f[::-1] for f in faces], cols, norms)
    for k in range(7):
        t = k * math.tau / 7 + rng.normal(0, 0.2)
        u, w = np.array([math.cos(t), 0, math.sin(t)]), np.array([-math.sin(t), 0, math.cos(t)])
        r, up = rng.uniform(0.18, 0.42), rng.uniform(0.3, 0.42)
        end = u * r + (0, up, 0)
        m.add([u * 0.03 - w * 0.02, u * 0.03 + w * 0.02, end], [(0, 1, 2)], [HEART, HEART, STAMEN], (0, 1, 0))
        m.add([end - w * 0.04, end + u * 0.05, end + w * 0.04, end - u * 0.03 + (0, 0.03, 0)], [(0, 1, 2, 3)], ANTHER, (0, 1, 0))
    # The calyx, behind.
    ring = [np.array([math.cos(t), 0, math.sin(t)]) for t in np.linspace(0, math.tau, 6)[:-1]]
    m.add([(0, -0.28, 0)] + [p * 0.12 + (0, 0.02, 0) for p in ring], [(0, 1 + s, 1 + (s + 1) % 5) for s in range(5)], CALYX, [(0, -1, 0)] + ring)
    return m


def bud():
    """A closed bud that points to +Y, of radius 1."""
    m = Mesh()
    levels = [(0.0, -1.7, CALYX), (0.55, -1.1, CALYX), (0.8, -0.2, BUD), (0.72, 0.7, BUD), (0.0, 1.6, BUD_TIP)]
    verts, norms, cols = [], [], []
    for r, y, color in levels:
        for s in range(6):
            t = s * math.tau / 6
            verts.append((r * math.cos(t), y, r * math.sin(t)))
            norms.append(unit((math.cos(t), y * 0.4, math.sin(t))))
            cols.append(color)
    faces = [(i * 6 + s, (i + 1) * 6 + s, (i + 1) * 6 + (s + 1) % 6, i * 6 + (s + 1) % 6) for i in range(4) for s in range(6)]
    m.add(verts, faces, cols, norms)
    return m


def facing(d):
    """Quaternion that takes +Y to `d`, with a random spin around it."""
    d = unit(d)
    half = unit(np.array([0, 1, 0]) + d) if d[1] > -0.999 else np.array([1.0, 0, 0])
    swing = np.array([half[2], 0, -half[0], half[1]])  # from +Y to d: (x, y, z, w)
    spin = rng.random() * math.pi
    x1, y1, z1, w1 = swing
    y2, w2 = math.sin(spin), math.cos(spin)
    return np.array([x1 * w2 - z1 * y2, w1 * y2 + y1 * w2, z1 * w2 + x1 * y2, w1 * w2 - y1 * y2])


# --- Papers ---------------------------------------------------------------------
def sheet(mesh, top, curl, twist, tint):
    """A strip of paper hanging from `top`, gently bent, with a colored band near the
    top. Seen from both sides."""
    xs = np.linspace(-0.5, 0.5, 7)

    def point(u, v):  # u across (-0.5..0.5), v down (0..1)
        a = twist * (v - 0.2)
        z = curl * ((4 * u * u - 0.4) * 0.0055 + 0.02 * v**3)
        x = u * WIDTH
        return np.array([x * math.cos(a) + z * math.sin(a), -v * HEIGHT, z * math.cos(a) - x * math.sin(a)])

    def normal(u, v, e=0.01):
        return unit(np.cross(point(u + e, v) - point(u - e, v), point(u, v - e) - point(u, v + e)))

    # Each stretch has its own vertices, so the band keeps a crisp edge.
    for rows, color in (
        (np.linspace(0, 0.1, 3), PAPER), (np.array([0.1, 0.135]), BAND), (np.linspace(0.135, 0.15, 2), PAPER),
        (np.array([0.15, 0.156]), BAND), (np.linspace(0.156, 1, 12), PAPER),
    ):
        verts, norms, cols = [], [], []
        for v in rows:
            for u in xs:
                verts.append(point(u, v) + top)
                norms.append(normal(u, v))
                edge = max(abs(u) * 2, abs(v - 0.5) * 2) ** 8  # a trace of wear at the edges
                cols.append(color * tint * (1 - 0.06 * edge) * (1 - 0.03 * rng.random()))
        w = len(xs)
        faces = [(j * w + i, (j + 1) * w + i, (j + 1) * w + i + 1, j * w + i + 1) for j in range(len(rows) - 1) for i in range(w - 1)]
        mesh.add(verts, faces, cols, norms)


def paper(direction, radius, cord):
    """One paper with its cord, hanging from the underside of the limb (the origin), and the knot that
    ties it there: apart, because the paper turns on its cord and the knot stays on the branch."""
    m, knot = Mesh(), Mesh()
    # The cord goes twice around the branch.
    a = unit(np.cross(direction, (0, 1, 0)))
    b = np.cross(a, direction)
    ring = [
        np.array([0, radius, 0]) + (a * math.cos(t) + b * math.sin(t)) * (radius + 0.0014) + unit(direction) * (t / math.tau - 1) * 0.003
        for t in np.linspace(0, 2 * math.tau, 29)
    ]
    tube(knot, ring, [0.0015] * len(ring), CORD, 5)
    # A knot with two loose ends under it, then the cord down to the paper.
    knot.add(grove.ICO_V * 0.0036 + (0, -0.003, 0.001), grove.ICO_F, CORD, grove.ICO_V)
    for side, end in ((-1, 0.022), (1, 0.03)):
        tube(knot, [(0, -0.003, 0.002), (side * 0.005, -0.011, 0.005), (side * 0.0035, -end, 0.004)], [0.0011, 0.001, 0.0009], CORD, 4)
    hole = 0.009
    for side in (-1, 1):  # through the paper and back up, as a loop
        tube(m, [(0, -0.003, 0), (0, -cord * 0.6, 0), (0, -cord + 0.004, side * 0.0028), (0, -cord - hole, side * 0.0012)], [0.0011] * 4, CORD, 4)
    tint = mix((1, 1, 1), (0.97, 0.95, 0.9), rng.random())
    sheet(m, np.array([0, -cord, 0]), rng.choice([-1, 1]) * rng.uniform(0.5, 1), rng.normal(0, 0.16), tint)
    return m, knot


def free_of_stalks(wood):
    """A madeira como `clear_of_wood` a recebe, e o que pode tocar a flor ou o botão cujo coração está
    num lugar: o próprio pedúnculo, a peça de madeira que termina ali. Ela só pode girar até onde o
    pedúnculo continua atrás dela."""
    faces = grove.triangles(wood.f)
    v = np.array(wood.v)
    piece = np.arange(len(v))

    def root(i):
        while piece[i] != i:
            piece[i] = piece[piece[i]]
            i = piece[i]
        return i

    for f in faces:
        for j in f[1:]:
            piece[root(j)] = root(f[0])
    piece = np.array([root(i) for i in range(len(v))])
    of_face = piece[[f[0] for f in faces]]

    def ignore(heart, ahead):
        own = set(piece[np.linalg.norm(v - heart, axis=1) < 0.0015].tolist())
        if not own:
            return (), None
        stalk = unit(heart - v[np.isin(piece, list(own))].mean(0))
        return set(np.flatnonzero(np.isin(of_face, list(own))).tolist()), lambda g: g @ stalk > 0.3

    return BVHTree.FromPolygons(v.tolist(), faces, all_triangles=True), ignore


def blossoms(branch):
    """As flores e os botões do galho, cada grupo com o seu protótipo e as suas instâncias, logo depois de
    `limb()` (o gerador segue a mesma ordem). O build_grove.py também os usa, para que os pedúnculos da
    árvore herói não atravessem nenhum deles (#143)."""
    grown, cleared = {}, {}
    free = free_of_stalks(branch.mesh)
    for name, mesh, sites in (("Tanabata_Blossoms", flower(), branch.flowers), ("Tanabata_Buds", bud(), branch.buds)):
        group = Scatter()
        for p, d, size in sites:
            tint = mix((1.0, 0.88, 0.92), (1.0, 1.0, 1.0), rng.random())
            group.put(p, size, tint=tint, quat=facing(d))
        # Nenhuma flor ou botão cortado pela madeira, salvo pelo próprio pedúnculo (#132): girado sobre ele, ou tirado.
        arrays, cleared[name] = grove.clear_of_wood(group.arrays(), mesh, np.zeros(3), np.array([0, 1.0, 0]), *free)
        if cleared[name]["cut_after"]:
            raise RuntimeError(f"{name}: {cleared[name]['cut_after']} still cut by the wood")
        grown[name] = (mesh, arrays)
    return grown, cleared


def thin(name, color, glow):
    """Seen from both sides, and letting a little light through."""
    m = grove.material(name, rough=0.95, double=True)
    shader = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Emission Color"].default_value = (*(rgb(color) * glow), 1)
    shader.inputs["Emission Strength"].default_value = 1
    return m


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    wood = grove.material("Tanabata_Bark")
    petal = thin("Tanabata_Blossom", "#f7c9d4", 0.2)
    leaf = thin("Tanabata_Paper", "#fff3dc", 0.12)
    triangles = {}

    def place(name, mesh, mat, at=(0, 0, 0), yaw=0.0, count=1):
        data = grove.to_blender(mesh, name, mat, uv=mat is wood)
        o = bpy.data.objects.new(name, data)
        o.location = (at[0], -at[2], at[1])
        o.rotation_euler[2] = yaw
        bpy.context.scene.collection.objects.link(o)
        triangles[name] = sum(len(p.vertices) - 2 for p in data.polygons) * count

    branch, at, slope = limb()
    place("Tanabata_Wood", branch.mesh, wood)

    grown, cleared = blossoms(branch)
    instances = {name: arrays for name, (mesh, arrays) in grown.items()}
    for name, (mesh, arrays) in grown.items():
        place(name, mesh, petal, count=len(arrays["TRANSLATION"]))

    for i, (x, cord, yaw) in enumerate(PAPERS, 1):
        center, r = at(x)
        yaw = math.radians(yaw) + YAW
        ahead = at(x + 0.02)[0] - at(x - 0.02)[0]
        # In the paper's own axes, which the node turns back.
        ahead = np.array([ahead[0] * math.cos(yaw) - ahead[2] * math.sin(yaw), ahead[1], ahead[0] * math.sin(yaw) + ahead[2] * math.cos(yaw)])
        sheet_, knot = paper(unit(ahead), r, cord)
        place(f"Tanzaku_{i}", sheet_, leaf, center - (0, r, 0), yaw)
        place(f"Knot_{i}", knot, leaf, center - (0, r, 0), yaw)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", export_yup=True, export_apply=False, export_animations=False,
        export_normals=True, export_tangents=False, export_texcoords=True, export_materials="EXPORT",
        export_vertex_color="ACTIVE", export_cameras=False, export_lights=False, export_extras=False,
    )
    grove.add_instancing(OUTPUT, instances)

    perch, r = at(BIRD_X)
    print("VETOR_RESULT " + json.dumps({
        "ok": True,
        "file": OUTPUT.relative_to(ROOT).as_posix(),
        "bytes": OUTPUT.stat().st_size,
        "triangles": triangles,
        "flowers": len(instances["Tanabata_Blossoms"]["TRANSLATION"]),
        "buds": len(instances["Tanabata_Buds"]["TRANSLATION"]),
        "cleared": cleared,
        "bird": {"top": [round(float(v), 4) for v in perch + (0, r, 0)], "radius": round(r, 4), "branch": [round(float(v), 3) for v in unit(slope)]},
    }))


if __name__ == "__main__":
    main()
