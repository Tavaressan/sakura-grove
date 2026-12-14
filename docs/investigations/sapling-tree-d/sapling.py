"""Shared: load Sapling from the temporary profile and make a Hill Cherry tree."""
import ast, bpy, addon_utils
from pathlib import Path
MOD = "bl_ext.user_default.sapling_tree_gen"
def load():
    addon_utils.enable(MOD, default_set=False, persistent=False, handle_error=None)
    assert hasattr(bpy.ops.curve, "tree_add"), "Sapling did not register"
def preset():
    import sys
    pkg = Path(sys.modules[MOD].__file__).parent
    return ast.literal_eval((pkg / "presets" / "hill_cherry.py").read_text().split("\n\n", 1)[1].strip())
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for c in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.armatures, getattr(bpy.data, "hair_curves", [])):
        for d in list(c): c.remove(d)
def make(**overrides):
    """Hill Cherry; with overrides, all settings are passed explicitly (no preset reload)."""
    if not overrides:
        r = bpy.ops.curve.tree_add(preset="hill_cherry", preset_pending=True, do_update=True)
    else:
        s = preset(); s.update(overrides)
        r = bpy.ops.curve.tree_add(do_update=True, **s)
    assert r == {"FINISHED"}, r
    return bpy.context.view_layer.objects.active
