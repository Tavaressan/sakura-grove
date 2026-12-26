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
  Sprite,
  SpriteMaterial,
  Vector3,
  type Camera,
  type Group,
  type LineSegments,
  type Texture,
} from "three";
import { CONSTELLATIONS_ID, toolStarId } from "../constellations/ids";
import { largestTarget } from "../constellations/skyLayout";
import { FIGURES } from "../constellations/skyMap";
import {
  nameRegion,
  showsToolNames,
  skyNames,
  type NamedDomain,
} from "../constellations/skyNames";
import { cutTransitions } from "../runtime/cutTransitions";
import { motionPaused } from "../runtime/motion";
import { PRECISE_POINTER } from "../runtime/pointer";
import type { QualityProfile } from "../runtime/quality";
import { drawnStars } from "./dusk";
import { isToolLit, starCue } from "./selectedTool";
import { skyDirection } from "./skyTurn";
import {
  catalogStarAt,
  catalogStars,
  prominence,
  starColor,
} from "./starCatalog";
import { StarReflection } from "./StarReflection";
import {
  headerBottom,
  nightCamera,
  placeOnScreen,
  SKY_RADIUS,
  skyRect,
  starPlaces,
  type OnScreen,
} from "./starPlaces";
import { useCompiled } from "./useCompiled";

const GROWTH = 0.7;
const BRIGHT = new Color("#fff4d6");
const LINE = new Color("#b9c8f2");
/** Opacity of the lines of a constellation, at rest and lit. */
const LINE_REST = 0.3;
const LINE_LIT = 0.85;
/**
 * Os traços param antes das estrelas (graus, e no máximo esta parte do traço): o ponto delas
 * fica livre, e os traços curtos das figuras pequenas não viram fragmentos.
 */
const LINE_GAP = 0.7;
const LINE_GAP_SHARE = 0.16;
/** Seconds to brighten fully. */
const BRIGHTEN_TIME = 0.4;
/** How far the stars come out before their rings pulse. */
const STARS_OUT = 0.95;
/** Size of a mirrored background star, px. */
const DOT = 1.6;
/**
 * A que distância da vista de #constellations (graus entre a mira da câmera e a dela) os
 * traços e os nomes começam a aparecer, e onde estão inteiros: o céu vem primeiro, e as
 * figuras se desenham sobre ele quando a câmera chega perto.
 */
const FIGURES_FROM = 16;
const FIGURES_WHOLE = 2;

/**
 * O halo de uma estrela de ferramenta (tamanho no mundo, e cor), sobre o ponto que o
 * firmamento já desenha: maior quanto mais brilhante ela é no céu, e da cor dela.
 */
function halo(domain: string, slug: string) {
  const figure = FIGURES[domain];
  const [ra, dec] = figure.stars[figure.tools[slug]];
  const star = catalogStarAt(ra, dec);
  const shows = prominence(star?.magnitude ?? 4);
  return {
    size: 2.6 + 4.4 * shows,
    tint: new Color(...starColor(star?.color ?? 0)).multiplyScalar(
      0.45 + 0.55 * shows,
    ),
  };
}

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
  /** Para onde fica no céu. */
  direction: Vector3;
  /** Do ponto da estrela ao centro do seu alvo, px (constellations/skyLayout.ts). */
  offX: number;
  offY: number;
  size: number;
  dim: Color;
  glow: number;
  /** Its button, which the variables are set on. */
  button: HTMLElement | null;
  /** Where the star was last drawn on screen, px (rounded). */
  x: number;
  y: number;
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

const seen: OnScreen = { x: 0, y: 0, front: false };

/**
 * Lays the button of a star over its target, and its ring around the star (globals.css).
 * Returns whether the star is on screen.
 */
function placeButton(
  star: Star,
  camera: Camera,
  size: { width: number; height: number },
) {
  placeOnScreen(star.direction, camera, size.width, size.height, seen);
  const x = Math.round(seen.x);
  const y = Math.round(seen.y);
  // Every frame: the style is written only when the place changes.
  if (star.button && (x !== star.x || y !== star.y)) {
    star.x = x;
    star.y = y;
    star.button.style.setProperty("--x", x + star.offX + "px");
    star.button.style.setProperty("--y", y + star.offY + "px");
  }
  return seen.front && x > 0 && y > 0 && x < size.width && y < size.height;
}

/** Os traços de uma figura, sem as pontas que tocam as estrelas. */
function lineGeometry(lines: readonly { from: Vector3; to: Vector3 }[]) {
  const ends = lines.flatMap(({ from, to }) => {
    const cut = Math.min(
      (LINE_GAP * MathUtils.DEG2RAD) / from.angleTo(to),
      LINE_GAP_SHARE,
    );
    return [from.clone().lerp(to, cut), to.clone().lerp(from, cut)];
  });
  return new BufferGeometry().setFromPoints(
    ends.map((v) => v.setLength(SKY_RADIUS)),
  );
}

/** As estrelas mais brilhantes do catálogo, que o lago espelha: direção e cor de cada uma. */
function mirroredSky(count: number) {
  const positions: number[] = [];
  const colors: number[] = [];
  const at = new Vector3();
  for (const { ra, dec, magnitude, color } of catalogStars()) {
    if (positions.length === count * 3) break;
    // As que ainda não nasceram não têm reflexo.
    if (skyDirection(ra, dec, at).y < 0.03) continue;
    positions.push(at.x, at.y, at.z);
    const light = 0.3 + 0.7 * prominence(magnitude);
    colors.push(...starColor(color).map((c) => c * light));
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
function useHeaderBottom(height: number) {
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
    // Its position depends on the height of the window, which does not change its size.
  }, [height]);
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

const looking = new Vector3();

/**
 * As marcas das ferramentas no firmamento (Firmament.tsx): um halo sobre a estrela de cada
 * uma, os traços das constelações e, na página, os nomes e os botões. The scene holds no tool
 * text: it places each button of the #constellations list over its star, and a star and its
 * constellation's lines brighten while its tool is pointed at or selected
 * (scene/selectedTool.ts). The lake mirrors them (StarReflection.tsx). The names are page text
 * too: the list holds their elements, and this places the ones that fit
 * (constellations/skyNames.ts), each following its star, as sharp as the page.
 */
export function Stars({
  constellations,
  quality,
}: {
  constellations: readonly NamedDomain[];
  /** How many stars the lake mirrors, and how. */
  quality: QualityProfile;
}) {
  const { width, height } = useThree((s) => s.size);
  const header = useHeaderBottom(height);
  const precise = usePrecisePointer();
  // Where this viewport sees them, as the camera frames the sky at #constellations.
  const sky = useMemo(
    () =>
      starPlaces(constellations, width, height, header, largestTarget(precise)),
    [constellations, width, height, header, precise],
  );
  // Which names fit at this size, and where, from the star they follow.
  const names = useMemo(
    () =>
      sky
        ? skyNames(
            constellations,
            sky.stars,
            sky.figures,
            nameRegion(skyRect(width, height, header), width, height),
            showsToolNames(width),
          )
        : [],
    [constellations, sky, width, height, header],
  );
  const aim = useMemo(
    () => nightCamera(width, height).getWorldDirection(new Vector3()),
    [width, height],
  );
  const marks = useMemo(
    () =>
      (sky?.stars ?? []).map((s) => ({ ...s, ...halo(s.domain, s.slug) })),
    [sky],
  );
  const lineGeometries = useMemo(
    () =>
      (sky?.figures ?? []).map(({ domain, lines }) => ({
        domain,
        geometry: lineGeometry(lines),
        slugs: Object.keys(FIGURES[domain].tools),
      })),
    [sky],
  );
  useEffect(
    () => () => lineGeometries.forEach((l) => l.geometry.dispose()),
    [lineGeometries],
  );
  const background = useMemo(
    () => mirroredSky(quality.mirroredStars),
    [quality.mirroredStars],
  );
  useEffect(() => () => background.dispose(), [background]);

  const group = useRef<Group>(null);
  useCompiled(group, sky);
  const stars = useRef(new Map<string, Star>());
  const lines = useRef(new Map<string, Lines>());
  const shown = useRef<boolean | null>(null);
  const cued = useRef("");
  const list = useRef<HTMLElement | null>(null);
  const labels = useRef(new Map<string, Label>());
  const shownOut = useRef(NaN);

  // One ref callback per star and per constellation, kept while the layout is.
  const starRefs = useMemo(
    () =>
      new Map(
        marks.map(({ slug, direction, sx, sy, x, y, size, tint }) => [
          slug,
          (sprite: Sprite | null) => {
            if (!sprite) {
              stars.current.delete(slug);
              return;
            }
            stars.current.set(slug, {
              sprite,
              slug,
              direction,
              offX: Math.round(x - sx),
              offY: Math.round(y - sy),
              size,
              dim: tint,
              glow: 0,
              button: document.getElementById(toolStarId(slug)),
              x: NaN,
              y: NaN,
            });
          },
        ]),
      ),
    [marks],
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
    cutTransitions();
    const items = sky.stars.flatMap((s) => {
      const item = document.getElementById(toolStarId(s.slug))?.parentElement;
      if (!item) return [];
      item.style.setProperty("--star-target", `${s.size}px`);
      item.style.setProperty("--ring-x", `${Math.round(s.sx - s.x)}px`);
      item.style.setProperty("--ring-y", `${Math.round(s.sy - s.y)}px`);
      return [item];
    });
    for (const { key, anchor, dx, dy, shown } of names) {
      const el = section.querySelector<HTMLElement>(
        `[data-sky-name="${CSS.escape(key)}"]`,
      );
      if (!el) continue;
      el.dataset.shown = shown;
      named.set(key, { el, anchor, dx, dy, x: NaN, y: NaN });
    }
    // The panels stay below the stars.
    const lowest = Math.max(...sky.stars.map((s) => s.y + s.size / 2));
    section.style.setProperty("--stars-bottom", `${lowest}px`);
    return () => {
      delete root.dataset.stars;
      for (const item of items)
        for (const name of ["--star-target", "--ring-x", "--ring-y"])
          item.style.removeProperty(name);
      section.style.removeProperty("--stars-bottom");
      // A remount (a lost context, a new layout) works it out again.
      delete section.dataset.inView;
      for (const { el } of named.values()) {
        delete el.dataset.shown;
        el.style.removeProperty("--x");
        el.style.removeProperty("--y");
        el.style.removeProperty("--sky-out");
      }
      named.clear();
      for (const { button } of placed.values())
        button?.style.removeProperty("--sky-out");
      shownOut.current = NaN;
      list.current = null;
      shown.current = null;
      for (const star of placed.values()) star.x = star.y = NaN;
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
    // The sky is as far for every place of the camera: it goes with it.
    group.current?.position.copy(camera.position);
    const off =
      camera.getWorldDirection(looking).angleTo(aim) * MathUtils.RAD2DEG;
    const drawn =
      out * (1 - MathUtils.smoothstep(off, FIGURES_WHOLE, FIGURES_FROM));
    let inView = out > 0;
    for (const star of stars.current.values()) {
      brighten(star, drawn, delta);
      // Apagadas, os botões estão ocultos: movê-los refaria os estilos da página a cada quadro.
      if (out > 0) inView = placeButton(star, camera, size) && inView;
    }
    for (const l of lines.current.values()) {
      l.glow = toward(l.glow, l.slugs.some(isToolLit), delta);
      l.line.visible = drawn > 0;
      (l.line.material as LineBasicMaterial).opacity =
        drawn * MathUtils.lerp(LINE_REST, LINE_LIT, l.glow);
    }
    // The names fade in with the figures, and follow them.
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
    const faded = Math.round(drawn * 100) / 100;
    if (list.current && faded !== shownOut.current) {
      shownOut.current = faded;
      // Em cada um, e não na seção: dela, os painéis de texto herdariam o valor, e a página
      // refaria os estilos de todos a cada quadro.
      for (const { button } of stars.current.values())
        button?.style.setProperty("--sky-out", String(faded));
      for (const { el } of labels.current.values())
        el.style.setProperty("--sky-out", String(faded));
    }
    if (!list.current) return;
    // Pulsing or still, as it starts: pausing or playing meanwhile does not start it again.
    const cue = starCue.step(inView && drawn > STARS_OUT, delta)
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
      <group ref={group}>
        {lineGeometries.map(({ domain, geometry }) => (
          <lineSegments
            key={domain}
            geometry={geometry}
            visible={false}
            frustumCulled={false}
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
        {marks.map(({ slug, direction, tint }) => (
          <sprite
            key={slug}
            position={direction.clone().setLength(SKY_RADIUS)}
            visible={false}
            ref={starRefs.get(slug)}
          >
            {/* The glow is one texture for every star, kept across remounts. */}
            <spriteMaterial
              dispose={null}
              map={glow()}
              color={tint}
              blending={AdditiveBlending}
              transparent
              depthWrite={false}
              fog={false}
              toneMapped={false}
            />
          </sprite>
        ))}
      </group>
      {quality.reflection !== "off" && (
        <StarReflection
          stars={marks}
          background={background}
          dotSize={DOT}
          bright={BRIGHT}
          map={glow()}
          quality={quality}
        />
      )}
    </>
  );
}
