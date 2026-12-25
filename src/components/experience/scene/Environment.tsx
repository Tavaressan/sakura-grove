import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import {
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  type Group,
  type Material,
  type Object3D,
} from "three";
import { reportBytes } from "../runtime/loading";
import type { QualityProfile } from "../runtime/quality";
import { ENVIRONMENT_MODEL_URL } from "./layout";
import { ModelLoader } from "./ModelLoader";
import { dressBark } from "./backdrop/bark";
import { growField } from "./backdrop/field";
import { dressPlants } from "./backdrop/foliage";
import { thinLawn } from "./backdrop/grass";
import { useDusk } from "./dusk";
import { thinInstances } from "./thinInstances";
import { GUST_GLSL, WIND } from "./wind";

// Nodes, instances and budget: docs/review/m02/environment/README.md.

// The reeds and the far crowns in the wind (wind.ts): meters the top of each
// instance moves in a strong gust, bending by height². The near trees stay still; the hero
// sakura and the ume bend limb by limb (treeWind.ts), and the grass in its own material
// (backdrop/grass.ts).
const SWAY: Readonly<Record<string, number>> = {
  Shore_Reeds: 0.1,
  TreeLine_Spreading: 0.12,
  TreeLine_Round: 0.12,
  TreeLine_Tall: 0.15,
};

// After three's own projection.
const SWAY_GLSL = /* glsl */ `
#include <project_vertex>
{
  vec2 root = (modelMatrix * instanceMatrix[3]).xz;
  float rise = pow(clamp(transformed.y / swayHeight, 0.0, 1.0), 2.0);
  float wave = sin(windTime * 1.9 + root.x * 1.3 + root.y * 0.7);
  float tremble = sin(windTime * 6.0 + root.x * 17.0 + root.y * 11.0);
  vec2 push = windStrength * swayAmp * rise * gustAt(root)
    * (windDir * (0.6 + 0.4 * wave) + vec2(-windDir.y, windDir.x) * 0.25 * tremble);
  mvPosition.xyz += mat3(viewMatrix) * vec3(push.x, 0.0, push.y);
  gl_Position = projectionMatrix * mvPosition;
}
`;

/** A copy of a material whose instances sway in the wind; the loaded one is left as it is. */
function swaying(today: Material, amp: number, height: number) {
  const material = today.clone();
  // The painted crowns have a shader of their own (backdrop/foliage.ts): it goes first.
  material.customProgramCacheKey = () => `sway:${today.customProgramCacheKey()}`;
  material.onBeforeCompile = (shader, gl) => {
    today.onBeforeCompile(shader, gl);
    Object.assign(shader.uniforms, WIND, {
      swayAmp: { value: amp },
      swayHeight: { value: height },
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        "void main() {",
        `${GUST_GLSL}\nuniform float swayAmp;\nuniform float swayHeight;\nvoid main() {`,
      )
      .replace("#include <project_vertex>", SWAY_GLSL);
  };
  return material;
}

type Swaying = { mesh: InstancedMesh; today: Material; windy: Material };

/** The swaying nodes of the model, each with its material and its copy in the wind. */
function windyFoliage(scene: Object3D) {
  const list: Swaying[] = [];
  scene.traverse((node) => {
    const amp = SWAY[node.name];
    if (amp === undefined || !(node instanceof InstancedMesh)) return;
    const today = node.material as Material;
    node.geometry.computeBoundingBox();
    const height = Math.max(node.geometry.boundingBox?.max.y ?? 1, 0.01);
    list.push({ mesh: node, today, windy: swaying(today, amp, height) });
  });
  return list;
}

/**
 * With no wind (paused) the loaded materials draw, so a still frame is today's to the
 * pixel: the copies alone would change the order of the draws.
 */
function blow(foliage: readonly Swaying[], blowing: boolean) {
  for (const { mesh, today, windy } of foliage)
    mesh.material = blowing ? windy : today;
}

/** The place: ground, lake, trees and sky. */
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

  const foliage = useRef<Swaying[]>([]);
  const lawn = useRef<Group>(null);
  useLayoutEffect(() => {
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.receiveShadow = quality.shadows && node.name === "Terrain_Ground";
      // The sky and the hills are painted with their own distance haze.
      if (node.material instanceof MeshBasicMaterial) node.material.fog = false;
    });
    onLoaded();
    const thinned = thinInstances(scene, quality.environment);
    const grown = growField(scene, quality);
    lawn.current = grown.lawn;
    const undressed = dressPlants(scene, quality.backdrop.cell);
    const barked = dressBark(scene, "Sakura_Grove_Wood", quality.bark, 1.9);
    const swaying = windyFoliage(scene);
    foliage.current = swaying;
    return () => {
      // The model is cached: leave it as it was loaded.
      blow(swaying, false);
      swaying.forEach(({ windy }) => windy.dispose());
      foliage.current = [];
      barked();
      undressed();
      lawn.current = null;
      grown.undo();
      thinned();
    };
  }, [scene, quality, onLoaded]);

  useFrame(({ camera }) => {
    blow(foliage.current, WIND.windStrength.value > 0);
    if (lawn.current) thinLawn(lawn.current, camera);
  });

  useDusk(scene);

  return <primitive object={scene} dispose={null} />;
}
