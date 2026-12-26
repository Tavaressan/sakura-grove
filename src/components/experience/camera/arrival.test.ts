import assert from "node:assert/strict";
import { test } from "node:test";
import { TEXTS } from "../../../i18n/texts";
import { captionAt, hasArrived, passes, restsAt } from "./arrival";
import { snapToWaypoint } from "./interpolate";
import { WAYPOINTS } from "./waypoints";

const waypoint = (id: string) => {
  const w = WAYPOINTS.find((w) => w.id === id);
  assert.ok(w, id);
  return w;
};

const PROFILE = waypoint("profile");
const WISHES = waypoint("wishes");

test("the camera has not reached the papers on its way from the profile", () => {
  const leaves = PROFILE.at + PROFILE.hold;
  for (const share of [0, 0.25, 0.5, 0.75, 0.85]) {
    const p = leaves + (WISHES.at - leaves) * share;
    assert.equal(hasArrived("wishes", p), false, `at ${share} of the way`);
  }
});

test("it has, at the papers and from there on", () => {
  for (const p of [
    WISHES.at,
    WISHES.at + WISHES.hold,
    waypoint("companion").at,
  ]) {
    assert.equal(hasArrived("wishes", p), true);
  }
  // Reduced motion: the camera jumps to the papers.
  assert.equal(hasArrived("wishes", snapToWaypoint(WISHES.at - 0.01)), true);
});

test("the camera has left the papers before it reaches the bird, and does not return", () => {
  const bird = WAYPOINTS.find((w) => w.id === "companion")!;
  assert.equal(restsAt("wishes", WISHES.at + WISHES.hold), true);
  for (let p = bird.at; p <= 1; p += 0.01)
    assert.equal(restsAt("wishes", p), false, `at ${p}`);
});

test("the captions show while the camera rests on the grove and the profile", () => {
  for (const id of ["grove", "profile"]) {
    const w = waypoint(id);
    assert.equal(captionAt(w.at, false), id);
    assert.equal(captionAt(w.at + w.hold, false), id);
    assert.equal(captionAt(w.at + w.hold + 0.01, false), null);
    assert.equal(captionAt(snapToWaypoint(w.at + 0.02), true), id);
  }
  for (const id of [
    "arrival",
    "wishes",
    "companion",
    "katawaredoki",
    "horizon",
  ]) {
    assert.equal(captionAt(waypoint(id).at, false), null, id);
  }
});

test("the captions say what the content says", () => {
  const { grove, profile } = TEXTS.en.captions;
  assert.equal(
    grove.replaceAll("\u00a0", " "),
    "Rust services, Java APIs, ESP32 firmware.",
  );
  assert.equal(profile, "Every project starts with something worth noticing.");
});

// Os links dos papéis só se movem entre as paradas vizinhas (scene/Tanabata.tsx).
test("the camera passes a view from the stop before it to the one after", () => {
  const i = WAYPOINTS.findIndex((w) => w.id === "wishes");
  const [before, after] = [WAYPOINTS[i - 1].at, WAYPOINTS[i + 1].at];
  for (const p of [before, WAYPOINTS[i].at, after]) assert.equal(passes("wishes", p), true, `at ${p}`);
  for (const p of [0, before - 0.001, after + 0.001, 1]) assert.equal(passes("wishes", p), false, `at ${p}`);
});
