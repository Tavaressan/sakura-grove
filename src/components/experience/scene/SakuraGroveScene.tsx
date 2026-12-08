import type { QualityProfile } from "../runtime/quality";
import { CharacterPlaceholder } from "./CharacterPlaceholder";
import { Ground } from "./Ground";
import { Sakura } from "./Sakura";
import { Trees } from "./Trees";

// M01.2 blockout: scale, depth and framing before detail. Key positions live in
// ./layout.ts. The camera is owned by the journey (#4); this scene never moves it.
// `quality` only scales cost (see runtime/quality.ts); the composition is the same.
export function SakuraGroveScene({ quality }: { quality: QualityProfile }) {
  return (
    <>
      <fog attach="fog" args={["#d9b48a", 14, 34]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[-6, 8, 5]} intensity={1.3} color="#e8b57a" />
      <Ground segments={quality.pathSegments} />
      <Trees
        stride={quality.vegetationStride}
        segments={quality.roundSegments}
      />
      <Sakura segments={quality.roundSegments} />
      <CharacterPlaceholder segments={quality.roundSegments} />
    </>
  );
}
