import { useLoader } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { Mesh } from "three";
import type { QualityProfile } from "../runtime/quality";
import { UME_MODEL_URL, UME_PLACE } from "./layout";
import { ModelLoader } from "./ModelLoader";

/**
 * The ume over him on the rise, white in flower (assets/blender/environment/build_ume.py).
 * Still in the wind, as the hero sakura and the near trees: its stalked flowers must not
 * move off the shoots. Only its wood casts a shadow (#196).
 */
export function Ume({ quality }: { quality: QualityProfile }) {
  const { scene } = useLoader(ModelLoader, UME_MODEL_URL);

  useLayoutEffect(() => {
    scene.traverse((node) => {
      if (node instanceof Mesh)
        node.castShadow = quality.shadows && node.name === "Ume_Wood";
    });
  }, [scene, quality]);

  return (
    <primitive
      object={scene}
      position={UME_PLACE.position}
      scale={UME_PLACE.scale}
      rotation-y={UME_PLACE.yaw}
      dispose={null}
    />
  );
}
