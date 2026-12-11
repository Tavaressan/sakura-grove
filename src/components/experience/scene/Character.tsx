import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Mesh, SkinnedMesh } from "three";
import { reportBytes } from "../runtime/loading";
import { CharacterAnimator, type CharacterState } from "./characterAnimator";
import {
  CHARACTER_FACING_Y,
  CHARACTER_MODEL_URL,
  CHARACTER_POSITION,
} from "./layout";
import { ModelLoader } from "./ModelLoader";

// The model is 1 unit = 1 m with its origin between the feet, so it needs no
// scaling. Bones, axes, clips and the hat: assets/blender/character/README.md.
/** The protagonist. `animation` is the state to be in; changing it starts the transition. */
export function Character({
  animation,
  onLoaded,
}: {
  animation: CharacterState;
  onLoaded: () => void;
}) {
  const { scene, animations } = useLoader(
    ModelLoader,
    CHARACTER_MODEL_URL,
    undefined,
    reportBytes("character"),
  );
  const animator = useRef<CharacterAnimator>(null);

  useLayoutEffect(() => {
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = true; // only has an effect where the profile has shadows
      // Three measures a skinned mesh once, in the pose it first sees, so a later
      // pose could be culled while still on screen.
      if (node instanceof SkinnedMesh) node.frustumCulled = false;
    });
    onLoaded();
  }, [scene, onLoaded]);

  useLayoutEffect(() => {
    const current = new CharacterAnimator(scene, animations);
    animator.current = current;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => current.setStill(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      animator.current = null;
      current.dispose();
    };
  }, [scene, animations]);

  useFrame((_, delta) => {
    animator.current?.play(animation);
    animator.current?.update(delta);
  });

  return (
    <group
      position={[...CHARACTER_POSITION]}
      rotation={[0, CHARACTER_FACING_Y, 0]}
    >
      <primitive object={scene} dispose={null} />
    </group>
  );
}
