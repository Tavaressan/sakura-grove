import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Group, Mesh, MeshStandardMaterial, SkinnedMesh } from "three";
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
import { drawnDawn, drawnSun } from "./dusk";
import { CHARACTER_MODEL_URL } from "./layout";
import { ModelLoader } from "./ModelLoader";
import { RIM, withRim } from "./rimLight";

// The loaded model is cached: its materials get the rim light once.
const rimmed = new WeakSet<MeshStandardMaterial>();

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

  useLayoutEffect(() => {
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = true; // only has an effect where the profile has shadows
      // Three measures a skinned mesh once, in the pose it first sees, so a later
      // pose could be culled while still on screen.
      if (node instanceof SkinnedMesh) node.frustumCulled = false;
      // The warm outline against the rising sun (rimLight.ts).
      const materials = Array.isArray(node.material)
        ? node.material
        : [node.material];
      for (const m of materials)
        if (m instanceof MeshStandardMaterial && !rimmed.has(m)) {
          rimmed.add(m);
          withRim(m);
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
  useFrame((_, delta) => {
    const sun = drawnSun();
    RIM.rimDir.value.set(sun.x, sun.y, sun.z);
    RIM.rimStrength.value = drawnDawn();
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
    // Paused (MotionToggle, or reduced motion), he holds one pose per place.
    animator.current?.setStill(motionPaused());
    animator.current?.play(state);
    animator.current?.update(delta);
  });

  return (
    <group ref={root}>
      <primitive object={scene} dispose={null} />
    </group>
  );
}
