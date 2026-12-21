"""Builds a candidate place of the Tanabata branch as a GLB, for the board (REVIEW.md).

    blender --background --factory-startup --python-exit-code 1 \
        --python docs/review/m05-3/candidates/build_candidate.py -- A /tmp/tanabata-A.glb

A prototype: it moves today's branch, papers and bird as one piece (build_tanabata.py) and
grows the first stretch again from a limb of tree D. The place chosen goes into
build_tanabata.py itself. The views of each candidate are in candidates.json.
"""

import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[3] / "assets" / "blender" / "environment"))

import build_tanabata as tanabata  # noqa: E402
import numpy as np  # noqa: E402

name, output = sys.argv[-2:]
place = json.loads((HERE / "candidates.json").read_text())[name]["branch"]
yaw = math.radians(place["yaw"])
c, s = math.cos(yaw), math.sin(yaw)
# Around the middle of the papers, as they hang today.
turn = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]) @ np.diag([-1.0 if place["mirror"] else 1.0, 1, 1])
move = np.array(place["at"]) - turn @ np.array([5.36, 0, -5.2])

root, start = (np.array(place["root"]) - move) @ turn, tanabata.LIMB[4]
rise = [root + (start - root) * k + np.array([0, 0.07, 0]) * math.sin(math.pi * k) for k in (1 / 3, 2 / 3)]
thick = 0.8 * place["limbRadius"]  # no thicker than the limb it grows from
tanabata.LIMB = np.vstack([root, *rise, tanabata.LIMB[4:]])
tanabata.LIMB_RADII = ([root[0], 4.3, 4.8, 5.1, 5.6, 6.0, 6.25, 6.5], [thick, min(thick, 0.0175), 0.0125, 0.0095, 0.0088, 0.0085, 0.006, 0.0025])
papers = tanabata.PAPERS
if place["mirror"]:  # still left to right, with the spare sixth paper on the right
    papers = [(x, cord, -a) for x, cord, a in papers[:5][::-1]] + [(4.925, 0.09, 15)]
tanabata.PAPERS = [(x, cord, a + place["yaw"]) for x, cord, a in papers]
grow = tanabata.limb


def limb():
    branch, at, slope = grow()
    mesh = branch.mesh
    mesh.v, mesh.n = list(np.array(mesh.v) @ turn.T + move), list(np.array(mesh.n) @ turn.T)
    if place["mirror"]:
        mesh.f = [f[::-1] for f in mesh.f]
    for sites in (branch.flowers, branch.buds):
        sites[:] = [(np.asarray(p) @ turn.T + move, turn @ np.asarray(d), size) for p, d, size in sites]
    return branch, lambda x: (turn @ at(x)[0] + move, at(x)[1]), turn @ slope


tanabata.limb = limb
tanabata.ROOT, tanabata.OUTPUT = Path("/"), Path(output).resolve()
tanabata.main()
