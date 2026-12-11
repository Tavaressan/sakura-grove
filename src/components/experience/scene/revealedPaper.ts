// Which paper is revealed. The HTML decides (wishes/Wishes.tsx); the scene only
// follows, reading it every frame.
let revealed: string | null = null;

/** Slug of the revealed paper's project. */
export const revealedPaper = () => revealed;

export function setRevealedPaper(slug: string | null) {
  revealed = slug;
}
