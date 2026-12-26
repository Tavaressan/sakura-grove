import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import {
  Box3,
  Frustum,
  HalfFloatType,
  Light,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Plane,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type Scene,
  type WebGLRenderer,
} from "three";
import type { QualityProfile } from "../../runtime/quality";
import { LAKE_LEVEL } from "../layout";
import { WATER } from "./water";

/** What the lake shows, by node: the far things only, so that a frame stays cheap. */
const REFLECTED =
  /^(Horizon_Sky|Backdrop_|TreeLine_|Undergrowth_Bushes|Trees_Open_Wood|Terrain_Ground|Petal_River)/;
/** The layer the mirror's camera sees. */
const LAYER = 1;

const BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
const size = new Vector2();
const frustum = new Frustum();
const seen = new Matrix4();
const surface = new Plane();
const UP = new Vector3(0, 1, 0);
const forward = new Vector3();
const clip = new Vector4();
const corner = new Vector4();

/** Poses `mirror` under the water, as the reflection of `camera`, cut at the surface. */
function pose(mirror: PerspectiveCamera, camera: PerspectiveCamera) {
  camera.updateMatrixWorld();
  mirror.position.copy(camera.position);
  mirror.position.y = 2 * LAKE_LEVEL - camera.position.y;
  camera.getWorldDirection(forward);
  forward.y *= -1;
  mirror.up.copy(UP).applyQuaternion(camera.quaternion);
  mirror.up.y *= -1;
  mirror.up.negate();
  mirror.lookAt(forward.add(mirror.position));
  mirror.updateMatrixWorld();
  mirror.projectionMatrix.copy(camera.projectionMatrix);

  WATER.mirrorAt.value
    .copy(BIAS)
    .multiply(mirror.projectionMatrix)
    .multiply(mirror.matrixWorldInverse);

  // An oblique near plane (Lengyel): nothing under the water gets into the mirror.
  surface.setFromNormalAndCoplanarPoint(UP, forward.set(0, LAKE_LEVEL + 0.02, 0));
  surface.applyMatrix4(mirror.matrixWorldInverse);
  clip.set(surface.normal.x, surface.normal.y, surface.normal.z, surface.constant);
  const p = mirror.projectionMatrix.elements;
  corner.set(
    (Math.sign(clip.x) + p[8]) / p[0],
    (Math.sign(clip.y) + p[9]) / p[5],
    -1,
    (1 + p[10]) / p[14],
  );
  clip.multiplyScalar(2 / clip.dot(corner));
  p[2] = clip.x;
  p[6] = clip.y;
  p[10] = clip.z + 1;
  p[14] = clip.w;
}

/** Lado (m) dos pedaços em que o lago é procurado na vista. */
const PIECE = 6;

/**
 * As caixas de cada pedaço do lago. Uma só, do lago todo, está quase sempre na vista, e o
 * espelho seria desenhado sem que se visse água.
 */
export function piecesOf(lake: Mesh): Box3[] {
  lake.updateWorldMatrix(true, false);
  const position = lake.geometry.getAttribute("position");
  const index = lake.geometry.index;
  const pieces = new Map<string, Box3>();
  const corners = [new Vector3(), new Vector3(), new Vector3()];
  const count = index?.count ?? position.count;
  for (let i = 0; i < count; i += 3) {
    corners.forEach((c, k) =>
      c.fromBufferAttribute(position, index ? index.getX(i + k) : i + k).applyMatrix4(lake.matrixWorld),
    );
    const key = `${Math.floor(corners[0].x / PIECE)},${Math.floor(corners[0].z / PIECE)}`;
    const box = pieces.get(key) ?? new Box3();
    corners.forEach((c) => box.expandByPoint(c));
    pieces.set(key, box);
  }
  return [...pieces.values()];
}

type Mirror = { camera: PerspectiveCamera; target: WebGLRenderTarget; pieces?: Box3[] };

/** Draws the mirror for a camera, if the lake is in its view. */
function draw(
  gl: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  mirror: Mirror,
  share: number,
) {
  const lake = scene.getObjectByName("Lake_Water");
  if (!(lake instanceof Mesh)) return;
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(
    seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
  mirror.pieces ??= piecesOf(lake);
  if (!mirror.pieces.some((piece) => frustum.intersectsBox(piece))) return;

  scene.traverse((node) => {
    if (node instanceof Light || REFLECTED.test(node.name)) node.layers.enable(LAYER);
  });
  gl.getDrawingBufferSize(size).multiplyScalar(share).floor();
  if (mirror.target.width !== size.x || mirror.target.height !== size.y)
    mirror.target.setSize(size.x, size.y);
  pose(mirror.camera, camera);

  const shadows = gl.shadowMap.autoUpdate;
  gl.shadowMap.autoUpdate = false;
  gl.setRenderTarget(mirror.target);
  gl.clear();
  gl.render(scene, mirror.camera);
  gl.setRenderTarget(null);
  gl.shadowMap.autoUpdate = shadows;
  WATER.mirrored.value = 1;
}

/**
 * Draws what the lake mirrors, before the frame that shows it, whenever the lake is in
 * view: a second, smaller picture of the sky, the land and the trees on the banks.
 */
export function LakeMirror({ quality }: { quality: QualityProfile }) {
  const { mirror: share, mirrorSamples } = quality.backdrop;
  const mirror = useRef<Mirror | null>(null);
  useEffect(() => {
    const target = new WebGLRenderTarget(16, 16, {
      type: HalfFloatType,
      samples: mirrorSamples,
    });
    const camera = new PerspectiveCamera();
    camera.layers.set(LAYER);
    mirror.current = { camera, target };
    WATER.mirror.value = target.texture;
    return () => {
      mirror.current = null;
      WATER.mirrored.value = 0;
      WATER.mirror.value = null;
      target.dispose();
    };
  }, [mirrorSamples]);

  useFrame(({ gl, scene, camera }) => {
    if (mirror.current && camera instanceof PerspectiveCamera)
      draw(gl, scene, camera, mirror.current, share);
  });
  return null;
}
