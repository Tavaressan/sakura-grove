# #198: folga mínima entre os polegares (e os outros dedos) e a roupa, quadro a quadro, em todos os clipes.
#   blender -b --factory-startup --python thumbs.py -- <out.json> [idle=v3] [reach=1] [step=1]
import os, sys, runpy, json, math
import bpy, numpy as np
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__))
CH = os.environ.get("CH", os.path.join(HERE, "../../../assets/blender/character"))
args = sys.argv[sys.argv.index("--") + 1:]
out, opts = args[0], dict(a.split("=") for a in args[1:])
sys.argv = [sys.argv[0], "--"]
runpy.run_path(CH + "/build_character.py", run_name="__main__")
sys.path.insert(0, HERE)
import animation as A
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
body = bpy.data.objects["Body"]
if "reach" in opts:
    import reach_variant as RV
    from build_variant_lib import tip_local
    RV.TIP_LOCAL = tip_local(A, arm, body)
    A.CLIPS["LookAtSakura"] = RV.make()
if "idle" in opts:
    import idle_variants as IV
    A.CLIPS["Idle"] = IV.VARIANTS[opts["idle"]]
step = int(opts.get("step", 1))
if "rarm" in opts:  # experimento: o braço direito mais para fora em stand()
    _stand = A.stand
    def _st(*a, **k):
        p = _stand(*a, **k); p.turn(RightUpperArm=(0, 0, -float(opts["rarm"]))); return p
    A.stand = _st
me0 = body.data
names = [m.name for m in me0.materials]
print("MATERIALS", names)
gnames = {g.index: g.name for g in body.vertex_groups}
def dominant(v):
    return gnames[max(v.groups, key=lambda g: g.weight).group] if v.groups else ""
dom = [dominant(v) for v in me0.vertices]
# Dedos: vértices cujo osso dominante é um dedo. Roupa: polígonos de pano, exceto os das mangas do mesmo
# braço perto do punho (a manga envolve o punho por construção) — guardados à parte.
digit_verts = {s: [i for i, d in enumerate(dom) if d.startswith(s) and any(k in d for k in ("Thumb", "Index", "Middle", "Ring", "Little"))] for s in ("Left", "Right")}
thumb_verts = {s: [i for i in digit_verts[s] if "Thumb" in dom[i]] for s in digit_verts}
cloth_mats = {i for i, n in enumerate(names) if any(k in n for k in ("cloth","leather","jacket"))}
polys = [p for p in me0.polygons if p.material_index in cloth_mats]
def region(p):
    ds = [dom[i] for i in p.vertices]
    return max(set(ds), key=ds.count)
groups = {"body": [], "Left sleeve": [], "Right sleeve": []}
for p in polys:
    r = region(p)
    k = "Left sleeve" if r.startswith("Left") and ("Arm" in r or "Hand" in r or "Shoulder" in r) else "Right sleeve" if r.startswith("Right") and ("Arm" in r or "Hand" in r or "Shoulder" in r) else "body"
    groups[k].append(p)
print("GROUPS", {k: len(v) for k, v in groups.items()}, "thumb verts", {k: len(v) for k, v in thumb_verts.items()}, "digit verts", {k: len(v) for k, v in digit_verts.items()})
from mathutils.geometry import intersect_point_line
def on_border(co, poly, loc, tol=2e-4):
    """O ponto mais próximo está na borda do polígono (bainha, punho, beira aberta): ali a normal não diz o lado."""
    vs = list(poly.vertices)
    for a, b in zip(vs, vs[1:] + vs[:1]):
        q, u = intersect_point_line(loc, co[a], co[b])
        if 0 <= u <= 1 and (q - loc).length < tol:
            return True
    return False

def blend(p, q, w):
    """A pose a meio caminho entre duas, como o mixer as mistura (rotação por rotação)."""
    r = A.Pose()
    for n in r.q:
        a, b = p.q[n], q.q[n]
        r.q[n] = a.slerp(b if a.dot(b) >= 0 else -b, w)
    r.hips = p.hips.lerp(q.hips, w)
    return r

# As transições da página (characterAnimator.ts): Idle <-> LookAtSakura nos dois sentidos e Idle <-> LyingDown
# (que antes volta ao início). Pesos 0,25 / 0,5 / 0,75; o Idle em 20 instantes do loop.
BLENDS = {}
if "blends" in opts:
    BLENDS["Idle>LookAtSakura"] = lambda f: [blend(A.CLIPS["Idle"](0.5 * (f // 3)), A.CLIPS["LookAtSakura"](0.7 * w), w) for w in (0.25, 0.5, 0.75)][f % 3]
    BLENDS["LookAtSakura>Idle"] = lambda f: [blend(A.CLIPS["LookAtSakura"](4.0), A.CLIPS["Idle"](0.9 * w + 0.5 * (f // 3)), w) for w in (0.25, 0.5, 0.75)][f % 3]
    BLENDS["LyingDown>Idle"] = lambda f: [blend(A.CLIPS["LyingDown"](0.0), A.CLIPS["Idle"](0.9 * w + 0.5 * (f // 3)), w) for w in (0.25, 0.5, 0.75)][f % 3]

class _C:
    def __init__(self, fn): self.fn = fn
    def __call__(self, t): return self.fn(round(t * A.FPS))
clips = {k: v for k, v in A.CLIPS.items() if k in opts.get("only", k).split("+")} if "blends" not in opts else {}
for k, fn in BLENDS.items():
    clips[k] = _C(fn); A.DURATION[k] = 59 / A.FPS
res = {}
for clip_name, clip in clips.items():
    n = round(A.DURATION[clip_name] * A.FPS)
    rows = []
    for f in range(int(opts.get("off", 0)), n + 1, step):
        A.apply(arm, clip(f / A.FPS)); bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg); me = ev.to_mesh()
        co = [v.co.copy() for v in me.vertices]
        row = {"f": f}
        for gk, gp in groups.items():
            bvh = BVHTree.FromPolygons(co, [tuple(p.vertices) for p in gp], all_triangles=False)
            for side in ("Left", "Right"):
                if gk.endswith("sleeve") and not gk.startswith(side):
                    continue  # a manga do outro braço conta como corpo
                for what, vs in (("thumb", thumb_verts[side]), ("digits", digit_verts[side])):
                    # O sinal pela normal só vale perto da superfície (casca aberta): até 30 mm.
                    # < 0: o vértice está atrás da face mais próxima, dentro do pano.
                    best, where = 9.0, None
                    for i in vs:
                        loc, nor, idx, dist = bvh.find_nearest(co[i], 0.03)
                        if loc is None: continue
                        sd = dist if (co[i] - loc).dot(nor) >= 0 or on_border(co, gp[idx], loc) else -dist
                        if sd < best: best, where = sd, (i, dom[i], region(gp[idx]), [round(x, 3) for x in co[i]])
                    row[f"{side} {what} vs {gk}"] = round(best * 1000, 1) if best < 9 else 30.0  # mm
                    if where: row[f"{side} {what} vs {gk} @"] = where
            # mangas do outro braço contra estes dedos
        ev.to_mesh_clear()
        rows.append(row)
    res[clip_name] = rows
    worst = {}
    for k in rows[0]:
        if k == "f" or k.endswith("@"): continue
        m = min(rows, key=lambda r: r[k]); worst[k] = (m[k], round(m["f"] / A.FPS, 2), m.get(k + " @"))
    print("CLIP", clip_name, json.dumps(worst))
json.dump(res, open(out, "w"))
