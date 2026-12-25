/** Onde o site está publicado, para os links que precisam do endereço inteiro. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://tavaressan.github.io/sakura-grove/";

/** Plain links, and files in public/, need the base path of the host (next.config.ts). */
export const withBasePath = (path: string) =>
  `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
