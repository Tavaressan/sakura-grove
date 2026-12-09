import { useLoader } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { InstancedMesh, Mesh, MeshBasicMaterial } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { QualityProfile } from "../runtime/quality";
import { ENVIRONMENT_MODEL_URL } from "./layout";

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
  const { scene } = useLoader(GLTFLoader, ENVIRONMENT_MODEL_URL);

  useLayoutEffect(() => {
    // The loaded model is cached and shared, so whatever this mount thins or hides
    // is put back when it leaves.
    const undo: (() => void)[] = [];
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = quality.shadows && CASTS_SHADOW.test(node.name);
      node.receiveShadow = quality.shadows && node.name === "Terrain_Ground";
      // The sky and the hills are painted with their own distance haze.
      if (node.material instanceof MeshBasicMaterial) node.material.fog = false;

      const share = quality.environment[node.name];
      if (share === 0) {
        node.visible = false;
        undo.push(() => (node.visible = true));
      } else if (share !== undefined && node instanceof InstancedMesh) {
        const full = node.count;
        node.count = Math.ceil(full * share); // stored shuffled: thins evenly
        undo.push(() => (node.count = full));
      }
    });
    onLoaded();
    return () => undo.forEach((restore) => restore());
  }, [scene, quality, onLoaded]);

  return <primitive object={scene} dispose={null} />;
}
