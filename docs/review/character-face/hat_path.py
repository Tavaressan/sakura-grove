"""Chapéu contra cabeça, tronco, perna e manga, e mão esquerda contra o chapéu, no LyingDown (mm; < 0 = atrás da face
mais próxima; CRUZA = pares de faces que se cortam).
  blender -b <arquivo.blend do gerador> -P hat_path.py -- <assets/blender/character> <t0> <t1> <passo>"""
import sys,bpy
from mathutils.bvhtree import BVHTree
sys.dont_write_bytecode=True
ch,t0,t1,st=sys.argv[sys.argv.index("--")+1:]; sys.path.insert(0,ch); import animation as A
arm=next(o for o in bpy.data.objects if o.type=="ARMATURE"); body=bpy.data.objects["Body"]; hat=bpy.data.objects["HatMesh"]
g={i.index:i.name for i in body.vertex_groups}; me=body.data
dom=[g[max(v.groups,key=lambda x:x.weight).group] if v.groups else "" for v in me.vertices]
D=("Thumb","Index","Middle","Ring","Little")
def reg(d):
    if d.startswith("Left") and ("Hand" in d or any(k in d for k in D)): return "mao"
    if d in("Head","Neck") or "Lid" in d: return "cabeca"
    if d in("Hips","Spine","Chest") or "Shoulder" in d: return "tronco"
    if "Leg" in d: return "perna"
    if d in("LeftLowerArm","LeftUpperArm"): return "manga"
P={}
for p in me.polygons:
    r={reg(dom[i]) for i in p.vertices}
    if len(r)==1: P.setdefault(r.pop(),[]).append(tuple(p.vertices))
LH=[i for i,d in enumerate(dom) if reg(d)=="mao"]
def near(b,pts,lim):
    best=None
    for c in pts:
        l,nr,_,d=b.find_nearest(c,lim)
        if l is None: continue
        s=d if (c-l).dot(nr)>=0 else -d
        if best is None or s<best: best=s
    return best
t=float(t0)
while t<=float(t1)+1e-6:
    A.apply(arm,A.CLIPS["LyingDown"](t)); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    e=body.evaluated_get(dg); m=e.to_mesh(); co=[body.matrix_world@v.co for v in m.vertices]; e.to_mesh_clear()
    h=hat.evaluated_get(dg); hm=h.to_mesh(); hc=[h.matrix_world@v.co for v in hm.vertices]; hp=[tuple(p.vertices) for p in hm.polygons]; h.to_mesh_clear()
    out=[]
    for n,p in P.items():
        if n=="mao": continue
        s=near(BVHTree.FromPolygons(co,p),hc,.06)
        if s is not None: out.append(f"{n}:{s*1000:.0f}")
        x=len(BVHTree.FromPolygons(co,p).overlap(BVHTree.FromPolygons(hc,hp)))
        if x: out.append(f"{n}_CRUZA:{x}")
    b=BVHTree.FromPolygons(hc,hp); best={}
    for i in LH:
        l,nr,_,d=b.find_nearest(co[i],.03)
        if l is None: continue
        s=d if (co[i]-l).dot(nr)>=0 else -d; k=next((x for x in D if x in dom[i]),"Palma")
        if s<best.get(k,9): best[k]=s
    print(f"H {t:5.2f} | "+" ".join(out)+" || mão "+" ".join(f"{k}:{v*1000:.0f}" for k,v in best.items()),flush=True); t+=float(st)
