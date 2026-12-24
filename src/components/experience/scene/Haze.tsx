import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, Vector3, type Fog } from "three";
import { dayColors, mixDay } from "./daytime";
import { drawnTimeOfDay } from "./dusk";
import { BIRD_POSITION } from "./layout";

/** Distances of the haze (m), from the grove and beside the Tanabata branch. */
const FAR_VIEW = { near: 30, far: 190 };
const CLOSE_UP = { near: 4, far: 75 };
/** How near to the branch (m) it starts to close in, and where it ends. */
const REACH = { from: 5, to: 1.4 };

const BRANCH = new Vector3(...BIRD_POSITION);

/** Its color at the afternoon, the golden hour and night: the low sky (dusk.ts). */
const COLORS = dayColors("#d7dccb", "#e2a67c", "#18213a");

/** How close the haze has come (0..1) at a camera position: whole beside the branch. */
export const closeUp = (camera: Vector3) =>
  1 - MathUtils.smoothstep(camera.distanceTo(BRANCH), REACH.to, REACH.from);

/**
 * The haze, colored by the time of day. Beside the Tanabata branch it comes closer, so
 * that the papers and the bird stand out from a soft background.
 */
export function Haze() {
  const fog = useRef<Fog>(null);
  useFrame(({ camera }) => {
    if (!fog.current) return;
    mixDay(fog.current.color, COLORS, drawnTimeOfDay());
    const t = 1 - closeUp(camera.position);
    fog.current.near = MathUtils.lerp(CLOSE_UP.near, FAR_VIEW.near, t);
    fog.current.far = MathUtils.lerp(CLOSE_UP.far, FAR_VIEW.far, t);
  });
  return (
    <fog
      ref={fog}
      attach="fog"
      args={[COLORS[0], FAR_VIEW.near, FAR_VIEW.far]}
    />
  );
}
