import beelden from "./beelden.json";

/**
 * Loader voor next/image (statische export, zonder beeldserver): kiest de kleinste vooraf gemaakte webp-versie die
 * minstens zo breed is als gevraagd. De versies maakt scripts/beelden-optimaliseren.mjs (draait vóór elke build).
 * Beelden zonder versies (bv. nieuw en het script nog niet gedraaid) worden gewoon zelf geladen.
 */
const lijst = beelden as Record<string, number[]>;
const basis = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function beeldLoader({ src, width }: { src: string; width: number; quality?: number }) {
  const pad = basis && src.startsWith(basis) ? src.slice(basis.length) : src;
  const breedtes = lijst[pad];
  if (!breedtes) return src;
  const b = breedtes.find((x) => x >= width) ?? breedtes[breedtes.length - 1];
  return `${basis}/geoptimaliseerd${pad.replace(/\.(jpe?g|png|webp)$/i, "")}-${b}.webp`;
}
