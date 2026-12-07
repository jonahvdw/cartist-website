/**
 * EMBLEMEN-ANIMATIE — zet de draaiende SVG-emblemen (BMW-360.svg, MINI-360.svg: SMIL-animatie van 4 s) om naar een
 * geanimeerde WebP voor gsm/tablet. Een SVG-animatie wordt bij elk beeld volledig herberekend (vormen, verlopen) en
 * dat liet op gsm de carrousel en de onderhoud-hero haperen; een geanimeerde WebP speelt de browser gewoon af.
 *
 * Werking: per beeld de SMIL-waarden (lineair, zelfde tijdlijn, begin -2 s) uitrekenen en in de SVG invullen, die
 * stilstaande SVG renderen en alle beelden samenvoegen tot één lus.
 * Uitvoer: public/logo/emblemen/<naam>-360-gsm.webp
 * Gebruik: node scripts/emblemen-animatie.mjs
 */
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const BEELDEN = Number(process.env.BEELDEN || 120); // per lus van 4 s
const HOOGTE = 120; // px (± 3× de getoonde hoogte op gsm)
const DUUR = 4;
const BEGIN = -2;

const getallen = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;
const meng = (a, b, f) => {
  const nb = b.match(getallen) || [];
  let i = 0;
  return a.replace(getallen, (x) => {
    const y = nb[i++];
    const v = Number(x) + (Number(y ?? x) - Number(x)) * f;
    return String(Math.round(v * 1000) / 1000);
  });
};
const waardeOp = (waarden, t) => {
  const n = waarden.length;
  const pos = ((((t - BEGIN) % DUUR) + DUUR) % DUUR) / DUUR * (n - 1);
  const i = Math.min(n - 2, Math.floor(pos));
  return meng(waarden[i], waarden[i + 1], pos - i);
};

function bevries(svg, t) {
  // Alle tags overlopen met een stapel open elementen: de ouder van elke animatie is de bovenste op de stapel
  const tag = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g;
  const stapel = [];
  const wijzig = new Map(); // start van de ouder-tag → { attribuut: waarde }
  const weg = [];
  let m;
  while ((m = tag.exec(svg))) {
    const [geheel, sluit, naam, attrs, zelf] = m;
    if (sluit) { stapel.pop(); continue; }
    if (naam === "animate" || naam === "animateTransform") {
      const attr = attrs.match(/attributeName="([^"]+)"/)[1];
      const waarden = attrs.match(/values="([^"]+)"/)[1].split(";").map((s) => s.trim());
      let v = waardeOp(waarden, t);
      if (naam === "animateTransform") v = `${attrs.match(/type="(\w+)"/)[1]}(${v})`;
      const ouder = stapel[stapel.length - 1];
      if (!wijzig.has(ouder)) wijzig.set(ouder, {});
      wijzig.get(ouder)[attr] = v;
      weg.push([m.index, m.index + geheel.length]);
      if (!zelf) stapel.push(m.index); // (komt niet voor, maar voor de zekerheid)
      continue;
    }
    if (!zelf) stapel.push(m.index);
  }
  // Van achter naar voor aanpassen, zodat de posities kloppen
  const bewerkingen = [
    ...weg.map(([a, b]) => ({ a, b, nieuw: "" })),
    ...[...wijzig].map(([start, attrs]) => {
      const eind = svg.indexOf(">", start);
      let open = svg.slice(start, eind);
      for (const [k, v] of Object.entries(attrs)) {
        const re = new RegExp(`\\s${k}="[^"]*"`);
        open = re.test(open) ? open.replace(re, ` ${k}="${v}"`) : open.replace(/\/?$/, (s) => ` ${k}="${v}"${s}`);
      }
      return { a: start, b: eind, nieuw: open };
    }),
  ].sort((x, y) => y.a - x.a);
  let uit = svg;
  for (const { a, b, nieuw } of bewerkingen) uit = uit.slice(0, a) + nieuw + uit.slice(b);
  return uit;
}

for (const naam of ["BMW", "MINI"]) {
  const svg = await readFile(`public/logo/emblemen/${naam}-360.svg`, "utf8");
  const beelden = [];
  for (let k = 0; k < BEELDEN; k++) {
    const stil = bevries(svg, (k / BEELDEN) * DUUR);
    beelden.push(await sharp(Buffer.from(stil), { density: 300 }).resize({ height: HOOGTE }).png().toBuffer());
  }
  const vertraging = Math.round((DUUR * 1000) / BEELDEN);
  await sharp(beelden, { join: { animated: true } })
    .webp({ quality: 82, alphaQuality: 90, effort: 6, loop: 0, delay: Array(BEELDEN).fill(vertraging) })
    .toFile(`public/logo/emblemen/${naam}-360-gsm.webp`);
  console.log(naam, "klaar");
}
