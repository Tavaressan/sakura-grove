# Issue #206: variantes do GLB do personagem usadas só para medir (nada vai para public/).
#   blender -b --factory-startup --python probe_glb.py -- <out.glb> [regions] [noao] [rough=0.6] [skin=0.08]
# regions: as cores de vértice viram código. R = região (REGIONS x 10), G = AO assado,
#   B = altura na pose de repouso (z / 1.9 m); na superfície da cabeça, B = densidade do cabelo.
# noao: a cor sem o AO assado.  rough=x, skin=x: outra rugosidade no tecido e na pele (olhos e lábios juntos).  Sem opções: o GLB de hoje.
import os, sys
import bpy, numpy as np

CH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../assets/blender/character")
args = sys.argv[sys.argv.index("--") + 1:]
out = args[0]
opts = dict((a.split("=") + ["1"])[:2] for a in args[1:])
REGIONS = dict(blazer=1, sleeve=2, trim=3, pocket=4, button=5, shirt=6, cuff=7, tie=8, trousers=9, shoes=10,
               face=11, neck=12, ear=13, eye=14, lips=15, hand=16, hair=17, straw=18, band=19)

path = os.path.join(CH, "build_character.py")
source = open(path).read()
assert source.rstrip().endswith("\nmain()")
ns = {"__name__": "probe", "__file__": path}
exec(compile(source.rstrip()[: -len("main()")], path, "exec"), ns)
lin, rig = ns["lin"], ns["rig"]
if "rough" in opts:
    ns["ROUGHNESS"]["cloth"] = float(opts["rough"])
if "skin" in opts:
    ns["ROUGHNESS"]["skin"] = float(opts["skin"])

where = [""]  # a função do gerador em andamento, para nomear a região
def track(name):
    f = ns[name]
    def g(*a, **k):
        where.append(name)
        try:
            return f(*a, **k)
        finally:
            where.pop()
    ns[name] = g
for name in ("build_eye", "build_ear", "build_hand", "build_sleeves", "patch"):
    track(name)

add0, occ0, AO = ns["add"], ns["occlusion"], []
heads = [0]
def region(obj, color, mat):
    at, base = where[-1], np.asarray(color, float).reshape(-1, 3)[0]
    is_ = lambda h: np.allclose(base, lin(ns[h]))
    if obj == "Blazer":
        return "button" if is_("BUTTON") else "sleeve" if at == "build_sleeves" else "pocket" if at == "patch" else "trim" if is_("BLAZER_TRIM") else "blazer"
    if obj == "Shirt":
        return "cuff" if at == "build_sleeves" else "shirt"
    if obj == "Hat":
        return "band" if mat == "cloth" else "straw"
    if obj == "Face":
        return "eye" if at == "build_eye" else "lips"
    if obj == "Head":
        return "ear" if at == "build_ear" else "face"
    return {"Tie": "tie", "Trousers": "trousers", "Shoes": "shoes", "Hands": "hand", "Hair": "hair"}[obj]

def add(obj, verts, faces, color, mat):
    V = np.asarray(verts, float).reshape(-1, 3)
    if "regions" in opts:
        r = region(obj, color, mat)
        col = np.zeros((len(V), 3))
        col[:, 0] = REGIONS[r] * 10 / 255
        col[:, 2] = np.clip(V[:, 2] / 1.9, 0, 1)
        if r == "face":
            assert not heads[0]; heads[0] = 1
            skin, hair = lin(ns["SKIN"])[1], lin(ns["HAIR"])[1]
            c = np.asarray(color, float)
            col[:, 2] = np.clip((0.75 * skin - c[:, 1]) / (0.75 * skin - hair), 0, 1)  # 0.75: a bochecha corada
            # As oito primeiras fileiras (68 colunas) são o pescoço e a parte de baixo do queixo.
            col[: 8 * 68, 0] = REGIONS["neck"] * 10 / 255
        color = col
    add0(obj, V, faces, color, mat)
ns["add"] = add

def occlusion(V, F, **k):
    AO.append(occ0(V, F, **k))
    return np.ones(len(V)) if "regions" in opts or "noao" in opts else AO[-1]
ns["occlusion"] = occlusion

for step in ("head", "hair", "hat", "blazer", "sleeves", "shirt_and_tie", "trousers"):
    ns["build_" + step]()
arm = ns["assemble"]()
if "regions" in opts:
    for name, ao in zip(("Body", "HatMesh"), AO):
        attr = bpy.data.objects[name].data.color_attributes["Color"].data
        col = np.zeros(len(attr) * 4)
        attr.foreach_get("color", col)
        col = col.reshape(-1, 4)
        col[:, 1] = ao
        attr.foreach_set("color", col.ravel())
        # O AO por região, direto nos vértices.
        code = np.round(col[:, 0] * 255 / 10).astype(int)
        hairy = np.isin(code, (REGIONS["face"], REGIONS["neck"])) & (col[:, 2] > 0.1)
        for r, c in REGIONS.items():
            a = ao[(code == c) & ~hairy]
            if len(a):
                print("AO %s n=%d min=%.2f p10=%.2f median=%.2f max=%.2f" % (r, len(a), a.min(), *np.percentile(a, (10, 50)), a.max()))
ns["animation"].bake(arm)
ns["export"](os.path.abspath(out))
print("EXPORTED", os.path.basename(out))
