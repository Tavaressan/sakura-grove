import { useLoader } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  type Material,
} from "three";
import { reportBytes } from "../runtime/loading";
import type { QualityProfile } from "../runtime/quality";
import { dressBark } from "./backdrop/bark";
import { dressPlants } from "./backdrop/foliage";
import { petals } from "./backdrop/petals";
import { SAKURA_MODEL_URL } from "./layout";
import { ModelLoader } from "./ModelLoader";
import { thinInstances } from "./thinInstances";

/**
 * The shadow of an umbel: a square for each of its five flowers. Drawing every petal again
 * into the shadow map would cost more than the whole crown, for the same dapples.
 */
function umbelShadow() {
  const at: number[] = [];
  const out = new Vector3();
  const u = new Vector3();
  const w = new Vector3();
  for (let k = 0; k < 5; k++) {
    const a = (k * Math.PI * 2) / 4;
    const s = k === 4 ? 0 : 1.2;
    out.set(Math.cos(a) * Math.sin(s), Math.cos(s), Math.sin(a) * Math.sin(s));
    u.set(out.y, -out.x, 0.01).normalize().multiplyScalar(0.024);
    w.crossVectors(out, u);
    out.multiplyScalar(0.036);
    const corner = (i: number, j: number) =>
      at.push(out.x + u.x * i + w.x * j, out.y + u.y * i + w.y * j, out.z + u.z * i + w.z * j);
    for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [1, 0], [-1, 0], [0, -1]]) corner(i, j);
  }
  return new BufferGeometry().setAttribute("position", new BufferAttribute(Float32Array.from(at), 3));
}

const UMBELS = /^Sakura_Hero_(Blossoms|Near_)/;

/**
 * The hero sakura (assets/blender/environment/build_sakura.py), with its bark painted
 * here (backdrop/bark.ts) and the mass of its crown too (backdrop/foliage.ts). It stays
 * still in the wind, so nothing moves off a branch at the close-ups.
 */
export function Sakura({
  quality,
  onLoaded,
}: {
  quality: QualityProfile;
  onLoaded: () => void;
}) {
  const { scene } = useLoader(
    ModelLoader,
    SAKURA_MODEL_URL,
    undefined,
    reportBytes("sakura"),
  );

  useLayoutEffect(() => {
    const blossom = petals();
    const undo: (() => void)[] = [];
    const shadow = umbelShadow();
    const unseen = new MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: DoubleSide });
    const shadows: InstancedMesh[] = [];
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const loaded = node.material as Material;
      node.material = blossom;
      const umbels = node instanceof InstancedMesh && UMBELS.test(node.name);
      node.castShadow = quality.shadows && !umbels;
      if (quality.shadows && umbels) {
        const cast = new InstancedMesh(shadow, unseen, node.count);
        cast.instanceMatrix = node.instanceMatrix;
        cast.castShadow = true;
        // Só o mapa de sombra a desenha: na passada da câmera ela não teria nenhuma instância.
        cast.onBeforeRender = () => (cast.count = 0);
        cast.onAfterRender = () => (cast.count = node.count);
        shadows.push(cast);
      }
      node.receiveShadow = quality.shadows;
      // Drawn before the rest of the scene, the flowers and wood before the clouds: what
      // they hide is then not shaded.
      node.renderOrder = node.name === "Sakura_Hero_Clouds" ? -1 : -2;
      undo.push(() => (node.material = loaded));
    });
    if (shadows.length) scene.add(...shadows);
    const barked = dressBark(scene, "Sakura_Hero_Wood", quality.bark);
    const clouded = dressPlants(scene, quality.backdrop.cell);
    const thinned = thinInstances(scene, quality.environment);
    onLoaded();
    return () => {
      // The model is cached: leave it as it was loaded.
      thinned();
      clouded();
      barked();
      undo.forEach((back) => back());
      scene.remove(...shadows);
      shadow.dispose();
      unseen.dispose();
      blossom.dispose();
    };
  }, [scene, quality, onLoaded]);

  return <primitive object={scene} dispose={null} />;
}
