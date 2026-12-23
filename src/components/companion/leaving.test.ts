import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { WAYPOINTS } from "../experience/camera/waypoints";
import { closesPanel } from "./leaving";

const BIRD = WAYPOINTS.find((w) => w.id === "companion")!.at;
// Measured on the static build at 390×844 (docs/review/m06-14), with a 336 px keyboard:
// one that resizes the page takes the progress from the bird to 0.83, one that scrolls
// it to 0.536, one that does both to 0.89, and back to 0.536 when it goes down.
const RESIZED = 0.8306;
const SCROLLED = 0.5355;
const BOTH = 0.8896;
const AWAY = 0.6071;
const BEFORE = 0.45;

const tsx = readFileSync(
  new URL("./Conversation.tsx", import.meta.url),
  "utf8",
);

/** Runs the journey from the bird and says, for each move, whether the panel closes. */
function closes(moves: readonly { to: number; typing: boolean }[]) {
  let from = BIRD;
  return moves.map(({ to, typing }) => {
    const closed = closesPanel(from, to, typing);
    from = to;
    return closed;
  });
}

test("scrolling away from the bird, either way, closes the panel", () => {
  assert.deepEqual(closes([{ to: AWAY, typing: false }]), [true]);
  assert.deepEqual(closes([{ to: BEFORE, typing: false }]), [true]);
});

test("a viewport resize from the soft keyboard, while typing, does not close the panel", () => {
  assert.deepEqual(
    closes([
      { to: RESIZED, typing: true },
      { to: BIRD, typing: false },
    ]),
    [false, false],
  );
});

test("the scroll that shows the field above the keyboard does not close the panel", () => {
  assert.deepEqual(closes([{ to: SCROLLED, typing: true }]), [false]);
});

test("the keyboard going down, and leaving the page scrolled, does not close it", () => {
  assert.deepEqual(
    closes([
      { to: BOTH, typing: true },
      { to: SCROLLED, typing: false },
    ]),
    [false, false],
  );
});

test("once the visitor stops typing, the next scroll farther away closes it", () => {
  assert.deepEqual(
    closes([
      { to: SCROLLED, typing: true },
      { to: AWAY, typing: false },
    ]),
    [false, true],
  );
});

test("on the way to the bird, as from the link in the navigation, the panel stays", () => {
  assert.equal(closesPanel(0.2, 0.3, false), false);
  assert.equal(closesPanel(0.9, 0.8, false), false);
});

test("the panel follows the journey with the rule, and knows typing only on a touch screen", () => {
  assert.match(tsx, /closesPanel\(/);
  assert.match(tsx, /\(pointer: coarse\)/);
});
