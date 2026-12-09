import { useFrame, useLoader } from "@react-three/fiber";
import {
  Component,
  Suspense,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { SkinnedMesh } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { CharacterAnimator, type CharacterState } from "./characterAnimator";
import {
  CHARACTER_FACING_Y,
  CHARACTER_MODEL_URL,
  CHARACTER_POSITION,
} from "./layout";

// The model is 1 unit = 1 m with its origin between the feet, so it needs no
// scaling. Bones, axes, clips and the hat: assets/blender/character/README.md.
function CharacterModel({ animation }: { animation: CharacterState }) {
  const { scene, animations } = useLoader(GLTFLoader, CHARACTER_MODEL_URL);
  const animator = useRef<CharacterAnimator>(null);

  // Three measures a skinned mesh once, in the pose it first sees, so a later pose
  // could be culled while still on screen.
  useLayoutEffect(() => {
    scene.traverse((node) => {
      if (node instanceof SkinnedMesh) node.frustumCulled = false;
    });
  }, [scene]);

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

  return <primitive object={scene} dispose={null} />;
}

/** A missing or broken model leaves the rest of the scene running without it. */
class ModelBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[Character] model failed to load", error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The protagonist. `animation` is the state to be in; changing it starts the transition. */
export function Character({
  animation = "Idle",
}: {
  animation?: CharacterState;
}) {
  return (
    <group
      position={[...CHARACTER_POSITION]}
      rotation={[0, CHARACTER_FACING_Y, 0]}
    >
      <ModelBoundary>
        <Suspense fallback={null}>
          <CharacterModel animation={animation} />
        </Suspense>
      </ModelBoundary>
    </group>
  );
}
