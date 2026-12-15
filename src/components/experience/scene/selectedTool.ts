// Which tool is selected. The HTML decides (constellations/Constellations.tsx); the
// scene only follows, reading it every frame.
let selected: string | null = null;

/** Slug of the selected tool. */
export const selectedTool = () => selected;

export function setSelectedTool(slug: string | null) {
  selected = slug;
}
