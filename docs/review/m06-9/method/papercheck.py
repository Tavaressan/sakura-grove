"""Quais flores com pedúnculo e quais pedúnculos (#143) cruzam a silhueta de um papel no quadro do #wishes (#155).

blender --background --factory-startup --python papercheck.py -- env.glb tan.glb out.json

Lê os GLBs exportados (assets/source-models) ou os publicados descomprimidos (decode.mjs do #132). Projeta
para a câmera do #wishes (journey.py, que copia waypoints.ts), em pixels do aparelho, as folhas dos papéis
pendurados (`Tanzaku_1` a `Tanzaku_5`, parados; o cordão à parte) e os triângulos de
`Sakura_Hero_Blossoms_Stalked` e `Sakura_Hero_Stalks`. Um pixel conta quando a flor ou o pedúnculo cobre a
folha e está à frente dela ("front_px"); à parte, os que ficam atrás dela ("behind_px") e os que cobrem o
cordão ("cord_px"). Também conta as flores leves e as do Tanabata, que não são do #143, à frente das folhas.
Sai com 1 se alguma flor com pedúnculo ou pedúnculo cruza a folha ou o cordão de um papel pela frente.
"""

import json
import math
import struct
import sys
from pathlib import Path

import numpy as np
from mathutils import Quaternion

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[4] / "assets" / "blender" / "environment"))
import journey  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1 :]
ENV, TAN, OUT = args[:3]

COMPONENT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
# Largura, altura (px CSS) e densidade de pixels.
SCREENS = {"1440x900": (1440, 900, 1), "390x844": (390, 844, 2), "360x640": (360, 640, 2)}
PAPERS = 5  # PROJECT_COUNT: a cena pendura os cinco primeiros
CORDS = [0.06, 0.105, 0.048, 0.088, 0.055, 0.09]  # build_tanabata.PAPERS: o cordão acima da folha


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
        return out / np.iinfo(dt).max if a.get("normalized") else out

    def local(node):
        t = np.array(node.get("translation", [0, 0, 0]))
        x, y, z, w = node.get("rotation", [0, 0, 0, 1])
        m = np.eye(4)
        m[:3, :3] = np.array(Quaternion((w, x, y, z)).to_matrix()) * np.array(node.get("scale", [1, 1, 1]))
        m[:3, 3] = t
        return m

    parent = {c: i for i, nd in enumerate(gltf["nodes"]) for c in nd.get("children", [])}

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
        verts, tris, base = [], [], 0
        for prim in gltf["meshes"][nd["mesh"]]["primitives"]:
            v = accessor(prim["attributes"]["POSITION"])
            idx = accessor(prim["indices"]).astype(int).reshape(-1, 3) if "indices" in prim else np.arange(len(v)).reshape(-1, 3)
            verts.append(v)
            tris.append(idx + base)
            base += len(v)
        mats = [world(i)]
        ext = nd.get("extensions", {}).get("EXT_mesh_gpu_instancing")
        if ext:
            a = {k: accessor(j) for k, j in ext["attributes"].items()}
            mats = []
            for k in range(len(a["TRANSLATION"])):
                x, y, z, w = a["ROTATION"][k]
                m = np.eye(4)
                m[:3, :3] = np.array(Quaternion((w, x, y, z)).to_matrix()) * a["SCALE"][k]
                m[:3, 3] = a["TRANSLATION"][k]
                mats.append(world(i) @ m)
        out[nd["name"]] = {"v": np.vstack(verts), "t": np.vstack(tris), "mats": mats}
    return out


def camera(width, height):
    w = next(w for w in journey.waypoints_for(width / height) if w["id"] == "wishes")
    pos, target = np.array(w["position"], float), np.array(w["target"], float)
    f = (target - pos) / np.linalg.norm(target - pos)
    r = np.cross(f, [0, 1, 0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    ty = math.tan(math.radians(journey.vertical_fov(w["fov"], w.get("minHfov", 0), width / height)) / 2)
    return pos, f, r, u, ty


def project(points, cam, width, height):
    """Pixels (x à direita, y para baixo) e profundidade."""
    pos, f, r, u, ty = cam
    rel = points - pos
    z = rel @ f
    zs = np.maximum(z, 1e-6)
    x = (rel @ r) / zs / (ty * width / height)
    y = (rel @ u) / zs / ty
    return np.stack([(x + 1) / 2 * width, (1 - y) / 2 * height], 1), z


def raster(tris2d, depth, width, height, buffer=None, mode="min"):
    """Cobertura (e profundidade mínima) dos triângulos na grade de pixels: o centro do pixel dentro."""
    out = np.full((height, width), np.inf) if buffer is None else buffer
    for (a, b, c), (da, db, dc) in zip(tris2d, depth):
        if min(da, db, dc) <= 0.1:
            continue
        x0, x1 = int(max(0, math.floor(min(a[0], b[0], c[0])))), int(min(width - 1, math.ceil(max(a[0], b[0], c[0]))))
        y0, y1 = int(max(0, math.floor(min(a[1], b[1], c[1])))), int(min(height - 1, math.ceil(max(a[1], b[1], c[1]))))
        if x1 < x0 or y1 < y0:
            continue
        px, py = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(area) < 1e-12:
            continue
        w1 = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / area
        w2 = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / area
        w0 = 1 - w1 - w2
        inside = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        d = w0 * da + w1 * db + w2 * dc
        view = out[y0 : y1 + 1, x0 : x1 + 1]
        view[inside] = np.minimum(view[inside], d[inside])
    return out


env, tan = read_glb(ENV), read_glb(TAN)
report = {"screens": {}}
failed = False
for screen, (cw, ch, dpr) in SCREENS.items():
    width, height = cw * dpr, ch * dpr
    cam = camera(cw, ch)
    # As folhas, sem o cordão: no espaço do nó, abaixo do fim do cordão.
    sheets, cords = np.full((height, width), np.inf), np.full((height, width), np.inf)
    boxes = []
    for i in range(PAPERS):
        nd = tan[f"Tanzaku_{i + 1}"]
        low = nd["v"][nd["t"]][:, :, 1].max(1) <= -CORDS[i] + 1e-4
        v = nd["v"] @ nd["mats"][0][:3, :3].T + nd["mats"][0][:3, 3]
        p, z = project(v, cam, width, height)
        raster(p[nd["t"][low]], z[nd["t"][low]], width, height, sheets)
        raster(p[nd["t"][~low]], z[nd["t"][~low]], width, height, cords)
        boxes.append([round(float(a), 1) for a in (*p[np.unique(nd["t"][low])].min(0), *p[np.unique(nd["t"][low])].max(0))])
    paper_px = int(np.isfinite(sheets).sum())
    groups = {}
    for name, src in (
        ("Sakura_Hero_Blossoms_Stalked", env), ("Sakura_Hero_Stalks", env),
        ("Sakura_Hero_Blossoms", env), ("Sakura_LowBranch_Blossoms", env), ("Tanabata_Blossoms", tan), ("Tanabata_Buds", tan),
    ):
        if name not in src:
            continue
        nd = src[name]
        crossing, seen = [], 0
        for k, m in enumerate(nd["mats"]):
            v = nd["v"] @ m[:3, :3].T + m[:3, 3]
            p, z = project(v, cam, width, height)
            if (z.max() <= 0.1) or p[:, 0].max() < 0 or p[:, 0].min() > width or p[:, 1].max() < 0 or p[:, 1].min() > height:
                continue
            seen += 1
            own = raster(p[nd["t"]], z[nd["t"]], width, height)
            hit = np.isfinite(own) & np.isfinite(sheets) & (own < sheets)
            behind = np.isfinite(own) & np.isfinite(sheets) & (own >= sheets)
            on_cord = np.isfinite(own) & np.isfinite(cords) & (own < cords)
            if hit.any() or ((behind.any() or on_cord.any()) and name.startswith("Sakura_Hero")):
                ys, xs = np.nonzero(hit | behind | on_cord)
                crossing.append({
                    "index": k, "at": [round(float(a), 4) for a in m[:3, 3]], "front_px": int(hit.sum()), "behind_px": int(behind.sum()),
                    "cord_px": int(on_cord.sum()),
                    "screen_box": [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
                })
        front = sum(c["front_px"] for c in crossing)
        groups[name] = {
            "in_view": seen, "crossing_in_front": sum(c["front_px"] > 0 for c in crossing), "front_px": front,
            "behind_px": sum(c["behind_px"] for c in crossing), "cord_px": sum(c.get("cord_px", 0) for c in crossing), "list": crossing,
        }
        if name in ("Sakura_Hero_Blossoms_Stalked", "Sakura_Hero_Stalks") and (front or groups[name]["cord_px"]):
            failed = True
        print(screen, name, json.dumps({k: v for k, v in groups[name].items() if k != "list"}))
    report["screens"][screen] = {"device_px": [width, height], "paper_px": paper_px, "papers": boxes, "groups": groups}

json.dump(report, open(OUT, "w"), indent=1)
print("PAPERCHECK_DONE", OUT, "FAIL" if failed else "PASS")
sys.exit(1 if failed else 0)
