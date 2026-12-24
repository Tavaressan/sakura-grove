// Issue #196: where on the journey the ume stands behind the header, on the three screens, with today's cameras
// (waypoints.ts). For 4,001 steps of progress, the ume's points (every 5th) in the name's box, the sound button's and
// the menu button's (CSS px, measured in the page, grown by 4 px), and the runs of progress where any is touched.
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-22/headerwin.ts
import {
  sampleJourney,
  type CameraPose,
} from "../../../src/components/experience/camera/interpolate";
import { waypointsFor } from "../../../src/components/experience/camera/waypoints";
import { UME_PLACE } from "../../../src/components/experience/scene/layout";
import { glbPoints, project } from "../m06-16/search";

type V3 = [number, number, number];
const [ux, uy, uz] = UME_PLACE.position;
const c = Math.cos(UME_PLACE.yaw),
  s = Math.sin(UME_PLACE.yaw),
  k = UME_PLACE.scale;
const ume = (await glbPoints("assets/source-models/environment/ume.glb"))
  .filter((_, i) => i % 5 === 0)
  .map(
    ([px, py, pz]) =>
      [
        ux + k * (c * px + s * pz),
        uy + k * py,
        uz + k * (-s * px + c * pz),
      ] as V3,
  );
// left, top, width, height (CSS px): the name, the sound button, the menu button.
const BOXES: Record<
  string,
  Record<string, [number, number, number, number]>
> = {
  desktop: {
    name: [48, 20.4, 115.8, 35.2],
    sound: [1294.6, 16, 44, 44],
    menu: [1348.6, 16, 44, 44],
  },
  phone: {
    name: [16, 20.4, 115.8, 35.2],
    sound: [291.6, 16, 44, 44],
    menu: [335.6, 16, 44, 44],
  },
  small: {
    name: [16, 20.4, 115.8, 35.2],
    sound: [261.6, 16, 44, 44],
    menu: [305.6, 16, 44, 44],
  },
};
const SCREENS = {
  desktop: [1440, 900],
  phone: [390, 844],
  small: [360, 640],
} as const;
const pose: CameraPose = {
  position: [0, 0, 0],
  target: [0, 0, 0],
  fov: 0,
  minHfov: 0,
};
const N = 4000;
const out: Record<string, unknown> = {};
for (const [vp, [w, h]] of Object.entries(SCREENS)) {
  const wps = waypointsFor(w / h);
  const runs: Record<string, [number, number, number][]> = {};
  for (let i = 0; i <= N; i++) {
    const p = i / N;
    sampleJourney(p, pose, wps);
    const hits: Record<string, number> = {};
    for (const q of ume) {
      const at = project(pose, w, h, q);
      if (!at) continue;
      for (const [box, [l, t, bw, bh]] of Object.entries(BOXES[vp]))
        if (
          at[0] >= l - 4 &&
          at[0] <= l + bw + 4 &&
          at[1] >= t - 4 &&
          at[1] <= t + bh + 4
        )
          hits[box] = (hits[box] ?? 0) + 1;
    }
    for (const [box, n] of Object.entries(hits)) {
      const list = (runs[box] ??= []);
      const last = list[list.length - 1];
      if (last && Math.abs(last[1] - (p - 1 / N)) < 1e-9) {
        last[1] = p;
        last[2] = Math.max(last[2], n);
      } else list.push([p, p, n]);
    }
  }
  out[vp] = Object.fromEntries(
    Object.entries(runs).map(([b, l]) => [
      b,
      l.map(([a, z, n]) => ({
        from: +a.toFixed(4),
        to: +z.toFixed(4),
        most: n,
      })),
    ]),
  );
}
const at = Object.fromEntries(
  waypointsFor(1.6).map((w) => [w.id, +w.at.toFixed(4)]),
);
console.log(JSON.stringify({ waypoints: at, ...out }, null, 1));
