"""Copia os geradores do worktree e acrescenta as variantes de custo (#132): flores do Tanabata
(pedúnculo, cálice e a flor mais rica) na árvore herói. VARIANT=a-merged|a-inst|b-merged|c-merged, OUT=<glb>."""
import sys
from pathlib import Path
R = Path(sys.argv[1])
here = Path(__file__).parent
(here / "build_tanabata.py").write_text((R / "assets/blender/environment/build_tanabata.py").read_text())
s = (R / "assets/blender/environment/build_grove.py").read_text()
s = s.replace('OUTPUT = ROOT / "assets" / "source-models" / "environment" / "grove-environment.glb"',
              'import os\nOUTPUT = Path(os.environ["OUT"]) if os.environ.get("OUT") else ROOT / "assets" / "source-models" / "environment" / "grove-environment.glb"')
anchor = '    OUTPUT.parent.mkdir(parents=True, exist_ok=True)\n    bpy.ops.export_scene.gltf('
assert anchor in s
variant = r'''
    VARIANT = os.environ.get("VARIANT")
    if VARIANT:
        tanabata_style(VARIANT, instances, stats, own_flower, heart, facing, solid, wood, mats, place)
'''
s = s.replace(anchor, variant + anchor)
s += r'''

def in_frame(points, pos, target, fov, aspect, min_hfov=0.0):
    if min_hfov:
        fov = max(fov, 2 * math.degrees(math.atan(math.tan(math.radians(min_hfov) / 2) / aspect)))
    f = unit(np.asarray(target) - pos)
    r = unit(np.cross(f, [0, 1, 0]))
    u = np.cross(r, f)
    rel = points - pos
    z = rel @ f
    ty = math.tan(math.radians(fov) / 2)
    ok = (z > 0.1) & (np.abs(rel @ r) < z * ty * aspect) & (np.abs(rel @ u) < z * ty)
    return bool(ok.any())


def beside(a, r, u):
    s, c = math.sin(2.4), math.cos(2.4)
    return np.array([1.45 + a * s - r * c, 0.02 + u, -0.45 + a * c + r * s])


NEAR_VIEWS = [  # (pos, target, fov, minHfov, aspects): #wishes on three screens, the opening on two
    (np.array([4.715, 2.25, -3.13]), np.array([4.941, 2.21, -4.41]), 30, 29.5, (1440 / 900, 390 / 844, 360 / 640)),
    (beside(-4.4, 1.7, 1.7), beside(0.1, -0.35, 1.7), 44, 0, (1440 / 900,)),
    (beside(-5.3, 2, 1.7), beside(0.6, 0, 0.8), 57, 35, (390 / 844, 360 / 640)),
]


def tanabata_style(variant, instances, stats, own_flower, heart, facing, solid, wood, mats, place):
    import build_tanabata as bt

    shape = np.array(own_flower.v)
    radius = np.linalg.norm((shape - heart) - np.outer((shape - heart) @ facing, facing), axis=1).max()
    tflower = bt.flower()
    tdata = to_blender(tflower, "Blossom_Tanabata", bt.thin("Tanabata_Blossom", "#f7c9d4", 0.2))
    stalks, stalk_mesh = Scatter(), Mesh()
    report = {}
    for name in ("Sakura_Hero_Blossoms", "Sakura_LowBranch_Blossoms"):
        arr = instances[name]
        n = len(arr["TRANSLATION"])
        sel = np.zeros(n, dtype=bool)
        new = {k: [] for k in arr}
        for i in range(n):
            x, y, z, w = arr["ROTATION"][i].tolist()
            turn = np.array(Quaternion((w, x, y, z)).to_matrix())
            k = float(arr["SCALE"][i][0])
            if variant[0] in "bc" and name == "Sakura_Hero_Blossoms":
                pts = (shape * k) @ turn.T + arr["TRANSLATION"][i]
                views = NEAR_VIEWS if variant[0] == "b" else NEAR_VIEWS[:1]
                if not any(in_frame(pts, p, t, f, a, m) for p, t, f, m, aspects in views for a in aspects):
                    continue
            sel[i] = True
            h = arr["TRANSLATION"][i] + turn @ (heart * k)
            f = turn @ facing
            size = radius * k
            w_at = np.array(solid.find_nearest((h - f * 0.28 * size).tolist())[0])
            away = h - w_at
            f2 = unit(unit(away) + f * 0.6) if np.linalg.norm(away) > 1e-6 else f
            new["TRANSLATION"].append(h)
            new["SCALE"].append(np.full(3, size))
            new["ROTATION"].append(bt.facing(f2))
            new["_COLOR_0"].append(arr["_COLOR_0"][i])
        new = {kk: np.array(v, dtype="<f4").reshape(-1, arr[kk].shape[1]) for kk, v in new.items()}
        # Uma a uma, para que a que não se solta fique onde está (cortada) e a conta de flores não mude.
        parts, counts = [], {"cut_before": 0, "turned": 0, "pushed": 0, "left_cut": 0}
        for j in range(len(new["TRANSLATION"])):
            one = {kk: v[j : j + 1] for kk, v in new.items()}
            got, c = clear_of_wood(one, tflower, np.zeros(3), np.array([0, 1.0, 0]), solid)
            for kk in ("cut_before", "turned", "pushed"):
                counts[kk] += c[kk]
            if c["dropped"]:
                counts["left_cut"] += 1
                got = one
            parts.append(got)
        cleared = {kk: np.concatenate([p[kk] for p in parts]) if parts else new[kk] for kk in new}
        report[name] = {"tanabata_style": int(sel.sum()), **counts}
        for at, sc, q in zip(cleared["TRANSLATION"], cleared["SCALE"], cleared["ROTATION"]):
            x, y, z, w = q.tolist()
            turn = np.array(Quaternion((w, x, y, z)).to_matrix())
            size = float(sc[0])
            calyx = at + turn @ np.array([0, -0.28, 0]) * size
            w_at = np.array(solid.find_nearest(calyx.tolist())[0])
            r = 0.0009 * size / 0.019
            if variant.endswith("merged"):
                mid = (w_at + calyx) / 2 - np.array([0, 0.12 * np.linalg.norm(calyx - w_at), 0]) * 0.5
                tube(stalk_mesh, [w_at, mid, calyx], [r, r * 0.8, r * 0.9], bt.STALK, 3)
            else:
                d = calyx - w_at
                length = max(np.linalg.norm(d), 1e-4)
                stalks.put(w_at, (r, length, r), quat=quat_of(rotation_between(np.array([0, 1.0, 0]), unit(d))), tint=1.0)
        rest = {kk: v[~sel] for kk, v in arr.items()}
        if variant[0] == "a":
            bpy.data.objects[name].data = tdata
            instances[name] = cleared
            stats[name] = (sum(len(p.vertices) - 2 for p in tdata.polygons), len(cleared["TRANSLATION"]))
        else:
            if name == "Sakura_LowBranch_Blossoms":
                bpy.data.objects[name].data = tdata
                instances[name] = cleared
                stats[name] = (sum(len(p.vertices) - 2 for p in tdata.polygons), len(cleared["TRANSLATION"]))
            else:
                instances[name] = rest
                stats[name] = (stats[name][0], len(rest["TRANSLATION"]))
                near = Scatter()
                near.items = [(a, s, q, c) for a, s, q, c in zip(cleared["TRANSLATION"], cleared["SCALE"], cleared["ROTATION"], cleared["_COLOR_0"])]
                place("Sakura", "Sakura_Hero_Blossoms_Near", tdata, scatter=near)
                instances["Sakura_Hero_Blossoms_Near"] = cleared
    if variant.endswith("merged"):
        o = bpy.data.objects["Sakura_Hero_Wood"]
        merged = Mesh()
        merged.add(wood.v, wood.f, wood.c, wood.n)
        merged.add(stalk_mesh.v, stalk_mesh.f, stalk_mesh.c, stalk_mesh.n)
        o.data = to_blender(merged, "Sakura_Hero_Wood", mats["bark"])
        stats["Sakura_Hero_Wood"] = (sum(len(p.vertices) - 2 for p in o.data.polygons), 1)
    else:
        unit_stalk = Mesh()
        tube(unit_stalk, [(0, 0, 0), (0, 1, 0)], [1, 1], bt.STALK, 3)
        place("Sakura", "Sakura_Hero_Stalks", to_blender(unit_stalk, "Stalk", mats["bark"]), scatter=stalks)
        instances["Sakura_Hero_Stalks"] = {k: v for k, v in stalks.arrays().items()}
    print("VARIANT_REPORT " + json.dumps({"variant": variant, **report}))
'''
guard = '\n\nif __name__ == "__main__":\n    main()\n'
assert guard in s
s = s.replace(guard, "\n") + guard
(here / "build_grove.py").write_text(s)
print("ok")
