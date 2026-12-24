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
  // Geen beeldserver (statische export): next/image kiest via een eigen loader vooraf gemaakte webp-versies per
  // breedte (zie scripts/beelden-optimaliseren.mjs, draait vóór elke build).
  images: {
    loader: "custom",
    loaderFile: "./src/lib/beeld-loader.ts",
    deviceSizes: [640, 828, 1080, 1280, 1600, 2048, 2560],
    imageSizes: [128, 256, 384],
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
