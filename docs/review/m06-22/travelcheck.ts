// Issue #196: the rules of camera/horizonTravel.test.ts (over 3.4 m, more than 1.8 m from him, out of NEAR_TREES
// with the right-hand tree at x 19.2, a turn under 2.5 degrees a step over 200 steps) for camera sets, from the
// night to the dawn, wide and narrow, with the nearest the camera comes to the ume. As #175's viasearch.ts, for a
// list of whole camera sets instead of a grid of `via`.
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-22/travelcheck.ts <glb> <name>=<HillCam JSON> ...
import {
  sampleJourney,
  type CameraPose,
} from "../../../src/components/experience/camera/interpolate";
import { RISE_POSITION } from "../../../src/components/experience/scene/layout";
import type { HillCam } from "../m06-16/hill175";
import { glbPoints, ground, waypointsOf } from "../m06-16/search";

type V3 = [number, number, number];
const [glb, ...sets] = process.argv.slice(2);
const [ux, uz, us, uyaw] = [9.2, -7.6, 1.6, 210];
const y0 = ground(ux, uz) - 0.05;
const c = Math.cos((uyaw * Math.PI) / 180),
  s = Math.sin((uyaw * Math.PI) / 180);
const ume = (await glbPoints(glb))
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
for (const set of sets) {
  const at = set.indexOf("=");
  const cam = JSON.parse(set.slice(at + 1)) as HillCam;
  const out: Record<string, unknown> = { set: set.slice(0, at) };
  for (const [name, aspect] of [
    ["wide", 1440 / 900],
    ["narrow", 390 / 844],
  ] as const) {
    const wps = waypointsOf(cam, aspect);
    const night = wps.find((w) => w.id === "constellations")!;
    const pose: CameraPose = {
      position: [0, 0, 0],
      target: [0, 0, 0],
      fov: 0,
      minHfov: 0,
    };
    let low = Infinity,
      him = Infinity,
      trees = Infinity,
      turn = 0,
      toUme = Infinity;
    let yaw: number | null = null;
    for (let i = 0; i <= 200; i++) {
      const {
        position: [x, y, z],
        target,
      } = sampleJourney(night.at + ((1 - night.at) * i) / 200, pose, wps);
      low = Math.min(low, y);
      him = Math.min(
        him,
        Math.hypot(x - RISE_POSITION[0], z - RISE_POSITION[2]),
      );
      for (const [tx, tz, reach] of NEAR)
        trees = Math.min(trees, Math.hypot(x - tx, z - tz) - reach);
      const now = Math.atan2(target[0] - x, target[2] - z);
      if (yaw !== null)
        turn = Math.max(
          turn,
          Math.abs(Math.atan2(Math.sin(now - yaw), Math.cos(now - yaw))),
        );
      yaw = now;
      for (const q of ume)
        toUme = Math.min(toUme, Math.hypot(q[0] - x, q[1] - y, q[2] - z));
    }
    const turnDeg = (turn * 180) / Math.PI;
    out[name] = {
      low: +low.toFixed(2),
      him: +him.toFixed(2),
      treesMargin: +trees.toFixed(2),
      turnDeg: +turnDeg.toFixed(2),
      ume: +toUme.toFixed(2),
      passes: low > 3.4 && him > 1.8 && trees >= 0 && turnDeg < 2.5,
    };
  }
  console.log(JSON.stringify(out));
}
