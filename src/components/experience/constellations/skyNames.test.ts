import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, visibleDomains } from "../../../content/tools";
import { targetSizes } from "./skyLayout";
import {
  nameRegion,
  showsToolNames,
  skyNames,
  type NamedDomain,
} from "./skyNames";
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
  return {
    layout,
    region,
    names: skyNames(DOMAINS, layout, region, showsToolNames(width)),
  };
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
  const domains = (...of: string[]) => of.map((d) => `domain:${d}`);
  // A wide sky: seven domains, and the tools that have room beside them.
  assert.deepEqual(shown(VIEWPORTS[0]), [
    ...domains(
      "Languages",
      "Front end",
      "Back end",
      "AI",
      "Content",
      "Testing",
      "Agent tooling",
    ),
    "typescript",
    "kotlin",
    "nextjs",
    "react",
    "spring-boot",
    "docker",
    "github-actions",
  ]);
  // A phone writes only the domains: ten of them.
  assert.deepEqual(
    shown(VIEWPORTS[1]),
    domains(
      "Languages",
      "Front end",
      "Back end",
      "Data and messaging",
      "AI",
      "Cross-platform apps",
      "Embedded and hardware",
      "Cloud and delivery",
      "Testing",
      "Agent tooling",
    ),
  );
  // A small phone: eight, under the night camera D of #196.
  assert.deepEqual(
    shown(VIEWPORTS[2]),
    domains(
      "Languages",
      "Front end",
      "Data and messaging",
      "AI",
      "Embedded and hardware",
      "Cloud and delivery",
      "Content",
      "Testing",
    ),
  );
});

for (const [label, width, height, header, mouse] of VIEWPORTS) {
  test(`each domain's name touches its group, on the same side for all (${label})`, () => {
    const { layout, names } = namesAt(width, height, header, mouse);
    const sides = new Set<string>();
    for (const n of names.filter((m) => m.kind === "domain")) {
      const domain = n.key.slice("domain:".length);
      const slugs = DOMAINS.find((d) => d.domain === domain)!.tools.map(
        (t) => t.slug,
      );
      const group = layout.stars.filter((s) => slugs.includes(s.slug));
      const anchor = layout.stars.find((s) => s.slug === n.anchor)!;
      const cy = anchor.y + n.dy;
      const over = Math.min(...group.map((s) => s.sy)) - (cy + n.height / 2);
      const under = cy - n.height / 2 - Math.max(...group.map((s) => s.sy));
      // The gap to the nearer edge of the group, px.
      assert.ok(Math.max(over, under) < 12, `${n.key} apart`);
      sides.add(over > under ? "over" : "under");
      // Within the group's width, give or take its name's overhang.
      const cx = anchor.x + n.dx;
      assert.ok(
        cx > Math.min(...group.map((s) => s.sx)) - n.width &&
          cx < Math.max(...group.map((s) => s.sx)) + n.width,
        `${n.key} beside`,
      );
    }
    assert.equal(sides.size, 1);
  });
}
