import { createCue } from "../runtime/cue";

// Which paper is revealed. The HTML decides (wishes/Wishes.tsx); the scene only
// follows, reading it every frame.
let revealed: string | null = null;

/**
 * If nobody reveals a paper, one turns by itself, once, to show that they answer. Only
 * the scene knows: it is not a selection. In seconds; the turn back comes after.
 */
export const paperCue = createCue("grovePapersCue", { wait: 4, length: 2.2 });

/** Slug of the revealed paper's project. */
export const revealedPaper = () => revealed;

export function setRevealedPaper(slug: string | null) {
  revealed = slug;
  if (slug) paperCue.end();
}
