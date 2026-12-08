/**
 * DRAAI-TEMPO — meet per wagen hoe ver de wagen tussen twee opeenvolgende standen van de draai werkelijk draait
 * (beeldverschil tussen de standen) en bewaart dat als tempotabel in src/data/draai-tempo.json.
 *
 * Waarom: sommige aangeleverde reeksen draaien niet gelijkmatig (hier en daar een grotere of kleinere stap). Toont de
 * carrousel elke stand even lang, dan zie je bij een grote stap een haperinkje. Met de tabel toont de carrousel de
 * standen volgens de werkelijke draai: overal even snel.
 *
 * De tabel loopt van 0 (stand 000) over 1 (stand 060) tot 2 (stand 120), per helft gelijkmatig verdeeld volgens de
 * werkelijke draai, zodat de rustposities (000, 060, 120) exact blijven.
 * Gebruik: node scripts/draai-tempo.mjs (na scripts/draairenders-importeren.mjs)
 */
import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const basis = path.resolve("public/images/wagens");
const uit = {};
for (const slug of (await readdir(basis)).sort()) {
  const map = path.join(basis, slug, "draai", "720");
  let bestanden;
  try {
    bestanden = (await readdir(map)).filter((f) => f.endsWith(".webp")).sort();
  } catch {
    continue;
  }
  if (bestanden.length !== 121) continue;
  const verschil = [0];
  let vorige = null;
  for (const f of bestanden) {
    const data = await sharp(path.join(map, f)).resize({ width: 360 }).ensureAlpha().raw().toBuffer();
    if (vorige) {
      let d = 0;
      for (let p = 0; p < data.length; p++) d += Math.abs(data[p] - vorige[p]);
      verschil.push(d);
    }
    vorige = data;
  }
  // Cumulatief per helft: 0 → 1 (000–060) en 1 → 2 (060–120)
  const tabel = new Array(121).fill(0);
  for (const [a, b, start] of [[0, 60, 0], [60, 120, 1]]) {
    let som = 0;
    const totaal = verschil.slice(a + 1, b + 1).reduce((x, y) => x + y, 0) || 1;
    for (let i = a; i <= b; i++) {
      if (i > a) som += verschil[i];
      tabel[i] = Math.round((start + som / totaal) * 10000) / 10000;
    }
  }
  uit[slug] = tabel;
  console.log(slug, "klaar");
}
await writeFile("src/data/draai-tempo.json", JSON.stringify(uit) + "\n");
