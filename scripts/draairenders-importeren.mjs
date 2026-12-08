/**
 * DRAAIRENDERS IMPORTEREN — zet de 3D-renders uit "../Auto's" om naar lichte frames voor de aanbodcarrousel.
 *
 * Bron per wagen: een map met 121 WebP- of SVG-frames (000 = vooraanzicht, 060 = zijaanzicht met de neus naar links,
 * 120 = achteraanzicht), 1600 × 600 of 1920 × 720 px (8:3), transparante achtergrond.
 *
 * Uitvoer: public/images/wagens/<slug>/draai/<breedte>/000.webp … 120.webp
 * - 1200 (computer), 960 (gsm) en 720 (kleine schermen): alle frames, stappen van 1,5°.
 * - 480 ("snelle laag"): elk 2e frame (000, 002, … 120), licht gecomprimeerd. Laadt meteen bij het openen van de site,
 *   zodat slepen vanaf het begin vloeiend is; de scherpe frames nemen het over zodra ze binnen zijn.
 *
 * Gebruik:  node scripts/draairenders-importeren.mjs            (alle wagens)
 *           node scripts/draairenders-importeren.mjs citroen-c1  (enkel die wagen(s))
 * Nieuwe wagen? Voeg hieronder een regel toe en zet `draairender: true` bij de wagen in src/data/wagens.ts.
 */
import { mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const hier = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(hier, "..");
const autos = path.resolve(project, "../Auto's");

/** slug → map met de WebP-frames (relatief aan ../Auto's) */
const bronnen = {
  "bmw-118i-cabrio": "BMW 118i CABRIO for sale /Animatie aanbod homepagina/Cartist-Cabrio-WebP/Draai",
  "bmw-330e": "BMW 330e For Sale /BMW-3-Reeks-Blauw/WebP",
  "bmw-i3": "BMW i3 For Sale/Aanbod homepagina animatie/Cartist-i3-WebP/Draai",
  "citroen-c1": "Citroën C1/Citroen-C1-Wit (1)/WebP",
};
const enkel = process.argv.slice(2);

/**
 * WebP rechtstreeks; SVG op dubbele scherpte gerenderd (3200 × 1200) en daarna verkleind: zo worden de randen en
 * verlopen van de (overgetrokken) vectorbeelden zacht en zonder korrel
 */
const laad = (bestand) =>
  bestand.endsWith(".svg") ? sharp(bestand, { density: 144, limitInputPixels: false }) : sharp(bestand);
/** Compressie: SVG-bronnen iets minder (hun vlakke verlopen tonen anders vlekjes) */
const kwaliteit = (bestand, snel = false) =>
  bestand.endsWith(".svg")
    ? { quality: snel ? 76 : 84, alphaQuality: 90, effort: 6 }
    : snel
      ? { quality: 70, alphaQuality: 80, effort: 6 }
      : { quality: 72, alphaQuality: 85, effort: 5 };

const STAP = 1; // alle 121 frames: een vloeiende draai zonder tussenbeelden te mengen
const BREEDTES = [1200, 960, 720]; // 1200 computer, 960 gsm (scherp op 2× schermen), 720 kleine schermen

for (const [slug, map] of Object.entries(bronnen)) {
  if (enkel.length > 0 && !enkel.includes(slug)) continue;
  const bron = path.join(autos, map);
  // Bron ontbreekt of is onvolledig: niets wissen (de bestaande beelden op de site blijven staan)
  const frames = (await readdir(bron).catch(() => [])).filter((f) => /\d{3}\.(webp|svg)$/.test(f)).sort();
  if (frames.length !== 121) {
    console.warn(`${slug}: bron niet gevonden of onvolledig (${frames.length} frames in ${bron}) — overgeslagen`);
    continue;
  }
  const gekozen = frames.filter((_, i) => i % STAP === 0);
  const doelBasis = path.join(project, "public/images/wagens", slug, "draai");
  await rm(doelBasis, { recursive: true, force: true });

  for (const breedte of BREEDTES) {
    const doel = path.join(doelBasis, String(breedte));
    await mkdir(doel, { recursive: true });
    await Promise.all(
      gekozen.map((f, i) =>
        laad(path.join(bron, f))
          .resize({ width: breedte, kernel: "lanczos3" })
          .webp(kwaliteit(f))
          .toFile(path.join(doel, `${String(i).padStart(3, "0")}.webp`)),
      ),
    );
  }
  // Snelle laag: elk 2e frame op 480 px (bestandsnaam = framenummer van de volledige reeks)
  const snel = path.join(doelBasis, "480");
  await mkdir(snel, { recursive: true });
  const snelleFrames = gekozen.map((f, i) => [f, i]).filter(([, i]) => i % 2 === 0);
  await Promise.all(
    snelleFrames.map(([f, i]) =>
      laad(path.join(bron, f))
        .resize({ width: 480, kernel: "lanczos3" })
        .webp(kwaliteit(f, true))
        .toFile(path.join(snel, `${String(i).padStart(3, "0")}.webp`)),
    ),
  );
  console.log(`${slug}: ${gekozen.length} frames × ${BREEDTES.join(" + ")} px, ${snelleFrames.length} snelle frames × 480 px`);
}
