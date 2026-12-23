"""Issue #169: how densely Sapling puts the hero's flowers, as build_grove.sapling_tree makes the hero (Hill
Cherry preset, at HERO_HEIGHT). Each flower is given to the branch of the skeleton point nearest to it; the
density is the flowers per metre of the branches that get any.

    blender --background --factory-startup --python-exit-code 1 --python docs/review/m06-13/hero_density.py -- <repository root>

Output (Blender 5.3.0, Sapling 1.3.0): 5,327 flowers, 435 of 549 branches with flowers, 328.2 m of them:
16.23 flowers per metre; flowers per branch median 13, at most 25 (the preset's leaves = 25).
"""
import sys, json, math
from pathlib import Path
ROOT = Path(sys.argv[sys.argv.index("--") + 1])
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "assets/blender/environment"))
import bpy
import numpy as np
import build_grove as grove
import addon_utils
addon_utils.enable(grove.SAPLING, default_set=False, persistent=False, handle_error=None)
import ast
package = Path(sys.modules[grove.SAPLING].__file__).parent
settings = ast.literal_eval((package / "presets" / "hill_cherry.py").read_text().split("\n\n", 1)[1].strip())
settings.update(resU=1, bevelRes=0, scale=grove.HERO_HEIGHT, scaleV=grove.HERO_HEIGHT * settings["scaleV"] / settings["scale"])
bpy.ops.curve.tree_add(do_update=True, **settings)
k = grove.HERO_HEIGHT / bpy.data.objects["tree"].dimensions[2]
curves = bpy.data.objects["tree_curves"].data
graph = bpy.context.evaluated_depsgraph_get()
o = bpy.data.objects["blossoms"].evaluated_get(graph); m = o.to_mesh()
v = np.zeros(len(m.vertices)*3); m.vertices.foreach_get("co", v); v = v.reshape(-1,3)*k
f = v.reshape(-1, grove.SAPLING_FLOWER_VERTS, 3); centers = f.mean(1)
pts = np.array([p.position[:] for p in curves.points])[:, :3] * k
owner = np.zeros(len(pts), int); lengths=[]; firsts=[]
for ci, c in enumerate(curves.curves):
    s = slice(c.first_point_index, c.first_point_index + c.points_length)
    owner[s] = ci
    q = pts[s]; lengths.append(float(np.linalg.norm(np.diff(q,axis=0),axis=1).sum()))
from mathutils.kdtree import KDTree
kd = KDTree(len(pts))
for i,p in enumerate(pts): kd.insert(p.tolist(), i)
kd.balance()
per = {}
dist = []
for c in centers:
    _, i, d = kd.find(c.tolist()); per[owner[i]] = per.get(owner[i],0)+1; dist.append(d)
L = sum(lengths[c] for c in per)
first = f[0]; radius = float(np.linalg.norm(first - first.mean(0), axis=1).max())
_, rot, size, _ = grove.flower_fits(v)
# Flower radius as built: hero_flower's radius = max flat dist of Sapling's first flower * size median
print("VETOR_RESULT", json.dumps({"flowers": len(centers), "curves": len(curves.curves), "curves_with_flowers": len(per),
  "flowers_per_curve_median": float(np.median(list(per.values()))), "flowers_per_curve_max": max(per.values()),
  "length_with_flowers_m": L, "flowers_per_m": len(centers)/L, "curve_len_median": float(np.median([lengths[c] for c in per])),
  "flower_to_skeleton_median_m": float(np.median(dist)), "first_radius_m": radius, "size_median": float(np.median(size))}))
