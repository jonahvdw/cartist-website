/**
 * ALPINA MOBIEL — zet de staande 360°-reeks ("360 Cartist Alpina wagen/Cartist-Mobiel-SVG", 192 SVG's van
 * 1080 × 1920, ± 4 MB per stuk) om naar lichte WebP-beelden voor de hero op gsm.
 * Uitvoer: public/images/wagens/alpina-b3/hero/mobiel/000.webp … 191.webp (1080 × 1920), en met een breedte als
 * tweede argument een lichtere reeks in mobiel-<breedte>/ (bv. 864 × 1536: sneller uit te pakken op gsm).
 *
 * Gebruik: node scripts/alpina-mobiel.mjs "<pad naar Cartist-Mobiel-SVG>" [breedte]
 */
import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const bron = process.argv[2];
const breedte = Number(process.argv[3] || 1080);
const hoogte = Math.round((breedte * 1920) / 1080);
const doel = path.resolve(`public/images/wagens/alpina-b3/hero/${breedte === 1080 ? "mobiel" : `mobiel-${breedte}`}`);
await mkdir(doel, { recursive: true });
const svgs = (await readdir(bron)).filter((f) => /^\d{3}\.svg$/.test(f)).sort();
if (svgs.length !== 192) throw new Error(`Verwacht 192 SVG's, gevonden: ${svgs.length}`);
let klaar = 0;
const werker = async () => {
  while (svgs.length) {
    const f = svgs.shift();
    await sharp(path.join(bron, f), { density: 72, limitInputPixels: false })
      .resize({ width: breedte, height: hoogte, fit: "cover" })
      .webp({ quality: 80, effort: 5, smartSubsample: true })
      .toFile(path.join(doel, f.replace(".svg", ".webp")));
    if (++klaar % 24 === 0) console.log(klaar, "/ 192");
  }
};
await Promise.all(Array.from({ length: 4 }, werker));
console.log("klaar");
