import { useLoader } from "@react-three/fiber";
import { Component, Suspense, type ReactNode } from "react";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  CHARACTER_FACING_Y,
  CHARACTER_MODEL_URL,
  CHARACTER_POSITION,
} from "./layout";

// The model is 1 unit = 1 m with its origin between the feet, so it needs no
// scaling. `Hat` is a separate node (see assets/blender/character/).
function CharacterModel() {
  const { scene } = useLoader(GLTFLoader, CHARACTER_MODEL_URL);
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

/** The protagonist: M02 blockout, not rigged yet (#21, #22). */
export function Character() {
  return (
    <group
      position={[...CHARACTER_POSITION]}
      rotation={[0, CHARACTER_FACING_Y, 0]}
    >
      <ModelBoundary>
        <Suspense fallback={null}>
          <CharacterModel />
        </Suspense>
      </ModelBoundary>
    </group>
  );
}
