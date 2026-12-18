import assert from "node:assert/strict";
import { test } from "node:test";
import { Color } from "three";
import { atTimeOfDay, LIGHT, mixDay } from "./dusk";
import { GOLDEN_HOUR } from "./timeOfDay";

const luminance = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/** The light the grove gets at a time of day: the sky's and the sun's (or moon's). */
function light(time: number) {
  const c = new Color();
  const sky =
    luminance(mixDay(c, LIGHT.sky, time)) *
    atTimeOfDay(time, ...LIGHT.skyIntensity);
  const sun =
    luminance(mixDay(c, LIGHT.sun, time)) *
    atTimeOfDay(time, ...LIGHT.sunIntensity);
  return sky + sun;
}

test("the moonlight shows the character on a phone, and it is still night", () => {
  const share = light(1) / light(0);
  // Measured on phone captures (docs/review/night-phone): at 7% of the afternoon's
  // light the character was darker than the grass around him.
  assert.ok(share >= 0.15, `night light ${share.toFixed(3)} of the afternoon's`);
  assert.ok(share <= 0.3, `night light ${share.toFixed(3)} of the afternoon's`);
  assert.ok(light(1) < light(GOLDEN_HOUR), "darker than the golden hour");
});
