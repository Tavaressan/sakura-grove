import { restsAt } from "../experience/camera/arrival";
import { WAYPOINTS } from "../experience/camera/waypoints";

const BIRD = WAYPOINTS.find((w) => w.id === "companion")?.at ?? 0;

/**
 * Whether a move of the journey, from one progress to another, closes the panel: it
 * does when it takes the camera away from the bird, or farther away. Not while the
 * visitor types on a touch screen, though: the soft keyboard then resizes the page or
 * scrolls it to show the field, and that moves the journey too; nor when the keyboard
 * goes down and gives back part of that move (#173).
 */
export function closesPanel(from: number, to: number, typing: boolean) {
  return (
    !typing &&
    !restsAt("companion", to) &&
    Math.abs(to - BIRD) > Math.abs(from - BIRD)
  );
}
