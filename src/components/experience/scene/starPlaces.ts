import { PerspectiveCamera, Vector3, type Camera } from "three";
import {
  cameraFov,
  sampleJourney,
  type CameraPose,
} from "../camera/interpolate";
import { NARROW_ASPECT, WAYPOINTS, waypointsFor } from "../camera/waypoints";
import {
  layoutSky,
  type Rect,
  type SkyDomain,
  type SkyLayout,
} from "../constellations/skyLayout";

/** Degrees above the horizon where the open sky starts, over the far trees and hills. */
export const SKY_FLOOR = 6;
type OpenSky = {
  /** Degrees above the horizon where it starts. */
  floor: number;
  /** Degrees from the middle of the view, to the left and to the right. */
  sides: readonly [number, number];
};
/** On a wide screen the ume's crown takes the left. */
const WIDE_SKY: OpenSky = { floor: SKY_FLOOR, sides: [-12, 24] };
/**
 * Below NARROW_ASPECT the night camera stands higher and farther back (#196): the ume
 * ends at 24 degrees to the left, and from 6 degrees to the right on a near tree rises
 * to 23. The stars keep to the gap between them.
 */
const GAP_SKY: OpenSky = { floor: 9, sides: [-20, 5] };
/** A phone is too narrow for the gap: on a tall one the stars go over the tree too. */
const TALL_PHONE_SKY: OpenSky = { floor: 14, sides: [-24, 18] };
/** A short one has no height for that: they come down in the gap. */
const SHORT_PHONE_SKY: OpenSky = { floor: 8, sides: [-26, 10] };
const PHONE_WIDTH = 600;
const TALL_PHONE = 700;

function openSky(width: number, height: number): OpenSky {
  if (width / height >= NARROW_ASPECT) return WIDE_SKY;
  if (width >= PHONE_WIDTH) return GAP_SKY;
  return height < TALL_PHONE ? SHORT_PHONE_SKY : TALL_PHONE_SKY;
}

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
  const {
    floor,
    sides: [from, to],
  } = openSky(width, height);
  const top = Math.max(headerBottom, 0) + MARGIN;
  let bottom = height - MARGIN;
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
