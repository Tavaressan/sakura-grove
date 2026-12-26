import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { BufferGeometry, InstancedMesh, Mesh, type Material } from "three";
import type { QualityProfile } from "../runtime/quality";
import { dressBark } from "./backdrop/bark";
import { petals } from "./backdrop/petals";
import { UME_MODEL_URL, UME_PLACE } from "./layout";
import { ModelLoader } from "./ModelLoader";
import { inParts } from "./parts";
import { treeWind } from "./treeWind";

/** From this far (m) of its foot, every flower is drawn with its simple shape. */
const AFAR = 9;
/** Em quantas partes cada malha de flores é cortada da vista, e quanto (do modelo) o vento as leva. */
const PARTS = 8;
const SWAY = 0.15;

/** A forma simples com os lugares nos galhos dos buquês de perto, que ela substitui de longe. */
function onLimbsOf(near: BufferGeometry, simple: BufferGeometry) {
  const geometry = new BufferGeometry();
  for (const [name, attribute] of Object.entries(simple.attributes))
    geometry.setAttribute(name, attribute);
  geometry.setAttribute("_LIMB", near.getAttribute("_LIMB"));
  return geometry.setIndex(simple.index);
}

/**
 * The ume over him on the rise, white in flower (assets/blender/environment/build_ume.py).
 * In the wind each limb carries its flowers, so none moves off a shoot (treeWind.ts). Only
 * its wood casts a shadow (#196).
 */
export function Ume({ quality }: { quality: QualityProfile }) {
  const { scene } = useLoader(ModelLoader, UME_MODEL_URL);

  // The clusters seen from near, each with its own shape and the simple one of the same cluster.
  const clusters = useRef<{ node: Mesh; near: BufferGeometry; afar: BufferGeometry }[]>([]);

  const wind = useRef<ReturnType<typeof treeWind>>(null);

  useFrame(({ camera }, delta) => {
    wind.current?.blow(delta);
    const [x, , z] = UME_PLACE.position;
    const far = Math.hypot(camera.position.x - x, camera.position.z - z) > AFAR;
    for (const { node, near, afar } of clusters.current)
      node.geometry = far ? afar : near;
  });

  useLayoutEffect(() => {
    const blossom = petals(0.62);
    const undo: (() => void)[] = [];
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = quality.shadows && node.name === "Ume_Wood";
      const loaded = node.material as Material;
      node.material = blossom;
      undo.push(() => (node.material = loaded));
    });
    const whole = scene.children.filter(
      (node): node is InstancedMesh => node instanceof InstancedMesh && /^Ume_Blossoms_/.test(node.name),
    );
    const parts = whole.flatMap((node) => inParts(node, PARTS, SWAY));
    const paired = [1, 2, 3, 4].flatMap((kind) => {
      const simple = scene.getObjectByName(`Ume_Blossoms_${kind + 4}`);
      return simple instanceof Mesh
        ? parts
            .filter((part) => part.name === `Ume_Blossoms_${kind}`)
            .map((node) => ({ node, near: node.geometry, afar: onLimbsOf(node.geometry, simple.geometry) }))
        : [];
    });
    clusters.current = paired;
    whole.forEach((node) => (node.visible = false));
    scene.add(...parts);
    const barked = dressBark(scene, "Ume_Wood", quality.bark, 1, "ume");
    const wood = scene.getObjectByName("Ume_Wood");
    const blowing =
      wood instanceof Mesh
        ? treeWind(
            wood,
            UME_PLACE,
            scene.children.flatMap((mesh) =>
              mesh instanceof Mesh ? [{ mesh, flutter: mesh === wood ? 0 : 0.13 }] : [],
            ),
          )
        : null;
    wind.current = blowing;
    return () => {
      wind.current = null;
      blowing?.dispose();
      // The model is cached: leave it as it was loaded.
      barked();
      undo.forEach((back) => back());
      paired.forEach(({ near, afar }) => {
        near.dispose();
        afar.dispose();
      });
      scene.remove(...parts);
      parts.forEach((part) => {
        part.geometry.dispose();
        part.dispose();
      });
      whole.forEach((node) => (node.visible = true));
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
