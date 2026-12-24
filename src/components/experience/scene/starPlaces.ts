import { PerspectiveCamera, Vector3, type Camera } from "three";
import {
  cameraFov,
  sampleJourney,
  type CameraPose,
} from "../camera/interpolate";
import { WAYPOINTS, waypointsFor } from "../camera/waypoints";
import {
  layoutSky,
  type Rect,
  type SkyDomain,
  type SkyLayout,
} from "../constellations/skyLayout";

/** Degrees above the horizon where the open sky starts, over the far trees and hills. */
export const SKY_FLOOR = 6;
/**
 * On an upright screen the night camera stands higher and farther back (#196): the
 * tree line and the ume's crown reach higher in its view, so the sky starts higher.
 */
const skyFloor = (width: number, height: number) =>
  width < height ? 12 : SKY_FLOOR;
/**
 * Degrees from the middle of the view, to the left and to the right, where the near trees
 * leave the sky open: on a wide screen the ume's crown takes the left. An upright screen is
 * narrow: its stars need all of it but the corners.
 */
const skySides = (width: number, height: number): readonly [number, number] =>
  width < height ? [-22, 22] : [-12, 24];
/** Room kept from the screen edges and the menu, px. */
const MARGIN = 8;
/** The stars lie on a sphere around the camera, beyond the hills and inside the sky (230 m). */
export const SKY_RADIUS = 210;

const NIGHT = WAYPOINTS.find((w) => w.id === "constellations")!;
const DEG = Math.PI / 180;

/** The camera as JourneyCamera poses it at #constellations, at a viewport size. */
function nightCamera(width: number, height: number) {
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
  return {
    camera,
    yaw: Math.atan2(
      pose.target[0] - pose.position[0],
      pose.position[2] - pose.target[2],
    ),
  };
}

const point = new Vector3();

/** Screen position, px, of the direction at `side` degrees right of the view and `up` degrees high. */
function onScreen(
  { camera, yaw }: ReturnType<typeof nightCamera>,
  width: number,
  height: number,
  side: number,
  up: number,
) {
  const a = yaw + side * DEG;
  point
    .set(
      Math.sin(a) * Math.cos(up * DEG),
      Math.sin(up * DEG),
      -Math.cos(a) * Math.cos(up * DEG),
    )
    .add(camera.position)
    .project(camera);
  return { x: ((1 + point.x) / 2) * width, y: ((1 - point.y) / 2) * height };
}

/**
 * The bottom of the header at rest, px. While it is hidden, CSS slides it above the
 * screen, but it returns over the stars: fixed at the top, its height is what counts.
 * On a short window it goes with the page.
 */
export const headerBottom = (
  position: string,
  rect: Pick<DOMRect, "bottom" | "height">,
) => (position === "fixed" ? rect.height : rect.bottom);

/**
 * The open sky at #constellations, in CSS px: under the menu, over the far trees and
 * between the near ones, inside the screen.
 */
export function skyRect(
  width: number,
  height: number,
  headerBottom: number,
): Rect {
  const view = nightCamera(width, height);
  const [from, to] = skySides(width, height);
  const top = Math.max(headerBottom, 0) + MARGIN;
  let bottom = height - MARGIN;
  const floor = skyFloor(width, height);
  for (let at = from; at <= to; at += (to - from) / 8)
    bottom = Math.min(bottom, onScreen(view, width, height, at, floor).y);
  let left = MARGIN;
  let right = width - MARGIN;
  for (let up = floor; up < 85; up += 1) {
    const l = onScreen(view, width, height, from, up);
    const r = onScreen(view, width, height, to, up);
    if (l.y >= top && l.y <= bottom) left = Math.max(left, l.x);
    if (r.y >= top && r.y <= bottom) right = Math.min(right, r.x);
  }
  return { left, top, right, bottom };
}

export type StarPlaces = Omit<SkyLayout, "stars"> & {
  stars: (SkyLayout["stars"][number] & {
    /** Where the star's target is: its button lies over this. */
    position: Vector3;
    /** Where the star is drawn, inside its target. */
    drawn: Vector3;
  })[];
};

/**
 * Lays the tool stars out for a viewport (constellations/skyLayout.ts), with the target
 * sizes it gets, and places each in the sky where the #constellations camera sees it at
 * its spot. Null when they do not fit.
 */
export function starPlaces(
  domains: readonly SkyDomain[],
  width: number,
  height: number,
  headerBottom: number,
  sizes: readonly number[],
): StarPlaces | null {
  const layout = layoutSky(
    domains,
    skyRect(width, height, headerBottom),
    sizes,
  );
  if (!layout) return null;
  const { camera } = nightCamera(width, height);
  return {
    ...layout,
    stars: layout.stars.map((star) => {
      const at = (x: number, y: number) =>
        new Vector3((x / width) * 2 - 1, 1 - (y / height) * 2, 0.5)
          .unproject(camera)
          .sub(camera.position)
          .normalize()
          .multiplyScalar(SKY_RADIUS)
          .add(camera.position);
      return {
        ...star,
        position: at(star.x, star.y),
        drawn: at(star.sx, star.sy),
      };
    }),
  };
}

/** Where a star's button goes on screen, px, and how far off it its ring is drawn. */
export type OnScreen = {
  /** The button, over the star's target. */
  x: number;
  y: number;
  /** The ring, around the drawn star: off the middle of the button by this much. */
  ringX: number;
  ringY: number;
  /** In front of the camera. */
  front: boolean;
};

const drawnPoint = new Vector3();

/**
 * Places a star's button and its ring as `camera` sees the star (rounded px): the
 * button over its target, the ring around the drawn star, which the layout puts off
 * the middle of the target (constellations/skyLayout.ts).
 */
export function placeOnScreen(
  position: Vector3,
  drawn: Vector3,
  camera: Camera,
  width: number,
  height: number,
  out: OnScreen,
) {
  point.copy(position).project(camera);
  drawnPoint.copy(drawn).project(camera);
  out.x = Math.round(((1 + point.x) / 2) * width);
  out.y = Math.round(((1 - point.y) / 2) * height);
  out.ringX = Math.round(((1 + drawnPoint.x) / 2) * width) - out.x;
  out.ringY = Math.round(((1 - drawnPoint.y) / 2) * height) - out.y;
  out.front = point.z < 1;
  return out;
}
