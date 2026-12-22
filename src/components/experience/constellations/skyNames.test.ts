import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, visibleDomains } from "../../../content/tools";
import { targetSizes } from "./skyLayout";
import { nameRegion, skyNames, type NamedDomain } from "./skyNames";
import { skyRect, starPlaces } from "../scene/starPlaces";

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
  ["phone", 390, 844, 76, false],
  ["small phone", 360, 640, 76, false],
] as const;

function namesAt(
  width: number,
  height: number,
  header: number,
  mouse: boolean,
) {
  const layout = starPlaces(
    DOMAINS,
    width,
    height,
    header,
    targetSizes(mouse),
  )!;
  const sky = skyRect(width, height, header);
  const region = nameRegion(sky, width, height);
  return { layout, region, names: skyNames(DOMAINS, layout, region) };
}

test("the main tools are the ones two or more projects back", () => {
  assert.equal(MAIN.length, 10);
  for (const t of TOOLS)
    assert.equal(t.role === "main", t.projects.length >= 2, t.slug);
});

for (const [label, width, height, header, mouse] of VIEWPORTS) {
  test(`the names of the sky at ${label} stay apart and in the open sky`, () => {
    const { region, names } = namesAt(width, height, header, mouse);
    const boxes = names.map((n) => n.key);
    assert.equal(new Set(boxes).size, boxes.length);
    for (const n of names) {
      assert.ok(n.kind === "domain" || MAIN.includes(n.key), n.key);
      const a = names.find((m) => m.key === n.key)!;
      assert.ok(Number.isFinite(a.dx + a.dy));
    }
    assert.ok(region.bottom > region.top);
  });
}

test("which names show at each size", () => {
  const shown = (v: (typeof VIEWPORTS)[number]) =>
    namesAt(v[1], v[2], v[3], v[4]).names.map((n) => n.key);
  const domains = DOMAINS.map((d) => `domain:${d.domain}`);
  const without = (...gone: string[]) =>
    domains.filter((d) => !gone.includes(d.slice(7)));
  // A wide sky: every domain, and eight of the ten main tools.
  assert.deepEqual(shown(VIEWPORTS[0]), [
    ...domains,
    "typescript",
    "kotlin",
    "java",
    "nextjs",
    "react",
    "spring-boot",
    "postgresql",
    "docker",
  ]);
  // A phone: Content gives way, and the tools that need most room.
  assert.deepEqual(shown(VIEWPORTS[1]), [
    ...without("Content"),
    "kotlin",
    "java",
    "nextjs",
    "react",
    "postgresql",
    "docker",
    "github-actions",
  ]);
  // A small phone: the sky is short, so two domains give way.
  assert.deepEqual(shown(VIEWPORTS[2]), [
    ...without("Front end", "Cross-platform apps"),
    "kotlin",
    "java",
    "nextjs",
    "react",
    "postgresql",
    "docker",
    "github-actions",
  ]);
});
