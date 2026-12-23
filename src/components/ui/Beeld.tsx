import { getImageProps, type ImageProps } from "next/image";
import avif from "@/lib/beelden-avif.json";

const metAvif = new Set(avif as string[]);
const basis = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** Andere uitsnede van dezelfde foto voor een bepaald scherm (art direction), bv. staand op gsm */
export type BeeldBron = { media: string; src: string };

/**
 * next/image, maar als <picture>: foto's met AVIF-versies (zie scripts/beelden-optimaliseren.mjs) krijgen een AVIF-bron
 * vóór de WebP-versie. De browser kiest AVIF (± 25-30 % kleiner) en valt anders terug op WebP; oudere toestellen
 * tonen dus altijd een beeld. <picture> staat op display: contents, zodat de opmaak (bv. `fill`) gelijk blijft.
 *
 * `bronnen`: optionele andere uitsneden per scherm (eerste passende media query wint, anders `src`).
 */
export function Beeld({ bronnen = [], ...props }: ImageProps & { bronnen?: BeeldBron[] }) {
  const { props: img } = getImageProps(props);
  const bron = typeof props.src === "string" ? props.src : "";
  const srcSet = img.srcSet;

  // Lui geladen foto's (niet de hero's: die moeten er meteen staan) verschijnen zacht zodra ze geladen zijn
  const laad = img.loading === "lazy" ? { "data-laad": "" } : {};
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- dit ís het beeld van next/image (alt via props)
  const element = <img {...img} {...laad} />;

  const extra = bronnen.flatMap((b) => {
    const set = getImageProps({ ...props, src: b.src, priority: false }).props.srcSet;
    if (!set) return [];
    return [
      ...(heeftAvif(b.src) ? [{ media: b.media, type: "image/avif", srcSet: naarAvif(set) }] : []),
      { media: b.media, type: undefined, srcSet: set },
    ];
  });
  const avifStandaard = heeftAvif(bron) && srcSet;
  if (!avifStandaard && extra.length === 0) return element;
  return (
    <picture style={{ display: "contents" }}>
      {extra.map((x) => (
        <source key={`${x.media}${x.type ?? ""}`} media={x.media} type={x.type} srcSet={x.srcSet} sizes={img.sizes} />
      ))}
      {avifStandaard && <source type="image/avif" srcSet={naarAvif(srcSet)} sizes={img.sizes} />}
      {element}
    </picture>
  );
}

function heeftAvif(src: string) {
  return metAvif.has(basis && src.startsWith(basis) ? src.slice(basis.length) : src);
}

function naarAvif(srcSet: string) {
  return srcSet.replace(/\.webp(?=\s|,|$)/g, ".avif");
}
