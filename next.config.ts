import type { NextConfig } from "next";

// Static export: `next build` writes plain HTML, CSS and JS to `out/`.
// BASE_PATH is the sub-folder the site is served from: "/game-ahead" on GitHub Pages, nothing locally.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: process.env.BASE_PATH || undefined,
  env: { BASE_PATH: process.env.BASE_PATH ?? "" }, // for the few addresses Next doesn't fill in itself
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
};

export default nextConfig;
