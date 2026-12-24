// Issue #196: for the dawn travels viasearch.ts found, the nearest the narrow camera comes to every tree of the
// grove (grove.ts's points: the open trees, the small sakuras, the hero, the tree line), not only to the circles
// of horizonTravel.test.ts's NEAR_TREES. Reads viasearch.ts's rows and writes each with `grove` (m) and the kind.
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-22/viatrees.ts <spec.json> <rows.jsonl>
import fs from "node:fs";
import {
  sampleJourney,
  type CameraPose,
} from "../../../src/components/experience/camera/interpolate";
import type { HillCam } from "../m06-16/hill175";
import { waypointsOf } from "../m06-16/search";
import { grovePoints } from "../m06-21/grove";

const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const rows = fs
  .readFileSync(process.argv[3], "utf8")
  .trim()
  .split("\n")
  .map((l) => JSON.parse(l));
// The right-hand tree is in the GLB at 19.2 already: grove.ts counts it among the open trees.
const trees = Object.entries(grovePoints([0, 0], 2)).filter(
  ([kind]) => kind !== "right",
);
const pose: CameraPose = {
  position: [0, 0, 0],
  target: [0, 0, 0],
  fov: 0,
  minHfov: 0,
};
for (const r of rows) {
  const cam: HillCam = {
    ...spec.cam,
    horizon: {
      ...spec.cam.horizon,
      narrow: { via: r.via, targetVia: r.targetVia },
    },
  };
  const wps = waypointsOf(cam, 390 / 844);
  const night = wps.find((w) => w.id === "constellations")!;
  let best = Infinity,
    kind = "";
  for (let i = 0; i <= 200; i++) {
    const [x, y, z] = sampleJourney(
      night.at + ((1 - night.at) * i) / 200,
      pose,
      wps,
    ).position;
    for (const [k, pts] of trees)
      for (const q of pts) {
        const d = Math.hypot(q[0] - x, q[1] - y, q[2] - z);
        if (d < best) [best, kind] = [d, k];
      }
  }
  process.stdout.write(
    JSON.stringify({ ...r, grove: +best.toFixed(2), groveKind: kind }) + "\n",
  );
}
