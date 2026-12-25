"use client";

import { useSyncExternalStore } from "react";
import { useTexts } from "@/i18n/LocaleProvider";
import { useLoading } from "./experience/runtime/loading";
import {
  chooseFull,
  chooseSimple,
  useSimpleChosen,
} from "./experience/runtime/version";

const never = () => () => {};

/**
 * At the foot of the menu, apart from the places: to the page without the scene, and back
 * in the same spot, also after a scene that failed. Only once the script runs, and never
 * without WebGL, where there is no scene to go back to.
 */
export function VersionSwitch() {
  const { version } = useTexts();
  const simple = useSimpleChosen();
  const { failed, impossible } = useLoading();
  const scripted = useSyncExternalStore(never, () => true, () => false);
  if (!scripted || (impossible && !simple)) return null;

  return (
    <button
      type="button"
      className="version-switch"
      onClick={simple || failed ? chooseFull : toSimple}
    >
      {simple || failed ? version.full : version.simple}
    </button>
  );
}

/** The simple version is another page: it is read from its beginning. */
function toSimple() {
  window.history.replaceState(null, "", window.location.pathname);
  chooseSimple();
  window.scrollTo({ top: 0, behavior: "instant" });
}
