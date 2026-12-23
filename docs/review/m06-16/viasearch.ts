// Issue #175: a grid over the dawn travel's `via` (and `targetVia`) for a camera set, a ume placement and a move of
// the right-hand tree. For each, the rules of camera/horizonTravel.test.ts (over 3.4 m, 1.8 m or more from him,
// clear of the trees around the rise, the right-hand one where it was moved, and a turn of less than 2.5 degrees
// a step over 200 steps), and the nearest the camera comes to the ume and to the moved tree, wide and narrow.
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-16/viasearch.ts <spec.json>
// spec: { cam: HillCam, ume: { glb, place }, tree: [dx, dz], via: [[x...], [y...], [z...]], targetVia: [[x, y, z], ...] }
import fs from "node:fs";
import { sampleJourney, type CameraPose } from "../../../src/components/experience/camera/interpolate";
import type { HillCam } from "./hill175";
import { RISE_POSITION } from "../../../src/components/experience/scene/layout";
import { glbPoints, ground, RIGHT_TREE, rightTreePoints, waypointsOf } from "./search";

type V3 = [number, number, number];
const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const [ux, uz, us, uyaw] = spec.ume.place;
const y0 = ground(ux, uz) - 0.05;
const c = Math.cos((uyaw * Math.PI) / 180), s = Math.sin((uyaw * Math.PI) / 180);
const ume = (await glbPoints(spec.ume.glb)).filter((_, i) => i % 10 === 0).map(([px, py, pz]) => [ux + us * (c * px + s * pz), y0 + us * py, uz + us * (-s * px + c * pz)] as V3);
const [dx, dz] = spec.tree;
const [rx, rz] = RIGHT_TREE;
const dy = ground(rx + dx, rz + dz) - ground(rx, rz);
const tree = rightTreePoints().filter((_, i) => i % 3 === 0).map(([x, y, z]) => [x + dx, y + dy, z + dz] as V3);
// horizonTravel.test.ts's NEAR_TREES, the right-hand one moved.
const NEAR: [number, number, number][] = [[7.6, -4.4, 1.7], [9.6, 5.2, 2.1], [15.5, -2.2, 2], [rx + dx, rz + dz, 4.5]];
const nearest = (pts: V3[], p: number[]) => pts.reduce((m, q) => Math.min(m, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])), Infinity);

for (const vx of spec.via[0])
  for (const vy of spec.via[1])
    for (const vz of spec.via[2])
      for (const tv of spec.targetVia) {
        const cam: HillCam = { ...spec.cam, horizon: { via: [vx, vy, vz], targetVia: tv } };
        const out: Record<string, unknown> = { via: [vx, vy, vz], targetVia: tv };
        for (const [name, aspect] of [["wide", 1440 / 900], ["narrow", 390 / 844]] as const) {
          const wps = waypointsOf(cam, aspect);
          const night = wps.find((w) => w.id === "constellations")!;
          const pose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 };
          let low = Infinity, him = Infinity, trees = Infinity, turn = 0, toUme = Infinity, toTree = Infinity;
          let yaw: number | null = null;
          for (let i = 0; i <= 200; i++) {
            const { position: [x, y, z], target } = sampleJourney(night.at + ((1 - night.at) * i) / 200, pose, wps);
            low = Math.min(low, y);
            him = Math.min(him, Math.hypot(x - RISE_POSITION[0], z - RISE_POSITION[2]));
            for (const [tx, tz, reach] of NEAR) trees = Math.min(trees, Math.hypot(x - tx, z - tz) - reach);
            const now = Math.atan2(target[0] - x, target[2] - z);
            if (yaw !== null) turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(now - yaw), Math.cos(now - yaw))));
            yaw = now;
            toUme = Math.min(toUme, nearest(ume, [x, y, z]));
            toTree = Math.min(toTree, nearest(tree, [x, y, z]));
          }
          out[name] = { low: +low.toFixed(2), him: +him.toFixed(2), treesMargin: +trees.toFixed(2), turnDeg: +((turn * 180) / Math.PI).toFixed(2), ume: +toUme.toFixed(2), tree: +toTree.toFixed(2) };
        }
        console.log(JSON.stringify(out));
      }
