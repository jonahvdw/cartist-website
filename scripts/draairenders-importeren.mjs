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
 *           node scripts/draairenders-importeren.mjs bmw-330e  (enkel die wagen(s))
 * Nieuwe wagen? Voeg hieronder een regel toe en zet `draairender: true` bij de wagen in src/data/wagens.ts.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const hier = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(hier, "..");
const autos = path.resolve(project, "../Auto's");

/** slug → map met de WebP/SVG-frames, relatief aan ../Auto's */
const bronnen = {
  "bmw-118i-cabrio": "BMW 118i CABRIO for sale /Animatie aanbod homepagina/Cartist-Cabrio-WebP/Draai",
  "bmw-330e": "BMW 330e For Sale /BMW-3-Reeks-Blauw Aanbod Homepage/Cartist-BMW-3-Reeks-Vrijstaand-WebP/Draai",
  "bmw-i3": "BMW i3 For Sale/Aanbod homepagina animatie/Cartist-i3-WebP/Draai",
};
/**
 * Reeksen die niet als nette draaitafel (8:3, 121 gelijke standen) zijn aangeleverd. Per wagen:
 * - voor / zij / achter: bronframes van de drie rustposities (vooraan, zijaanzicht met de neus naar links, achteraan).
 *   Het stuk daartussen wordt herverdeeld over 000–060 en 060–120 volgens de werkelijke draai (beeldverschil), zodat
 *   elke stap even groot is: geen stilstand bij het vertrekken of aankomen en geen sprongen in het midden.
 * - hoogte / grond: de wagen krijgt in elk frame dezelfde hoogte en dezelfde grondlijn (in px op een kader van
 *   1920 × 720), zodat hij niet op en neer wipt of groter en kleiner wordt. De meting wordt over enkele frames
 *   uitgevlakt, zodat er geen trilling ontstaat.
 * - opkuisen: false als de bron al proper is uitgesneden (geen wagenmasker, randen en schaduw blijven ongemoeid).
 * - schaduw: factor voor de dekking van de schaduw onder de wagen (donkere, halfdoorzichtige pixels), wanneer de
 *   aangeleverde schaduw bleker is dan bij de andere wagens (bv. 1.55: de donkere kern onder de wagen zoals bij de
 *   Cabrio en de i3, met dezelfde zachte uitloop).
 * - vast: true voor nette draaitafels (vaste camera, 121 gelijke stappen, bv. 1920 × 1080): geen herverdeling en één
 *   vaste schaal en grondlijn voor de hele reeks (mediaan), zodat de echte verhoudingen per aanzicht blijven.
 */
const stabiliseren = {
  "bmw-330e": { voor: 0, zij: 60, achter: 120, hoogte: 600, grond: 678, vast: true, opkuisen: false, schaduw: 1.55 },
};
/**
 * Zichtbare grootte in de carrousel: elke wagen ± even groot, ook al verschillen ze in lengte (een C1 is veel korter
 * dan een 3-reeks). Factor ten opzichte van de uitsnijding hierboven, zo gekozen dat √(breedte × hoogte) in zijaanzicht
 * bij elke wagen ± gelijk is (≈ 570 px op het beeld van 1200 px). De wagen schaalt rond zijn grondlijn: hij blijft
 * op dezelfde hoogte staan. Nieuwe wagen? Meet en vul aan (zonder factor: 1).
 */
const grootte = {
  "bmw-118i-cabrio": 0.906,
  "bmw-i3": 0.984,
  "bmw-330e": 0.922,
};
/** Grondlijn als deel van de beeldhoogte (8:3-kader), het vaste punt bij het schalen */
const GROND = 665 / 720;
const enkel = process.argv.slice(2);

/**
 * WebP rechtstreeks; SVG op dubbele scherpte gerenderd (3200 × 1200) en daarna verkleind: zo worden de randen en
 * verlopen van de (overgetrokken) vectorbeelden zacht en zonder korrel
 */
const laadRuw = (bestand) =>
  bestand.endsWith(".svg") ? sharp(bestand, { density: 144, limitInputPixels: false }) : sharp(bestand);

/**
 * Opkuisen: AI-uitsnijdingen laten soms restjes van de achtergrond staan (grijze wolkjes boven de wagen, grijze blokjes
 * tegen de carrosserie, soms zelfs volledig dekkend). Per frame bepaalt scripts/wagen-masker.swift wat echt wagen is;
 * de dekking wordt beperkt tot dat masker (een paar px ruimer, zodat de randen van de uitsnijding scherp blijven).
 * De schaduw blijft volledig staan: alles wat niet dekkend of zuiver zwart is in de onderste zone van de wagen (onderste 6 % van
 * het beeld boven de banden en alles eronder), tot SCHADUW_NAAST px naast de wagen.
 */
const RAND = 3;
const SCHADUW_NAAST = 160;
/** Schaduw versterken: dekking van donkere, halfdoorzichtige pixels × factor (de wagen zelf is dekkend en blijft) */
function versterkSchaduw(data, factor) {
  if (!factor || factor === 1) return;
  for (let p = 0; p < data.length; p += 4) {
    const a = data[p + 3];
    if (a && a < 245 && data[p] < 70 && data[p + 1] < 70 && data[p + 2] < 70) data[p + 3] = Math.min(255, Math.round(a * factor));
  }
}

async function schoon(bestand, maskerBestand, schaduw) {
  const { data, info } = await laadRuw(bestand).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  versterkSchaduw(data, schaduw);
  if (!maskerBestand || !existsSync(maskerBestand)) return { data, w, h };
  const masker = await sharp(maskerBestand).resize(w, h).extractChannel(0).raw().toBuffer();
  const n = w * h;
  // Masker iets ruimer maken (maximum over RAND px, eerst horizontaal dan verticaal)
  const tmp = new Uint8Array(n), ruim = new Uint8Array(n);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let m = 0;
      for (let d = Math.max(0, x - RAND); d <= Math.min(w - 1, x + RAND); d++) if (masker[y * w + d] > m) m = masker[y * w + d];
      tmp[y * w + x] = m;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let m = 0;
      for (let d = Math.max(0, y - RAND); d <= Math.min(h - 1, y + RAND); d++) if (tmp[d * w + x] > m) m = tmp[d * w + x];
      ruim[y * w + x] = m;
    }
  // Onderkant en breedte van de wagen volgens het masker: daar ligt de schaduwstrook
  let x0 = w, x1 = -1, y1 = -1;
  for (let i = 0; i < n; i++)
    if (masker[i] > 128) {
      const x = i % w, y = (i / w) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
    }
  const schaduwVan = y1 - Math.round(h * 0.06);
  for (let i = 0; i < n; i++) {
    const a = data[i * 4 + 3];
    if (!a) continue;
    const x = i % w, y = (i / w) | 0;
    // Schaduw: halfdoorzichtig, of zuiver zwart (de kernschaduw onder de wagen is bijna dekkend)
    const zwart = data[i * 4] < 12 && data[i * 4 + 1] < 12 && data[i * 4 + 2] < 12;
    if ((a < 200 || zwart) && y >= schaduwVan && x >= x0 - SCHADUW_NAAST && x <= x1 + SCHADUW_NAAST) continue;
    const m = Math.min(255, ruim[i] * 2); // zacht masker: vanaf halve zekerheid volledig
    if (m < a) data[i * 4 + 3] = m;
  }
  return { data, w, h };
}

/** Omkadering van de wagen (dekking > 50 %) */
function kader({ data, w, h }) {
  let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3] > 128) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return { x0, y0, x1, y1, breedte: w, hoogteBron: h };
}

/** Uitvlakken met een glijdend gemiddelde (randen ingekort) */
const vlak = (reeks, r) =>
  reeks.map((_, i) => {
    let som = 0, n = 0;
    for (let j = Math.max(0, i - r); j <= Math.min(reeks.length - 1, i + r); j++) {
      som += reeks[j];
      n++;
    }
    return som / n;
  });

/** Beeldverschil tussen opeenvolgende bronframes (klein gemeten), als maat voor hoe ver de wagen draait */
async function verschillen(bron, frames) {
  const d = [0];
  let vorige = null;
  for (const f of frames) {
    const data = await laadRuw(path.join(bron, f)).resize({ width: 320 }).ensureAlpha().raw().toBuffer();
    if (vorige) {
      let som = 0;
      for (let p = 0; p < data.length; p++) som += Math.abs(data[p] - vorige[p]);
      d.push(som);
    }
    vorige = data;
  }
  return d;
}

/** Geeft 121 stabiele frames (PNG-buffers van 1920 × 720) volgens de instellingen in `stabiliseren` */
async function stabiliseer(bron, frames, cfg, maskers) {
  const d = cfg.vast ? [] : await verschillen(bron, frames);
  // Per helft: 60 gelijke stappen in werkelijke draai, telkens het dichtstbijzijnde bronframe
  const index = [];
  if (cfg.vast) for (let i = 0; i <= 120; i++) index.push(Math.round(cfg.voor + ((cfg.achter - cfg.voor) * i) / 120));
  else for (const [van, tot, eerste] of [[cfg.voor, cfg.zij, 0], [cfg.zij, cfg.achter, 1]]) {
    const cum = [0];
    for (let k = van + 1; k <= tot; k++) cum.push(cum[cum.length - 1] + d[k]);
    const totaal = cum[cum.length - 1] || 1;
    for (let i = eerste; i <= 60; i++) {
      const doel = (totaal * i) / 60;
      let best = 0;
      for (let k = 0; k < cum.length; k++) if (Math.abs(cum[k] - doel) < Math.abs(cum[best] - doel)) best = k;
      index.push(van + best);
    }
  }
  const beelden = [];
  for (const k of index)
    beelden.push(await schoon(path.join(bron, frames[k]), maskers && path.join(maskers, frames[k].replace(/\.\w+$/, ".png")), cfg.schaduw));
  const kaders = beelden.map(kader);
  const mediaan = (r) => [...r].sort((x, y) => x - y)[Math.floor(r.length / 2)];
  const hoogtes = cfg.vast
    ? kaders.map(() => mediaan(kaders.map((k) => k.y1 - k.y0)))
    : vlak(kaders.map((k) => k.y1 - k.y0), 6);
  const gronden = cfg.vast ? kaders.map(() => mediaan(kaders.map((k) => k.y1))) : vlak(kaders.map((k) => k.y1), 6);
  const W = 1920, H = 720;
  return Promise.all(
    index.map(async (k, i) => {
      const { breedte, hoogteBron } = kaders[i];
      const schaal = cfg.hoogte / hoogtes[i];
      const rw = Math.round(breedte * schaal), rh = Math.round(hoogteBron * schaal);
      const links = Math.round(W / 2 - (breedte / 2) * schaal); // midden van het bronbeeld blijft het midden
      const boven = Math.round(cfg.grond - gronden[i] * schaal);
      const b = beelden[i];
      const verkleind = await sharp(b.data, { raw: { width: b.w, height: b.h, channels: 4 } })
        .resize(rw, rh, { kernel: "lanczos3" })
        .png()
        .toBuffer();
      // Stuk van het verkleinde beeld dat in het kader valt, daarna transparant aanvullen tot 1920 × 720
      const ex = Math.max(0, -links), ey = Math.max(0, -boven);
      const ew = Math.min(rw, W - links) - ex, eh = Math.min(rh, H - boven) - ey;
      return sharp(verkleind)
        .extract({ left: ex, top: ey, width: ew, height: eh })
        .extend({
          left: Math.max(0, links),
          top: Math.max(0, boven),
          right: W - Math.max(0, links) - ew,
          bottom: H - Math.max(0, boven) - eh,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer();
    }),
  );
}
/** Schaalt een frame met `factor` rond het midden van de grondlijn; het kader blijft even groot */
async function herschaal(beeld, factor) {
  const { data, info } = await beeld.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const rw = Math.round(W * factor), rh = Math.round(H * factor);
  const links = Math.round(W / 2 - (W / 2) * factor), boven = Math.round(H * GROND - H * GROND * factor);
  const groot = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).resize(rw, rh, { kernel: "lanczos3" }).png().toBuffer();
  const ex = Math.max(0, -links), ey = Math.max(0, -boven);
  const ew = Math.min(rw, W - links) - ex, eh = Math.min(rh, H - boven) - ey;
  return sharp(groot)
    .extract({ left: ex, top: ey, width: ew, height: eh })
    .extend({
      left: Math.max(0, links),
      top: Math.max(0, boven),
      right: W - Math.max(0, links) - ew,
      bottom: H - Math.max(0, boven) - eh,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
}

/**
 * Compressie, afgestemd op kwaliteit (gemeten: ± 40 dB PSNR tegenover het onverkleinde beeld, ook vergroot geen zichtbaar
 * verschil) en zo licht mogelijk: 30–40 % kleiner dan q72, dus sneller binnen en sneller uitgepakt op gsm.
 * SVG-bronnen iets hoger (hun vlakke verlopen tonen anders vlekjes).
 */
const kwaliteit = (bestand, snel = false) =>
  bestand.endsWith(".svg")
    ? { quality: snel ? 76 : 84, alphaQuality: 90, effort: 6 }
    : snel
      ? { quality: 58, alphaQuality: 65, effort: 6, smartSubsample: true }
      : { quality: 62, alphaQuality: 70, effort: 6, smartSubsample: true };

const STAP = 1; // alle 121 frames: een vloeiende draai zonder tussenbeelden te mengen
const BREEDTES = [1200, 960, 720]; // 1200 computer, 960 gsm (scherp op 2× schermen), 720 kleine schermen

for (const [slug, map] of Object.entries(bronnen)) {
  if (enkel.length > 0 && !enkel.includes(slug)) continue;
  const bron = path.join(autos, map);
  // Bron ontbreekt of is onvolledig: niets wissen (de bestaande beelden op de site blijven staan)
  const frames = (await readdir(bron).catch(() => [])).filter((f) => /\d{3}\.(webp|svg|png)$/.test(f)).sort();
  if (stabiliseren[slug] ? frames.length <= stabiliseren[slug].achter : frames.length !== 121) {
    console.warn(`${slug}: bron niet gevonden of onvolledig (${frames.length} frames in ${bron}) — overgeslagen`);
    continue;
  }
  const gekozen = stabiliseren[slug] ? Array.from({ length: 121 }, () => "stabiel.png") : frames.filter((_, i) => i % STAP === 0);
  let maskers = null;
  if (stabiliseren[slug] && stabiliseren[slug].opkuisen !== false) {
    // Wagenmaskers per frame (macOS Vision) om achtergrondrestjes weg te halen
    maskers = path.join(os.tmpdir(), `cartist-masker-${slug}`);
    await rm(maskers, { recursive: true, force: true });
    await mkdir(maskers, { recursive: true });
    execFileSync("swift", [path.join(hier, "wagen-masker.swift"), bron, maskers], { stdio: ["ignore", "inherit", "ignore"] });
  }
  const vast = stabiliseren[slug] ? await stabiliseer(bron, frames, stabiliseren[slug], maskers) : null;
  const basis = (f, i) => (vast ? sharp(vast[i]) : laadRuw(path.join(bron, f)));
  // Even groot als de andere wagens: elk frame één keer herschalen (en bewaren, het dient voor alle breedtes)
  const geschaald = new Map();
  const laad = async (f, i) => {
    const factor = grootte[slug] ?? 1;
    if (factor === 1) return basis(f, i);
    if (!geschaald.has(i)) geschaald.set(i, herschaal(basis(f, i), factor));
    return sharp(await geschaald.get(i));
  };
  const doelBasis = path.join(project, "public/images/wagens", slug, "draai");
  await rm(doelBasis, { recursive: true, force: true });

  for (const breedte of BREEDTES) {
    const doel = path.join(doelBasis, String(breedte));
    await mkdir(doel, { recursive: true });
    await Promise.all(
      gekozen.map((f, i) =>
        laad(f, i).then((b) =>
          b
            .resize({ width: breedte, kernel: "lanczos3" })
            .webp(kwaliteit(f))
            .toFile(path.join(doel, `${String(i).padStart(3, "0")}.webp`)),
        ),
      ),
    );
  }
  // Snelle laag: elk 2e frame op 480 px (bestandsnaam = framenummer van de volledige reeks)
  const snel = path.join(doelBasis, "480");
  await mkdir(snel, { recursive: true });
  const snelleFrames = gekozen.map((f, i) => [f, i]).filter(([, i]) => i % 2 === 0);
  await Promise.all(
    snelleFrames.map(([f, i]) =>
      laad(f, i).then((b) =>
        b
          .resize({ width: 480, kernel: "lanczos3" })
          .webp(kwaliteit(f, true))
          .toFile(path.join(snel, `${String(i).padStart(3, "0")}.webp`)),
      ),
    ),
  );
  console.log(`${slug}: ${gekozen.length} frames × ${BREEDTES.join(" + ")} px, ${snelleFrames.length} snelle frames × 480 px`);
}
