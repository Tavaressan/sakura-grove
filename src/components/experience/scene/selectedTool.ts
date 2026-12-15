// Which tool is selected, and which one the pointer or the keyboard focus is on. The
// HTML decides (constellations/Constellations.tsx); the scene only follows, reading
// them every frame.
let selected: string | null = null;
let pointed: string | null = null;

/** Slug of the selected tool: its panel is open. */
export const selectedTool = () => selected;

export function setSelectedTool(slug: string | null) {
  selected = slug;
}

/** Slug of the tool whose button is hovered or focused. */
export const pointedTool = () => pointed;

export function setPointedTool(slug: string | null) {
  pointed = slug;
}

/** A star, and its constellation's lines, shine while its tool is pointed at or selected. */
export const isToolLit = (slug: string) =>
  slug === selected || slug === pointed;
