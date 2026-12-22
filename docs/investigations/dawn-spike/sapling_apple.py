"""Spike #156: what Sapling's stock Apple preset (the nearest to an ume among its presets) costs at
the size of the ume, with the wood at the lowest resolution, as build_grove.sapling_tree does for
the hero. Counts only: nothing is exported.

    blender --background --factory-startup --python-exit-code 1 \
        --python docs/investigations/dawn-spike/sapling_apple.py -- <height in m>
"""

import ast
import json
import sys
from pathlib import Path

import addon_utils
import bpy

SAPLING = "bl_ext.blender_org.sapling_tree_gen"
height = float(sys.argv[sys.argv.index("--") + 1]) if "--" in sys.argv else 3.5

bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable(SAPLING, default_set=False, persistent=False, handle_error=None)
package = Path(sys.modules[SAPLING].__file__).parent
version = next(line for line in (package / "blender_manifest.toml").read_text().splitlines() if line.startswith("version"))
settings = ast.literal_eval((package / "presets" / "apple.py").read_text().split("\n\n", 1)[1].strip())
settings.update(resU=1, bevelRes=0, scale=height, scaleV=height * settings["scaleV"] / settings["scale"], showLeaves=True)
assert bpy.ops.curve.tree_add(do_update=True, **settings) == {"FINISHED"}
graph = bpy.context.evaluated_depsgraph_get()
counts = {}
for o in bpy.data.objects:
    if o.type not in {"MESH", "CURVE"}:
        continue
    m = o.evaluated_get(graph).to_mesh()
    m.calc_loop_triangles()
    counts[o.name] = {"triangles": len(m.loop_triangles), "height": round(o.dimensions[2], 2)}
    o.evaluated_get(graph).to_mesh_clear()
print("VETOR_RESULT " + json.dumps({"sapling": version, "preset": "apple", "blossomShape": settings["blossomShape"], "objects": counts}))
