"""#196: o meshcheck.py de docs/review/m05-9/method com a ume (Ume_Wood, Ume_Stalks; Ume_Blossoms como as flores
do herói, Ume_Blossoms_Stalked como as com pedúnculo). A ume vem em espaço local: o quadro do #wishes não vale para
ela (a ume não aparece nele).

Checagem de malha: quais flores a madeira corta, nos GLBs publicados (descomprimidos por decode.mjs).

blender --background --factory-startup --python meshcheck.py -- env-plain.glb tan-plain.glb ume-plain.glb out.json [INNER]

Para cada flor (instância), em espaço da cena:
- "petals": algum triângulo da flor (sem o cálice) cruza algum triângulo de madeira;
- "disc": a madeira passa pelo contorno da flor (um leque do coração à borda das pétalas), mesmo
  sem tocar uma pétala: entre duas pétalas ou pelo coração. É o que se vê como "atravessada".
Para as flores com pedúnculo (as do Tanabata e, desde o #143, as da árvore herói em
`Sakura_Hero_Blossoms_Stalked`), o próprio pedúnculo não conta: a peça de madeira pequena (até 16 vértices) com
um vértice perto do coração. Os pedúnculos e esporões da árvore herói são madeira aqui, fundidos em
`Sakura_Hero_Wood` e `Sakura_LowBranch_Wood` ou instanciados em `Sakura_Hero_Stalks`: uma flor atravessada pelo
pedúnculo de outra conta como cortada, e "by_stalk" diz quantas o foram por um pedúnculo.
Também diz se a flor aparece no quadro do #wishes em cada tela. Sai com 1 se alguma flor está cortada.
"""

import json
import math
import struct
import sys

import numpy as np
from mathutils import Quaternion
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index("--") + 1 :]
ENV, TAN, UME, OUT = args[:4]
INNER = float(args[4]) if len(args) > 4 else 0.0

COMPONENT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def read_glb(path):
    raw = open(path, "rb").read()
    n = struct.unpack_from("<I", raw, 12)[0]
    gltf = json.loads(raw[20 : 20 + n])
    start = 20 + n
    blob = raw[start + 8 : start + 8 + struct.unpack_from("<I", raw, start)[0]]

    def accessor(i):
        a = gltf["accessors"][i]
        v = gltf["bufferViews"][a["bufferView"]]
        dt = np.dtype(COMPONENT[a["componentType"]])
        w = WIDTH[a["type"]]
        off = v.get("byteOffset", 0) + a.get("byteOffset", 0)
        stride = v.get("byteStride", dt.itemsize * w)
        out = np.ndarray((a["count"], w), dt, blob, off, (stride, dt.itemsize)).astype(float)
        if a.get("normalized"):
            out = out / np.iinfo(dt).max
        return out

    def local(node):
        if "matrix" in node:
            return np.array(node["matrix"]).reshape(4, 4).T
        t = np.array(node.get("translation", [0, 0, 0]))
        x, y, z, w = node.get("rotation", [0, 0, 0, 1])
        r = np.array(Quaternion((w, x, y, z)).to_matrix())
        s = np.array(node.get("scale", [1, 1, 1]))
        m = np.eye(4)
        m[:3, :3] = r * s
        m[:3, 3] = t
        return m

    parent = {}
    for i, nd in enumerate(gltf["nodes"]):
        for c in nd.get("children", []):
            parent[c] = i

    def world(i):
        m = local(gltf["nodes"][i])
        while i in parent:
            i = parent[i]
            m = local(gltf["nodes"][i]) @ m
        return m

    out = {}
    for i, nd in enumerate(gltf["nodes"]):
        if "mesh" not in nd:
            continue
        verts, tris, cols = [], [], []
        base = 0
        for prim in gltf["meshes"][nd["mesh"]]["primitives"]:
            v = accessor(prim["attributes"]["POSITION"])
            c = accessor(prim["attributes"]["COLOR_0"])[:, :3] if "COLOR_0" in prim["attributes"] else np.ones_like(v)
            idx = accessor(prim["indices"]).astype(int).reshape(-1, 3) if "indices" in prim else np.arange(len(v)).reshape(-1, 3)
            verts.append(v)
            cols.append(c)
            tris.append(idx + base)
            base += len(v)
        inst = None
        ext = nd.get("extensions", {}).get("EXT_mesh_gpu_instancing")
        if ext:
            a = ext["attributes"]
            inst = {k: accessor(a[k]) for k in ("TRANSLATION", "ROTATION", "SCALE") if k in a}
        out[nd["name"]] = {"v": np.vstack(verts), "t": np.vstack(tris), "c": np.vstack(cols), "world": world(i), "inst": inst}
    return out


def transforms(node):
    """Matrizes 4x4 de cada instância (ou só a do nó), em espaço da cena."""
    if node["inst"] is None:
        return [node["world"]]
    inst = node["inst"]
    n = len(next(iter(inst.values())))
    mats = []
    for k in range(n):
        m = np.eye(4)
        x, y, z, w = inst["ROTATION"][k] if "ROTATION" in inst else (0, 0, 0, 1)
        r = np.array(Quaternion((w, x, y, z)).to_matrix())
        s = inst["SCALE"][k] if "SCALE" in inst else np.ones(3)
        m[:3, :3] = r * s
        m[:3, 3] = inst["TRANSLATION"][k] if "TRANSLATION" in inst else 0
        mats.append(node["world"] @ m)
    return mats


def apply(m, v):
    return v @ m[:3, :3].T + m[:3, 3]


def components(tris, nverts):
    parent = np.arange(nverts)

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    for a, b, c in tris:
        for x, y in ((a, b), (a, c)):
            rx, ry = find(x), find(y)
            if rx != ry:
                parent[rx] = ry
    return np.array([find(i) for i in range(nverts)])


env, tan, ume = read_glb(ENV), read_glb(TAN), read_glb(UME)
nodes = {**env, **tan, **ume}

WOOD = ["Sakura_Hero_Wood", "Sakura_LowBranch_Wood", "Sakura_Hero_Stalks", "Tanabata_Wood", "Sakura_Grove_Wood", "Trees_Overhang_Wood", "Trees_Open_Wood", "Ume_Wood", "Ume_Stalks"]
FLOWERS = ["Sakura_Hero_Blossoms", "Sakura_LowBranch_Blossoms", "Sakura_Hero_Blossoms_Stalked", "Tanabata_Blossoms", "Tanabata_Buds", "Ume_Blossoms", "Ume_Blossoms_Stalked"]
WOOD = [n for n in WOOD if n in nodes]
FLOWERS = [n for n in FLOWERS if n in nodes]
STALKED = ("Tanabata_", "Sakura_Hero_Blossoms_Stalked", "Ume_Blossoms_Stalked")
STALK_VERTS = 16  # um pedúnculo ou esporão: um tubo curto, sem ramos

# Madeira: um BVH por nó (as instâncias da árvore pequena juntas), e as peças (componentes) de cada uma
# que pode ter pedúnculos.
wood = {}
for name in WOOD:
    nd = nodes[name]
    vs, ts, base = [], [], 0
    for m in transforms(nd):
        vs.append(apply(m, nd["v"]))
        ts.append(nd["t"] + base)
        base += len(nd["v"])
    v, t = np.vstack(vs), np.vstack(ts)
    wood[name] = {"v": v, "t": t, "bvh": BVHTree.FromPolygons(v.tolist(), t.tolist(), all_triangles=True)}
    if name in ("Sakura_Hero_Wood", "Sakura_LowBranch_Wood", "Sakura_Hero_Stalks", "Tanabata_Wood", "Ume_Wood", "Ume_Stalks"):
        comp = components(t, len(v))
        size = np.bincount(comp, minlength=len(v))
        wood[name].update(comp=comp, tri_comp=comp[t[:, 0]], small=size[comp] <= STALK_VERTS)


def shape_parts(name):
    """Triângulos das pétalas (sem cálice) e o leque do contorno, no espaço do protótipo."""
    nd = nodes[name]
    v, t, c = nd["v"], nd["t"], nd["c"]
    if name.startswith(("Tanabata_Blossoms", "Sakura_Hero_Blossoms_Stalked", "Ume_Blossoms_Stalked")):
        # O cálice é o leque de cor CALYX atrás do coração (y < 0); fica de fora.
        petals = [f for f in t if v[f, 1].min() > -0.2]
        up = np.array([0, 1.0, 0])
        heart = np.zeros(3)
    elif name.startswith("Tanabata_Buds"):
        petals = list(t)
        up = np.array([0, 1.0, 0])
        heart = np.zeros(3)
    else:
        petals = list(t)
        # A flor do herói (hero_flower): o plano das pétalas, virado para onde abre, e o coração, o
        # centro dos 15 vértices da primeira fileira, que ficam 0,05/3 do raio atrás dele.
        center = v.mean(0)
        u, s, vt = np.linalg.svd(v - center)
        up = vt[2]
        if ((v - center) @ up).sum() < 0:
            up = -up
        across = np.linalg.norm((v - center) - np.outer((v - center) @ up, up), axis=1)
        first_row = v[np.argsort(across)[:15]]
        rel = v - first_row.mean(0)
        tip = np.linalg.norm(rel - np.outer(rel @ up, up), axis=1).max()  # the notch, at 1.0112 of the radius
        heart = first_row.mean(0) + up * (0.05 / 3) * (tip / math.hypot(1.0, 0.15))
    # Leque: do coração até a borda, 24 raios, na altura média da borda.
    rel = v - heart
    h = rel @ up
    flat = rel - np.outer(h, up)
    radius = np.linalg.norm(flat, axis=1).max()
    rim_h = np.median(h[np.linalg.norm(flat, axis=1) > 0.8 * radius])
    a = np.cross(up, [1, 0, 0] if abs(up[0]) < 0.9 else [0, 1, 0])
    a /= np.linalg.norm(a)
    b = np.cross(up, a)
    ring = [heart + (a * math.cos(k * math.tau / 24) + b * math.sin(k * math.tau / 24)) * radius + up * rim_h for k in range(24)]
    # INNER: o anel interno do leque, em fração do raio (0 = até o coração).
    inner = [heart + (p - heart - up * rim_h) * INNER + up * rim_h * INNER for p in ring]
    fan_v = np.vstack([heart, ring, inner])
    if INNER == 0:
        fan_t = [(0, 1 + k, 1 + (k + 1) % 24) for k in range(24)]
    else:
        fan_t = [t for k in range(24) for t in ((25 + k, 1 + k, 1 + (k + 1) % 24), (25 + k, 1 + (k + 1) % 24, 25 + (k + 1) % 24))]
    # Tampa da concha: um disco do raio todo na altura da borda. Madeira que chega ao coração por trás
    # não o toca; a que sai pelo coração para a frente, ou passa na frente das pétalas, toca.
    cap_v = np.vstack([heart + up * rim_h, ring])
    cap_t = [(0, 1 + k, 1 + (k + 1) % 24) for k in range(24)]
    return v, np.array(petals), fan_v, np.array(fan_t), radius, cap_v, np.array(cap_t)


# Quadro do #wishes (waypoints.ts), três telas.
WISHES = {"pos": np.array([4.715, 2.25, -3.13]), "target": np.array([4.941, 2.21, -4.41]), "fov": 30, "minHfov": 29.5}
SCREENS = {"1440x900": 1440 / 900, "390x844": 390 / 844, "360x640": 360 / 640}


def in_frame(points, cam, aspect):
    fov = cam["fov"]
    if cam.get("minHfov"):
        fov = max(fov, 2 * math.degrees(math.atan(math.tan(math.radians(cam["minHfov"]) / 2) / aspect)))
    f = cam["target"] - cam["pos"]
    f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    rel = points - cam["pos"]
    z = rel @ f
    ty = math.tan(math.radians(fov) / 2)
    tx = ty * aspect
    ok = (z > 0.1) & (np.abs(rel @ r) < z * tx) & (np.abs(rel @ u) < z * ty)
    return bool(ok.any())


report = {"flowers": {}, "list": []}
for name in FLOWERS:
    nd = nodes[name]
    v, petals, fan_v, fan_t, radius, cap_v, cap_t = shape_parts(name)
    mats = transforms(nd)
    counts = {"total": len(mats), "petals": 0, "disc": 0, "either": 0, "front": 0, "by_stalk": 0, "by_wood": {}}
    frames = {s: {"in": 0, "cut": 0} for s in SCREENS}
    for i, m in enumerate(mats):
        pv = apply(m, v)
        fv = apply(m, fan_v)
        center = apply(m, fan_v[:1])[0]
        hits_p, hits_d, hits_f, by_stalk = [], [], [], False
        own_r = max(0.0015, 0.1 * radius * np.cbrt(abs(np.linalg.det(m[:3, :3]))))
        bp = BVHTree.FromPolygons(pv.tolist(), petals.tolist(), all_triangles=True)
        bd = BVHTree.FromPolygons(fv.tolist(), fan_t.tolist(), all_triangles=True)
        bc = BVHTree.FromPolygons(apply(m, cap_v).tolist(), cap_t.tolist(), all_triangles=True)
        for wname, w in wood.items():
            for bvh, hits in ((bp, hits_p), (bd, hits_d), (bc, hits_f)):
                pairs = bvh.overlap(w["bvh"])
                if not pairs:
                    continue
                if "comp" in w and name.startswith(STALKED):
                    # Sem o próprio pedúnculo: a peça pequena com um vértice a menos de 1,5 mm do coração (ou de
                    # um décimo do raio da flor, nas da árvore herói, que são maiores).
                    near = (np.linalg.norm(w["v"] - center, axis=1) < own_r) & w["small"]
                    own = set(w["comp"][near].tolist())
                    pairs = [p for p in pairs if w["tri_comp"][p[1]] not in own]
                if pairs:
                    hits.append(wname)
                    if "comp" in w and any(w["small"][w["t"][p[1], 0]] for p in pairs):
                        by_stalk = True
        front = bool(hits_f)
        counts["front"] += front
        cut = bool(hits_p or hits_d or front)
        counts["petals"] += bool(hits_p)
        counts["disc"] += bool(hits_d)
        counts["either"] += cut
        counts["by_stalk"] += by_stalk
        for wname in set(hits_p + hits_d + hits_f):
            counts["by_wood"][wname] = counts["by_wood"].get(wname, 0) + 1
        seen = {s: in_frame(pv, WISHES, a) for s, a in SCREENS.items()}
        for s in SCREENS:
            frames[s]["in"] += seen[s]
            frames[s]["cut"] += seen[s] and cut
        if cut:
            report["list"].append({
                "node": name, "index": i, "at": [round(float(x), 4) for x in center], "radius": round(float(radius * np.cbrt(abs(np.linalg.det(m[:3, :3])))), 4),
                "petals": hits_p, "disc": hits_d, "front": hits_f, "wishes": [s for s in SCREENS if seen[s]],
            })
    counts["wishes"] = frames
    report["flowers"][name] = counts
    print(name, json.dumps(counts))

json.dump(report, open(OUT, "w"), indent=1)
print("MESHCHECK_DONE", OUT)
if any(c["either"] for c in report["flowers"].values()):
    sys.exit(1)
