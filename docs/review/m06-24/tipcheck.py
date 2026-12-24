# #198: onde fica a ponta do indicador esquerdo, no mundo, ao longo de LookAtSakura, e a distância ao miolo da flor.
#   blender -b --factory-startup --python tipcheck.py   (CH=<pasta do gerador> para medir outra versão)
import os, sys, runpy, math, bpy, numpy as np
CH = os.environ.get("CH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../assets/blender/character"))
sys.argv = [sys.argv[0], "--"]
runpy.run_path(CH + "/build_character.py", run_name="__main__")
import animation as A
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE"); body = bpy.data.objects["Body"]
C, TH = np.array((1.45, 0.02, -0.45)), 2.4
F = np.array((1.630, 1.639, -0.698))
gi = body.vertex_groups["LeftIndex3"].index
for t in (1.0, 2.0, 2.6, 4.0, 6.0, 7.6):
    A.apply(arm, A.look_at_sakura(t)); bpy.context.view_layer.update()
    ev = body.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = ev.to_mesh()
    best = None
    for v in body.data.vertices:
        if sum(g.weight for g in v.groups if g.group == gi) > 0.5:
            g = A.glb(ev.matrix_world @ me.vertices[v.index].co)
            if best is None or g.y > best.y: best = g
    ev.to_mesh_clear()
    w = np.array((C[0] + best.x*math.cos(TH) + best.z*math.sin(TH), C[1] + best.y, C[2] - best.x*math.sin(TH) + best.z*math.cos(TH)))
    print("TIP t=%.1f" % t, w.round(4), "to flower centre %.1f mm" % (1000*np.linalg.norm(w - F)))
