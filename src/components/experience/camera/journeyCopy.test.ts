import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { cameraFov, sampleJourney, type CameraPose } from "./interpolate";
import { waypointsFor } from "./waypoints";

// assets/blender/environment/journey.py é a cópia do caminho da câmera que os builds do
// Blender usam (as flores com haste do #143): tem de dar as mesmas poses que a página.
const SCRIPT = `
import json, sys
sys.path.insert(0, "assets/blender/environment")
import journey
out = {}
for name, aspect in (("wide", 1440 / 900), ("narrow", 390 / 844)):
    wps = journey.waypoints_for(aspect)
    poses = []
    for i in range(2001):
        position, target, fov, floor, _ = journey.sample(i / 2000, wps)
        poses.append([*map(float, position), *map(float, target), journey.vertical_fov(fov, floor, aspect)])
    out[name] = poses
print(json.dumps(out))
`;

const python = spawnSync("python3", ["-c", "import numpy"], { encoding: "utf8" });
const skip = python.status === 0 ? false : "python3 with numpy is not available";

test("journey.py samples the same camera path as the page", { skip }, () => {
  const run = spawnSync("python3", ["-B", "-c", SCRIPT], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  const copy: Record<string, number[][]> = JSON.parse(run.stdout);
  for (const [name, aspect] of [
    ["wide", 1440 / 900],
    ["narrow", 390 / 844],
  ] as const) {
    const waypoints = waypointsFor(aspect);
    const pose: CameraPose = {
      position: [0, 0, 0],
      target: [0, 0, 0],
      fov: 0,
      minHfov: 0,
    };
    copy[name].forEach((theirs, i) => {
      sampleJourney(i / 2000, pose, waypoints);
      const ours = [...pose.position, ...pose.target, cameraFov(pose, aspect)];
      ours.forEach((v, k) =>
        assert.ok(
          Math.abs(v - theirs[k]) < 1e-6,
          `${name}, progress ${i / 2000}: component ${k} is ${theirs[k]} in journey.py, ${v} on the page`,
        ),
      );
    });
  }
});
