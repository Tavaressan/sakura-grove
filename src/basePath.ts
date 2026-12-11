/** Plain links, and files in public/, need the base path of GitHub Pages (next.config.ts). */
export const withBasePath = (path: string) =>
  `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
