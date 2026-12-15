import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { DirectionalLight, HemisphereLight } from "three";
import { atTimeOfDay, dayColors, drawnTimeOfDay, mixDay } from "./dusk";

// Afternoon (ENV-003), golden hour and moonlight.
const SKY = dayColors("#e4edf5", "#ffcf9e", "#5a6c9e");
const GROUND = dayColors("#c4ac7c", "#8c5a44", "#141a2a");
const SUN = dayColors("#ffe6bd", "#ffa45c", "#a9bce8");
const SKY_INTENSITY = [2.3, 1.9, 0.55] as const;
const SUN_INTENSITY = [2.7, 2.4, 0.4] as const;

/** The light of the grove, at the time of day of the journey (dusk.ts). */
export function Daylight({ shadows }: { shadows: boolean }) {
  const sky = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  useFrame(() => {
    if (!sky.current || !sun.current) return;
    const time = drawnTimeOfDay();
    mixDay(sky.current.color, SKY, time);
    mixDay(sky.current.groundColor, GROUND, time);
    mixDay(sun.current.color, SUN, time);
    sky.current.intensity = atTimeOfDay(time, ...SKY_INTENSITY);
    sun.current.intensity = atTimeOfDay(time, ...SUN_INTENSITY);
  });
  return (
    <>
      {/* Colors and intensities are set each frame, before it is drawn. */}
      <hemisphereLight ref={sky} />
      {/* Over the opening camera's shoulder: it lights his back there and his cheek in the profile. */}
      <directionalLight
        ref={sun}
        position={[1.5, 8, 9]}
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
