import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  Color,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  type Object3D,
} from "three";
import { snapToWaypoint } from "../camera/interpolate";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { timeOfDay } from "./timeOfDay";

// VETOR-PLACEHOLDER(#79) minimal night sky: the painted sky (its vertex colors) fades
// to a flat two-tone night. The dusk colors, lights, fog and water come with #79.
const SKY = new ShaderMaterial({
  vertexColors: true,
  uniforms: {
    diffuse: { value: new Color(1, 1, 1) },
    night: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec3 vColor;
    varying float vHeight;
    void main() {
      vColor = vec3(color);
      vHeight = normalize(position).y;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 diffuse;
    uniform float night;
    varying vec3 vColor;
    varying float vHeight;
    void main() {
      vec3 dark = mix(vec3(0.012, 0.018, 0.045), vec3(0.002, 0.003, 0.012), clamp(vHeight * 2.0, 0.0, 1.0));
      gl_FragColor = vec4(mix(diffuse * vColor, dark, night), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
});

/** The time of day the sky was last drawn with. */
export const drawnTimeOfDay = (): number => SKY.uniforms.night.value;

/**
 * Gives the sky of the environment the time of day of the journey. While mounted, the
 * painted sky draws with the night shader; at 0 it looks as painted.
 */
export function useNightSky(scene: Object3D) {
  const progress = useRef(0);
  const reduced = useRef(false);

  useLayoutEffect(() => {
    const sky = scene.getObjectByName("Horizon_Sky");
    if (!(sky instanceof Mesh) || !(sky.material instanceof MeshBasicMaterial)) {
      return;
    }
    const painted = sky.material;
    SKY.uniforms.diffuse.value.copy(painted.color);
    sky.material = SKY;
    // The model is cached: leave its sky as it was loaded.
    return () => {
      sky.material = painted;
    };
  }, [scene]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      reduced.current = mq.matches;
    };
    onChange();
    mq.addEventListener("change", onChange);
    progress.current = readJourneyProgress();
    const unsubscribe = subscribeJourneyProgress((p) => {
      progress.current = p;
    });
    return () => {
      mq.removeEventListener("change", onChange);
      unsubscribe();
    };
  }, []);

  useFrame(() => {
    // Reduced motion: no change of light on the way, as the camera does not travel.
    const p = reduced.current
      ? snapToWaypoint(progress.current)
      : progress.current;
    SKY.uniforms.night.value = timeOfDay(p);
  });
}
