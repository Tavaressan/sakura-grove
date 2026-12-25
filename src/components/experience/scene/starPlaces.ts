import { PerspectiveCamera, Vector3, type Camera } from "three";
import {
  cameraFov,
  sampleJourney,
  type CameraPose,
} from "../camera/interpolate";
import { WAYPOINTS, waypointsFor } from "../camera/waypoints";
import {
  layTargets,
  type Rect,
  type SkyDomain,
  type Target,
} from "../constellations/skyLayout";
import { FIGURES, linesOf } from "../constellations/skyMap";
import { skyDirection } from "./skyTurn";

/** Room kept from the screen edges and the menu, px. */
const MARGIN = 2;
/** The stars lie on a sphere around the camera, beyond the hills and inside the sky (230 m). */
export const SKY_RADIUS = 210;

const NIGHT = WAYPOINTS.find((w) => w.id === "constellations")!;

/** The camera as JourneyCamera poses it at #constellations, at a viewport size. */
export function nightCamera(width: number, height: number) {
  const aspect = width / height;
  const pose: CameraPose = {
    position: [0, 0, 0],
    target: [0, 0, 0],
    fov: 45,
    minHfov: 0,
  };
  sampleJourney(NIGHT.at, pose, waypointsFor(aspect));
  const camera = new PerspectiveCamera(cameraFov(pose, aspect), aspect);
  camera.position.set(...pose.position);
  camera.lookAt(new Vector3(...pose.target));
  camera.updateMatrixWorld();
  return camera;
}

/**
 * The bottom of the header at rest, px. While it is hidden, CSS slides it above the
 * screen, but it returns over the stars: fixed at the top, its height is what counts.
 * On a short window it goes with the page: it is not there when the stars are, wherever the
 * page is when this is read.
 */
export const headerBottom = (
  position: string,
  rect: Pick<DOMRect, "height">,
) => (position === "fixed" ? rect.height : 0);

/** Where the stars' buttons may lie at #constellations, in CSS px: the screen under the menu. */
export const skyRect = (
  width: number,
  height: number,
  headerBottom: number,
): Rect => ({
  left: MARGIN,
  top: Math.max(0, headerBottom) + MARGIN,
  right: width - MARGIN,
  bottom: height - MARGIN,
});

/** Where a star is on screen, px, and whether it is in front of the camera. */
export type OnScreen = { x: number; y: number; front: boolean };

const point = new Vector3();

/**
 * Onde a câmera vê uma direção do céu, em px. As estrelas estão tão longe que a posição da
 * câmera não muda onde elas aparecem: a esfera delas anda com ela.
 */
export function placeOnScreen(
  direction: Vector3,
  camera: Camera,
  width: number,
  height: number,
  out: OnScreen,
) {
  point
    .copy(direction)
    .multiplyScalar(SKY_RADIUS)
    .add(camera.position)
    .project(camera);
  out.x = ((1 + point.x) / 2) * width;
  out.y = ((1 - point.y) / 2) * height;
  out.front = point.z < 1;
  return out;
}

export type PlacedFigure = {
  domain: string;
  constellation: string;
  /** As pontas de cada traço: para onde ficam no céu, e em px na tela. */
  lines: { from: Vector3; to: Vector3; px: [number, number, number, number] }[];
  /** Todas as estrelas da figura, em px. */
  spots: { x: number; y: number }[];
};

export type StarPlaces = {
  stars: (Target & { direction: Vector3 })[];
  figures: PlacedFigure[];
};

/**
 * As estrelas das ferramentas e as figuras das constelações, onde o céu de São Paulo as põe
 * (constellations/skyMap.ts) e a câmera de #constellations as vê. Null quando algum alvo não
 * cabe na tela: a página mostra a lista.
 */
export function starPlaces(
  domains: readonly SkyDomain[],
  width: number,
  height: number,
  headerBottom: number,
  largest: number,
): StarPlaces | null {
  const camera = nightCamera(width, height);
  const see = (direction: Vector3) => {
    const { x, y } = placeOnScreen(direction, camera, width, height, {
      x: 0,
      y: 0,
      front: false,
    });
    return { x, y };
  };
  const directions = new Map<string, Vector3>();
  const figures = domains.flatMap(({ domain, tools }): PlacedFigure[] => {
    const figure = FIGURES[domain];
    if (!figure) return [];
    const at = new Map(
      Object.entries(figure.stars).map(([letter, [ra, dec]]) => {
        const direction = skyDirection(ra, dec);
        return [letter, { direction, ...see(direction) }];
      }),
    );
    for (const { slug } of tools) {
      const star = at.get(figure.tools[slug]);
      if (star) directions.set(slug, star.direction);
    }
    return [
      {
        domain,
        constellation: figure.constellation,
        lines: linesOf(figure).map(([a, b]) => {
          const from = at.get(a)!;
          const to = at.get(b)!;
          return {
            from: from.direction,
            to: to.direction,
            px: [from.x, from.y, to.x, to.y],
          };
        }),
        spots: [...at.values()].map(({ x, y }) => ({ x, y })),
      },
    ];
  });
  const spots = domains.flatMap(({ domain, tools }) =>
    tools.flatMap(({ slug }) => {
      const direction = directions.get(slug);
      return direction ? [{ slug, domain, ...see(direction) }] : [];
    }),
  );
  if (spots.length < domains.reduce((n, d) => n + d.tools.length, 0))
    return null;
  const targets = layTargets(
    spots,
    skyRect(width, height, headerBottom),
    largest,
  );
  if (!targets) return null;
  return {
    stars: targets.map((t) => ({ ...t, direction: directions.get(t.slug)! })),
    figures,
  };
}
