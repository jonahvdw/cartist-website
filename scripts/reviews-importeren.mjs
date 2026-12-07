#!/usr/bin/env node
/**
 * REVIEWS IMPORTEREN — leest de reviews uit de Word-bestanden in "../Reviews" en schrijft ze naar
 * src/data/reviews.json (dat bestand gebruikt de website).
 *
 *   node scripts/reviews-importeren.mjs
 *
 * Bronnen (zoals de klant ze aanleverde):
 * - Reviews/Google.docx     — gekopieerd van Google Maps: naam, "3 reviews·1 foto", "2 maanden geleden", tekst.
 * - Reviews/Autoscout.docx  — naam op één regel, de review op de volgende.
 * Een regel als "5 sterren:" of "4,5 sterren" zet de score voor de reviews eronder.
 *
 * - Namen worden ingekort tot voornaam + initiaal van de achternaam (zie NAAM_UITZONDERING).
 * - Labels van Google zoals "Goede prijs" en "Redelijke prijs" vallen weg.
 * - Het onderwerp (onderhoud / aankoop / algemeen; stuurt de popupknop niet meer, maar blijft beschikbaar) wordt gekozen op basis van
 *   woorden in de review. AutoScout24-reviews zonder duidelijk onderwerp worden "aankoop" (verkoopplatform).
 *   Een onderwerp dat je zelf aanpaste (met "onderwerpHandmatig": true) blijft behouden bij een nieuwe import.
 * - Vereist het programma "unzip" (standaard op macOS en Linux).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const hier = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(hier, "..");
const map = path.resolve(project, "../Reviews");
const doel = path.join(project, "src/data/reviews.json");

/**
 * Namen op de site: enkel voornaam + initiaal van de achternaam ("Diler Alnaamo" → "Diler A.").
 * Uitzonderingen waar de achternaam vooraan staat, of die geen persoonsnaam zijn:
 */
const NAAM_UITZONDERING = {
  "De Boeck Alain": "Alain D.",
  "Sierens Hubert": "Hubert S.",
  "Denys Johnny": "Johnny D.",
  "LKW cars Wesleyvandewynckele": "Wesley V.",
  "Blauwe Ster": "Blauwe Ster",
  "ADOPT id PLM": "ADOPT id PLM",
  df: "DF",
};

function kortNaam(volledig) {
  if (NAAM_UITZONDERING[volledig]) return NAAM_UITZONDERING[volledig];
  // Bijnamen tussen aanhalingstekens weglaten (bv. edward ‘spookygaming’ jacobs)
  const delen = volledig.replace(/[‘'"“][^‘’'"“”]*[’'"”]/g, " ").split(/\s+/).filter(Boolean);
  const hoofdletter = (w) => (w === w.toLowerCase() ? w.charAt(0).toUpperCase() + w.slice(1) : w);
  const voornaam = hoofdletter(delen[0] ?? volledig);
  const metPunt = (w) => (w.length === 1 ? `${w}.` : w);
  if (delen.length < 2) return metPunt(voornaam);
  const initiaal = delen[1].replace(/\.$/, "").charAt(0).toUpperCase();
  return `${metPunt(voornaam)} ${initiaal}.`;
}

/** Reviews die onvolledig gekopieerd zijn: overslaan (naam → reden) */
const OVERSLAAN = {
  "Marina Melenciuc": "tekst afgebroken in het aangeleverde bestand",
};

const WOORDEN = {
  onderhoud: [
    "onderhoud", "herstel", "reparatie", "repareren", "diagnose", "banden", "band ", "keuring", "remmen",
    "olie", "airco", "depannage", "depanneren", "pech", "defect", "panne", "storing", "werkplaats", "mecanicien",
    "mecanieker", "monteur", "motor", "distributie", "vervangwagen", "uit de nood", "carrosserie", "werken",
  ],
  aankoop: [
    "gekocht", "kopen", "aankoop", "aangekocht", "aangeschaft", "koop", "verkocht", "verkoop", "tweedehands",
    "occasie", "occasion", "nieuwe wagen", "nieuwe auto", "mijn nieuwe", "proefrit", "testrit", "overname",
    "ingeruild", "inruil", "levering", "afgeleverd", "aflevering", "dealer", "handelaar",
  ],
};

function onderwerpVan(tekst, standaard = "algemeen") {
  const t = ` ${tekst.toLowerCase()} `;
  const tel = (k) => WOORDEN[k].filter((w) => t.includes(w)).length;
  const aankoop = tel("aankoop");
  const onderhoud = tel("onderhoud");
  if (aankoop === 0 && onderhoud === 0) return standaard;
  return aankoop > onderhoud ? "aankoop" : "onderhoud";
}

/** Word-bestand → lijst met alinea's (tekst per regel) */
function alineas(bestand) {
  const xml = execFileSync("unzip", ["-p", bestand, "word/document.xml"], { encoding: "utf8", maxBuffer: 64 << 20 });
  const ontsnap = (s) =>
    s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((m) =>
    ontsnap(
      m[0]
        .replace(/<w:(br|cr)\/>/g, "\n")
        .replace(/<w:tab\/>/g, " ")
        .match(/<w:t(?: [^>]*)?>[^<]*<\/w:t>|\n/g)
        ?.map((t) => (t === "\n" ? "\n" : t.replace(/<[^>]+>/g, "")))
        .join("") ?? "",
    ).replace(/ /g, " "),
  );
}

const sterrenKop = (regel) => {
  const m = regel.trim().match(/^(\d+(?:[.,]5)?)\s*sterren:?$/i);
  return m ? Number(m[1].replace(",", ".")) : null;
};

/** Alinea's samenvoegen tot een nette tekst (lege regels aan het begin/einde weg, max. één lege regel) */
function netteTekst(regels) {
  return regels
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .replace(/^"([\s\S]*)"$/, "$1") // aanhalingstekens rond de hele review
    .replace(/[,\s]+$/, "") // afgebroken komma op het einde
    .trim();
}

// ——— Google ———
function googleReviews() {
  const regels = alineas(path.join(map, "Google.docx")).flatMap((a) => a.split("\n"));
  const META = /^(Local Guide·)?\d[\d.]* reviews?\b/i;
  const LABELS = /^(goede|redelijke|hoge|lage) prijs$/i;
  const isStart = (i) => i + 2 < regels.length && regels[i].trim() && META.test(regels[i + 1].trim());

  const uit = [];
  let sterren = 5;
  for (let i = 0; i < regels.length; i++) {
    const kop = sterrenKop(regels[i]);
    if (kop) {
      sterren = kop;
      continue;
    }
    if (!isStart(i)) continue;
    const naam = regels[i].trim();
    let j = i + 3; // naam, meta, datum
    const tekst = [];
    while (j < regels.length && !isStart(j) && !sterrenKop(regels[j])) tekst.push(regels[j++]);
    while (tekst.length && (!tekst[0].trim() || LABELS.test(tekst[0].trim()))) tekst.shift();
    i = j - 1;
    if (OVERSLAAN[naam]) continue;
    const t = netteTekst(tekst);
    if (t) uit.push({ naam, sterren, tekst: t, bron: "google" });
  }
  return uit;
}

// ——— AutoScout24 ———
function autoscoutReviews() {
  const regels = alineas(path.join(map, "Autoscout.docx"))
    .flatMap((a) => a.split("\n"))
    .map((r) => r.trim())
    .filter(Boolean);
  const uit = [];
  let sterren = 5;
  for (let i = 0; i < regels.length; i++) {
    const kop = sterrenKop(regels[i]);
    if (kop) {
      sterren = kop;
      continue;
    }
    const naam = regels[i];
    const tekst = regels[i + 1];
    if (!tekst || sterrenKop(tekst)) break;
    i++;
    if (OVERSLAAN[naam]) continue;
    uit.push({ naam, sterren, tekst: netteTekst([tekst]), bron: "autoscout" });
  }
  return uit;
}

const bestaand = fs.existsSync(doel) ? JSON.parse(fs.readFileSync(doel, "utf8")) : [];
const handmatig = new Map(
  bestaand.filter((r) => r.onderwerpHandmatig).map((r) => [`${r.bron}|${r.naam}|${r.tekst.slice(0, 40)}`, r.onderwerp]),
);

const google = googleReviews();
const autoscout = autoscoutReviews();

// Afwisselen: na elke 5 Google-reviews één van AutoScout24, de rest achteraan
const gemengd = [];
let a = 0;
google.forEach((r, i) => {
  gemengd.push(r);
  if ((i + 1) % 5 === 0 && a < autoscout.length) gemengd.push(autoscout[a++]);
});
gemengd.push(...autoscout.slice(a));

const resultaat = gemengd.map((volledig) => {
  const r = { ...volledig, naam: kortNaam(volledig.naam) };
  const vast = handmatig.get(`${r.bron}|${r.naam}|${r.tekst.slice(0, 40)}`);
  return {
    ...r,
    onderwerp: vast ?? onderwerpVan(r.tekst, r.bron === "autoscout" ? "aankoop" : "algemeen"),
    ...(vast ? { onderwerpHandmatig: true } : {}),
  };
});

fs.writeFileSync(doel, JSON.stringify(resultaat, null, 2) + "\n");
const per = (o) => resultaat.filter((r) => r.onderwerp === o).length;
console.log(`${google.length} Google + ${autoscout.length} AutoScout24 = ${resultaat.length} reviews → src/data/reviews.json`);
console.log(`  onderhoud: ${per("onderhoud")} · aankoop: ${per("aankoop")} · algemeen: ${per("algemeen")}`);
for (const [naam, reden] of Object.entries(OVERSLAAN)) console.log(`  overgeslagen: ${naam} (${reden})`);
