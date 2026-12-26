import { useThree } from "@react-three/fiber";
import { useEffect, type RefObject } from "react";
import type { Object3D } from "three";

/**
 * Compiles the shaders of what is still hidden as it mounts, behind the loading screen. They
 * would be compiled in the first frame that shows it, which would then hold the journey.
 * `drawn` changes with the materials.
 */
export function useCompiled(object: RefObject<Object3D | null>, drawn: unknown) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { gl, camera, scene } = get();
    if (object.current) gl.compile(object.current, camera, scene);
  }, [get, object, drawn]);
}
