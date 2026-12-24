import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, visibleDomains } from "../../../content/tools";
import { skyRect, starPlaces } from "../scene/starPlaces";
import { largestTarget } from "./skyLayout";
import {
  nameRegion,
  showsToolNames,
  skyNames,
  type NamedDomain,
  type SkyName,
} from "./skyNames";

const DOMAINS: NamedDomain[] = visibleDomains(TOOLS).map((domain) => ({
  domain,
  tools: TOOLS.filter((t) => t.domain === domain).map(
    ({ slug, role, name }) => ({ slug, role, name }),
  ),
}));
const MAIN = TOOLS.filter((t) => t.role === "main").map((t) => t.slug);

// The bottom of the folded menu (76 px, measured in Chromium), a mouse or not.
const VIEWPORTS = [
  ["desktop", 1440, 900, 76, true],
  ["laptop", 1280, 720, 76, true],
  ["tablet", 820, 1180, 76, false],
  ["phone", 390, 844, 76, false],
  ["small phone", 360, 640, 76, false],
] as const;

function namesAt(
  width: number,
  height: number,
  header: number,
  mouse: boolean,
) {
  const sky = starPlaces(DOMAINS, width, height, header, largestTarget(mouse));
  assert.ok(sky, "no layout");
  const region = nameRegion(skyRect(width, height, header), width, height);
  const names = skyNames(
    DOMAINS,
    sky.stars,
    sky.figures,
    region,
    showsToolNames(width),
  );
  const at = new Map(sky.stars.map((s) => [s.slug, s]));
  const box = (n: SkyName) => ({
    key: n.key,
    x: at.get(n.anchor)!.sx + n.dx,
    y: at.get(n.anchor)!.sy + n.dy,
    w: n.width,
    h: n.height,
  });
  return { sky, region, names, box };
}
type Box = { key: string; x: number; y: number; w: number; h: number };
const overlap = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 &&
  Math.abs(a.y - b.y) < (a.h + b.h) / 2;

test("the main tools are the ones two or more projects back", () => {
  assert.equal(MAIN.length, 10);
  for (const t of TOOLS)
    assert.equal(t.role === "main", t.projects.length >= 2, t.slug);
});

for (const [label, width, height, header, mouse] of VIEWPORTS) {
  test(`every constellation is named, near its middle (${label})`, () => {
    const { sky, names, box } = namesAt(width, height, header, mouse);
    const domains = names.filter((n) => n.kind === "domain");
    assert.deepEqual(
      domains.map((n) => n.key),
      DOMAINS.map((d) => `domain:${d.domain}`),
    );
    for (const n of domains) {
      assert.equal(n.shown, "always");
      const { x, y, w, h } = box(n);
      const figure = sky.figures.find((f) => `domain:${f.domain}` === n.key)!;
      // A distância da caixa do nome à estrela mais próxima da figura.
      const nearest = Math.min(
        ...figure.spots.map((s) =>
          Math.hypot(
            Math.max(0, Math.abs(s.x - x) - w / 2),
            Math.max(0, Math.abs(s.y - y) - h / 2),
          ),
        ),
      );
      // Num celular de 360 px o céu é cheio: um nome pode ficar um pouco mais longe.
      assert.ok(nearest < (width < 375 ? 60 : 40), `${n.key} ${nearest.toFixed(0)} px away`);
    }
  });

  test(`names that show together never overlap, nor cover a star (${label})`, () => {
    const { sky, region, names, box } = namesAt(width, height, header, mouse);
    const domainOf = new Map(TOOLS.map((t) => [t.slug, t.domain]));
    const always = names.filter((n) => n.shown === "always").map(box);
    const groups = DOMAINS.map(({ domain }) =>
      names
        .filter(
          (n) =>
            n.shown === "constellation" && domainOf.get(n.key) === domain,
        )
        .map(box),
    );
    for (const group of groups) {
      const together = [...always, ...group];
      for (const [i, a] of together.entries()) {
        for (const b of together.slice(i + 1))
          assert.ok(!overlap(a, b), `${a.key} ${b.key}`);
        assert.ok(
          a.x - a.w / 2 >= region.left &&
            a.x + a.w / 2 <= region.right &&
            a.y - a.h / 2 >= region.top &&
            a.y + a.h / 2 <= region.bottom,
          `${a.key} off the sky`,
        );
        for (const f of sky.figures)
          for (const s of f.spots)
            assert.ok(
              !overlap(a, { key: "", x: s.x, y: s.y, w: 8, h: 8 }),
              `${a.key} covers a star of ${f.constellation}`,
            );
      }
    }
  });
}

test("a wide sky writes the main tools always, and the others when pointed at", () => {
  const { names } = namesAt(1440, 900, 76, true);
  const tools = names.filter((n) => n.kind === "tool");
  assert.deepEqual(
    tools.map((n) => n.key).sort(),
    TOOLS.map((t) => t.slug).sort(),
  );
  for (const n of tools)
    if (n.shown === "always") assert.ok(MAIN.includes(n.key), n.key);
  const always = tools.filter((n) => n.shown === "always").length;
  assert.ok(always >= 9, `${always} main tools named`);
});

test("a phone writes only the domains: the panel names the tools", () => {
  const { names } = namesAt(390, 844, 76, false);
  assert.ok(names.every((n) => n.kind === "domain"));
});
