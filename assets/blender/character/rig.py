"""Armature, skin weights and review poses of the M02 character.

Every bone points straight up with roll 0, so at rest all local axes match the
character: X = subject's left, Y = up, Z = forward. A rotation therefore means the
same thing in Blender and in three.js, and every rest rotation is the identity:

  +x leans or nods forward, swings a hanging limb back, bends a knee
  -x raises a limb forward, bends an elbow
  +y turns left
  +z tilts right; a hanging left arm or leg moves outward

Weights come from position, not from painting. Garments that overlap get the same
weights at the same place, which keeps the shirt and the trousers from poking
through the blazer.
"""

import math

import bpy
import numpy as np
from mathutils import Euler, Vector

SIDES = (("Left", 1), ("Right", -1))

# name -> (parent, joint position in Blender space: meters, Z up, facing -Y)
# The hands hang palm inward. A point of a hand is (a, b, e): `a` toward the fingertips
# from where the wrist leaves the cuff, `b` toward the thumb, `e` out of the palm.
WRIST, ALONG = np.array((0.2264, -0.0345, 0.8872)), np.array((0.02, -0.14, -1.0))
# finger -> (knuckle, lengths of its three bones, degrees it leans toward the thumb,
#            how much it closes toward the thumb, thickness)
FINGERS = {
    "Index": ((0.0885, 0.0270, -0.0020), (0.0425, 0.0250, 0.0205), 4.0, -0.04, 1.00),
    "Middle": ((0.0910, 0.0075, -0.0035), (0.0465, 0.0285, 0.0215), 1.0, 0.04, 1.03),
    "Ring": ((0.0860, -0.0115, -0.0020), (0.0430, 0.0265, 0.0215), -2.5, 0.12, 0.97),
    "Little": ((0.0780, -0.0285, 0.0020), (0.0335, 0.0190, 0.0185), -8.0, 0.22, 0.86),
}
THUMB = np.array([(0.016, 0.016, 0.010), (0.052, 0.049, 0.020), (0.078, 0.066, 0.026), (0.101, 0.078, 0.030)])
DIGITS = ("Thumb", *FINGERS)


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def hand_frame(side):
    """Columns: the a, b and e directions of a hand."""
    d = unit(ALONG * (side, 1, 1))
    e = np.array((-1.0 * side, 0, 0))
    e = unit(e - d * (e @ d))
    b = np.array((0, -1.0, 0))
    b = unit(b - d * (b @ d) - e * (b @ e))
    return np.stack([d, b, e], 1)


def hand_point(side, p):
    return WRIST * (side, 1, 1) + np.asarray(p, float) @ hand_frame(side).T


def finger_axes(name):
    """Straight finger: along it, toward its palm side, and toward its thumb side (a, b, e)."""
    if name == "Thumb":
        f, palm = unit(THUMB[3] - THUMB[1]), np.array((0.0, -0.80, 0.60))
    else:
        _, _, lean, closing, _ = FINGERS[name]
        f = np.array((math.cos(math.radians(lean)), math.sin(math.radians(lean)), 0.0))
        palm = np.array((0.0, closing, 1.0))
    palm = unit(palm - f * (palm @ f))
    return f, palm, np.cross(palm, f)


def finger_joints(name):
    """The three joints and the tip."""
    if name == "Thumb":
        return THUMB
    knuckle, lengths, *_ = FINGERS[name]
    return np.array(knuckle) + np.outer(np.cumsum((0.0, *lengths)), finger_axes(name)[0])


BONES = {
    "Root": (None, (0, 0, 0)),
    "Hips": ("Root", (0, 0.004, 0.930)),
    "Spine": ("Hips", (0, 0.006, 1.030)),
    "Chest": ("Spine", (0, 0.008, 1.180)),
    "Neck": ("Chest", (0, 0.018, 1.462)),
    "Head": ("Neck", (0, 0.008, 1.540)),
    "Hat": ("Head", (0, 0.006, 1.686)),
}
for _n, _s in SIDES:
    BONES.update({
        f"{_n}Lid": ("Head", (0.0315 * _s, -0.065, 1.629)),
        f"{_n}Shoulder": ("Chest", (0.035 * _s, 0.004, 1.400)),
        f"{_n}UpperArm": (f"{_n}Shoulder", (0.165 * _s, 0.007, 1.372)),
        f"{_n}LowerArm": (f"{_n}UpperArm", (0.209 * _s, 0.008, 1.135)),
        f"{_n}Hand": (f"{_n}LowerArm", tuple(hand_point(_s, (0.010, 0, 0)))),
        f"{_n}UpperLeg": ("Hips", (0.080 * _s, 0.004, 0.900)),
        f"{_n}LowerLeg": (f"{_n}UpperLeg", (0.088 * _s, 0.000, 0.495)),
        f"{_n}Foot": (f"{_n}LowerLeg", (0.097 * _s, 0.012, 0.090)),
        f"{_n}Toes": (f"{_n}Foot", (0.112 * _s, -0.112, 0.020)),
    })
    for _d in DIGITS:
        for _i, _p in enumerate(finger_joints(_d)[:3]):
            _parent = f"{_n}{_d}{_i}" if _i else f"{_n}Hand"
            BONES[f"{_n}{_d}{_i + 1}"] = (_parent, tuple(hand_point(_s, _p)))
LID_CLOSED = 44  # degrees about X that bring an upper lid down onto the lower one
NAMES = list(BONES)
COLUMN = {n: i for i, n in enumerate(NAMES)}


# --- weights: functions of the rest position, one per body region -------------


def smooth(e0, e1, x):
    t = np.clip((np.asarray(x, float) - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def table(V, **weights):
    W = np.zeros((len(V), len(NAMES)))
    for name, w in weights.items():
        W[:, COLUMN[name]] += w
    W = np.maximum(W, 0)
    return W / W.sum(1, keepdims=True)


def side_name(side):
    return "Left" if side > 0 else "Right"


def torso(V):
    """Blazer, shirt and tie."""
    x, z, ax = V[:, 0], V[:, 2], np.abs(V[:, 0])
    above_hips = smooth(0.975, 1.085, z)
    chest = smooth(1.10, 1.25, z)
    upper_arm = 0.5 * smooth(0.125, 0.19, ax) * smooth(1.23, 1.36, z)
    shoulder = np.minimum(0.9 * smooth(0.03, 0.13, ax) * smooth(1.26, 1.39, z), 1 - upper_arm)
    neck = 0.35 * smooth(1.45, 1.52, z) * (1 - shoulder)
    thigh = 1 - smooth(0.74, 0.95, z)
    left = smooth(-0.035, 0.035, x)
    w = {
        "Hips": (1 - above_hips) * (1 - thigh),
        "LeftUpperLeg": thigh * left,
        "RightUpperLeg": thigh * (1 - left),
        "Spine": above_hips * (1 - chest),
        "Chest": chest * np.maximum(1 - upper_arm - shoulder - neck, 0),
        "Neck": neck,
    }
    for n, s in SIDES:
        on = np.where(x * s > 0, 1.0, 0.0)
        w[f"{n}UpperArm"], w[f"{n}Shoulder"] = upper_arm * on, shoulder * on
    return table(V, **w)


def trousers(V):
    """Both legs and the rise; the seat follows the blazer over it (see `torso`)."""
    x, z = V[:, 0], V[:, 2]
    hips = smooth(0.74, 0.95, z)
    shin = 1 - smooth(0.425, 0.565, z)
    hem = 0.4 * (1 - smooth(0.06, 0.13, z))  # the cloth rests on the shoe
    reach = 1e-4 + 0.035 * smooth(0.77, 0.87, z)  # below the crotch the legs share nothing
    left = smooth(-reach, reach, x)
    w = {"Hips": hips}
    for n, on in (("Left", left), ("Right", 1 - left)):
        w[f"{n}UpperLeg"] = (1 - hips) * (1 - shin) * on
        w[f"{n}LowerLeg"] = shin * (1 - hem) * on
        w[f"{n}Foot"] = shin * hem * on
    return table(V, **w)


def foot(side):
    n = side_name(side)

    def weights(V):
        shin = smooth(0.085, 0.125, V[:, 2])
        toes = (1 - smooth(-0.135, -0.090, V[:, 1])) * (1 - shin)
        return table(V, **{f"{n}LowerLeg": shin, f"{n}Toes": toes, f"{n}Foot": 1 - shin - toes})

    return weights


def arm(side):
    n = side_name(side)

    def weights(V):
        z = V[:, 2]
        upper = smooth(0.0, 0.15, (np.abs(V[:, 0]) - 0.135) + (1.384 - z))
        fore = 1 - smooth(1.070, 1.200, z)
        return table(V, **{f"{n}Shoulder": 1 - upper, f"{n}UpperArm": upper * (1 - fore), f"{n}LowerArm": fore})

    return weights


def head_and_neck(V):
    """The collar area bends with the neck; from the jaw up everything is rigid."""
    z = V[:, 2]
    head = smooth(0.020, 0.066, (z - 1.46) - 0.6 * V[:, 1])
    chest = (1 - smooth(1.44, 1.48, z)) * (1 - head)
    return table(V, Head=head, Neck=1 - head - chest, Chest=chest)


def skull(V):
    return table(V, Head=np.ones(len(V)))


def lid(side, w):
    """Upper eyelid: `w` is how much each vertex follows the lid instead of the head."""
    return lambda V: table(V, **{"Head": 1 - w, f"{side_name(side)}Lid": w})


# --- armature ------------------------------------------------------------------


def build_armature():
    data = bpy.data.armatures.new("Character")
    ob = bpy.data.objects.new("Character", data)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (parent, joint) in BONES.items():
        b = data.edit_bones.new(name)
        b.head = joint
        b.tail = Vector(joint) + Vector((0, 0, 0.06))
        b.roll = 0
        if parent:
            b.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in ob.pose.bones:
        pb.rotation_mode = "XYZ"
    return ob


def bind_skin(mesh_ob, arm_ob, W):
    """Vertex groups with at most four influences per vertex, as glTF expects."""
    W = np.array(W)
    np.put_along_axis(W, np.argsort(W, axis=1)[:, :-4], 0, axis=1)
    W[W < 0.01] = 0
    W /= W.sum(1, keepdims=True)
    for j, name in enumerate(NAMES):
        idx = np.nonzero(W[:, j])[0]
        if len(idx):
            group = mesh_ob.vertex_groups.new(name=name)
            for i in idx:
                group.add([int(i)], float(W[i, j]), "REPLACE")
    mesh_ob.parent = arm_ob
    mesh_ob.modifiers.new("Armature", "ARMATURE").object = arm_ob


# --- review poses: deformation tests, not animation (the clips are in animation.py) ---

POSES = {  # degrees
    # Upper body of POSE-001.
    "look-at-sakura": {
        "LeftShoulder": (0, 0, 4), "LeftUpperArm": (-42, 0, 4), "LeftLowerArm": (-108, -22, 0),
        "LeftHand": (-8, 0, 0), "Head": (4, 0, 0), "RightUpperArm": (4, 0, 0)},
    "stride": {
        "Spine": (2, 0, 0), "LeftUpperLeg": (-27, 0, 0), "LeftLowerLeg": (6, 0, 0), "LeftFoot": (6, 0, 0),
        "RightUpperLeg": (20, 0, 0), "RightLowerLeg": (24, 0, 0), "RightFoot": (8, 0, 0), "RightToes": (-24, 0, 0),
        "LeftUpperArm": (20, 0, 0), "LeftLowerArm": (-12, 0, 0),
        "RightUpperArm": (-20, 0, 0), "RightLowerArm": (-22, 0, 0)},
    "knee-and-elbow": {
        "LeftUpperLeg": (-75, 0, 0), "LeftLowerLeg": (90, 0, 0), "LeftFoot": (8, 0, 0),
        "RightUpperArm": (-35, 0, -12), "RightLowerArm": (-95, 0, 0)},
    "arms-out": {"LeftShoulder": (0, 0, 8), "LeftUpperArm": (0, 0, 70), "RightUpperArm": (-85, 0, 0)},
    "head-turn": {"Neck": (0, 16, 0), "Head": (-6, 34, -8)},
    # Supine; the hat is released onto the ground beside the head.
    "supine": {
        "Root": (-90, 0, 0), "LeftUpperLeg": (-38, 0, 0), "LeftLowerLeg": (72, 0, 0), "LeftFoot": (20, 0, 0),
        "Head": (12, 0, 0), "RightUpperArm": (-14, 0, -14), "RightLowerArm": (-78, 0, 0),
        "LeftUpperArm": (0, 0, 16), "LeftLowerArm": (-14, 0, 0)},
}


def apply_pose(arm_ob, name=None):
    bones = arm_ob.pose.bones
    for pb in bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
    for bone, degrees in POSES.get(name, {}).items():
        bones[bone].rotation_euler = Euler([math.radians(a) for a in degrees])
    if name == "supine":
        bones["Root"].location = (0, 0.125, 0)  # the back rests on the ground
        bpy.context.view_layer.update()
        m = bones["Hat"].bone.matrix_local.copy()
        m.translation = (-0.50, 1.45, 0.012)
        bones["Hat"].matrix = m  # armature space: independent of the head
    bpy.context.view_layer.update()
