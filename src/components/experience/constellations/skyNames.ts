// The names written in the sky at #constellations: each constellation's domain, and the
// main tools beside their stars. Pure: Stars.tsx puts each name in the page, over its
// star, and the list (Constellations.tsx) holds the same text for assistive tech.

import type { Rect, SkyLayout } from "./skyLayout";

/** Type sizes, px; the same as `.sky-name` in globals.css. */
export const NAME_FONT = { tool: 12, domain: 16, phoneDomain: 14 } as const;
/** Width of a letter in em, a little over the widest of Inter and Cormorant Garamond. */
const EM = { tool: 0.6, domain: 0.56 } as const;
const LINE = 1.25;
/** Room round a name, px: the padding of its halo. */
const PAD = 3;
/** Room between a name and what it names, px. */
const GAP = 5;
/** Step of a domain's name along its group, px. */
const SLIDE = 6;
/** The star's own glow, px: a name never lies over it. */
const STAR = 12;

const SCREEN_MARGIN = 8;
/** How far past the stars' sky a name may reach, sideways and down, px. */
const REACH = 120;
const REACH_DOWN = 80;
/** The most the card of the introduction takes from the bottom, px. */
const CARD = 190;

/**
 * Where the names may lie: the open sky of the stars, a little wider and lower, where the
 * far trees and the near ones are dark. Under the menu, above the card of the
 * introduction at the bottom, and inside the screen.
 */
export function nameRegion(sky: Rect, width: number, height: number): Rect {
  return {
    left: Math.max(SCREEN_MARGIN, sky.left - REACH),
    right: Math.min(width - SCREEN_MARGIN, sky.right + REACH),
    top: sky.top,
    bottom: Math.min(sky.bottom + REACH_DOWN, height - CARD),
  };
}

/** A phone's sky is too small for the tools' names beside the domains': from this width on. */
export const showsToolNames = (width: number) => width >= 640;

export type SkyName = {
  /** `slug` of a tool, or `domain:<name>` of a constellation. */
  key: string;
  kind: "tool" | "domain";
  text: string;
  /** The star whose place the name follows. */
  anchor: string;
  /** Center of the name from its anchor star, px. */
  dx: number;
  dy: number;
  width: number;
  height: number;
};

export type NamedDomain = {
  domain: string;
  /** Its name in the language of the page, if it is not `domain`. */
  label?: string;
  tools: readonly {
    slug: string;
    role: "main" | "supporting";
    name?: string;
  }[];
};

type Box = { cx: number; cy: number; w: number; h: number };

const overlaps = (a: Box, b: Box) =>
  Math.abs(a.cx - b.cx) < (a.w + b.w) / 2 &&
  Math.abs(a.cy - b.cy) < (a.h + b.h) / 2;

const inside = (b: Box, region: Rect) =>
  b.cx - b.w / 2 >= region.left &&
  b.cx + b.w / 2 <= region.right &&
  b.cy - b.h / 2 >= region.top &&
  b.cy + b.h / 2 <= region.bottom;

/**
 * The names that fit. Each domain is named on one side of its group, touching it, the
 * same side for every domain of a screen (under the groups or over them, whichever
 * names more): centered on the group, or slid along its edge where something is in the
 * way, and left out when there is no place on that side, so a name is never in doubt.
 * Each main tool (two or more projects back it, D13) is named to the right of its
 * star, or to the left, if `tools` is on (a phone's sky is too small for them). A name
 * takes a place only inside `region`, clear of every star and of the names already
 * placed (the lines of a constellation are faint, and may run under one). `region` is
 * the open sky above the card at the bottom. The stars are taken where they are drawn.
 */
export function skyNames(
  domains: readonly NamedDomain[],
  layout: SkyLayout,
  region: Rect,
  tools = true,
): SkyName[] {
  const below = namesOn("below", domains, layout, region, tools);
  const above = namesOn("above", domains, layout, region, tools);
  // The same side for every domain of a screen: the one that names more of them.
  const count = (names: SkyName[]) =>
    names.filter((n) => n.kind === "domain").length;
  return count(above) > count(below) ? above : below;
}

function namesOn(
  side: "above" | "below",
  domains: readonly NamedDomain[],
  layout: SkyLayout,
  region: Rect,
  tools: boolean,
): SkyName[] {
  const at = new Map(layout.stars.map((s) => [s.slug, s]));
  const stars: Box[] = layout.stars.map((s) => ({
    cx: s.sx,
    cy: s.sy,
    w: STAR,
    h: STAR,
  }));
  const placed: Box[] = [];
  const names: SkyName[] = [];

  const free = (b: Box) =>
    inside(b, region) &&
    !stars.some((s) => overlaps(s, b)) &&
    !placed.some((p) => overlaps(p, b));
  // On a phone the domains are written smaller (globals.css).
  const font = (kind: SkyName["kind"]) =>
    kind === "domain" && !tools ? NAME_FONT.phoneDomain : NAME_FONT[kind];
  const size = (text: string, kind: SkyName["kind"]) => ({
    w: text.length * font(kind) * EM[kind] + 2 * PAD,
    h: font(kind) * LINE + 2 * PAD,
  });
  const place = (
    key: string,
    kind: SkyName["kind"],
    text: string,
    anchor: string,
    candidates: (w: number, h: number) => [number, number][],
  ) => {
    const star = at.get(anchor);
    if (!star) return;
    const { w, h } = size(text, kind);
    for (const [cx, cy] of candidates(w, h)) {
      const b = { cx, cy, w, h };
      if (!free(b)) continue;
      placed.push(b);
      names.push({
        key,
        kind,
        text,
        anchor,
        dx: cx - star.x,
        dy: cy - star.y,
        width: w,
        height: h,
      });
      return;
    }
  };

  for (const { domain, label = domain, tools: own } of domains) {
    const drawn = own.flatMap((t) => at.get(t.slug) ?? []);
    if (drawn.length === 0) continue;
    const left = Math.min(...drawn.map((s) => s.sx));
    const right = Math.max(...drawn.map((s) => s.sx));
    const edge =
      side === "below"
        ? Math.max(...drawn.map((s) => s.sy)) + STAR / 2
        : Math.min(...drawn.map((s) => s.sy)) - STAR / 2;
    place(`domain:${domain}`, "domain", label, own[0].slug, (w, h) => {
      const y = side === "below" ? edge + GAP + h / 2 : edge - GAP - h / 2;
      const mid = (left + right) / 2;
      // Over the group's width: the name may overhang it by half its own.
      const reach = (right - left) / 2 + w / 2 + 6;
      const spots: [number, number][] = [[mid, y]];
      for (let d = SLIDE; d <= reach; d += SLIDE)
        spots.push([mid - d, y], [mid + d, y]);
      return spots;
    });
  }

  if (!tools) return names;
  const gap = STAR / 2 + GAP;
  for (const { tools: own } of domains)
    for (const { slug, role, name } of own) {
      const star = at.get(slug);
      if (role !== "main" || !name || !star) continue;
      place(slug, "tool", name, slug, (w) => [
        [star.sx + gap + w / 2, star.sy],
        [star.sx - gap - w / 2, star.sy],
      ]);
    }
  return names;
}
