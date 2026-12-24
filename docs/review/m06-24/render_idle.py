# Amostra #198: renderiza o loop do Idle (hoje e variantes) quadro a quadro, corpo inteiro e mãos.
#   blender -b --factory-startup --python render_idle.py -- <out> <variantes,separadas> [passo]
import math, os, sys, runpy, time
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
CH = os.path.join(HERE, "../../../assets/blender/character")
args = sys.argv[sys.argv.index("--") + 1:]
out, names = args[0], args[1].split(",")
step = int(args[2]) if len(args) > 2 else 1
only = args[3] if len(args) > 3 else ""
sys.argv = [sys.argv[0], "--"]
runpy.run_path(CH + "/build_character.py", run_name="__main__")
sys.path.insert(0, HERE)
import animation as A
import idle_variants as V
arm_ob = next(o for o in bpy.data.objects if o.type == "ARMATURE")
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.view_settings.view_transform = "Standard"
sc.render.image_settings.file_format = "PNG"
world = bpy.data.worlds.new("review"); sc.world = world; world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (0.62, 0.66, 0.62, 1); bg.inputs[1].default_value = 0.65
for loc, power, size in (((-2.5, -3, 3.4), 170, 2.0), ((2.8, -2, 2.0), 45, 2.5), ((0.5, 3, 3), 90, 1.5)):
    light = bpy.data.lights.new("review", "AREA"); light.energy, light.size = power, size
    o = bpy.data.objects.new("review", light); o.location = loc
    o.rotation_euler = (Vector((0, 0, 1.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(o)
cam = bpy.data.objects.new("review", bpy.data.cameras.new("review")); sc.collection.objects.link(cam); sc.camera = cam
cam.data.lens = 85
VIEWS = {  # nome: (graus, alvo z, distância, resolução)
    "full": (30, 0.93, 5.4, (300, 540)),
    "hands": (12, 0.84, 1.9, (400, 300)),
}
def place(deg, z, dist):
    a = math.radians(deg); target = Vector((0, 0, z))
    cam.location = target + Vector((-math.sin(a) * dist, -math.cos(a) * dist, 0))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
n = round(A.DURATION["Idle"] * A.FPS)
for name in names:
    clip = V.VARIANTS[name]
    for view, (deg, z, dist, size) in VIEWS.items():
        if only and view != only: continue
        place(deg, z, dist); sc.render.resolution_x, sc.render.resolution_y = size
        d = os.path.join(out, name, view); os.makedirs(d, exist_ok=True)
        t0 = time.time()
        for i in range(0, n, step):
            A.apply(arm_ob, clip(i / A.FPS))
            bpy.context.view_layer.update()
            sc.render.filepath = os.path.join(d, "%04d.png" % i)
            bpy.ops.render.render(write_still=True)
        print("DONE", name, view, time.time() - t0)
