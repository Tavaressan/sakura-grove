import assert from "node:assert/strict";
import { test } from "node:test";
import { BufferAttribute, BufferGeometry } from "three";
import { sampleJourney, type CameraPose } from "../../camera/interpolate";
import { WAYPOINTS, waypointsFor } from "../../camera/waypoints";
import { dawnSunAt, sunAt, type Sun } from "../sunset";
import { dawnAt, roostAt, skyTimeOfDay } from "../timeOfDay";
import { HEAPS } from "./clouds";
import { groundOf } from "./field";
import { columns, ring } from "./land";
import { HILLS, hillHeight, peakHeight, RANGE } from "./relief";
import { plant } from "./woods";

const DEG = Math.PI / 180;
const at = (id: string) => WAYPOINTS.find((w) => w.id === id)!.at;
const drawnSun = (p: number) =>
  dawnSunAt(
    p,
    sunAt(p, { x: 0, y: 1, z: 0, elevation: 90, toSun: 0, light: 1, disc: 0, glow: 0 } as Sun),
  );

/** The highest the land stands (degrees over the horizon) toward the sun, from a view. */
function landTowardSun(id: string, width: number, height: number) {
  const p = at(id);
  const pose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0], fov: 45, minHfov: 0 };
  const [ex, ey, ez] = sampleJourney(p, pose, waypointsFor(width / height)).position;
  const sun = drawnSun(p);
  const flat = Math.hypot(sun.x, sun.z);
  let top = -90;
  for (let r = 40; r < 260; r += 0.5) {
    const x = ex + (sun.x / flat) * r;
    const z = ez + (sun.z / flat) * r;
    const d = Math.hypot(x, z + 10);
    const land = Math.max(
      d >= HILLS.from && d <= HILLS.to ? hillHeight(x, z) : -5,
      d >= RANGE.from && d <= RANGE.to ? peakHeight(x, z, width < height) : -5,
    );
    top = Math.max(top, Math.atan2(land - ey, r) / DEG);
  }
  return { top, sun: Math.asin(sun.y) / DEG };
}

for (const [width, height] of [
  [1440, 900],
  [390, 844],
])
  for (const id of ["katawaredoki", "horizon"])
    test(`the sun stands clear of the land at ${id} (${width}x${height})`, () => {
      const { top, sun } = landTowardSun(id, width, height);
      assert.ok(top < sun, `land ${top.toFixed(2)}°, sun ${sun.toFixed(2)}°`);
    });

test("no heap of clouds covers the setting or the rising sun", () => {
  for (const id of ["katawaredoki", "horizon"]) {
    const sun = drawnSun(at(id));
    const bearing = Math.atan2(sun.x, sun.z) / DEG;
    const elevation = Math.asin(sun.y) / DEG;
    for (const [b, base, width] of HEAPS) {
      const apart = Math.abs(((((b - bearing) % 360) + 540) % 360) - 180);
      assert.ok(apart > width / 2 + 1 || base > elevation + 4, `heap at ${b}°, ${id}`);
    }
  }
});

test("the ring of land closes on itself, and faces up", () => {
  const list = columns(2);
  const geometry = ring(list, 4, HILLS, hillHeight);
  const p = geometry.getAttribute("position");
  for (let row = 0; row <= 4; row++) {
    const first = row * list.length;
    const last = first + list.length - 1;
    for (const get of ["getX", "getY", "getZ"] as const)
      assert.equal(p[get](first), p[get](last));
  }
  const n = geometry.getAttribute("normal");
  for (let i = 0; i < n.count; i++) assert.ok(n.getY(i) > 0, `vertex ${i}`);
});

test("the woods are the same in every visit, and stand on the hills", () => {
  const a = plant(-48, 66, 300, 11);
  assert.deepEqual(a, plant(-48, 66, 300, 11));
  assert.equal(a.count, 300);
  for (let i = 0; i < a.count; i++) {
    const [x, y, z] = a.place.subarray(i * 4);
    assert.ok(Math.abs(y - (hillHeight(x, z) - 0.35)) < 1e-3);
  }
});

test("the height of the ground is read between its vertices", () => {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([0, 0, 0, 2, 2, 0, 0, 4, 4, 2, 6, 4]), 3),
  );
  const ground = groundOf(geometry);
  assert.equal(ground(0, 0), 0);
  assert.equal(ground(2, 4), 6);
  assert.equal(ground(1, 2), 3);
  assert.equal(ground(50, 50), 6, "past the edge it holds");
});

test("the birds go to roost little by little, never all at once", () => {
  const roost = (p: number) => roostAt(skyTimeOfDay(p), dawnAt(p));
  for (const id of ["arrival", "companion", "katawaredoki", "horizon"])
    assert.equal(roost(at(id)), 0, id);
  for (const id of ["constellations", "night-sky"]) assert.equal(roost(at(id)), 1, id);
  const steps = 14000; // a tenth of a hundredth of a screen each
  for (let i = 1; i <= steps; i++) {
    const step = Math.abs(roost(i / steps) - roost((i - 1) / steps));
    assert.ok(step < 0.03, `${step} at ${i / steps}`);
  }
});
