# Amostra #198: exporta um GLB do personagem com clipes trocados.
#   blender -b --factory-startup --python build_variant.py -- <out.glb> [idle=v2] [reach=1]
import os, sys, runpy, math
import bpy, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
CH = os.path.join(HERE, "../../../assets/blender/character")
args = sys.argv[sys.argv.index("--") + 1:]
out, opts = args[0], dict(a.split("=") for a in args[1:])
sys.argv = [sys.argv[0], "--"]
ns = runpy.run_path(CH + "/build_character.py", run_name="__main__")
sys.path.insert(0, HERE)
import animation as A, idle_variants as IV, reach_variant as RV
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
body = bpy.data.objects["Body"]

def tip_of(clip, t):
    A.apply(arm, clip(t)); bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg); me = ev.to_mesh()
    gi = body.vertex_groups["LeftIndex3"].index
    best = None
    for v in body.data.vertices:
        if sum(g.weight for g in v.groups if g.group == gi) > 0.5:
            g = A.glb(ev.matrix_world @ me.vertices[v.index].co)
            if best is None or g.y > best.y: best = g
    ev.to_mesh_clear()
    return best

if "reach" in opts:
    P, G = A.look_at_sakura(4.0).forward()
    tip = tip_of(A.look_at_sakura, 4.0)
    RV.TIP_LOCAL = G["LeftIndex3"].inverted() @ (tip - P["LeftIndex3"])
    clip = RV.make()
    A.CLIPS["LookAtSakura"] = clip
    for t in (2.6, 4.0, 6.0):
        got = tip_of(clip, t)
        w = np.array((RV.C[0] + got.x*math.cos(RV.TH) + got.z*math.sin(RV.TH), RV.C[1] + got.y, RV.C[2] - got.x*math.sin(RV.TH) + got.z*math.cos(RV.TH)))
        print("REACH t=%.1f tip" % t, w.round(4), "to flower center %.3f m" % np.linalg.norm(w - RV.FLOWER))
if "idle" in opts:
    A.CLIPS["Idle"] = IV.VARIANTS[opts["idle"]]
A.bake(arm)
ns["export"](out)
print("EXPORTED", out)
