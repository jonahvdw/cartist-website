/**
 * Beelden voor de hero van Over ons uit de map "Hero Over ons": de Alpina Touring (bijgesneden, met de halfdoorzichtige
 * vensters en deuropeningen) en de studio-achtergrond, als webp én avif (de browser kiest avif, anders webp).
 *   node scripts/over-ons-hero-assets.mjs [doelmap] [bronmap]
 */
import sharp from "sharp";
const bron = process.argv[3] ?? "../Hero Over ons";
const doel = process.argv[2] ?? "public/images/over-ons-hero";
// Wagen: bijsnijden tot de wagen (bbox 72–1604 × 257–782, +4 px marge)
const snede = { left: 68, top: 253, width: 1540, height: 534 };
for (const w of [1540, 900]) {
  const r = await sharp(`${bron}/Alpina.png`).extract(snede).resize({ width: w }).webp({ quality: 86, alphaQuality: 100, effort: 6 }).toFile(`${doel}/alpina-${w}.webp`);
  const a = await sharp(`${bron}/Alpina.png`).extract(snede).resize({ width: w }).avif({ quality: 64, effort: 6, chromaSubsampling: "4:4:4" }).toFile(`${doel}/alpina-${w}.avif`);
  console.log("alpina", w, r.width, r.height, r.size, "avif", a.size);
}
for (const w of [1672, 960]) {
  const r = await sharp(`${bron}/Studio.png`).resize({ width: w }).webp({ quality: 92, effort: 6 }).toFile(`${doel}/studio-${w}.webp`);
  const a = await sharp(`${bron}/Studio.png`).resize({ width: w }).avif({ quality: 70, effort: 6, chromaSubsampling: "4:4:4" }).toFile(`${doel}/studio-${w}.avif`);
  console.log("studio", w, r.size, "avif", a.size);
}
// Randkleuren van de studio (boven, horizon, onder)
const { data, info } = await sharp(`${bron}/Studio.png`).raw().toBuffer({ resolveWithObject: true });
const px = (x, y) => { const i = (y * info.width + x) * info.channels; return `rgb(${data[i]} ${data[i+1]} ${data[i+2]})`; };
for (const [x, y] of [[836, 2], [20, 2], [836, 300], [836, 630], [836, 645], [836, 935], [20, 935], [20, 400]]) console.log(x, y, px(x, y));
