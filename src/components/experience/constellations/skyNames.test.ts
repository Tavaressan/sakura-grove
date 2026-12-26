import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { domainName } from "../../../content/localized";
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

type Locale = Parameters<typeof domainName>[1];
const domainsIn = (locale: Locale): NamedDomain[] =>
  visibleDomains(TOOLS).map((domain) => ({
    domain,
    label: domainName(domain, locale),
    tools: TOOLS.filter((t) => t.domain === domain).map(
      ({ slug, role, name }) => ({ slug, role, name }),
    ),
  }));
const DOMAINS = domainsIn("en");
const MAIN = TOOLS.filter((t) => t.role === "main").map((t) => t.slug);

// The bottom of the folded menu (76 px, measured in Chromium), a mouse or not.
// The last: how many of the eleven constellations have room for their name.
const VIEWPORTS = [
  ["desktop", 1440, 900, 76, true, 11],
  ["laptop", 1280, 720, 76, true, 11],
  ["tablet", 820, 1180, 76, false, 11],
  ["phone", 390, 844, 76, false, 11],
  ["small phone", 360, 640, 76, false, 8],
] as const;
const SCREENS = VIEWPORTS.flatMap((v) => [
  [...v, "en"] as const,
  [...v, "pt"] as const,
]);

function namesAt(
  width: number,
  height: number,
  header: number,
  mouse: boolean,
  locale: Locale = "en",
) {
  const sky = starPlaces(DOMAINS, width, height, header, largestTarget(mouse));
  assert.ok(sky, "no layout");
  const region = nameRegion(skyRect(width, height, header), width, height);
  const names = skyNames(
    domainsIn(locale),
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

for (const [label, width, height, header, mouse, room, locale] of SCREENS) {
  test(`each constellation's name is beside it, and beside no other (${label}, ${locale})`, () => {
    const { sky, names, box } = namesAt(width, height, header, mouse, locale);
    const domains = names.filter((n) => n.kind === "domain");
    assert.ok(domains.length >= room, `${domains.length} named`);
    for (const n of domains) {
      assert.equal(n.shown, "always");
      const { x, y, w, h } = box(n);
      // Da caixa do nome à estrela mais próxima de uma figura.
      const away = (figure: (typeof sky.figures)[number]) =>
        Math.min(
          ...figure.spots.map((s) =>
            Math.hypot(
              Math.max(0, Math.abs(s.x - x) - w / 2),
              Math.max(0, Math.abs(s.y - y) - h / 2),
            ),
          ),
        );
      const own = away(
        sky.figures.find((f) => `domain:${f.domain}` === n.key)!,
      );
      assert.ok(own < 40, `${n.key} ${own.toFixed(0)} px away`);
      for (const figure of sky.figures)
        assert.ok(
          own <= away(figure) + 3,
          `${n.key} is nearer ${figure.constellation}`,
        );
    }
  });

  test(`names that show together never overlap, nor cover a star (${label}, ${locale})`, () => {
    const { sky, region, names, box } = namesAt(
      width,
      height,
      header,
      mouse,
      locale,
    );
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

test("a wide sky has room for the names of all the tools of a constellation", () => {
  const { names } = namesAt(1440, 900, 76, true);
  const tools = names.filter((n) => n.kind === "tool");
  assert.deepEqual(
    tools.map((n) => n.key).sort(),
    TOOLS.map((t) => t.slug).sort(),
  );
  const alone = tools.filter((n) => n.shown === "alone").map((n) => n.key);
  assert.ok(alone.length <= 2, `${alone}`);
});

test("at rest only the domains are named: the rest waits for its constellation to be lit", () => {
  const { names } = namesAt(1440, 900, 76, true);
  for (const n of names)
    assert.equal(n.shown === "always", n.kind === "domain", n.key);
  const css = readFileSync(
    new URL("../../../app/globals.css", import.meta.url),
    "utf8",
  );
  assert.match(
    css,
    /\.sky-tool\[data-shown\] \{\s*--named: 0;/,
  );
});

test("a phone writes only the domains: the panel names the tools", () => {
  const { names } = namesAt(390, 844, 76, false);
  assert.ok(names.every((n) => n.kind === "domain"));
});

// Uma transição sobre `--sky-out`, que muda a cada quadro, recomeça a cada quadro.
test("what follows the camera in the sky has no transition", () => {
  const css = readFileSync(
    new URL("../../../app/globals.css", import.meta.url),
    "utf8",
  );
  const rules = [...css.matchAll(/\{([^{}]*var\(--sky-out[^{}]*)\}/g)];
  assert.ok(rules.length >= 2);
  for (const [, rule] of rules) {
    assert.match(rule, /opacity: [^;]*var\(--sky-out/);
    assert.doesNotMatch(rule, /transition:[^;]*\b(opacity|all)\b/);
  }
});
