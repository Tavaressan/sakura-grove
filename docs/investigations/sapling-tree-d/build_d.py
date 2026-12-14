"""Prototype variants of tree D (Sapling Tree Gen, Hill Cherry preset) for issue #71.

Not production: it writes only to the path it is given. Run with a Blender profile in
which Sapling Tree Gen is installed as a user extension (see the report):

    BLENDER_USER_RESOURCES=<profile> blender --background --factory-startup \
        --python-exit-code 1 --python build_d.py -- <dir of sapling.py> <out.glb> '<json options>'

Options: resU, bevelRes (wood resolution: same skeleton), flowers ("stock": the merged
mesh as Sapling makes it; "inst": Sapling's flower, instanced; "lite": a decimated
Sapling flower, instanced; "own": our 60-triangle flower, instanced where Sapling's were),
twig (grow the gesture twig from a limb of D, in place of build_grove.low_branch), ratio (decimation of the lite flower), keep (share of
flowers kept, the rest dropped at random), palette ("sapling" or "tanabata"), yaw
(degrees), height (m), trunk (x, z of the trunk in scene space).

Scene space as in build_grove.py: meters, +Y up. The bark pictures of the add-on are
not used: the wood has one flat vertex color, like the rest of the grove.
"""

import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
args = sys.argv[sys.argv.index("--") + 1 :]
sys.path.insert(0, args[0])
REPO = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "assets/blender/environment"))

import bpy  # noqa: E402
import build_grove as g  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Matrix, Quaternion, Vector  # noqa: E402

import sapling as S  # noqa: E402

OUT = Path(args[1])
OPT = {"twig": False, "resU": 1, "bevelRes": 0, "flowers": "lite", "ratio": 0.3, "keep": 1.0, "palette": "sapling",
       "yaw": 0.0, "height": 6.0, "trunk": [float(g.SAKURA[0]), float(g.SAKURA[2])], "seed": 0}
OPT.update(json.loads(args[2]) if len(args) > 2 else {})

C = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], dtype=float)  # Blender (Z up) -> scene (Y up)
BARK = g.rgb("#5a4540")
SAPLING_PINK = np.array([0.95, 0.75, 0.8])  # the add-on's blossom color, linear
HEART, PETAL, PETAL_EDGE = g.rgb("#e07f9e"), g.rgb("#fdeef1"), g.rgb("#f7cfda")  # build_tanabata.py


def yaw_matrix(deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def evaluated(name):
    dg = bpy.context.evaluated_depsgraph_get()
    o = bpy.data.objects[name].evaluated_get(dg)
    m = o.to_mesh()
    m.calc_loop_triangles()
    v = np.zeros(len(m.vertices) * 3)
    m.vertices.foreach_get("co", v)
    n = np.zeros(len(m.vertices) * 3)
    m.vertices.foreach_get("normal", n)
    t = np.zeros(len(m.loop_triangles) * 3, dtype=np.int64)
    m.loop_triangles.foreach_get("vertices", t)
    o.to_mesh_clear()
    return v.reshape(-1, 3), n.reshape(-1, 3), t.reshape(-1, 3)


def flower_transforms(v):
    """Sapling's flowers are copies of one 46-vertex mesh, in order: the rotation,
    scale and center of each, against the first, by Kabsch."""
    F = v.reshape(-1, 46, 3)
    centers = F.mean(1)
    X = F - centers[:, None]
    T = X[0]
    H = np.einsum("vi,fvj->fij", T, X)
    U, Sg, Vt = np.linalg.svd(H)
    d = np.sign(np.linalg.det(np.einsum("fij,fjk->fik", Vt.transpose(0, 2, 1), U.transpose(0, 2, 1))))
    D = np.tile(np.eye(3), (len(F), 1, 1))
    D[:, 2, 2] = d
    R = np.einsum("fij,fjk,fkl->fil", Vt.transpose(0, 2, 1), D, U.transpose(0, 2, 1))
    s = (Sg * D.diagonal(axis1=1, axis2=2)).sum(1) / (T ** 2).sum()
    fit = np.einsum("f,fij,vj->fvi", s, R, T)
    err = float(np.abs(fit - X).max())
    return T, R, s, centers, err


def own_flower():
    """Our flower, after build_tanabata.flower but lighter: five notched, cupped petals, 60 triangles.
    It faces +Z, radius 1, heart at the origin. Returns vertices, triangles, colors and normals."""
    verts, tris, cols, nrms = [], [], [], []
    for k in range(5):
        t = k * math.tau / 5
        u, w, z = np.array([math.cos(t), math.sin(t), 0]), np.array([-math.sin(t), math.cos(t), 0]), np.array([0, 0, 1.0])
        # Out from the heart: r, half width, lift, and how far from the pink of the heart.
        rows = [(0.06, 0.04, 0.0, 0.0), (0.5, 0.38, 0.15, 0.6), (0.88, 0.33, 0.26, 1.0)]
        pts = [(r, side * half, lift - (0.05 if side == 0 else 0), tone, side) for r, half, lift, tone in rows for side in (-1, 0, 1)]
        pts += [(1.0, -0.15, 0.29, 1.0, -0.5), (0.9, 0, 0.25, 1.0, 0), (1.0, 0.15, 0.29, 1.0, 0.5)]  # the notch
        base = len(verts)
        for r, across, lift, tone, side in pts:
            verts.append(u * r + w * across + z * lift)
            cols.append(g.mix(g.mix(HEART, PETAL, min(1, tone * 1.5)), PETAL_EDGE, 0.55 * tone * abs(side)))
            nrms.append(g.unit(z - u * 0.3 * tone - w * side * 0.35))
        for j in range(3):
            for i in range(2):
                a0, b0, c0, d0 = (base + j * 3 + i, base + (j + 1) * 3 + i, base + (j + 1) * 3 + i + 1, base + j * 3 + i + 1)
                tris += [(a0, b0, c0), (a0, c0, d0)]
    return np.array(verts), np.array(tris), np.array(cols), np.array(nrms)


def in_template_frame(v, n, T):
    """Puts a flower that faces +Z, of radius 1, where Sapling's first flower is, so that the
    instance transforms fitted to Sapling's flowers carry it."""
    e1, e2, nz = np.linalg.svd(T - T.mean(0))[2]
    if T[0] @ nz > 0:  # the heart lies behind the cup
        nz = -nz
    e2 = np.cross(nz, e1)
    radius = np.linalg.norm((T - T[0]) - np.outer((T - T[0]) @ nz, nz), axis=1).max()
    B = np.array([e1, e2, nz])
    return T[0] + radius * v @ B, n @ B


# The gesture twig of today's tree (build_grove.low_branch): the character points at its tip.
LOW = np.array([(2.68, 2.42, -2.55), (2.64, 2.66, -2.2), (2.52, 2.7, -1.82), (2.36, 2.62, -1.48), (2.16, 2.42, -1.18), (1.9, 2.07, -0.92),
                tuple(g.BLOSSOM_FACE)])


def gesture_twig(points, radii):
    """The twig the character points at, grown from the limb of D nearest to where today's
    twig starts. Its other points and its tip (BLOSSOM_FACE) stay as they are. Scene space.
    Returns the twig (wood and flower sites) and the root and its limb's radius."""
    fit = (radii >= 0.02) & (points[:, 1] > 1.9) & (points[:, 1] < 2.9)
    cand = points[fit]
    i = np.argmin(np.linalg.norm(cand - LOW[0], axis=1) + np.linalg.norm(cand - LOW[1], axis=1))
    root, root_r = cand[i], radii[fit][i]
    t = g.Tree()
    pts = g.polyline(np.vstack([root, LOW[1:]]), 4)
    r0 = min(0.8 * root_r, 0.07)  # no thicker than the limb it grows from
    g.tube(t.mesh, pts, np.interp(np.linspace(0, 1, len(pts)), [0, 0.5, 1], [r0, 0.034, 0.009]), BARK, 6)
    for at, d, length in [(8, (0.5, 0.8, 0.4), 0.6), (12, (-0.3, 0.8, 0.5), 0.7), (15, (0.5, 0.4, 0.8), 0.6), (18, (-0.4, 0.8, 0.3), 0.45), (21, (0.2, 0.1, 0.9), 0.35)]:
        t.grow(pts[at], d, length, 0.018, 1, BARK, spread=0.5, up=0.15, shrink=0.65, site_step=0.09)
    for j in (-1, -1, -1, -2, -2, -3, -4, -5, -6, -7, -9, -11):
        t.sites.append((pts[j] + g.rng.normal(0, 0.04, 3), 0))
    return t, root, root_r


def facing(nz, sites, rng):
    """Rotations that turn the flower (facing nz) out and a little up from each site, at random."""
    out = []
    for _ in sites:
        f = g.unit(rng.normal(0, 1, 3) + (0, 0.6, 0))
        q = Quaternion(f, rng.uniform(0, math.tau)) @ Vector(nz).rotation_difference(Vector(f))
        out.append((q.x, q.y, q.z, q.w))
    return np.array(out)


def decimate(verts, tris, ratio):
    me = bpy.data.meshes.new("lite")
    me.from_pydata(verts.tolist(), [], tris.tolist())
    ob = bpy.data.objects.new("lite", me)
    bpy.context.scene.collection.objects.link(ob)
    mod = ob.modifiers.new("d", "DECIMATE")
    mod.ratio = ratio
    return evaluated("lite")


def main():
    S.load()
    S.clear()
    # Generated at its height, as D in #53: the flowers keep their real size (12.7 cm). Scaling the
    # preset's 13 m tree down instead shrinks them with it. scaleV keeps the preset's ratio, so the
    # skeleton is the preset's (checked: within 0.0001 of the height).
    S.make(resU=OPT["resU"], bevelRes=OPT["bevelRes"], seed=OPT["seed"], scale=OPT["height"], scaleV=OPT["height"] * 3 / 13)
    k = OPT["height"] / bpy.data.objects["tree"].dimensions[2]
    Y = yaw_matrix(OPT["yaw"])
    base = np.array([OPT["trunk"][0], 0.0, OPT["trunk"][1]])
    to_scene = lambda p: (p * k) @ C.T @ Y.T + base  # noqa: E731
    rng = np.random.default_rng(71)

    cv = bpy.data.objects["tree_curves"].data
    skel = to_scene(np.array([q.position[:] for q in cv.points]))
    skel_r = np.array([q.radius for q in cv.points]) * k
    wv, wn, wt = evaluated("tree")
    bv, bn, bt = evaluated("blossoms")
    T, R, s, centers, err = flower_transforms(bv)

    wood = g.Mesh()
    shade = 0.92 + 0.08 * rng.random(len(wv))
    wood.add(to_scene(wv), wt, BARK * shade[:, None], g.unit(wn @ C.T @ Y.T))

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bark, pink = g.material("Env_Bark"), g.material("Env_Blossom", rough=0.9)
    instances, stats = {}, {}

    def add(node, data, scatter=None):
        o = bpy.data.objects.new(node, data)
        bpy.context.scene.collection.objects.link(o)
        if scatter is not None:
            instances[node] = scatter
        tris = sum(len(p.vertices) - 2 for p in data.polygons)
        stats[node] = [tris, len(scatter["TRANSLATION"]) if scatter is not None else 1]

    add("Sakura_Hero_Wood", g.to_blender(wood, "Sakura_Hero_Wood", bark))
    twig_sites, info = [], {}
    if OPT["twig"]:
        twig, root, root_r = gesture_twig(skel, skel_r)
        add("Sakura_LowBranch_Wood", g.to_blender(twig.mesh, "Sakura_LowBranch_Wood", bark))
        twig_sites = [p for p, _ in twig.sites]
        info["twig_root"], info["twig_root_limb_radius_m"] = np.round(root, 3).tolist(), round(float(root_r), 4)
        info["twig_flowers"] = len(twig_sites)

    keep = rng.random(len(centers)) < OPT["keep"]
    grow = 1 / math.sqrt(max(OPT["keep"], 1e-3))  # fewer flowers, each a little bigger
    if OPT["flowers"] == "stock":
        m = g.Mesh()
        idx = np.repeat(keep, 46)
        sel = np.where(idx)[0]
        remap = -np.ones(len(bv), dtype=np.int64)
        remap[sel] = np.arange(len(sel))
        tris = remap[bt][(remap[bt] >= 0).all(1)]
        m.add(to_scene(bv[sel]), tris, SAPLING_PINK, g.unit(bn[sel] @ C.T @ Y.T))
        add("Sakura_Hero_Blossoms", g.to_blender(m, "Blossom_Stock", pink))
    else:
        tv, tt = T, bt[:50]  # the first flower's triangles, on its own vertices
        assert tt.max() < 46 and len(np.unique(tt)) == 46, "flower 0 is not the first 50 triangles"
        if OPT["flowers"] == "lite":
            tv, _, tt = decimate(T, tt, OPT["ratio"])
        proto = g.Mesh()
        pv = tv @ C.T  # prototype in scene axes, centered
        if OPT["flowers"] == "own":
            ov, tt, col, on = own_flower()
            ov, on = in_template_frame(ov, on, T)
            pv, nrm = ov @ C.T, on @ C.T
        elif OPT["palette"] == "tanabata":
            # The flower lies in the plane of its two largest axes: pink heart to pale edge.
            r = np.linalg.norm(pv - pv.mean(0), axis=1)
            u = np.clip(r / r.max(), 0, 1)
            col = g.mix(g.mix(HEART, PETAL, np.minimum(1, u * 1.6)), PETAL_EDGE, 0.5 * u)
        else:
            col = SAPLING_PINK
        if OPT["flowers"] != "own":
            nrm = np.cross(*np.linalg.svd(pv - pv.mean(0))[2][:2])
        proto.add(pv, tt, col, nrm)
        Rs = np.einsum("ij,fjk,kl->fil", Y @ C, R, C.T)  # template -> world, scene axes
        quats = np.array([(lambda q: (q.x, q.y, q.z, q.w))(Matrix(m.tolist()).to_quaternion()) for m in Rs[keep]])
        sc = (s[keep] * k * grow)[:, None].repeat(3, 1)
        tr = to_scene(centers[keep])
        tint = (0.93 + 0.14 * rng.random(keep.sum()))[:, None].repeat(3, 1)
        if twig_sites:
            nz = g.unit(np.cross(*np.linalg.svd(pv - pv.mean(0))[2][:2]))
            if (pv[np.argmin(np.linalg.norm(pv - pv.mean(0), axis=1))] - pv.mean(0)) @ nz > 0:
                nz = -nz  # the heart lies behind the cup
            n = len(twig_sites)
            tr = np.vstack([tr, twig_sites])
            sc = np.vstack([sc, np.full((n, 3), np.median(sc[:, 0]))])
            quats = np.vstack([quats, facing(nz, twig_sites, rng)])
            tint = np.vstack([tint, (0.93 + 0.14 * rng.random(n))[:, None].repeat(3, 1)])
        order = rng.permutation(len(tr))
        arrays = {"TRANSLATION": tr[order], "SCALE": sc[order], "ROTATION": quats[order], "_COLOR_0": tint[order]}
        add("Sakura_Hero_Blossoms", g.to_blender(proto, "Blossom_Flower", pink), arrays)

    bpy.ops.export_scene.gltf(
        filepath=str(OUT), export_format="GLB", export_yup=True, export_apply=False, export_animations=False,
        export_normals=True, export_texcoords=False, export_vertex_color="ACTIVE", export_cameras=False, export_lights=False,
    )
    if instances:
        g.add_instancing(OUT, {n: {k2: np.asarray(v2, dtype="<f4") for k2, v2 in a.items()} for n, a in instances.items()})
    print("RESULT " + json.dumps({
        "options": OPT, "bytes": OUT.stat().st_size, "flowers": int(keep.sum()), "kabsch_max_error_m": round(err * k, 6),
        "drawn_triangles": sum(a * b for a, b in stats.values()), "nodes": stats, **info,
    }))


main()
