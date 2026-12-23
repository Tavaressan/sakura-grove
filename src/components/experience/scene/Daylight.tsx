import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Vector3, type DirectionalLight, type HemisphereLight } from "three";
import {
  atTimeOfDay,
  drawnDawn,
  drawnSun,
  drawnTimeOfDay,
  LIGHT,
  mixDay,
} from "./dusk";
import { RISE_POSITION } from "./layout";

/** Over the opening camera's shoulder, toward the origin. */
const TODAY: [number, number, number] = [1.5, 8, 9];
const AFTERNOON = new Vector3(...TODAY);
const DISTANCE = AFTERNOON.length();
const RISE = new Vector3(...RISE_POSITION);
const ORIGIN = new Vector3();

// The light at the sunset (sunset.ts), written each frame.
const direction = new Vector3();
const toSun = new Vector3();
const aim = new Vector3();

/** How much less the sky lights him at the sunset, so he is against the light. */
const BACKLIT = 0.3;
/** And how much less again at the dawn, where the camera sees his face against the sun. */
const DAWN_BACKLIT = 0.25;

/** The light of the grove, at the time of day of the journey (dusk.ts). */
export function Daylight({ shadows }: { shadows: boolean }) {
  const sky = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  useFrame(() => {
    if (!sky.current || !sun.current) return;
    const time = drawnTimeOfDay();
    mixDay(sky.current.color, LIGHT.sky, time);
    mixDay(sky.current.groundColor, LIGHT.ground, time);
    mixDay(sun.current.color, LIGHT.sun, time);
    sky.current.intensity = atTimeOfDay(time, ...LIGHT.skyIntensity);
    sun.current.intensity = atTimeOfDay(time, ...LIGHT.sunIntensity);
    // From today's light to the sun's, aimed at him on the rise, so the shadow box
    // follows him; back to today's (the moon) once the sun has set and its light faded,
    // and to the rising sun at the dawn.
    const s = drawnSun();
    if (s.toSun > 0) {
      toSun.set(s.x, s.y, s.z);
      direction.copy(AFTERNOON).normalize().lerp(toSun, s.toSun).normalize();
      aim.copy(ORIGIN).lerp(RISE, s.toSun);
      sun.current.position.copy(aim).addScaledVector(direction, DISTANCE);
    } else {
      aim.copy(ORIGIN);
      sun.current.position.copy(AFTERNOON);
    }
    sun.current.target.position.copy(aim);
    sun.current.target.updateMatrixWorld();
    sun.current.intensity *= s.light;
    sky.current.intensity *=
      1 - (BACKLIT + DAWN_BACKLIT * drawnDawn()) * s.glow;
  });
  return (
    <>
      {/* Colors and intensities are set each frame, before it is drawn. */}
      <hemisphereLight ref={sky} />
      {/* Over the opening camera's shoulder: it lights his back there and his cheek in the profile. */}
      <directionalLight
        ref={sun}
        position={TODAY}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-normalBias={0.03}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-6, 6, 6, -6, 1, 24]}
        />
      </directionalLight>
    </>
  );
}
