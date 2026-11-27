import type { NextConfig } from "next";

/**
 * De site wordt als vaste (statische) pagina's gebouwd, zodat ze op GitHub Pages kan draaien.
 *
 * NEXT_PUBLIC_BASE_PATH: zet dit op "/naam-van-de-repository" wanneer de site op
 * gebruiker.github.io/naam-van-de-repository staat. Bij een eigen domein (bv. cartist.be) blijft het leeg.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: {
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
