"""Turns the "Bird Orange" FBX into the web model of the companion.

Run from the repository root (authored on Blender 5.3.0):

    blender --background --factory-startup --python-exit-code 1 \
        --python assets/blender/companion/build_bird.py -- --fbx <BirdOrange.fbx>

The FBX is not in the repository. Author and license: public/models/companion/LICENSE.md.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "assets" / "source-models" / "companion" / "bird.glb"

# The downloaded bird is 3.8 cm long, beak to tail: make it 14 cm, a robin's size.
SCALE = 3.7
TEXTURE_SIZE = 2048  # the one it was painted at
TEXTURE_QUALITY = 80

# Its soles are flat. They go around a branch this thick (Tanabata, build_tanabata.py),
# of which the top is the origin of the model.
GRIP_RADIUS = 0.0105
GRIP_Y = 0.0066  # the middle of the foot (Blender space)
ANKLE = (0.003, 0.0075)  # heights between which the bend fades out

# The downloaded clip hops and looks around. Only the look is kept, so the feet never
# leave the branch. It starts and ends in the rest pose.
CLIP = "Glance"
CLIP_BONES = ("Head_M", "Jaw_M", "Eye_R", "Eye_L")
CLIP_END = 106

CREDIT = (
    '"Bird Orange" by Wen Yeh, '
    "https://sketchfab.com/3d-models/bird-orange-0d31748606c2499fb652c0c1052b7cfa, "
    "CC BY-NC-SA 4.0. Adapted: converted to GLB, resized, body smoothed, feet bent around a branch, animation trimmed."
)


def trim(action):
    """Leaves in the action only the bones and the frames of the look."""
    kept = {f'pose.bones["{bone}"].rotation_quaternion' for bone in CLIP_BONES}
    for bag in (b for layer in action.layers for strip in layer.strips for b in strip.channelbags):
        for curve in list(bag.fcurves):
            if curve.data_path not in kept:
                bag.fcurves.remove(curve)
                continue
            for key in reversed(list(curve.keyframe_points)):
                if key.co[0] > CLIP_END:
                    curve.keyframe_points.remove(key)
            curve.update()
    action.name = CLIP


def smooth_body(mesh):
    """One subdivision of the body, whose outline shows its facets up close. The rest of
    the mesh (eyes, beak, feet and tail) is already fine enough."""
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = mesh
    mesh.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.separate(type="LOOSE")
    bpy.ops.object.mode_set(mode="OBJECT")
    parts = list(bpy.context.selected_objects)
    body = max(parts, key=lambda o: len(o.data.polygons))
    bpy.context.view_layer.objects.active = body
    normals = body.data.attributes.get("custom_normal")
    if normals:  # of the mesh it was
        body.data.attributes.remove(normals)
    smooth = body.modifiers.new("Smooth", "SUBSURF")
    smooth.levels = 1
    bpy.ops.object.modifier_move_to_index(modifier=smooth.name, index=0)
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    body.data.shade_smooth()
    bpy.ops.object.join()
    return body


def grip(mesh):
    """Bends the feet around the branch."""
    for v in mesh.data.vertices:
        p = mesh.matrix_world @ v.co
        t = min(1, max(0, (p.z - ANKLE[0]) / (ANKLE[1] - ANKLE[0])))
        amount = 1 - t * t * (3 - 2 * t)
        if amount == 0:
            continue
        turn = (p.y - GRIP_Y) / GRIP_RADIUS
        out = GRIP_RADIUS + p.z
        bent = Vector((p.x, GRIP_Y + out * sin(turn), out * cos(turn) - GRIP_RADIUS))
        v.co = mesh.matrix_world.inverted() @ p.lerp(bent, amount)


def main():
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if len(args) != 2 or args[0] != "--fbx":
        sys.exit("usage: ... --python build_bird.py -- --fbx <BirdOrange.fbx>")

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.fbx_import(filepath=str(Path(args[1]).resolve()))
    scene = bpy.context.scene
    rig, mesh = bpy.data.objects["Main"], bpy.data.objects["BirdOrange"]
    scene.frame_set(0)  # the rest pose

    trim(rig.animation_data.action)
    rig.parent = None
    # The rig is Y up, in centimeters, with the soles on the origin.
    rig.matrix_world = Matrix.Scale(0.01 * SCALE, 4) @ Matrix.Rotation(pi / 2, 4, "X")
    rig.name = "Bird"
    for o in list(bpy.data.objects):
        if o not in (rig, mesh):
            bpy.data.objects.remove(o)
    mesh = smooth_body(mesh)
    bpy.context.view_layer.update()
    grip(mesh)
    rig.location.y = -GRIP_Y
    mesh.name = mesh.data.name = "Bird_Mesh"

    # A Lambert material in the FBX: no highlights.
    material = mesh.data.materials[0]
    material.name = "Bird"
    nodes = material.node_tree.nodes
    next(n for n in nodes if n.type == "BSDF_PRINCIPLED").inputs["Roughness"].default_value = 1.0
    image = next(n.image for n in nodes if n.type == "TEX_IMAGE")  # embedded in the FBX
    image.scale(TEXTURE_SIZE, TEXTURE_SIZE)
    image.pack()

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT), export_format="GLB", export_yup=True, export_copyright=CREDIT,
        export_image_format="WEBP", export_image_quality=TEXTURE_QUALITY, export_tangents=False,
        export_skins=True, export_animations=True, export_animation_mode="ACTIONS",
        export_optimize_animation_size=True, export_optimize_animation_keep_anim_armature=False,
        export_optimize_animation_keep_anim_object=False, export_cameras=False, export_lights=False, export_extras=False,
    )
    print("VETOR_RESULT " + json.dumps({
        "ok": True,
        "file": OUTPUT.relative_to(ROOT).as_posix(),
        "bytes": OUTPUT.stat().st_size,
        "triangles": sum(len(p.vertices) - 2 for p in mesh.data.polygons),
        "fps": scene.render.fps,
    }))


if __name__ == "__main__":
    main()
