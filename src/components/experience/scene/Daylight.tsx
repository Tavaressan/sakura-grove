import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { DirectionalLight, HemisphereLight } from "three";
import { atTimeOfDay, drawnTimeOfDay, LIGHT, mixDay } from "./dusk";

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
