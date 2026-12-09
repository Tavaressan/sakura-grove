import type { NextConfig } from "next";

// Static export so the site can be previewed from any static host.
// For GitHub Pages project sites the app is served under /<repo>, so the
// deploy workflow sets BASE_PATH=/sakura-grove. Local dev/build leave it empty.
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  // Client code needs it to build URLs of files in public/ (Next only rewrites
  // its own assets).
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  assetPrefix: basePath || undefined,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
