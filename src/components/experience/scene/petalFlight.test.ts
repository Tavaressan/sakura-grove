import assert from "node:assert/strict";
import { test } from "node:test";
import { WAYPOINTS } from "../camera/waypoints";
import { FLIGHT, flightAt, flightShows, flyOn, riverLight } from "./petalFlight";

const at = (id: string) => WAYPOINTS.find((w) => w.id === id)!;

test("the petals are on the tree while he lies there, and all are in the sky at the stars", () => {
  const dusk = at("katawaredoki");
  assert.equal(flightAt(dusk.at), 0);
  assert.equal(flightAt(dusk.at + dusk.hold), 0, "they let go after the camera leaves");
  assert.equal(flightAt(at("constellations").at), 1);
  assert.equal(riverLight(0), 0);
  assert.equal(riverLight(1), 0, "the constellations keep the sky they had");
});

test("they are never seen from the other views", () => {
  for (const id of ["arrival", "grove", "profile", "wishes", "night-sky", "horizon"])
    assert.equal(flightShows(at(id).at), 0, id);
  assert.equal(flightShows(at("constellations").at), 1);
});

test("a jump to the constellations still plays the flight, at its pace", () => {
  let flight = 0;
  let seconds = 0;
  while (flight < 1 && seconds < 30) {
    flight = flyOn(flight, at("constellations").at, 1 / 60);
    seconds += 1 / 60;
  }
  assert.ok(Math.abs(seconds - FLIGHT) < 0.1, `${seconds}`);
});

test("scrolling back takes them to the tree; out of sight they are where they belong", () => {
  assert.ok(flyOn(0.8, at("katawaredoki").at, 1 / 60) < 0.8);
  assert.equal(flyOn(0.8, at("arrival").at, 1 / 60), 0);
  assert.equal(flyOn(0.2, at("horizon").at, 1 / 60), 1);
  assert.equal(flyOn(0.5, at("constellations").at, 0), 0.5);
});
