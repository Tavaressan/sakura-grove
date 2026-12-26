import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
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
import { inParts } from "./parts";
import { thinInstances } from "./thinInstances";
import { treeWind } from "./treeWind";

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
/** Em quantas partes cada malha de flores é cortada da vista, e quanto (m) o vento as leva. */
const PARTS = 8;
const SWAY = 0.25;

/** O modelo já nasce no lugar dele na cena. */
const PLACE = { position: [0, 0, 0], scale: 1, yaw: 0 } as const;

/**
 * The hero sakura (assets/blender/environment/build_sakura.py), with its bark painted
 * here (backdrop/bark.ts) and the mass of its crown too (backdrop/foliage.ts). In the wind
 * each limb carries its flowers and their shadow, so nothing moves off a branch at the
 * close-ups, and the limb of the flower he touches holds still at its tip (treeWind.ts).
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

  const wind = useRef<ReturnType<typeof treeWind>>(null);
  useFrame((_, delta) => wind.current?.blow(delta));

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
        const shade = shadow.clone();
        shade.setAttribute("_LIMB", node.geometry.getAttribute("_LIMB"));
        const cast = new InstancedMesh(shade, unseen, node.count);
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
    const whole = scene.children.filter(
      (node): node is InstancedMesh => node instanceof InstancedMesh && UMBELS.test(node.name),
    );
    const parts = whole.flatMap((node) => inParts(node, PARTS, SWAY));
    whole.forEach((node) => (node.visible = false));
    scene.add(...parts);
    const wood = scene.getObjectByName("Sakura_Hero_Wood");
    const blowing =
      wood instanceof Mesh
        ? treeWind(
            wood,
            PLACE,
            scene.children.flatMap((mesh) =>
              mesh instanceof Mesh && mesh.name !== "Sakura_Hero_Pointed"
                ? [{ mesh, flutter: mesh === wood ? 0 : mesh.name === "Sakura_Hero_Clouds" ? 0.05 : 0.16 }]
                : [],
            ),
          )
        : null;
    wind.current = blowing;
    onLoaded();
    return () => {
      // The model is cached: leave it as it was loaded.
      wind.current = null;
      blowing?.dispose();
      scene.remove(...parts);
      parts.forEach((part) => {
        part.geometry.dispose();
        part.dispose();
      });
      whole.forEach((node) => (node.visible = true));
      thinned();
      clouded();
      barked();
      undo.forEach((back) => back());
      scene.remove(...shadows);
      shadows.forEach(({ geometry }) => geometry.dispose());
      unseen.dispose();
      blossom.dispose();
    };
  }, [scene, quality, onLoaded]);

  return <primitive object={scene} dispose={null} />;
}
