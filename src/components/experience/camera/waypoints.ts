import type { Vector3Tuple } from "three";
import { CHARACTER_FACING_Y, CHARACTER_POSITION } from "../scene/layout";

/**
 * A point of interest on the journey. The camera arrives at `at` and rests
 * until `at + hold` (a plateau in progress space). Scrolling is never blocked:
 * the plateau only means the view stays composed while the visitor scrolls on.
 */
export type Waypoint = {
  id: string;
  /** Normalized journey progress (0..1) where the camera arrives. */
  at: number;
  /** Progress span the camera rests in before moving on. */
  hold: number;
  position: Vector3Tuple;
  /**
   * Optional point the camera bends toward on its way here from the previous waypoint
   * (a quadratic curve instead of a straight line), to keep the path clear of the scene.
   */
  via?: Vector3Tuple;
  target: Vector3Tuple;
  /**
   * Optional point the aim bends toward on the way here, as `via` bends the path: a
   * turn spread over the travel instead of a swing at its end.
   */
  targetVia?: Vector3Tuple;
  fov: number;
  /**
   * Optional floor for the horizontal field of view, in degrees. On narrow
   * (portrait) viewports the camera widens the vertical fov until the
   * horizontal span reaches it, so the composed subject still fits. Keyed on
   * the aspect ratio, not the quality profile. Absent means no floor.
   */
  minHfov?: number;
  /** Overrides for viewports below `NARROW_ASPECT`, where the copy needs room. */
  narrow?: Partial<
    Pick<
      Waypoint,
      "position" | "via" | "target" | "targetVia" | "fov" | "minHfov"
    >
  >;
};

/** A point in the character's own axes: ahead of him, to his right, above the ground. */
const besideCharacter = (
  ahead: number,
  right: number,
  up: number,
): Vector3Tuple => {
  const sin = Math.sin(CHARACTER_FACING_Y);
  const cos = Math.cos(CHARACTER_FACING_Y);
  return [
    CHARACTER_POSITION[0] + ahead * sin - right * cos,
    CHARACTER_POSITION[1] + up,
    CHARACTER_POSITION[2] + ahead * cos + right * sin,
  ];
};

/**
 * Height of the journey track in svh: --journey-length in globals.css, which gives the
 * reduced-motion track a screen per waypoint, one more for the dusk to start a screen
 * past the companion, and one for the dawn after the turning sky. Change both together.
 */
export const JOURNEY_LENGTH = 1500;

/** The progress of a scroll distance (svh) along the track, whose last screen stays. */
export const scrolled = (svh: number) => svh / (JOURNEY_LENGTH - 100);

// The views up to the companion keep the scroll positions they had in M03, over the
// first 560svh of travel; the dusk and the night take the rest.
const M03_SHARE = scrolled(560);

// He stands facing the sakura. The journey opens behind him, sharing his view of
// the tree, and comes around his right side to the profile.
export const WAYPOINTS: readonly Waypoint[] = [
  {
    id: "arrival",
    at: 0,
    hold: 0.0825 * M03_SHARE,
    position: besideCharacter(-4.4, 1.7, 1.7),
    target: besideCharacter(0.1, -0.35, 1.7),
    fov: 44,
    narrow: {
      position: besideCharacter(-5.3, 2, 1.7),
      target: besideCharacter(0.6, 0, 0.8),
      fov: 57,
      minHfov: 35,
    },
  },
  {
    id: "grove",
    at: 0.27 * M03_SHARE,
    hold: 0.0525 * M03_SHARE,
    position: besideCharacter(-3.8, 4.4, 1.9),
    target: besideCharacter(1.2, 0, 1.9),
    fov: 42,
    minHfov: 34,
  },
  {
    id: "profile",
    at: 0.54 * M03_SHARE,
    hold: 0.0525 * M03_SHARE,
    // Perto, à direita dele (POSE-001, #198): perfil próximo da cabeça, dos ombros e da mão
    // na flor no terço esquerdo, o galho enchendo a direita; na altura dos olhos e um pouco
    // à frente dele, para o rosto virar de leve para a câmera.
    position: besideCharacter(0.25, 1.6, 1.62),
    target: besideCharacter(0.55, 0, 1.52),
    fov: 40,
    // Em pé (tela vertical), a mesma vista um pouco mais perto, centrada no rosto e na flor.
    narrow: {
      position: besideCharacter(0.1, 1.45, 1.6),
      target: besideCharacter(0.15, 0, 1.47),
      minHfov: 34,
    },
  },
  {
    id: "wishes",
    at: 0.75 * M03_SHARE,
    hold: 0.07 * M03_SHARE,
    // Past him and under the sakura, out to the Tanabata branch, square to it, with the
    // lake behind the papers (assets/blender/environment/build_tanabata.py). The blossoms
    // between this camera and the papers stay on purpose (#115).
    position: [4.715, 2.25, -3.13],
    // Over the low blossoms of the crown, not through them.
    via: [2, 4.5, 8],
    target: [4.941, 2.21, -4.41],
    fov: 30,
    minHfov: 29.5,
  },
  {
    id: "companion",
    at: M03_SHARE,
    hold: 0,
    // On along the branch, to the bird. It leaves the right half to the conversation.
    position: [5.431, 2.48, -3.735],
    target: [5.655, 2.455, -4.315],
    fov: 30,
    // Or, where that goes below it, the lower half.
    narrow: {
      position: [5.209, 2.385, -3.398],
      target: [5.576, 2.364, -4.329],
    },
  },
  {
    id: "katawaredoki",
    // The light warms to the golden hour on the way here (scene/timeOfDay.ts). A screen
    // or more past the companion, whose overlay and the wishes' are gone by then.
    at: M03_SHARE + scrolled(140),
    hold: scrolled(40),
    // Low behind the rise, toward the sun setting over the gap in the far trees
    // (scene/sunset.ts): he lies down against the light in the lower third, and the
    // sun's path on the lake runs from it to him (RISE_POSITION in scene/layout.ts).
    position: [11.7, 3.15, -2.7],
    // Back off the branch and around the small sakura beside the rise, not through it.
    via: [5, 5, 4],
    target: [10.9, 4.0, -14],
    fov: 46,
    minHfov: 44,
    // Upright: wider, and looking higher, so the sky, the sun, its path and he stack
    // from the top of the screen down.
    narrow: { position: [11.6, 3.1, -2.2], target: [9.6, 4.6, -14], fov: 62 },
  },
  {
    id: "constellations",
    at: scrolled(980),
    hold: 0,
    // Voltada para o sul, onde estão o Cruzeiro e as constelações das ferramentas
    // (constellations/skyMap.ts): da margem do lago, com o umê na borda esquerda e o céu
    // aberto sobre as árvores do outro lado. As estrelas ficam onde estão de verdade, então é
    // a câmera que se ajusta a elas: a altura e o campo de visão enquadram de Gama de
    // Centauro, no alto, a Beta da Hidra Macho, embaixo.
    position: [16.4, 2.9, -15.8],
    // Depois dele e do umê, longe da copa da árvore ao lado (OPEN_TREES em build_grove.py).
    via: [15, 5, -8],
    target: [7.54, 7.52, -15.49],
    fov: 76,
    minHfov: 62,
    // Em pé, mais alta, para o umê ficar abaixo do Triângulo Austral.
    narrow: {
      position: [14.65, 6, -11.2],
      via: [14.6, 5, -5],
      target: [5.67, 10.07, -9.54],
      fov: 82,
      minHfov: 58,
    },
  },
  {
    id: "night-sky",
    // Up to the sky over the same view of the south, where the stars turn around the pole
    // while the visitor scrolls: the rest of the night in a time-lapse (scene/skyTurn.ts),
    // up to the first light. From here the camera comes down to the east, to the sunrise.
    at: scrolled(1120),
    hold: scrolled(110),
    position: [13.2, 5.2, -12.6],
    target: [3.2, 12.4, -12.4],
    fov: 64,
    minHfov: 50,
    narrow: {
      position: [13.6, 5.4, -12.8],
      target: [3.6, 13.6, -12.6],
      fov: 72,
      minHfov: 44,
    },
  },
  {
    id: "horizon",
    at: 1,
    hold: 0,
    // The dawn (#165, dawn B of the spike of #156): in front of him, a little under his
    // eyes, looking east. He stands facing the camera in the right third, the sun
    // rising just beside his head; the text keeps the bottom left corner (.horizon in
    // globals.css). Turned 15° around him from the spike's, with the sun (sunset.ts),
    // so the header's name has the sky behind it and not the open tree's leaves. From
    // the turning sky the camera comes down in front of him, on the lake's side, and keeps
    // looking up while it turns to the east: over the crown of the ume on his left, not
    // through it (#192).
    position: [10.72, 3.6, -10.06],
    via: [13.2, 3.8, -13.6],
    target: [11.23, 3.7, -7.33],
    targetVia: [8, 15, 5],
    fov: 32,
    minHfov: 30,
    // Upright, all of him from head to feet in the upper part of the screen, over the
    // text, with the sun behind his shoulder.
    narrow: {
      position: [10.9, 3.45, -10.2],
      via: [13.6, 3.8, -14],
      target: [10.62, 2.9, -7.5],
      targetVia: [8, 16, 5],
      fov: 50,
      minHfov: 24,
    },
  },
];

/** Width / height below which the hero copy and the character cannot sit side by side. */
export const NARROW_ASPECT = 1.4;
const NARROW_WAYPOINTS: readonly Waypoint[] = WAYPOINTS.map((w) => ({
  ...w,
  ...w.narrow,
}));

/** The waypoints for a viewport aspect ratio. Progress values never differ. */
export const waypointsFor = (aspect: number) =>
  aspect < NARROW_ASPECT ? NARROW_WAYPOINTS : WAYPOINTS;

/** Human-readable names of the destinations (anchor labels for assistive tech). */
export const DESTINATION_LABELS: Record<string, string> = {
  arrival: "Arrival",
  grove: "The grove",
  profile: "Profile view",
  wishes: "The wishes",
  companion: "Columbina",
  katawaredoki: "Katawaredoki",
  constellations: "Constellations",
  "night-sky": "The turning sky",
  horizon: "The Horizon",
};

/**
 * Scroll destinations for direct navigation: each id is an element in the page
 * whose position matches the waypoint progress (see `.journey-anchor`).
 */
export const DESTINATIONS = WAYPOINTS.map(({ id, at }) => ({ id, at }));
