// Issue #196: the narrow screens' dawn travel from the night camera D, by a grid over its own `via` and `targetVia`
// (D's view and the dawn's view stay as they are). For each pair, travelcheck.ts's numbers on the narrow screen:
// the rules of camera/horizonTravel.test.ts with the right-hand tree at x 19.2, and the nearest the camera comes
// to the ume. Only the pairs that pass the test's rules are written.
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-22/viasearch.ts <spec.json>
// spec: { glb, cam: HillCam (D), via: [[x...], [y...], [z...]], targetVia: [[x...], [y...], [z...]] }
import fs from "node:fs";
import {
  sampleJourney,
  type CameraPose,
} from "../../../src/components/experience/camera/interpolate";
import { RISE_POSITION } from "../../../src/components/experience/scene/layout";
import type { HillCam } from "../m06-16/hill175";
import { glbPoints, ground, waypointsOf } from "../m06-16/search";

type V3 = [number, number, number];
const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const [ux, uz, us, uyaw] = [9.2, -7.6, 1.6, 210];
const y0 = ground(ux, uz) - 0.05;
const c = Math.cos((uyaw * Math.PI) / 180),
  s = Math.sin((uyaw * Math.PI) / 180);
const ume = (await glbPoints(spec.glb))
  .filter((_, i) => i % 10 === 0)
  .map(
    ([px, py, pz]) =>
      [
        ux + us * (c * px + s * pz),
        y0 + us * py,
        uz + us * (-s * px + c * pz),
      ] as V3,
  );
const NEAR: [number, number, number][] = [
  [7.6, -4.4, 1.7],
  [9.6, 5.2, 2.1],
  [15.5, -2.2, 2],
  [19.2, -11.6, 4.5],
];
const pose: CameraPose = {
  position: [0, 0, 0],
  target: [0, 0, 0],
  fov: 0,
  minHfov: 0,
};
for (const vx of spec.via[0])
  for (const vy of spec.via[1])
    for (const vz of spec.via[2])
      for (const tx of spec.targetVia[0])
        for (const ty of spec.targetVia[1])
          for (const tz of spec.targetVia[2]) {
            const cam: HillCam = {
              ...spec.cam,
              horizon: {
                ...spec.cam.horizon,
                narrow: { via: [vx, vy, vz], targetVia: [tx, ty, tz] },
              },
            };
            const wps = waypointsOf(cam, 390 / 844);
            const night = wps.find((w) => w.id === "constellations")!;
            let low = Infinity,
              him = Infinity,
              trees = Infinity,
              turn = 0;
            let yaw: number | null = null;
            let ok = true;
            const path: V3[] = [];
            for (let i = 0; i <= 200 && ok; i++) {
              const {
                position: [x, y, z],
                target,
              } = sampleJourney(
                night.at + ((1 - night.at) * i) / 200,
                pose,
                wps,
              );
              path.push([x, y, z]);
              low = Math.min(low, y);
              him = Math.min(
                him,
                Math.hypot(x - RISE_POSITION[0], z - RISE_POSITION[2]),
              );
              for (const [nx, nz, reach] of NEAR)
                trees = Math.min(trees, Math.hypot(x - nx, z - nz) - reach);
              const now = Math.atan2(target[0] - x, target[2] - z);
              if (yaw !== null)
                turn = Math.max(
                  turn,
                  Math.abs(
                    Math.atan2(Math.sin(now - yaw), Math.cos(now - yaw)),
                  ),
                );
              yaw = now;
              ok =
                low > 3.4 &&
                him > 1.8 &&
                trees >= 0 &&
                turn < (2.5 * Math.PI) / 180;
            }
            if (!ok) continue;
            let toUme = Infinity;
            for (const [x, y, z] of path)
              for (const q of ume)
                toUme = Math.min(
                  toUme,
                  Math.hypot(q[0] - x, q[1] - y, q[2] - z),
                );
            process.stdout.write(
              JSON.stringify({
                via: [vx, vy, vz],
                targetVia: [tx, ty, tz],
                low: +low.toFixed(2),
                him: +him.toFixed(2),
                treesMargin: +trees.toFixed(2),
                turnDeg: +((turn * 180) / Math.PI).toFixed(2),
                ume: +toUme.toFixed(2),
              }) + "\n",
            );
          }
