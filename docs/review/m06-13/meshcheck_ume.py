"""Issue #169: the mesh check of #132/#143 (docs/review/m05-9/method/meshcheck.py), unchanged, run on a sample ume:
its node names are added to that script's lists (the light flowers as the hero's, the stalked ones as the hero's
stalked, the stalks as the hero's) and it runs as is. Decode the GLB first with docs/review/m05-9/method/decode.mjs.

    blender --background --factory-startup --python docs/review/m06-13/meshcheck_ume.py -- <decoded ume glb> <out.json>
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
glb, out = sys.argv[sys.argv.index("--") + 1 :][:2]
sys.argv = [sys.argv[0], "--", glb, glb, out]
source = (ROOT / "docs/review/m05-9/method/meshcheck.py").read_text()
for old, new in (
    ('WOOD = ["Sakura_Hero_Wood",', 'WOOD = ["Ume_Wood", "Ume_Stalks", "Sakura_Hero_Wood",'),
    ('FLOWERS = ["Sakura_Hero_Blossoms",', 'FLOWERS = ["Ume_Blossoms", "Ume_Blossoms_Stalked", "Sakura_Hero_Blossoms",'),
    ('STALKED = ("Tanabata_", "Sakura_Hero_Blossoms_Stalked")', 'STALKED = ("Tanabata_", "Sakura_Hero_Blossoms_Stalked", "Ume_Blossoms_Stalked")'),
    ('if name in ("Sakura_Hero_Wood",', 'if name in ("Ume_Stalks", "Sakura_Hero_Wood",'),
    ('name.startswith(("Tanabata_Blossoms", "Sakura_Hero_Blossoms_Stalked"))', 'name.startswith(("Tanabata_Blossoms", "Sakura_Hero_Blossoms_Stalked", "Ume_Blossoms_Stalked"))'),
):
    if old not in source:
        raise RuntimeError(f"meshcheck.py changed: {old!r} not found")
    source = source.replace(old, new)
exec(compile(source, "meshcheck.py", "exec"))
