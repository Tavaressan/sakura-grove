import { useCallback, useEffect, useState } from "react";
import { snapToWaypoint } from "../camera/interpolate";
import { WAYPOINTS } from "../camera/waypoints";
import type { QualityProfile } from "../runtime/quality";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { Character } from "./Character";
import type { CharacterState } from "./characterAnimator";
import { Environment } from "./Environment";
import { ModelBoundary } from "./ModelBoundary";
import { Tanabata } from "./Tanabata";

const PROFILE_AT = WAYPOINTS.find((w) => w.id === "profile")?.at;

// He reaches for the blossom while the profile is the nearest view.
const stateAt = (progress: number): CharacterState =>
  snapToWaypoint(progress) === PROFILE_AT ? "LookAtSakura" : "Idle";

/** Follows the scroll, but only re-renders when the state changes. */
function useCharacterState() {
  const [state, setState] = useState<CharacterState>(() =>
    stateAt(readJourneyProgress()),
  );
  useEffect(() => subscribeJourneyProgress((p) => setState(stateAt(p))), []);
  return state;
}

type Props = {
  /** Slugs of the projects that hang as papers, in order. */
  papers: readonly string[];
  quality: QualityProfile;
  /** Called with the name of each model once it has loaded, or failed to. */
  onModelSettled: (name: string) => void;
};

// Afternoon (ENV-003). Positions live in ./layout.ts; the camera is owned by the
// journey and this scene never moves it. `quality` only scales cost.
export function SakuraGroveScene({ papers, quality, onModelSettled }: Props) {
  const animation = useCharacterState();
  const environmentSettled = useCallback(
    () => onModelSettled("environment"),
    [onModelSettled],
  );
  const characterSettled = useCallback(
    () => onModelSettled("character"),
    [onModelSettled],
  );

  return (
    <>
      <fog attach="fog" args={["#d7dccb", 30, 190]} />
      <hemisphereLight args={["#e4edf5", "#c4ac7c", 2.3]} />
      {/* Over the opening camera's shoulder: it lights his back there and his cheek in the profile. */}
      <directionalLight
        position={[1.5, 8, 9]}
        intensity={2.7}
        color="#ffe6bd"
        castShadow={quality.shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-normalBias={0.03}
      >
        <orthographicCamera
          attach="shadow-camera"
          args={[-6, 6, 6, -6, 1, 24]}
        />
      </directionalLight>
      <ModelBoundary name="Environment" onError={environmentSettled}>
        <Environment quality={quality} onLoaded={environmentSettled} />
      </ModelBoundary>
      <ModelBoundary name="Character" onError={characterSettled}>
        <Character animation={animation} onLoaded={characterSettled} />
      </ModelBoundary>
      {/* Small, and at the edge of the opening: the scene does not wait for it to appear. */}
      <ModelBoundary name="Tanabata">
        <Tanabata papers={papers} quality={quality} />
      </ModelBoundary>
    </>
  );
}
