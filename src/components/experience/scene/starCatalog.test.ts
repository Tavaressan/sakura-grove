import assert from "node:assert/strict";
import { test } from "node:test";
import { QUALITY_PROFILES } from "../runtime/quality";
import {
  catalogStarAt,
  catalogStars,
  prominence,
  starColor,
} from "./starCatalog";

test("the catalog reads back the stars, the brightest first", () => {
  const stars = catalogStars();
  assert.ok(stars.length >= QUALITY_PROFILES.desktop.stars);
  for (let i = 1; i < stars.length; i++)
    assert.ok(stars[i].magnitude >= stars[i - 1].magnitude);
  // As mais brilhantes do céu: Sirius e Canopus.
  assert.ok(Math.abs(stars[0].magnitude + 1.46) < 0.03);
  assert.ok(Math.abs(stars[0].ra - 6.752) < 0.01);
  assert.ok(Math.abs(stars[0].dec + 16.72) < 0.01);
  assert.ok(Math.abs(stars[1].magnitude + 0.72) < 0.03);
  assert.ok(Math.abs(stars[1].dec + 52.7) < 0.01);
});

test("brightness and color follow the real ones", () => {
  // Gacrux é uma gigante vermelha; Mimosa, ao lado dela no Cruzeiro, é azul.
  const gacrux = catalogStarAt(12.519, -57.11)!;
  const mimosa = catalogStarAt(12.795, -59.69)!;
  const [red, , blue] = starColor(gacrux.color);
  assert.ok(red > 1.8 * blue);
  const [r, , b] = starColor(mimosa.color);
  assert.ok(b > 1.2 * r);
  assert.ok(prominence(mimosa.magnitude) > prominence(gacrux.magnitude));
  assert.equal(prominence(7), 0);
  assert.equal(prominence(-2), 1);
});
