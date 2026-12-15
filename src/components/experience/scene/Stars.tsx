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
import type { SkyDomain } from "../constellations/skyLayout";
import { drawnStars } from "./dusk";
import { isToolLit } from "./selectedTool";
import { SKY_RADIUS, starPlaces } from "./starPlaces";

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
  slug: string;
  size: number;
  dim: Color;
  glow: number;
  place: string;
};
type Lines = { line: LineSegments; slugs: readonly string[]; glow: number };

const point = new Vector3();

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

/**
 * Lays the button of a star over it (globals.css). Returns whether the star is on
 * screen.
 */
function placeButton(
  star: Star,
  camera: Camera,
  size: { width: number; height: number },
) {
  point.copy(star.sprite.position).project(camera);
  const x = ((1 + point.x) / 2) * size.width;
  const y = ((1 - point.y) / 2) * size.height;
  const place = `${Math.round(x)},${Math.round(y)}`;
  if (place !== star.place) {
    star.place = place;
    const style = document.getElementById(toolStarId(star.slug))?.parentElement
      ?.style;
    style?.setProperty("--x", `${x}px`);
    style?.setProperty("--y", `${y}px`);
  }
  return point.z < 1 && x > 0 && x < size.width && y > 0 && y < size.height;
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

/** The bottom of the menu, which the buttons stay under. */
function useHeaderBottom() {
  // The scene renders only in the browser.
  const [bottom, setBottom] = useState(
    () =>
      document.querySelector(".site-header")?.getBoundingClientRect().bottom ??
      0,
  );
  useEffect(() => {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const observer = new ResizeObserver(() =>
      setBottom(header.getBoundingClientRect().bottom),
    );
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return bottom;
}

/**
 * The tool stars, one per tool, in constellations by domain, with background stars
 * around them. The scene holds no tool text: it places each button of the
 * #constellations list over its star, and a star and its constellation's lines
 * brighten while its tool is pointed at or selected (scene/selectedTool.ts).
 */
export function Stars({
  constellations,
  decorative,
}: {
  constellations: readonly SkyDomain[];
  /** How many background stars to draw (runtime/quality.ts). */
  decorative: number;
}) {
  const size = useThree((s) => s.size);
  const header = useHeaderBottom();
  // Laid out for this viewport, as the camera frames it at #constellations.
  const sky = useMemo(
    () => starPlaces(constellations, size.width, size.height, header),
    [constellations, size.width, size.height, header],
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
    const at = new Map(sky.stars.map((s) => [s.slug, s.position]));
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
  useEffect(
    () => () => lineGeometries.forEach((l) => l.geometry.dispose()),
    [lineGeometries],
  );

  const stars = useRef(new Map<string, Star>());
  const lines = useRef(new Map<string, Lines>());
  const points = useRef<PointsMaterial>(null);
  const shown = useRef<boolean | null>(null);

  useLayoutEffect(() => {
    const list = document.getElementById(CONSTELLATIONS_ID);
    // Their buttons lie over them only while every star has its place.
    if (!sky || !list) return;
    const root = document.documentElement;
    const placed = stars.current;
    root.dataset.stars = "lit";
    list.style.setProperty("--star-target", `${sky.size}px`);
    // The panels stay below the stars.
    const lowest = Math.max(...sky.stars.map((s) => s.y)) + sky.size / 2;
    list.style.setProperty("--stars-bottom", `${lowest}px`);
    return () => {
      delete root.dataset.stars;
      list.style.removeProperty("--star-target");
      list.style.removeProperty("--stars-bottom");
      // A remount (a lost context, a new layout) works it out again.
      delete list.dataset.inView;
      shown.current = null;
      for (const star of placed.values()) star.place = "";
    };
  }, [sky]);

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
    if (!sky || inView === shown.current) return;
    shown.current = inView;
    const list = document.getElementById(CONSTELLATIONS_ID);
    if (list) list.dataset.inView = String(inView);
  });

  return (
    <>
      <points geometry={background} frustumCulled={false}>
        <pointsMaterial
          ref={points}
          size={1.6}
          sizeAttenuation={false}
          vertexColors
          transparent
          opacity={0}
          depthWrite={false}
          fog={false}
          toneMapped={false}
        />
      </points>
      {lineGeometries.map(({ domain, geometry, slugs }) => (
        <lineSegments
          key={domain}
          geometry={geometry}
          visible={false}
          ref={(line) => {
            if (line) lines.current.set(domain, { line, slugs, glow: 0 });
            else lines.current.delete(domain);
          }}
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
      {sky?.stars.map(({ slug, position }) => {
        const role = roles.get(slug) ?? "supporting";
        return (
          <sprite
            key={slug}
            position={position}
            visible={false}
            ref={(sprite) => {
              if (sprite)
                stars.current.set(slug, {
                  sprite,
                  slug,
                  size: SIZE[role],
                  dim: DIM[role],
                  glow: stars.current.get(slug)?.glow ?? 0,
                  place: "",
                });
              else stars.current.delete(slug);
            }}
          >
            <spriteMaterial
              map={glow()}
              color={DIM[role]}
              blending={AdditiveBlending}
              transparent
              depthWrite={false}
              fog={false}
              toneMapped={false}
            />
          </sprite>
        );
      })}
    </>
  );
}
