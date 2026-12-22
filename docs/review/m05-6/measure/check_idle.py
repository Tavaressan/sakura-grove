"""Checks of the livelier `Idle` (#123), on the clip functions of animation.py.

  blender -b --factory-startup --python-exit-code 1 --python check_idle.py -- [--dump f.json] [--against f.json]

--dump writes every frame of the four clips; --against compares Walk, LookAtSakura and
LyingDown with such a file. Exits 1 when a check fails.
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../../../assets/blender/character"))
import animation as A  # noqa: E402
from mathutils import Vector  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = {argv[i]: argv[i + 1] for i in range(0, len(argv) - 1, 2)}
fails = []


def check(name, ok, value):
    print(f"CHECK {'ok  ' if ok else 'FAIL'} {name}: {value}")
    if not ok:
        fails.append(name)


def frames(clip):
    return [A.CLIPS[clip](i / A.FPS) for i in range(round(A.DURATION[clip] * A.FPS) + 1)]


def flat(p):
    out = [round(c, 7) for n in sorted(p.q) for c in p.q[n]] + [round(c, 7) for c in p.hips]
    if p.hat:
        out += [round(c, 7) for c in p.hat[0]] + [round(c, 7) for c in p.hat[1]]
    return out


def angle(q1, q2):
    d = q1.conjugated() @ q2
    return math.degrees(2 * math.atan2(Vector(d[1:]).length, abs(d.w)))


idle = frames("Idle")
check("duration and rate", A.DURATION["Idle"] == 10.0 and A.FPS == 24, (A.DURATION["Idle"], A.FPS))
F = [p.forward() for p in idle]
hips_x = [P["Hips"].x for P, _ in F]
head_x = [P["Head"].x for P, _ in F]
yaw = [math.degrees(math.atan2(*(G["Head"] @ A.Z).xz)) for _, G in F]
chest = [math.degrees(math.atan2(*(G["Chest"] @ A.Z).xz)) for _, G in F]
print(f"INFO hips side to side {1000 * (max(hips_x) - min(hips_x)):.1f} mm; head {1000 * (max(head_x) - min(head_x)):.1f} mm;"
      f" head turn {min(yaw):.1f} to {max(yaw):.1f} deg; chest turn {min(chest):.1f} to {max(chest):.1f} deg")
check("weight to the other leg and back (hips >= 45 mm)", max(hips_x) - min(hips_x) >= 0.045, f"{1000 * (max(hips_x) - min(hips_x)):.1f} mm")
check("looks left and right (head turn beyond +-15 deg)", min(yaw) <= -15 and max(yaw) >= 15, f"{min(yaw):.1f} to {max(yaw):.1f}")
# A glance: the head turns before the trunk.
lead = next(i for i, y in enumerate(yaw) if y > 5), next(i for i, c in enumerate(chest) if c > 0.5 * max(chest))
check("head before trunk", lead[0] < lead[1], f"head past 5 deg at frame {lead[0]}, chest at half its turn at frame {lead[1]}")
for side, _ in A.rig.SIDES:
    pos = [P[f"{side}Foot"] for P, _ in F]
    rot = [G[f"{side}Foot"] for _, G in F]
    drift = max((v - pos[0]).length for v in pos)
    spin = max(angle(q, rot[0]) for q in rot)
    check(f"{side} foot planted", drift < 0.001 and spin < 0.1, f"{1000 * drift:.2f} mm, {spin:.3f} deg")
seam = max(angle(idle[-1].q[n], idle[0].q[n]) for n in idle[0].q)
gap = 1000 * (idle[-1].hips - idle[0].hips).length
check("loop closes (last frame = first)", seam < 0.01 and gap < 0.01, f"{seam:.4f} deg, {gap:.4f} mm")
# The speed of each bone is the same leaving frame 0 and arriving at the last frame.
kink = max(abs(angle(idle[-2].q[n], idle[-1].q[n]) - angle(idle[0].q[n], idle[1].q[n])) for n in idle[0].q)
check("no jump across the loop", kink < 0.1, f"largest change of step across the seam {kink:.4f} deg")

if "--dump" in opt:
    with open(opt["--dump"], "w") as fh:
        json.dump({c: [flat(p) for p in frames(c)] for c in A.CLIPS}, fh)
    print("INFO wrote", opt["--dump"])
if "--against" in opt:
    old = json.load(open(opt["--against"]))
    for c in ("Walk", "LookAtSakura", "LyingDown"):
        new = [flat(p) for p in frames(c)]
        check(f"{c} unchanged", new == old[c], f"{len(new)} frames")

print("CHECK result", "FAIL " + ", ".join(fails) if fails else "all passed")
sys.exit(1 if fails else 0)
