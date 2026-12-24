import { usePointerInUse } from "./pointer";

/** A sentence for the page alone, and one per pointer for when the scene answers. */
export type InvitationText = { plain: string; touch: string; mouse: string };

/**
 * Says what to do with what the scene shows, by the visitor's pointer. Without the scene
 * (no WebGL, no JavaScript) only the plain sentence shows (globals.css).
 */
export function Invitation({ text }: { text: InvitationText }) {
  const pointer = usePointerInUse();
  return (
    <p>
      <span className="without-scene">{text.plain}</span>
      <span className="over-scene">{text[pointer]}</span>
    </p>
  );
}
