import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  LineBasicMaterial,
  MathUtils,
  PointsMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Camera,
  type LineSegments,
  type Texture,
} from "three";
import { CONSTELLATIONS_ID, toolStarId } from "../constellations/ids";
import { jitter, targetSizes } from "../constellations/skyLayout";
import {
  nameRegion,
  showsToolNames,
  skyNames,
  type NamedDomain,
} from "../constellations/skyNames";
import { motionPaused } from "../runtime/motion";
import { PRECISE_POINTER } from "../runtime/pointer";
import type { QualityProfile } from "../runtime/quality";
import { drawnStars } from "./dusk";
import { isToolLit, starCue } from "./selectedTool";
import { StarReflection } from "./StarReflection";
import {
  headerBottom,
  placeOnScreen,
  SKY_RADIUS,
  skyRect,
  starPlaces,
  type OnScreen,
} from "./starPlaces";

/** World size of a star's glow: the main tools are the brighter stars (D13). */
const SIZE = { main: 5.2, supporting: 3.6 };
const GROWTH = 0.6;
const DIM = { main: new Color("#dfe5f7"), supporting: new Color("#9fb0d8") };
const BRIGHT = new Color("#fff4d6");
const LINE = new Color("#c8d3f0");
/** Opacity of the lines of a constellation, at rest and lit. */
const LINE_REST = 0.16;
const LINE_LIT = 0.7;
/** Seconds to brighten fully. */
const BRIGHTEN_TIME = 0.4;
/** How far the stars come out before their rings pulse. */
const STARS_OUT = 0.95;
/** Size of a background star, px. */
const DOT = 1.6;

/**
 * No two stars alike: each is a little larger or smaller, and a little dimmer, than its
 * role says, by amounts that stay the same for a tool on every visit.
 */
const varied = (slug: string, role: "main" | "supporting") => ({
  size: SIZE[role] * (1 + 0.22 * jitter(slug, 3)),
  tint: DIM[role]
    .clone()
    .multiplyScalar(0.86 + 0.14 * ((jitter(slug, 4) + 1) / 2)),
});

/** A soft round glow, bright in the middle: every star is one. */
let glowTexture: Texture | null = null;
function glow() {
  if (glowTexture) return glowTexture;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d")!;
  const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.14, "rgba(255,255,255,0.9)");
  gradient.addColorStop(0.32, "rgba(255,255,255,0.22)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 64, 64);
  glowTexture = new CanvasTexture(canvas);
  return glowTexture;
}

type Star = {
  sprite: Sprite;
  /** Where its button lies: the middle of the target, which the star is drawn off. */
  center: Vector3;
  /** Where the star is drawn: its ring goes around it. */
  drawn: Vector3;
  slug: string;
  size: number;
  dim: Color;
  glow: number;
  /** The list item of its button, which the variables are set on. */
  item: HTMLElement | null;
  /** Where its button was last placed, px (rounded), and its ring off it. */
  x: number;
  y: number;
  ringX: number;
  ringY: number;
};
/** A name written in the sky: its element follows its anchor star. */
type Label = {
  el: HTMLElement;
  anchor: string;
  dx: number;
  dy: number;
  x: number;
  y: number;
};
type Lines = { line: LineSegments; slugs: readonly string[]; glow: number };

/** Toward bright while its tool is pointed at or selected, and back. */
const toward = (now: number, lit: boolean, seconds: number) => {
  const step = seconds / BRIGHTEN_TIME;
  return now + MathUtils.clamp((lit ? 1 : 0) - now, -step, step);
};

/** Sized and colored by how far the stars are out and how lit it is. */
function brighten(star: Star, out: number, seconds: number) {
  star.glow = toward(star.glow, isToolLit(star.slug), seconds);
  star.sprite.visible = out > 0;
  star.sprite.scale.setScalar(star.size * out * (1 + GROWTH * star.glow));
  (star.sprite.material as SpriteMaterial).color
    .copy(star.dim)
    .lerp(BRIGHT, star.glow);
}

const onScreen: OnScreen = { x: 0, y: 0, ringX: 0, ringY: 0, front: false };

/**
 * Lays the button of a star over its target, and its ring around the star (globals.css).
 * Returns whether the star is on screen.
 */
function placeButton(
  star: Star,
  camera: Camera,
  size: { width: number; height: number },
) {
  const { x, y, ringX, ringY, front } = placeOnScreen(
    star.center,
    star.drawn,
    camera,
    size.width,
    size.height,
    onScreen,
  );
  // Every frame: the style is written only when the place changes.
  if (star.item && (x !== star.x || y !== star.y)) {
    star.x = x;
    star.y = y;
    star.item.style.setProperty("--x", x + "px");
    star.item.style.setProperty("--y", y + "px");
  }
  if (star.item && (ringX !== star.ringX || ringY !== star.ringY)) {
    star.ringX = ringX;
    star.ringY = ringY;
    star.item.style.setProperty("--ring-x", ringX + "px");
    star.item.style.setProperty("--ring-y", ringY + "px");
  }
  return front && x > 0 && x < size.width && y > 0 && y < size.height;
}

/** A stable pseudo-random sequence: the background stars do not move between visits. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/** Background stars over the whole sky above the hills, a little beyond the tool stars. */
function decorativeGeometry(count: number) {
  const next = random(81);
  const positions: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < count; i++) {
    // Even over the dome: the sine of the height is uniform.
    const up = Math.asin(MathUtils.lerp(Math.sin(0.05), 1, next()));
    const around = next() * Math.PI * 2;
    const r = SKY_RADIUS * 1.04;
    positions.push(
      Math.cos(up) * Math.sin(around) * r,
      Math.sin(up) * r,
      -Math.cos(up) * Math.cos(around) * r,
    );
    const light = 0.25 + 0.55 * next() ** 2;
    colors.push(light * 0.85, light * 0.9, light);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

const readHeaderBottom = (header: Element) =>
  headerBottom(
    getComputedStyle(header).position,
    header.getBoundingClientRect(),
  );

/** The bottom of the menu, which the buttons stay under. */
function useHeaderBottom() {
  // The scene renders only in the browser.
  const [bottom, setBottom] = useState(() => {
    const header = document.querySelector(".site-header");
    return header ? readHeaderBottom(header) : 0;
  });
  useEffect(() => {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const observer = new ResizeObserver(() =>
      setBottom(readHeaderBottom(header)),
    );
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return bottom;
}

/** Whether the primary pointer is precise (the targets then hug the stars), kept up as it changes (a tablet's keyboard). */
function usePrecisePointer() {
  const [precise, setPrecise] = useState(
    () => window.matchMedia(PRECISE_POINTER).matches,
  );
  useEffect(() => {
    const query = window.matchMedia(PRECISE_POINTER);
    const change = () => setPrecise(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);
  return precise;
}

/**
 * The tool stars, one per tool, in constellations by domain, with background stars
 * around them. The scene holds no tool text: it places each button of the
 * #constellations list over its star, and a star and its constellation's lines
 * brighten while its tool is pointed at or selected (scene/selectedTool.ts). The lake
 * mirrors them (StarReflection.tsx). The names are page text too: the list holds the
 * elements of the domains and of the main tools, and this places the ones that fit
 * (constellations/skyNames.ts), each following its star, as sharp as the page.
 */
export function Stars({
  constellations,
  quality,
}: {
  constellations: readonly NamedDomain[];
  /** How many background stars to draw, and how the lake mirrors them. */
  quality: QualityProfile;
}) {
  const decorative = quality.decorativeStars;
  const size = useThree((s) => s.size);
  const header = useHeaderBottom();
  const precise = usePrecisePointer();
  // Laid out for this viewport, as the camera frames it at #constellations.
  const sky = useMemo(
    () =>
      starPlaces(
        constellations,
        size.width,
        size.height,
        header,
        targetSizes(precise),
      ),
    [constellations, size.width, size.height, header, precise],
  );
  // Which names fit at this size, and where, from the star they follow.
  const names = useMemo(
    () =>
      sky
        ? skyNames(
            constellations,
            sky,
            nameRegion(
              skyRect(size.width, size.height, header),
              size.width,
              size.height,
            ),
            showsToolNames(size.width),
          )
        : [],
    [constellations, sky, size.width, size.height, header],
  );
  const roles = useMemo(
    () =>
      new Map(
        constellations.flatMap((d) => d.tools.map((t) => [t.slug, t.role])),
      ),
    [constellations],
  );
  const lineGeometries = useMemo(() => {
    if (!sky) return [];
    const at = new Map(sky.stars.map((s) => [s.slug, s.drawn]));
    return constellations.flatMap(({ domain, tools }) => {
      const pairs = sky.lines.filter(([a]) => tools.some((t) => t.slug === a));
      if (pairs.length === 0) return [];
      const geometry = new BufferGeometry().setFromPoints(
        pairs.flatMap(([a, b]) => [at.get(a)!, at.get(b)!]),
      );
      return [{ domain, geometry, slugs: tools.map((t) => t.slug) }];
    });
  }, [constellations, sky]);
  const background = useMemo(
    () => decorativeGeometry(decorative),
    [decorative],
  );
  useEffect(() => () => background.dispose(), [background]);
  const reflected = useMemo(
    () =>
      (sky?.stars ?? []).map(({ slug, drawn: position }) => {
        const role = roles.get(slug) ?? "supporting";
        return { slug, position, ...varied(slug, role) };
      }),
    [sky, roles],
  );
  useEffect(
    () => () => lineGeometries.forEach((l) => l.geometry.dispose()),
    [lineGeometries],
  );

  const stars = useRef(new Map<string, Star>());
  const lines = useRef(new Map<string, Lines>());
  const points = useRef<PointsMaterial>(null);
  const shown = useRef<boolean | null>(null);
  const cued = useRef("");
  const list = useRef<HTMLElement | null>(null);
  const labels = useRef(new Map<string, Label>());
  const shownOut = useRef(NaN);

  // One ref callback per star and per constellation, kept while the layout is.
  const starRefs = useMemo(
    () =>
      new Map(
        (sky?.stars ?? []).map(({ slug, position, drawn }) => {
          const role = roles.get(slug) ?? "supporting";
          const { size, tint } = varied(slug, role);
          return [
            slug,
            (sprite: Sprite | null) => {
              if (!sprite) {
                stars.current.delete(slug);
                return;
              }
              stars.current.set(slug, {
                sprite,
                center: position,
                drawn,
                slug,
                size,
                dim: tint,
                glow: 0,
                item:
                  document.getElementById(toolStarId(slug))?.parentElement ??
                  null,
                x: NaN,
                y: NaN,
                ringX: NaN,
                ringY: NaN,
              });
            },
          ];
        }),
      ),
    [sky, roles],
  );
  const lineRefs = useMemo(
    () =>
      new Map(
        lineGeometries.map(({ domain, slugs }) => [
          domain,
          (line: LineSegments | null) => {
            if (line) lines.current.set(domain, { line, slugs, glow: 0 });
            else lines.current.delete(domain);
          },
        ]),
      ),
    [lineGeometries],
  );

  useLayoutEffect(() => {
    const section = document.getElementById(CONSTELLATIONS_ID);
    // Their buttons lie over them only while every star has its place.
    if (!sky || !section) return;
    const root = document.documentElement;
    const placed = stars.current;
    const named = labels.current;
    list.current = section;
    root.dataset.stars = "lit";
    section.style.setProperty("--star-target", `${sky.size}px`);
    // The panels stay below the stars.
    for (const { key, anchor, dx, dy } of names) {
      const el = section.querySelector<HTMLElement>(
        `[data-sky-name="${CSS.escape(key)}"]`,
      );
      if (!el) continue;
      el.dataset.shown = "true";
      named.set(key, { el, anchor, dx, dy, x: NaN, y: NaN });
    }
    const lowest = Math.max(...sky.stars.map((s) => s.y)) + sky.size / 2;
    section.style.setProperty("--stars-bottom", `${lowest}px`);
    return () => {
      delete root.dataset.stars;
      section.style.removeProperty("--star-target");
      section.style.removeProperty("--stars-bottom");
      // A remount (a lost context, a new layout) works it out again.
      delete section.dataset.inView;
      for (const { el } of named.values()) {
        delete el.dataset.shown;
        el.style.removeProperty("--x");
        el.style.removeProperty("--y");
      }
      named.clear();
      section.style.removeProperty("--sky-out");
      shownOut.current = NaN;
      list.current = null;
      shown.current = null;
      for (const star of placed.values())
        star.x = star.y = star.ringX = star.ringY = NaN;
    };
  }, [sky, names]);
  // Not above: a new layout, during the pulse, would start it again.
  useEffect(
    () => () => {
      delete document.getElementById(CONSTELLATIONS_ID)?.dataset.cue;
    },
    [],
  );

  useFrame(({ camera, size }, delta) => {
    const out = drawnStars();
    let inView = out > 0;
    for (const star of stars.current.values()) {
      brighten(star, out, delta);
      inView = placeButton(star, camera, size) && inView;
    }
    for (const l of lines.current.values()) {
      l.glow = toward(l.glow, l.slugs.some(isToolLit), delta);
      l.line.visible = out > 0;
      (l.line.material as LineBasicMaterial).opacity =
        out * MathUtils.lerp(LINE_REST, LINE_LIT, l.glow);
    }
    if (points.current) points.current.opacity = out;
    // The names fade in with the stars, and follow them.
    for (const label of labels.current.values()) {
      const star = stars.current.get(label.anchor);
      if (!star || Number.isNaN(star.x)) continue;
      const x = star.x + Math.round(label.dx);
      const y = star.y + Math.round(label.dy);
      if (x === label.x && y === label.y) continue;
      label.x = x;
      label.y = y;
      label.el.style.setProperty("--x", x + "px");
      label.el.style.setProperty("--y", y + "px");
    }
    const faded = Math.round(out * 100) / 100;
    if (list.current && faded !== shownOut.current) {
      shownOut.current = faded;
      list.current.style.setProperty("--sky-out", String(faded));
    }
    if (!list.current) return;
    // Pulsing or still, as it starts: pausing or playing meanwhile does not start it again.
    const cue = starCue.step(inView && out > STARS_OUT, delta)
      ? cued.current || (motionPaused() ? "still" : "pulse")
      : "";
    if (cue !== cued.current) {
      cued.current = cue;
      list.current.dataset.cue = cue;
    }
    if (inView === shown.current) return;
    shown.current = inView;
    list.current.dataset.inView = inView ? "true" : "false";
  });

  return (
    <>
      <points geometry={background} frustumCulled={false}>
        <pointsMaterial
          ref={points}
          size={DOT}
          sizeAttenuation={false}
          vertexColors
          transparent
          opacity={0}
          depthWrite={false}
          fog={false}
          toneMapped={false}
        />
      </points>
      {lineGeometries.map(({ domain, geometry }) => (
        <lineSegments
          key={domain}
          geometry={geometry}
          visible={false}
          ref={lineRefs.get(domain)}
        >
          <lineBasicMaterial
            color={LINE}
            transparent
            opacity={0}
            depthWrite={false}
            fog={false}
            toneMapped={false}
          />
        </lineSegments>
      ))}
      {sky?.stars.map(({ slug, drawn: position }) => {
        const role = roles.get(slug) ?? "supporting";
        return (
          <sprite
            key={slug}
            position={position}
            visible={false}
            ref={starRefs.get(slug)}
          >
            {/* The glow is one texture for every star, kept across remounts. */}
            <spriteMaterial
              dispose={null}
              map={glow()}
              color={varied(slug, role).tint}
              blending={AdditiveBlending}
              transparent
              depthWrite={false}
              fog={false}
              toneMapped={false}
            />
          </sprite>
        );
      })}
      {quality.reflection !== "off" && (
        <StarReflection
          stars={reflected}
          decorative={background}
          dotSize={DOT}
          bright={BRIGHT}
          map={glow()}
          quality={quality}
        />
      )}
    </>
  );
}
