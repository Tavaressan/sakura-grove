// The names written in the sky at #constellations: each constellation's domain, and the
// main tools beside their stars. Pure: Stars.tsx puts each name in the page, over its
// star, and the list (Constellations.tsx) holds the same text for assistive tech.

import type { Rect, SkyLayout } from "./skyLayout";

/** Type sizes, px; the same as `.sky-name` in globals.css. */
export const NAME_FONT = { tool: 12, domain: 16 } as const;
/** Width of a letter in em, a little over the widest of Inter and Cormorant Garamond. */
const EM = { tool: 0.6, domain: 0.56 } as const;
const LINE = 1.25;
/** Room round a name, px: the padding of its halo. */
const PAD = 3;
/** Step of the search for a place, px; and how far a name may lie from what it names. */
const GRID = 4;
const DOMAIN_REACH = 44;
const TOOL_REACH = 14;
/** A name under its group costs this much more than one over it, px: the sky reads downward. */
const BELOW = 6;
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
 * The names that fit. A constellation's domain is named first, then the main tools
 * (those that two or more projects back, D13), in drawing order; each name takes the
 * first of its places that lies inside `region`, clear of every star and of
 * the names already placed (the lines of a constellation are faint, and may run under one). A name with no such place is left out: on a small
 * screen, fewer show. `region` is the open sky above the card at the bottom.
 */
export function skyNames(
  domains: readonly NamedDomain[],
  layout: SkyLayout,
  region: Rect,
): SkyName[] {
  const at = new Map(layout.stars.map((s) => [s.slug, s]));
  const stars: Box[] = layout.stars.map((s) => ({
    cx: s.x,
    cy: s.y,
    w: STAR,
    h: STAR,
  }));
  const placed: Box[] = [];
  const names: SkyName[] = [];

  const free = (b: Box) =>
    inside(b, region) &&
    !stars.some((s) => overlaps(s, b)) &&
    !placed.some((p) => overlaps(p, b));
  const size = (text: string, kind: SkyName["kind"]) => ({
    w: text.length * NAME_FONT[kind] * EM[kind] + 2 * PAD,
    h: NAME_FONT[kind] * LINE + 2 * PAD,
  });
  /**
   * The free box nearest to `target` (the group of stars the name belongs to), within
   * `reach` px of it, searched on a grid.
   */
  const place = (
    key: string,
    kind: SkyName["kind"],
    text: string,
    anchor: string,
    target: Rect,
    reach: number,
  ) => {
    const star = at.get(anchor);
    if (!star) return;
    const { w, h } = size(text, kind);
    const x0 = (target.left + target.right) / 2;
    const y0 = (target.top + target.bottom) / 2;
    const spanX = (target.right - target.left) / 2 + w / 2 + reach;
    const spanY = (target.bottom - target.top) / 2 + h / 2 + reach;
    let best: { b: Box; cost: number } | null = null;
    for (let cx = x0 - spanX; cx <= x0 + spanX; cx += GRID)
      for (let cy = y0 - spanY; cy <= y0 + spanY; cy += GRID) {
        const b = { cx, cy, w, h };
        // How far the box is from the group's own box, px; a name over its group's
        // middle is farthest from none, so the search keeps to what is free.
        const gx = Math.max(
          0,
          Math.abs(cx - x0) - w / 2 - (target.right - target.left) / 2,
        );
        const gy = Math.max(
          0,
          Math.abs(cy - y0) - h / 2 - (target.bottom - target.top) / 2,
        );
        const cost = Math.hypot(gx, gy) + (cy > y0 ? BELOW : 0);
        if (gx > reach || gy > reach || (best && cost >= best.cost) || !free(b))
          continue;
        best = { b, cost };
      }
    if (!best) return;
    placed.push(best.b);
    names.push({
      key,
      kind,
      text,
      anchor,
      dx: best.b.cx - star.x,
      dy: best.b.cy - star.y,
      width: w,
      height: h,
    });
  };

  const around = (slugs: string[]): Rect | null => {
    const own = slugs.flatMap((s) => at.get(s) ?? []);
    if (own.length === 0) return null;
    return {
      left: Math.min(...own.map((s) => s.x)) - STAR / 2,
      right: Math.max(...own.map((s) => s.x)) + STAR / 2,
      top: Math.min(...own.map((s) => s.y)) - STAR / 2,
      bottom: Math.max(...own.map((s) => s.y)) + STAR / 2,
    };
  };

  // The domains, then the main tools, in drawing order.
  for (const { domain, tools } of domains) {
    const group = around(tools.map((t) => t.slug));
    if (group)
      place(
        `domain:${domain}`,
        "domain",
        domain,
        tools[0].slug,
        group,
        DOMAIN_REACH,
      );
  }
  for (const { tools } of domains)
    for (const { slug, role, name } of tools) {
      const star = around([slug]);
      if (role === "main" && name && star)
        place(slug, "tool", name, slug, star, TOOL_REACH);
    }
  return names;
}
