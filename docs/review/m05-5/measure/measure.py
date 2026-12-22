"""Measure every frame of the clips: wrist/forearm angles and hand/forearm vertices inside the torso.

Run after build_character.py (no --glb), in the same Blender session:
  blender -b --factory-startup --python <char>/build_character.py --python measure.py
Env: MEASURE_OUT (csv path), MEASURE_CLIPS (comma list), MEASURE_PEN (1 = penetration too).
"""

import csv
import math
import os

import bpy
import numpy as np
from mathutils import Quaternion, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

import sys
if os.environ.get("CHAR"):
    sys.path.insert(0, os.environ["CHAR"])
import animation as A
import rig

OUT = os.environ["MEASURE_OUT"]
CLIPS = os.environ.get("MEASURE_CLIPS", "Idle,Walk,LookAtSakura,LyingDown").split(",")
PEN = os.environ.get("MEASURE_PEN", "1") == "1"


def wrap(a):
    return (a + 180.0) % 360.0 - 180.0


def twist(q, axis):
    """Signed angle (deg) of the twist of q about the unit axis (swing-twist decomposition)."""
    p = Vector(q[1:]).dot(axis)
    return wrap(math.degrees(2 * math.atan2(p, q.w)))


def swing_of(q, axis):
    t = twist(q, axis)
    return q @ Quaternion(axis, math.radians(t)).inverted()


# Rest axes (GLB space; rest rotations are identity so local == character axes).
FRAME = {}
for side, s in rig.SIDES:
    m = rig.hand_frame(s)
    a, b, e = (A.glb(m[:, i]).normalized() for i in range(3))  # along, thumb, out of palm
    v1 = (A.JOINT[f"{side}LowerArm"] - A.JOINT[f"{side}UpperArm"]).normalized()
    v2 = (A.JOINT[f"{side}Hand"] - A.JOINT[f"{side}LowerArm"]).normalized()
    FRAME[side] = dict(a=a, b=b, e=e, v1=v1, v2=v2, sign=-1.0 if side == "Right" else 1.0)


def wrist_raw(side, qh):
    f = FRAME[side]
    d, e, b = qh @ f["a"], qh @ f["e"], qh @ f["b"]
    fa = f["v2"]
    flex = math.degrees(math.atan2(-fa.dot(e), fa.dot(d)))
    dev = math.degrees(math.atan2(-fa.dot(b), fa.dot(d)))
    return flex, dev


REST = {side: wrist_raw(side, Quaternion()) for side, _ in rig.SIDES}


def angles(p, side):
    f = FRAME[side]
    qu, ql, qh = p.q[f"{side}UpperArm"], p.q[f"{side}LowerArm"], p.q[f"{side}Hand"]
    sg = f["sign"]  # a twist about the distal axis, times this, is pronation (+) / internal rotation (+)
    t_el = twist(ql, f["v2"])
    t_wr = twist(qh, f["a"])
    sw = swing_of(ql, f["v2"])
    ang = math.degrees(2 * math.acos(min(1.0, abs(sw.w))))
    ax = Vector(sw[1:])
    ax = ax.normalized() if ax.length > 1e-9 else Vector((1, 0, 0))
    if sw.w < 0:
        ax = -ax
    elbow = -ang * ax.dot(Vector((1, 0, 0)))
    off_hinge = ang * math.sqrt(max(0.0, 1 - ax.dot(Vector((1, 0, 0))) ** 2))
    flex, dev = wrist_raw(side, qh)
    return {
        "elbow_flex": elbow,
        "elbow_off_hinge": off_hinge,
        "forearm_twist": sg * t_el,
        "wrist_axial": sg * t_wr,
        "pronation": sg * (t_el + t_wr),
        "wrist_flex": flex - REST[side][0],
        "wrist_radial": dev - REST[side][1],
        "humeral_internal": sg * twist(qu, f["v1"]),
    }


# --- penetration: a closed torso proxy skinned like the torso ---------------------

def weights_matrix(ob):
    names = [g.name for g in ob.vertex_groups]
    W = np.zeros((len(ob.data.vertices), len(names)))
    for v in ob.data.vertices:
        for g in v.groups:
            W[v.index, g.group] = g.weight
    return names, W


def col(names, W, *bones):
    out = np.zeros(len(W))
    for b in bones:
        if b in names:
            out += W[:, names.index(b)]
    return out


def hull2d(P):
    P = sorted(map(tuple, P))
    if len(P) < 3:
        return np.array(P)

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lo, up = [], []
    for p in P:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0:
            lo.pop()
        lo.append(p)
    for p in reversed(P):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0:
            up.pop()
        up.append(p)
    return np.array(lo[:-1] + up[:-1])  # counter-clockwise


def ray_hull(H, c, th):
    d = np.array((math.cos(th), math.sin(th)))
    best = None
    for i in range(len(H)):
        p, q = H[i], H[(i + 1) % len(H)]
        e = q - p
        M = np.array([[d[0], -e[0]], [d[1], -e[1]]])
        if abs(np.linalg.det(M)) < 1e-12:
            continue
        s, u = np.linalg.solve(M, p - c)
        if s > 0 and -1e-6 <= u <= 1 + 1e-6 and (best is None or s < best):
            best = s
    return c + d * best


def build_proxy(body, arm_ob, z0=0.88, z1=1.42, step=0.01, n=48):
    names, W = weights_matrix(body)
    V = np.array([v.co[:] for v in body.data.vertices])
    torso = col(names, W, "Hips", "Spine", "Chest", "Neck") >= 0.5
    if z0 < 0.88:  # the pelvis too: the tops of both thighs, under the hips
        torso |= (V[:, 2] < 0.90) & (col(names, W, "Hips", "LeftUpperLeg", "RightUpperLeg") >= 0.5)
    torso &= (V[:, 2] > z0 - 0.02) & (V[:, 2] < z1 + 0.02)
    TV, TW = V[torso], W[torso]
    E = np.array([e.vertices[:] for e in body.data.edges])
    E = E[torso[E[:, 0]] & torso[E[:, 1]]]
    EA, EB = V[E[:, 0]], V[E[:, 1]]
    rings = []
    zs = np.arange(z0, z1 + 1e-9, step)
    for z in zs:
        cross = (EA[:, 2] - z) * (EB[:, 2] - z) <= 0
        a, b = EA[cross], EB[cross]
        u = np.clip((z - a[:, 2]) / np.where(np.abs(b[:, 2] - a[:, 2]) < 1e-12, 1e-12, b[:, 2] - a[:, 2]), 0, 1)
        sl = (a + (b - a) * u[:, None])[:, :2]
        H = hull2d(sl)
        if len(H) < 3:
            raise RuntimeError(f"slice {z:.3f}: {len(sl)} points")
        c = H.mean(0)
        rings.append([(*ray_hull(H, c, 2 * math.pi * k / n), z) for k in range(n)])
    verts = [p for r in rings for p in r]
    bottom, top = len(verts), len(verts) + 1
    verts += [(*np.mean(np.array(rings[0])[:, :2], 0), z0), (*np.mean(np.array(rings[-1])[:, :2], 0), z1)]
    faces = []
    for j in range(len(rings) - 1):
        for k in range(n):
            a, b = j * n + k, j * n + (k + 1) % n
            faces.append((a, b, b + n, a + n))
    for k in range(n):
        faces.append((bottom, (k + 1) % n, k))
        last = (len(rings) - 1) * n
        faces.append((top, last + k, last + (k + 1) % n))
    me = bpy.data.meshes.new("TorsoProxy")
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new("TorsoProxy", me)
    bpy.context.scene.collection.objects.link(ob)
    kd = KDTree(len(TV))
    for i, p in enumerate(TV):
        kd.insert(p, i)
    kd.balance()
    groups = {nm: ob.vertex_groups.new(name=nm) for nm in names}
    for i, p in enumerate(verts):
        _, j, _ = kd.find(p)
        for gi, w in enumerate(TW[j]):
            if w > 0:
                groups[names[gi]].add([i], float(w), "REPLACE")
    ob.parent = arm_ob
    ob.matrix_world = body.matrix_world.copy()
    ob.modifiers.new("Armature", "ARMATURE").object = arm_ob
    ob.hide_render = True
    return ob


RAYS = [Vector(v).normalized() for v in ((0.31, 0.83, 0.47), (-0.62, 0.21, -0.75), (0.55, -0.71, 0.13))]


def inside_parity(bvh, c):
    """Odd number of crossings of a ray = inside the closed proxy; majority of three rays."""
    votes = 0
    for ray in RAYS:
        hits, o = 0, c.copy()
        for _ in range(64):
            loc = bvh.ray_cast(o, ray)[0]
            if loc is None:
                break
            hits += 1
            o = loc + ray * 1e-6
        votes += hits % 2
    return votes >= 2


def main():
    arm_ob = bpy.data.objects.get("Character")
    body = bpy.data.objects.get("Body")
    sets = {}
    if PEN:
        proxy = build_proxy(body, arm_ob, z0=float(os.environ.get("MEASURE_Z0", "0.88")))
        names, W = weights_matrix(body)
        for side, _ in rig.SIDES:
            hand = col(names, W, f"{side}Hand", *[f"{side}{d}{i}" for d in rig.DIGITS for i in (1, 2, 3)])
            sets[side, "hand"] = np.nonzero(hand >= 0.5)[0]
            sets[side, "forearm"] = np.nonzero(col(names, W, f"{side}LowerArm") >= 0.5)[0]
        print("MEASURE sets", {k: len(v) for k, v in sets.items()})
    rows = []
    dg = bpy.context.evaluated_depsgraph_get()
    for clip in CLIPS:
        fn = A.CLIPS[clip]
        frames = range(round(A.DURATION[clip] * A.FPS) + 1)
        if os.environ.get("MEASURE_TIMES"):
            frames = [round(float(x) * A.FPS) for x in os.environ["MEASURE_TIMES"].split(",")]
        for i in frames:
            t = i / A.FPS
            p = fn(t)
            row = {"clip": clip, "frame": i, "t": round(t, 4)}
            for side, _ in rig.SIDES:
                for k, v in angles(p, side).items():
                    row[f"{side}_{k}"] = round(v, 2)
            if PEN:
                A.apply(arm_ob, p)
                bpy.context.view_layer.update()
                dg = bpy.context.evaluated_depsgraph_get()
                ev = body.evaluated_get(dg)
                me = ev.to_mesh()
                co = np.empty(len(me.vertices) * 3)
                me.vertices.foreach_get("co", co)
                co = co.reshape(-1, 3)
                ev.to_mesh_clear()
                bvh = BVHTree.FromObject(proxy, dg)
                for (side, part), idx in sets.items():
                    inside, depth = 0, 0.0
                    for vi in idx:
                        c = Vector(co[vi])
                        if inside_parity(bvh, c):
                            dist = bvh.find_nearest(c)[3]
                            inside += 1
                            depth = max(depth, dist)
                    row[f"{side}_{part}_inside"] = inside
                    row[f"{side}_{part}_depth_mm"] = round(depth * 1000, 1)
            rows.append(row)
        print("MEASURE done", clip)
    with open(OUT, "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    # proxy sanity: rest pose has no arm inside, and the centre is inside
    print("MEASURE wrote", OUT, len(rows))


main()
