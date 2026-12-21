import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { sampleJourney, type CameraPose } from "./interpolate";
import {
  DESTINATIONS,
  JOURNEY_LENGTH,
  WAYPOINTS,
  waypointsFor,
} from "./waypoints";

// The tracks before: M03's (660svh, or 500svh with reduced motion) and M04's, before the
// horizon (1080svh, or 800svh). Each view's progress values, and so its scroll position,
// must not move.
const BEFORE = [
  {
    length: 660,
    reduced: 500,
    waypoints: {
      arrival: { at: 0, hold: 0.0825 },
      grove: { at: 0.27, hold: 0.0525 },
      profile: { at: 0.54, hold: 0.0525 },
      wishes: { at: 0.75, hold: 0.07 },
      companion: { at: 1, hold: 0 },
    } as Record<string, { at: number; hold: number }>,
  },
  {
    length: 1080,
    reduced: 800,
    waypoints: {
      katawaredoki: { at: 700 / 980, hold: 40 / 980 },
      constellations: { at: 1, hold: 0 },
    } as Record<string, { at: number; hold: number }>,
  },
];

// The heights of the track, as globals.css declares them.
const css = readFileSync(
  new URL("../../../app/globals.css", import.meta.url),
  "utf8",
);
const lengths = [...css.matchAll(/--journey-length:\s*(\d+)svh/g)].map(
  (m) => Number(m[1]),
);
const [length, reduced] = lengths;

/** Scroll position (svh from the top of the track) of a progress value. */
const scroll = (trackLength: number, progress: number) =>
  (trackLength - 100) * progress;

for (const before of BEFORE) {
  for (const [name, now, then] of [
    ["default", length, before.length],
    ["reduced motion", reduced, before.reduced],
  ] as const) {
    test(`the anchors of the ${before.length}svh track keep their scroll positions (${name})`, () => {
      for (const [id, old] of Object.entries(before.waypoints)) {
        const w = WAYPOINTS.find((w) => w.id === id);
        assert.ok(w, id);
        assert.ok(
          Math.abs(scroll(now, w.at) - scroll(then, old.at)) < 1e-9,
          `${id}: ${scroll(now, w.at)}svh, was ${scroll(then, old.at)}svh`,
        );
        // And where the camera leaves it, which places the wishes (globals.css).
        if (id === "companion") continue;
        assert.ok(
          Math.abs(
            scroll(now, w.at + w.hold) - scroll(then, old.at + old.hold),
          ) < 1e-9,
          `${id}: rest ends at ${scroll(now, w.at + w.hold)}svh`,
        );
      }
    });
  }
}

test("the constellations' content sits over their view, on both tracks", () => {
  // Its place is a share of the scroll, from the end of the track (globals.css).
  const rule = css.match(
    /\.constellations \{[^}]*top: calc\(\(var\(--journey-length\) - 100svh\) \* -([\d.]+)\)/,
  );
  assert.ok(rule, "the top of .constellations");
  const view = WAYPOINTS.find((w) => w.id === "constellations");
  assert.ok(view);
  assert.ok(Math.abs(1 - view.at - Number(rule[1])) < 1e-9);
});

test("the track is as long in the code as in globals.css", () => {
  assert.equal(length, JOURNEY_LENGTH);
});

test("#katawaredoki comes after the companion and before the constellations", () => {
  const ids = WAYPOINTS.map((w) => w.id);
  assert.deepEqual(ids.slice(-4), [
    "companion",
    "katawaredoki",
    "constellations",
    "horizon",
  ]);
});

test("#katawaredoki is in the navigation", () => {
  const page = readFileSync(
    new URL("../../../app/page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(page, /href="#katawaredoki"/);
});

test("the horizon ends the journey", () => {
  assert.equal(WAYPOINTS.at(-1)?.id, "horizon");
  assert.equal(WAYPOINTS.at(-1)?.at, 1);
});

test("#horizon is a destination, and the menu reaches it", () => {
  assert.ok(DESTINATIONS.some((d) => d.id === "horizon"));
  const page = readFileSync(
    new URL("../../../app/page.tsx", import.meta.url),
    "utf8",
  );
  assert.match(page, /href="#horizon"/);
});

test("#about is an alias inside the #horizon section", () => {
  const page = readFileSync(
    new URL("../../../app/page.tsx", import.meta.url),
    "utf8",
  );
  const section = page.match(/<section[^>]*id="horizon"[\s\S]*?<\/section>/);
  assert.ok(section, "the #horizon section");
  assert.match(section[0], /id="about"/);
  assert.match(section[0], /<BirdCredit/);
  assert.match(section[0], /href="https:\/\/github\.com\/Tavaressan\/sakura-grove"/);
});

test("reduced motion keeps a screen per destination, and no more than one spare", () => {
  assert.ok(reduced >= WAYPOINTS.length * 100);
  assert.ok(reduced <= (WAYPOINTS.length + 1) * 100);
});

// The wishes and the companion lie over the track up to a screen past the bird: the
// views after her start once they are gone.
for (const [name, track] of [
  ["default", length],
  ["reduced motion", reduced],
] as const) {
  test(`the views after the companion are a screen apart (${name})`, () => {
    const after = WAYPOINTS.slice(
      WAYPOINTS.findIndex((w) => w.id === "companion"),
    );
    for (let i = 1; i < after.length; i++) {
      const gap = scroll(track, after[i].at) - scroll(track, after[i - 1].at);
      assert.ok(gap >= 100 - 1e-9, `${after[i].id}: ${gap}svh`);
    }
  });
}

// The small sakura beside the rise (SMALL_SAKURAS in build_grove.py): its canopy reaches
// about 1.5 m from the trunk, and the companion view is 1.7 m from it.
test("the travel to #katawaredoki keeps out of the small sakura", () => {
  const companion = WAYPOINTS.find((w) => w.id === "companion");
  const dusk = WAYPOINTS.find((w) => w.id === "katawaredoki");
  assert.ok(companion && dusk);
  const pose: CameraPose = {
    position: [0, 0, 0],
    target: [0, 0, 0],
    fov: 0,
    minHfov: 0,
  };
  for (let i = 0; i <= 200; i++) {
    const p: number = companion.at + ((dusk.at - companion.at) * i) / 200;
    const [x, , z] = sampleJourney(p, pose).position;
    const d = Math.hypot(x - 7.6, z + 4.4);
    assert.ok(d >= 1.55, `${d.toFixed(2)} m from the trunk at ${p}`);
  }
});

// The trees around the rise (SMALL_SAKURAS and OPEN_TREES in build_grove.py): x, z and
// how far from the trunk their canopy reaches, with some room.
const NEAR_TREES = [
  [7.6, -4.4, 1.7],
  [9.6, 5.2, 2.1],
  [15.5, -2.2, 2],
  [15.2, -11.6, 4.5],
] as const;

for (const [name, aspect] of [
  ["wide", 1440 / 900],
  ["narrow", 390 / 844],
] as const) {
  test(`the travel to #horizon keeps over the rise and out of the trees (${name})`, () => {
    const waypoints = waypointsFor(aspect);
    const night = waypoints.find((w) => w.id === "constellations");
    assert.ok(night);
    const pose: CameraPose = {
      position: [0, 0, 0],
      target: [0, 0, 0],
      fov: 0,
      minHfov: 0,
    };
    let height = 0;
    for (let i = 0; i <= 200; i++) {
      const p: number = night.at + ((1 - night.at) * i) / 200;
      const [x, y, z] = sampleJourney(p, pose, waypoints).position;
      // Never down, and always well over the crown of the rise (2.2 m).
      assert.ok(y >= height && y > 3.5, `${y} m high at ${p}`);
      height = y;
      for (const [tx, tz, reach] of NEAR_TREES) {
        const d = Math.hypot(x - tx, z - tz);
        assert.ok(d >= reach, `${d.toFixed(2)} m from ${tx}, ${tz} at ${p}`);
      }
    }
  });
}
