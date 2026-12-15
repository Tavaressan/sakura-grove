import { useCallback, useState } from "react";
import type { SkyDomain } from "../constellations/skyLayout";
import type { QualityProfile } from "../runtime/quality";
import { Bird } from "./Bird";
import { Character } from "./Character";
import { Daylight } from "./Daylight";
import { Environment } from "./Environment";
import { Haze } from "./Haze";
import { ModelBoundary } from "./ModelBoundary";
import { Stars } from "./Stars";
import { Tanabata } from "./Tanabata";

type Props = {
  /** Slugs of the projects that hang as papers, in order. */
  papers: readonly string[];
  /** The tools that shine as stars, by constellation, in order. */
  constellations: readonly SkyDomain[];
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
  constellations,
  quality,
  onModelSettled,
  onError,
}: Props) {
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
        <Stars
          constellations={constellations}
          decorative={quality.decorativeStars}
        />
      </ModelBoundary>
      <ModelBoundary name="Character" onError={onCharacter}>
        <Character onLoaded={onCharacter} />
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
