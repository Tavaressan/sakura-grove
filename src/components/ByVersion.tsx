/**
 * A name that speaks of the scene, and what the simple version (experience/runtime/version.ts)
 * says in its place. Only one is on the page: globals.css takes the other out.
 */
export const ByVersion = ({ scene, simple }: { scene: string; simple: string }) => (
  <>
    <span className="scene-only">{scene}</span>
    <span className="simple-only">{simple}</span>
  </>
);
