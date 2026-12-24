/**
 * Maakt van elke foto en elk logo in /public/images en /public/logo verkleinde webp-versies, zodat next/image per
 * scherm het juiste formaat laadt (een gsm krijgt geen foto van 2048 px breed meer).
 *
 *   node scripts/beelden-optimaliseren.mjs
 *
 * Draait vanzelf vóór `npm run build` (prebuild). Enkel nieuwe of gewijzigde beelden worden opnieuw gemaakt: van elk
 * bronbeeld wordt een vingerafdruk (SHA-1 van de inhoud) bewaard in public/geoptimaliseerd/.bronnen.json. Dat werkt
 * ook op GitHub Actions, waar de map tussen twee publicaties bewaard wordt (actions/cache) maar elk bestand een nieuwe
 * wijzigingsdatum krijgt. Versies van beelden die niet meer bestaan (bv. een via het CMS verwijderde wagen) worden
 * opgeruimd.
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
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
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
export const BREEDTES = [128, 256, 384, 640, 828, 1080, 1280, 1600, 2048, 2560];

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

const bronnenPad = join(uitvoer, ".bronnen.json");
const oudeBronnen = existsSync(bronnenPad) ? JSON.parse(readFileSync(bronnenPad, "utf8")) : {};
const bronnen = {};
const lijst = {};
const avif = [];
let gemaakt = 0;
let overgeslagen = 0;

async function verwerk(pad) {
  const sleutel = "/" + relative(publiek, pad).split("\\").join("/");
  if (OVERSLAAN.some((r) => r.test(sleutel))) return;

  const inhoud = readFileSync(pad);
  const hash = createHash("sha1").update(inhoud).digest("hex");
  const { width = 0, hasAlpha } = await sharp(inhoud).metadata();
  if (!width) return;
  // Alle standaardbreedtes kleiner dan het origineel, plus het origineel zelf (nooit vergroten)
  const uniek = [...new Set([...BREEDTES.filter((b) => b < width), Math.min(width, BREEDTES.at(-1))])];
  lijst[sleutel] = uniek;
  if (!hasAlpha) avif.push(sleutel);
  bronnen[sleutel] = hash;

  const basis = join(uitvoer, sleutel.replace(BEELD, ""));
  const doelen = uniek.flatMap((b) => [`${basis}-${b}.webp`, ...(hasAlpha ? [] : [`${basis}-${b}.avif`])]);
  // Ongewijzigd en alle versies aanwezig: overslaan
  if (oudeBronnen[sleutel] === hash && doelen.every((d) => existsSync(d))) {
    overgeslagen++;
    return;
  }
  mkdirSync(dirname(basis), { recursive: true });
  for (const b of uniek) {
    const opties = hasAlpha ? { lossless: true, effort: 6 } : { quality: 82, effort: 6, smartSubsample: true };
    await sharp(inhoud).resize({ width: b, withoutEnlargement: true }).webp(opties).toFile(`${basis}-${b}.webp`);
    gemaakt++;
    if (hasAlpha) continue;
    await sharp(inhoud)
      .resize({ width: b, withoutEnlargement: true })
      .avif({ quality: 60, effort: 5, chromaSubsampling: "4:4:4" })
      .toFile(`${basis}-${b}.avif`);
    gemaakt++;
  }
}

// Een paar beelden tegelijk (sharp gebruikt per beeld zelf ook meerdere kernen)
const rij = [...bestanden(join(publiek, "images")), ...bestanden(join(publiek, "logo"))];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (rij.length) await verwerk(rij.shift());
  }),
);

// Opruimen: versies van bronbeelden die niet meer bestaan
let opgeruimd = 0;
const geldig = new Set(
  Object.entries(lijst).flatMap(([sleutel, breedtes]) =>
    breedtes.flatMap((b) => [".webp", ".avif"].map((ext) => join(uitvoer, sleutel.replace(BEELD, "")) + `-${b}${ext}`)),
  ),
);
function ruimOp(map) {
  if (!existsSync(map)) return;
  for (const naam of readdirSync(map)) {
    const p = join(map, naam);
    if (statSync(p).isDirectory()) {
      ruimOp(p);
      if (readdirSync(p).length === 0) rmSync(p, { recursive: true });
    } else if (/\.(webp|avif)$/.test(naam) && !geldig.has(p)) {
      rmSync(p);
      opgeruimd++;
    }
  }
}
ruimOp(uitvoer);

const gesorteerd = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
writeFileSync(bronnenPad, JSON.stringify(gesorteerd(bronnen), null, 0) + "\n");
writeFileSync(lijstPad, JSON.stringify(gesorteerd(lijst), null, 0) + "\n");
writeFileSync(avifPad, JSON.stringify(avif.sort(), null, 0) + "\n");
console.log(
  `Beelden: ${Object.keys(lijst).length} bronbestanden — ${overgeslagen} ongewijzigd, ${gemaakt} nieuwe versies gemaakt, ${opgeruimd} oude versies opgeruimd.`,
);
