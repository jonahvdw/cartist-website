import { getImageProps, type ImageProps } from "next/image";
import avif from "@/lib/beelden-avif.json";

const metAvif = new Set(avif as string[]);
const basis = process.env.NEXT_PUBLIC_BASE_PATH || "";

/**
 * next/image, maar als <picture>: foto's met AVIF-versies (zie scripts/beelden-optimaliseren.mjs) krijgen een AVIF-bron
 * vóór de WebP-versie. De browser kiest AVIF (± 25-30 % kleiner) en valt anders terug op WebP; oudere toestellen
 * tonen dus altijd een beeld. <picture> staat op display: contents, zodat de opmaak (bv. `fill`) gelijk blijft.
 */
export function Beeld(props: ImageProps) {
  const { props: img } = getImageProps(props);
  const bron = typeof props.src === "string" ? props.src : "";
  const pad = basis && bron.startsWith(basis) ? bron.slice(basis.length) : bron;
  const srcSet = img.srcSet;

  // Lui geladen foto's (niet de hero's: die moeten er meteen staan) verschijnen zacht zodra ze geladen zijn
  const laad = img.loading === "lazy" ? { "data-laad": "" } : {};
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- dit ís het beeld van next/image (alt via props)
  const element = <img {...img} {...laad} />;
  if (!metAvif.has(pad) || !srcSet) return element;
  return (
    <picture style={{ display: "contents" }}>
      <source type="image/avif" srcSet={srcSet.replace(/\.webp(?=\s|,|$)/g, ".avif")} sizes={img.sizes} />
      {element}
    </picture>
  );
}
