import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Mesh, type BufferGeometry, type Material } from "three";
import type { QualityProfile } from "../runtime/quality";
import { dressBark } from "./backdrop/bark";
import { petals } from "./backdrop/petals";
import { UME_MODEL_URL, UME_PLACE } from "./layout";
import { ModelLoader } from "./ModelLoader";

/** From this far (m) of its foot, every flower is drawn with its simple shape. */
const AFAR = 9;

/**
 * The ume over him on the rise, white in flower (assets/blender/environment/build_ume.py).
 * Still in the wind, as the hero sakura and the near trees: its flowers must not move off
 * the shoots. Only its wood casts a shadow (#196).
 */
export function Ume({ quality }: { quality: QualityProfile }) {
  const { scene } = useLoader(ModelLoader, UME_MODEL_URL);

  // The clusters seen from near, each with its own shape and the simple one of the same cluster.
  const clusters = useRef<{ node: Mesh; near: BufferGeometry; afar: BufferGeometry }[]>([]);

  useFrame(({ camera }) => {
    const [x, , z] = UME_PLACE.position;
    const far = Math.hypot(camera.position.x - x, camera.position.z - z) > AFAR;
    for (const { node, near, afar } of clusters.current)
      node.geometry = far ? afar : near;
  });

  useLayoutEffect(() => {
    const paired = [1, 2, 3, 4].flatMap((kind) => {
      const node = scene.getObjectByName(`Ume_Blossoms_${kind}`);
      const simple = scene.getObjectByName(`Ume_Blossoms_${kind + 4}`);
      return node instanceof Mesh && simple instanceof Mesh
        ? [{ node, near: node.geometry, afar: simple.geometry }]
        : [];
    });
    clusters.current = paired;
    const blossom = petals(0.62);
    const undo: (() => void)[] = [];
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = quality.shadows && node.name === "Ume_Wood";
      const loaded = node.material as Material;
      node.material = blossom;
      undo.push(() => (node.material = loaded));
    });
    const barked = dressBark(scene, "Ume_Wood", quality.bark, 1, "ume");
    return () => {
      // The model is cached: leave it as it was loaded.
      barked();
      undo.forEach((back) => back());
      for (const { node, near } of paired) node.geometry = near;
      clusters.current = [];
      blossom.dispose();
    };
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
