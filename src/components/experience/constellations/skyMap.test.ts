import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, visibleDomains } from "../../../content/tools";
import { skyDirection, SIDEREAL_TIME } from "../scene/skyTurn";
import { catalogStarAt } from "../scene/starCatalog";
import { FIGURES, linesOf, starOf } from "./skyMap";

const DOMAINS = visibleDomains(TOOLS);

test("every domain has a constellation of its own, and every tool a star of it", () => {
  assert.deepEqual(Object.keys(FIGURES).sort(), [...DOMAINS].sort());
  const names = DOMAINS.map((d) => FIGURES[d].constellation);
  assert.equal(new Set(names).size, names.length);
  for (const domain of DOMAINS) {
    const { tools, stars } = FIGURES[domain];
    const slugs = TOOLS.filter((t) => t.domain === domain).map((t) => t.slug);
    assert.deepEqual(Object.keys(tools).sort(), slugs.sort(), domain);
    const used = Object.values(tools);
    assert.equal(new Set(used).size, used.length, `${domain} repeats a star`);
    for (const letter of used) assert.ok(stars[letter], `${domain} ${letter}`);
  }
});

test("no star is invented: each is in the Bright Star Catalogue, where the map says", () => {
  for (const [domain, { stars }] of Object.entries(FIGURES))
    for (const [letter, [ra, dec]] of Object.entries(stars))
      assert.ok(catalogStarAt(ra, dec), `${domain} ${letter}`);
});

test("the lines join stars of the figure, and every tool's star is on one", () => {
  for (const [domain, figure] of Object.entries(FIGURES)) {
    const joined = new Set(linesOf(figure).flat());
    for (const letter of joined) assert.ok(figure.stars[letter], domain);
    for (const letter of Object.values(figure.tools))
      assert.ok(joined.has(letter), `${domain} ${letter}`);
  }
});

const DEG = Math.PI / 180;
/** Altura e azimute (graus, do norte pelo leste) pela trigonometria esférica, em São Paulo. */
function horizontal(ra: number, dec: number) {
  const latitude = -23.5 * DEG;
  const h = (SIDEREAL_TIME - ra) * 15 * DEG;
  const d = dec * DEG;
  const up = Math.asin(
    Math.sin(latitude) * Math.sin(d) +
      Math.cos(latitude) * Math.cos(d) * Math.cos(h),
  );
  const around = Math.atan2(
    -Math.cos(d) * Math.sin(h),
    Math.sin(d) * Math.cos(latitude) -
      Math.cos(d) * Math.sin(latitude) * Math.cos(h),
  );
  return { up: up / DEG, around: (around / DEG + 360) % 360 };
}

test("each star is where São Paulo sees it: the south is -X, the east +Z", () => {
  for (const { stars } of Object.values(FIGURES))
    for (const [ra, dec] of Object.values(stars)) {
      const { x, y, z } = skyDirection(ra, dec);
      const { up, around } = horizontal(ra, dec);
      assert.ok(Math.abs(Math.asin(y) / DEG - up) < 1e-6);
      // Do norte (+X) para o leste (+Z).
      const azimuth = (Math.atan2(z, x) / DEG + 360) % 360;
      assert.ok(Math.abs(azimuth - around) < 1e-6, `${azimuth} ${around}`);
    }
});

test("the Southern Cross stands high, to the east of the south", () => {
  const { stars } = FIGURES["Data and messaging"];
  for (const [ra, dec] of Object.values(stars)) {
    const { up, around } = horizontal(ra, dec);
    assert.ok(up > 35 && up < 55, `${up}° high`);
    assert.ok(around > 145 && around < 170, `at ${around}°`);
  }
  // As Guardas (Alfa e Beta do Centauro) vêm depois dela, mais a leste e mais baixas.
  const { α } = FIGURES["Cloud and delivery"].stars;
  assert.ok(horizontal(...α).up < horizontal(...stars.α).up);
  assert.ok(horizontal(...α).around < horizontal(...stars.α).around);
});

test("the panel names the star", () => {
  assert.equal(starOf("Languages", "kotlin"), "Avior, ε Carinae");
  assert.equal(starOf("AI", "ollama"), "γ Chamaeleontis");
  assert.equal(starOf("AI", "kotlin"), null);
});
