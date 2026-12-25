import { useCallback, useState } from "react";
import type { NamedDomain } from "../constellations/skyNames";
import type { QualityProfile } from "../runtime/quality";
import { Backdrop } from "./backdrop/Backdrop";
import { LakeMirror } from "./backdrop/LakeMirror";
import { Bird } from "./Bird";
import { Character } from "./Character";
import { Daylight } from "./Daylight";
import { Environment } from "./Environment";
import { Firmament } from "./Firmament";
import { Haze } from "./Haze";
import { ModelBoundary } from "./ModelBoundary";
import type { HungPaper } from "./paperBacks";
import { PetalRiver } from "./PetalRiver";
import { Petals } from "./Petals";
import { PostEffects } from "./post/PostEffects";
import { Sakura } from "./Sakura";
import { Stars } from "./Stars";
import { Tanabata } from "./Tanabata";
import { Ume } from "./Ume";
import { WindClock } from "./wind";

type Props = {
  /** The projects that hang as papers, in order. */
  papers: readonly HungPaper[];
  /** The tools that shine as stars, by constellation, in order. */
  constellations: readonly NamedDomain[];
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
  const onSakura = useCallback(() => onModelSettled("sakura"), [onModelSettled]);
  const onCharacter = useCallback(() => {
    onModelSettled("character");
    setCharacterSettled(true);
  }, [onModelSettled]);

  return (
    <>
      <WindClock />
      <Petals quality={quality} />
      <Haze />
      <Daylight shadows={quality.shadows} />
      <Backdrop quality={quality} />
      <ModelBoundary name="Environment" onError={onError}>
        <Environment quality={quality} onLoaded={onEnvironment} />
        {/* Under the night sky, which the environment draws. */}
        <Stars constellations={constellations} quality={quality} />
        <Firmament stars={quality.stars} />
      </ModelBoundary>
      <ModelBoundary name="Sakura" onError={onSakura}>
        <Sakura quality={quality} onLoaded={onSakura} />
      </ModelBoundary>
      {/* Far from the opening: the scene does not wait for it either. */}
      <ModelBoundary name="Ume">
        <Ume quality={quality} />
        <PetalRiver quality={quality} />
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
      {/* Last: they draw the others as they are in this frame. */}
      <LakeMirror quality={quality} />
      <PostEffects quality={quality} />
    </>
  );
}
