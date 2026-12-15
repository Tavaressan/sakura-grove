import { useLoader } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { Mesh, MeshBasicMaterial } from "three";
import { reportBytes } from "../runtime/loading";
import type { QualityProfile } from "../runtime/quality";
import { ENVIRONMENT_MODEL_URL } from "./layout";
import { ModelLoader } from "./ModelLoader";
import { useNightSky } from "./nightSky";
import { thinInstances } from "./thinInstances";

// Nodes, instances and budget: docs/review/m02/environment/README.md.
const CASTS_SHADOW = /^Sakura_Hero_/;

/** The place: ground, lake, trees, sakura and sky. */
export function Environment({
  quality,
  onLoaded,
}: {
  quality: QualityProfile;
  onLoaded: () => void;
}) {
  const { scene } = useLoader(
    ModelLoader,
    ENVIRONMENT_MODEL_URL,
    undefined,
    reportBytes("environment"),
  );

  useLayoutEffect(() => {
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = quality.shadows && CASTS_SHADOW.test(node.name);
      node.receiveShadow = quality.shadows && node.name === "Terrain_Ground";
      // The sky and the hills are painted with their own distance haze.
      if (node.material instanceof MeshBasicMaterial) node.material.fog = false;
    });
    onLoaded();
    return thinInstances(scene, quality.environment);
  }, [scene, quality, onLoaded]);

  useNightSky(scene);

  return <primitive object={scene} dispose={null} />;
}
