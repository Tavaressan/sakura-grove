import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(
  new URL("./companion.module.css", import.meta.url),
  "utf8",
);
const tsx = readFileSync(
  new URL("./Conversation.tsx", import.meta.url),
  "utf8",
);

// The card of the bird stays put while the camera rests at her, and fades in and out.
const scene = css.match(
  /@media \(scripting: enabled\) \{\s*html:not\(\[data-scene="static"\]\) \.screen \{([^}]*)\}/,
);

test("with the scene running, the card's screen is fixed, not carried by the track", () => {
  assert.ok(scene, "a scene-only rule for .screen, behind scripting: enabled");
  assert.match(scene[1], /position:\s*fixed/);
  assert.match(scene[1], /bottom:\s*0/);
});

test("the card appears and leaves with opacity only, never sliding", () => {
  const hidden = css.match(
    /html:not\(\[data-scene="static"\]\) \.screen:not\(\[data-here="true"\]\) \.card \{([^}]*)\}/,
  );
  assert.ok(hidden, "a hidden state for the card away from the bird");
  assert.match(hidden[1], /opacity:\s*0/);
  assert.match(hidden[1], /pointer-events:\s*none/);
  assert.doesNotMatch(hidden[1], /translate|transform|top:|bottom:|visibility/);
  const fade = css.match(
    /html:not\(\[data-scene="static"\]\) \.card \{([^}]*)\}/,
  );
  assert.ok(fade);
  assert.match(fade[1], /transition:\s*opacity/);
  assert.doesNotMatch(fade[1], /translate|transform/);
});

test("the component marks the screen while the camera is at the bird", () => {
  assert.match(tsx, /data-here=/);
  assert.match(
    tsx,
    /snapToWaypoint\(readJourneyProgress\(\)\) === COMPANION_AT/,
  );
});
