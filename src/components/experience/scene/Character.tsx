import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import {
  Color,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  SkinnedMesh,
  Vector2,
  Vector3,
  type Object3D,
} from "three";
import { drawnJourney } from "../camera/drawnJourney";
import { reportBytes } from "../runtime/loading";
import { motionPaused } from "../runtime/motion";
import { CharacterAnimator } from "./characterAnimator";
import {
  characterPlace,
  characterState,
  PLACES,
  type CharacterPlace,
} from "./characterPlace";
import {
  atTimeOfDay,
  drawnDawn,
  drawnSun,
  drawnTimeOfDay,
} from "./dusk";
import { CLOTH, elbowBend, withFabric } from "./fabric";
import { EYE_RADIUS, eyeDrift, FACE, LID_CLOSED, SMILE, withFace } from "./face";
import { FILL, withFill } from "./fillLight";
import { HEM, leanHem, withHem, type Trail } from "./hem";
import { CHARACTER_MODEL_URL } from "./layout";
import { ModelLoader } from "./ModelLoader";
import { RIM, withRim } from "./rimLight";
import { gustAt, WIND } from "./wind";

// The fill light (fillLight.ts): sky light off the lake by day, moonlight at night.
const DAY_FILL = new Color("#ffe9d2");
const NIGHT_FILL = new Color("#9db4ea");
// At the dawn the sun is behind him, and what reaches his face is the paler sky across from it.
const DAWN_FILL = new Color("#dfd8da");
const DAWN_STRENGTH = 1.9;
const DAY_STRENGTH = 1.1;
const NIGHT_STRENGTH = 1.5;

// The loaded model is cached: its materials get their lights and weave once.
const rimmed = new WeakSet<MeshStandardMaterial>();

const drift = new Vector2();
const hipsAt = new Vector3();
const hipsUp = new Vector3();
const wind = new Vector2();
const dawnFrom = new Vector3();

/** Tells the painted face (face.ts) and the sleeves (fabric.ts) what the bones of this pose say. */
function readPose(model: Object3D, seconds: number) {
  const eye = model.getObjectByName("LeftEye");
  const lid = model.getObjectByName("LeftLid");
  const mouth = model.getObjectByName("LeftMouth");
  const hat = model.getObjectByName("HatMesh");
  const [left, right] = ["LeftLowerArm", "RightLowerArm"].map((n) => model.getObjectByName(n));
  if (!eye || !lid || !mouth || !hat || !left || !right) return;
  eyeDrift(seconds, drift);
  FACE.gaze.value
    .set(Math.sin(eye.rotation.y + drift.x), Math.sin(drift.y - eye.rotation.x))
    .multiplyScalar(EYE_RADIUS);
  FACE.lids.value = lid.rotation.x / LID_CLOSED;
  FACE.smile.value = MathUtils.clamp(mouth.rotation.x / SMILE, 0, 1);
  CLOTH.elbows.value.set(elbowBend(left.quaternion), elbowBend(right.quaternion));
  hat.updateWorldMatrix(true, false);
  FACE.toHat.value.copy(hat.matrixWorld).invert();
}

/** The jacket's hem (hem.ts) after this pose, `delta` seconds after the last one. */
function swayHem(root: Object3D, model: Object3D, trail: Trail, delta: number) {
  const hips = model.getObjectByName("Hips");
  if (!hips) return;
  hips.updateWorldMatrix(true, false);
  hipsUp.setFromMatrixColumn(hips.matrixWorld, 1);
  root.worldToLocal(hipsAt.setFromMatrixPosition(hips.matrixWorld));
  const { x, z } = root.position;
  const gust = gustAt(WIND.windTime.value, x, z) * WIND.windStrength.value;
  wind.copy(WIND.windDir.value).multiplyScalar(gust).rotateAround(ORIGIN, root.rotation.y);
  leanHem(HEM.hemLean.value, trail, hipsAt, wind, Math.max(0, hipsUp.y) ** 4, delta, motionPaused());
}

const ORIGIN = new Vector2();

// The model is 1 unit = 1 m with its origin between the feet, so it needs no
// scaling. Bones, axes, clips and the hat: assets/blender/character/README.md.
/**
 * The protagonist, and the single writer of his place: both it and his clip follow the
 * waypoint the camera is drawn at (characterPlace.ts), so he only moves out of frame.
 */
export function Character({ onLoaded }: { onLoaded: () => void }) {
  const { scene, animations } = useLoader(
    ModelLoader,
    CHARACTER_MODEL_URL,
    undefined,
    reportBytes("character"),
  );
  const animator = useRef<CharacterAnimator>(null);
  const root = useRef<Group>(null);
  const place = useRef<CharacterPlace | null>(null);
  /** Seconds he has been moving: the small life of the eyes stops with the motion. */
  const alive = useRef(0);
  const trail = useRef<Trail>({ x: 0, z: 0, started: false });

  useLayoutEffect(() => {
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = true; // only has an effect where the profile has shadows
      // Three measures a skinned mesh once, in the pose it first sees, so a later
      // pose could be culled while still on screen.
      if (node instanceof SkinnedMesh) node.frustumCulled = false;
      // The warm outline against the rising sun (rimLight.ts), the light on his face by
      // day (fillLight.ts), the weave of the jacket and the hat (fabric.ts), the hem that
      // leans (hem.ts), and the paint of the face (face.ts).
      const materials = Array.isArray(node.material)
        ? node.material
        : [node.material];
      for (const m of materials)
        if (m instanceof MeshStandardMaterial && !rimmed.has(m)) {
          rimmed.add(m);
          withRim(m);
          withFill(m);
          withFabric(m);
          withHem(m);
          withFace(m);
        }
    });
    onLoaded();
  }, [scene, onLoaded]);

  useLayoutEffect(() => {
    const current = new CharacterAnimator(scene, animations);
    animator.current = current;
    return () => {
      animator.current = null;
      current.dispose();
    };
  }, [scene, animations]);

  // After JourneyCamera's (mounted first, same priority): this frame's progress.
  useFrame(({ camera }, delta) => {
    const sun = drawnSun();
    RIM.rimDir.value.set(sun.x, sun.y, sun.z);
    RIM.rimStrength.value = drawnDawn();
    const time = drawnTimeOfDay();
    const day = atTimeOfDay(time, 1, 0, 0);
    const dawn = drawnDawn();
    const night = atTimeOfDay(time, 0, 0, 1) * (1 - dawn);
    FILL.fillColor.value
      .copy(night > 0 ? NIGHT_FILL : DAY_FILL)
      .multiplyScalar(night > 0 ? NIGHT_STRENGTH * night : DAY_STRENGTH * day * (1 - dawn));
    FILL.fillColor.value.r += DAWN_FILL.r * DAWN_STRENGTH * dawn;
    FILL.fillColor.value.g += DAWN_FILL.g * DAWN_STRENGTH * dawn;
    FILL.fillColor.value.b += DAWN_FILL.b * DAWN_STRENGTH * dawn;
    const progress = drawnJourney();
    const where = characterPlace(progress);
    const state = characterState(progress);
    if (root.current && where !== place.current) {
      // The first frame: a direct link or a reload finds him already in his clip.
      if (place.current === null) animator.current?.settle(state);
      place.current = where;
      const { position, facingY } = PLACES[where];
      root.current.position.set(...position);
      root.current.rotation.set(0, facingY, 0);
    }
    if (root.current) {
      // By day from ahead of him, a little up; at night from the camera's side. At the dawn it
      // turns halfway to a point ahead of him and away from the sun, so the face keeps its planes.
      const { y } = root.current.rotation;
      if (night > 0 || dawn > 0)
        FILL.fillDir.value.copy(camera.position).sub(root.current.position).normalize();
      else FILL.fillDir.value.set(Math.sin(y), 0.35, Math.cos(y));
      dawnFrom.set(Math.sin(y) + 0.5 * Math.cos(y), 0.38, Math.cos(y) - 0.5 * Math.sin(y)).normalize();
      FILL.fillDir.value.lerp(dawnFrom, 0.5 * dawn);
      FILL.fillDir.value.normalize();
    }
    // Paused (MotionToggle, or reduced motion), he holds one pose per place.
    animator.current?.setStill(motionPaused());
    animator.current?.play(state);
    animator.current?.update(delta);
    alive.current = motionPaused() ? 0 : alive.current + Math.min(delta, 0.05);
    readPose(scene, alive.current);
    if (root.current)
      swayHem(root.current, scene, trail.current, Math.min(delta, 0.05));
  });

  return (
    <group ref={root}>
      <primitive object={scene} dispose={null} />
    </group>
  );
}
