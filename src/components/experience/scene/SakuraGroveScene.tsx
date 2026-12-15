import { useCallback, useEffect, useState } from "react";
import { snapToWaypoint } from "../camera/interpolate";
import { WAYPOINTS } from "../camera/waypoints";
import type { QualityProfile } from "../runtime/quality";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { Bird } from "./Bird";
import { Character } from "./Character";
import type { CharacterState } from "./characterAnimator";
import { Daylight } from "./Daylight";
import { Environment } from "./Environment";
import { Haze } from "./Haze";
import { ModelBoundary } from "./ModelBoundary";
import { Stars } from "./Stars";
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
  /** Slugs of the tools that shine as stars, in order. */
  tools: readonly string[];
  quality: QualityProfile;
  /** Called with the name of each model once it has loaded, or failed to. */
  onModelSettled: (name: string) => void;
  /** The environment failed to load: there is no scene without it. */
  onError: () => void;
};

// From the afternoon (ENV-003) to the night, with the journey (dusk.ts). Positions
// live in ./layout.ts; the camera is owned by the journey and this scene never moves
// it. `quality` only scales cost.
export function SakuraGroveScene({
  papers,
  tools,
  quality,
  onModelSettled,
  onError,
}: Props) {
  const animation = useCharacterState();
  const [environmentSettled, setEnvironmentSettled] = useState(false);
  const [characterSettled, setCharacterSettled] = useState(false);
  const onEnvironment = useCallback(() => {
    onModelSettled("environment");
    setEnvironmentSettled(true);
  }, [onModelSettled]);
  const onCharacter = useCallback(() => {
    onModelSettled("character");
    setCharacterSettled(true);
  }, [onModelSettled]);

  return (
    <>
      <Haze />
      <Daylight shadows={quality.shadows} />
      <ModelBoundary name="Environment" onError={onError}>
        <Environment quality={quality} onLoaded={onEnvironment} />
        {/* Under the night sky, which the environment draws. */}
        <Stars tools={tools} />
      </ModelBoundary>
      <ModelBoundary name="Character" onError={onCharacter}>
        <Character animation={animation} onLoaded={onCharacter} />
      </ModelBoundary>
      {/* Small, and at the edge of the opening: the scene does not wait for it to appear. */}
      <ModelBoundary name="Tanabata">
        <Tanabata papers={papers} quality={quality} />
        {/* Here because it rests on that branch: without it, no bird in the air. It is
            downloaded after the models the scene waits for, so as not to delay it. */}
        {environmentSettled && characterSettled && (
          <ModelBoundary name="Bird">
            <Bird />
          </ModelBoundary>
        )}
      </ModelBoundary>
    </>
  );
}
