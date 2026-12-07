/**
 * Maakt van elke foto en elk logo in /public/images en /public/logo verkleinde webp-versies, zodat next/image per
 * scherm het juiste formaat laadt (een gsm krijgt geen foto van 2048 px breed meer).
 *
 *   node scripts/beelden-optimaliseren.mjs
 *
 * Draait vanzelf vóór `npm run build` (prebuild). Enkel nieuwe of gewijzigde beelden worden opnieuw gemaakt.
 *
 * - Uitvoer: /public/geoptimaliseerd/<pad zonder extensie>-<breedte>.webp, en voor foto's (zonder transparantie) ook
 *   dezelfde breedtes als .avif (± 20-30 % kleiner; de browser kiest AVIF en valt anders terug op WebP, zie Beeld.tsx)
 * - Lijst met de beschikbare breedtes per beeld: src/lib/beelden.json (gebruikt door src/lib/beeld-loader.ts);
 *   lijst van de beelden met AVIF-versies: src/lib/beelden-avif.json
 * - Overgeslagen: beeldreeksen die met canvas of <img> worden afgespeeld (draairenders, hero-reeksen, emblemen).
 * - Kwaliteit: foto's webp 82 en avif 60 (4:4:4, visueel niet van het origineel te onderscheiden), logo's met
 *   transparantie verliesvrij in webp (verliesvrije AVIF is daar groter, dus geen AVIF voor logo's).
 */
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const wortel = join(dirname(fileURLToPath(import.meta.url)), "..");
const publiek = join(wortel, "public");
const uitvoer = join(publiek, "geoptimaliseerd");
const lijstPad = join(wortel, "src/lib/beelden.json");
const avifPad = join(wortel, "src/lib/beelden-avif.json");

/** Zelfde breedtes als deviceSizes + imageSizes in next.config.ts */
export const BREEDTES = [128, 256, 384, 640, 828, 1080, 1280, 1600, 2048];

const OVERSLAAN = [/\/wagens\/[^/]+\/hero\//, /\/draai\//, /\/aanbod-hero\//, /\/emblemen\//, /\/over-ons-hero\//];
const BEELD = /\.(jpe?g|png|webp)$/i;

function bestanden(map) {
  const uit = [];
  for (const naam of readdirSync(map)) {
    const pad = join(map, naam);
    if (statSync(pad).isDirectory()) uit.push(...bestanden(pad));
    else if (BEELD.test(naam)) uit.push(pad);
  }
  return uit;
}

const oud = existsSync(lijstPad) ? JSON.parse(readFileSync(lijstPad, "utf8")) : {};
const lijst = {};
const avif = [];
let gemaakt = 0;

for (const pad of [...bestanden(join(publiek, "images")), ...bestanden(join(publiek, "logo"))]) {
  const sleutel = "/" + relative(publiek, pad).split("\\").join("/");
  if (OVERSLAAN.some((r) => r.test(sleutel))) continue;

  const { width = 0, hasAlpha } = await sharp(pad).metadata();
  if (!width) continue;
  // Alle standaardbreedtes kleiner dan het origineel, plus het origineel zelf (nooit vergroten)
  const breedtes = [...BREEDTES.filter((b) => b < width), Math.min(width, BREEDTES.at(-1))];
  const uniek = [...new Set(breedtes)];
  lijst[sleutel] = uniek;

  const basis = join(uitvoer, sleutel.replace(BEELD, ""));
  mkdirSync(dirname(basis), { recursive: true });
  const bronTijd = statSync(pad).mtimeMs;
  for (const b of uniek) {
    const doel = `${basis}-${b}.webp`;
    if (existsSync(doel) && statSync(doel).mtimeMs >= bronTijd && oud[sleutel]) continue;
    const opties = hasAlpha ? { lossless: true, effort: 6 } : { quality: 82, effort: 6, smartSubsample: true };
    await sharp(pad).resize({ width: b, withoutEnlargement: true }).webp(opties).toFile(doel);
    gemaakt++;
  }
  if (hasAlpha) continue;
  avif.push(sleutel);
  for (const b of uniek) {
    const doel = `${basis}-${b}.avif`;
    if (existsSync(doel) && statSync(doel).mtimeMs >= bronTijd) continue;
    await sharp(pad)
      .resize({ width: b, withoutEnlargement: true })
      .avif({ quality: 60, effort: 5, chromaSubsampling: "4:4:4" })
      .toFile(doel);
    gemaakt++;
  }
}

writeFileSync(lijstPad, JSON.stringify(lijst, null, 0) + "\n");
writeFileSync(avifPad, JSON.stringify(avif.sort(), null, 0) + "\n");
console.log(`Beelden: ${Object.keys(lijst).length} bronbestanden, ${gemaakt} nieuwe versies gemaakt.`);
