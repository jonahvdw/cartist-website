/**
 * CARTIST CMS — Cloudflare Worker achter /beheer/.
 *
 * De website zelf is statisch (GitHub Pages). Deze Worker is de enige plek met schrijfrechten:
 *  - POST   /login            e-mail + wachtwoord → token (8 uur geldig)
 *  - GET    /wagens           huidige lijst uit de repository (ook wat nog niet online staat)
 *  - POST   /wagens           nieuwe wagen + foto's → één commit
 *  - PUT    /wagens/:slug     bestaande wagen bewerken (gegevens + foto's) → één commit
 *  - DELETE /wagens/:slug     wagen + zijn foto's verwijderen → één commit
 *  - POST   /fotos/herken     kleine versies van foto's → per foto wat erop staat (Workers AI), voor de volgorde
 *  - POST   /aanvraag         contactformulier van de site → e-mail naar Cartist (zonder login, zie aanvraag.ts)
 * Na elke commit bouwt en publiceert GitHub Actions de site opnieuw (± 1-2 minuten). Elk antwoord bevat de commit
 * (sha) en de repository, zodat /beheer/ de publicatie kan volgen (openbare GitHub-API).
 *
 * Beveiliging
 *  - Wachtwoorden staan nergens leesbaar: enkel PBKDF2-SHA256-hashes (100.000 rondes, eigen salt) in het geheim GEBRUIKERS.
 *  - Inlogpogingen beperkt (KV "POGINGEN"): na 5 mislukte pogingen voor een e-mailadres, of 20 vanaf één
 *    internetverbinding, 15 minuten geblokkeerd.
 *  - Token: HMAC-SHA256 (JWT_SECRET), 8 uur geldig, vergelijkingen in constante tijd.
 *  - CORS enkel voor de eigen site (ALLOWED_ORIGINS); alle invoer wordt gevalideerd (types, lengtes, bereik).
 *  - Foto's: enkel JPEG/WebP/PNG (gecontroleerd op de bestandsinhoud, niet op de naam), max. 8 MB per foto, max. 40.
 *  - Paden worden enkel opgebouwd uit een gevalideerde slug ([a-z0-9-]): geen pad-trucs mogelijk.
 *  - De GitHub-sleutel (GITHUB_TOKEN) blijft in de Worker: fijnmazig, enkel "Contents: read & write" op deze ene repository.
 */

import { AanvraagFout, verwerkAanvraag, type AanvraagEnv } from "./aanvraag";

export interface Env extends AanvraagEnv {
  POGINGEN: KVNamespace;
  /** Workers AI (beeldherkenning voor de volgorde van de foto's) */
  AI?: Ai;
  GITHUB_TOKEN: string;
  JWT_SECRET: string;
  /** JSON: [{ "email": "...", "naam": "Steven", "hash": "pbkdf2$100000$<salt>$<hash>" }] */
  GEBRUIKERS: string;
  /** bv. "jouw-organisatie/cartist-website" */
  REPO: string;
  BRANCH?: string;
  /** Komma-gescheiden, bv. "https://www.cartist.be,https://cartist.be" */
  ALLOWED_ORIGINS: string;
  /** Enkel voor lokale tests (nep-GitHub); online altijd leeg */
  GITHUB_API?: string;
}

const DATA_PAD = "src/data/wagens.json";
const FOTO_MAP = "public/images/wagens";
const TOKEN_DUUR = 8 * 60 * 60; // seconden
const MAX_POGINGEN = 5; // per e-mailadres
const MAX_POGINGEN_IP = 20; // per internetverbinding (bv. iedereen op het netwerk van de garage)
const BLOKKEER = 15 * 60; // seconden
const MAX_FOTO = 8 * 1024 * 1024;
const MAX_FOTOS = 40;

// ——— Hulpjes ———

const enc = new TextEncoder();
const b64url = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const vanB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const vanB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function naarB64(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Vergelijking in constante tijd (geen timing-lek) */
function gelijk(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let v = 0;
  for (let i = 0; i < a.length; i++) v |= a[i] ^ b[i];
  return v === 0;
}

class Fout extends Error {
  constructor(public status: number, bericht: string) {
    super(bericht);
  }
}

function antwoord(data: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...(origin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {}),
    },
  });
}

// ——— Wachtwoorden en tokens ———

async function pbkdf2(wachtwoord: string, salt: Uint8Array, rondes: number) {
  const sleutel = await crypto.subtle.importKey("raw", enc.encode(wachtwoord), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: rondes }, sleutel, 256));
}

async function controleerWachtwoord(wachtwoord: string, opgeslagen: string) {
  const [soort, rondes, salt, hash] = opgeslagen.split("$");
  if (soort !== "pbkdf2" || !rondes || !salt || !hash) return false;
  const berekend = await pbkdf2(wachtwoord, vanB64url(salt), Number(rondes));
  return gelijk(berekend, vanB64url(hash));
}

async function hmac(env: Env, data: string) {
  const sleutel = await crypto.subtle.importKey("raw", enc.encode(env.JWT_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", sleutel, enc.encode(data)));
}

async function maakToken(env: Env, email: string) {
  const kop = b64url(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const inhoud = b64url(enc.encode(JSON.stringify({ sub: email, exp: Math.floor(Date.now() / 1000) + TOKEN_DUUR })));
  return `${kop}.${inhoud}.${b64url(await hmac(env, `${kop}.${inhoud}`))}`;
}

async function controleerToken(env: Env, verzoek: Request): Promise<string> {
  const token = (verzoek.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const [kop, inhoud, handtekening] = token.split(".");
  if (!kop || !inhoud || !handtekening) throw new Fout(401, "Niet ingelogd.");
  // Een vervalst of beschadigd token geeft gewoon "niet ingelogd" (nooit een serverfout)
  let data: { sub?: string; exp?: number };
  try {
    if (!gelijk(await hmac(env, `${kop}.${inhoud}`), vanB64url(handtekening))) throw new Error();
    data = JSON.parse(new TextDecoder().decode(vanB64url(inhoud)));
  } catch {
    throw new Fout(401, "Niet ingelogd.");
  }
  if (!data.sub || !data.exp || data.exp < Date.now() / 1000) throw new Fout(401, "Je sessie is verlopen. Log opnieuw in.");
  // Gebruiker moet nog bestaan (verwijderd uit GEBRUIKERS = meteen geen toegang meer)
  if (!gebruikers(env).some((g) => g.email === data.sub)) throw new Fout(401, "Niet ingelogd.");
  return data.sub;
}

type Gebruiker = { email: string; naam?: string; hash: string };
function gebruikers(env: Env): Gebruiker[] {
  try {
    return (JSON.parse(env.GEBRUIKERS) as Gebruiker[]).map((g) => ({ ...g, email: g.email.trim().toLowerCase() }));
  } catch {
    return [];
  }
}

// ——— Inlogpogingen beperken ———

async function geblokkeerd(env: Env, ipSleutel: string, emailSleutel: string) {
  const [ip, email] = await Promise.all([env.POGINGEN.get(ipSleutel), env.POGINGEN.get(emailSleutel)]);
  return Number(ip || 0) >= MAX_POGINGEN_IP || Number(email || 0) >= MAX_POGINGEN;
}
async function telMislukt(env: Env, sleutels: string[]) {
  await Promise.all(
    sleutels.map(async (k) => {
      const n = Number((await env.POGINGEN.get(k)) || 0) + 1;
      await env.POGINGEN.put(k, String(n), { expirationTtl: BLOKKEER });
    }),
  );
}

async function login(env: Env, verzoek: Request) {
  const body = (await verzoek.json().catch(() => ({}))) as { email?: unknown; wachtwoord?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
  const wachtwoord = typeof body.wachtwoord === "string" ? body.wachtwoord.slice(0, 200) : "";
  const ip = verzoek.headers.get("CF-Connecting-IP") || "onbekend";
  const sleutels = [`ip:${ip}`, `email:${email}`];
  if (await geblokkeerd(env, sleutels[0], sleutels[1]))
    throw new Fout(429, "Te veel mislukte pogingen. Probeer het over 15 minuten opnieuw.");

  const gebruiker = gebruikers(env).find((g) => g.email === email);
  // Ook bij een onbekend e-mailadres een hash berekenen: geen verschil in antwoordtijd
  const ok = gebruiker
    ? await controleerWachtwoord(wachtwoord, gebruiker.hash)
    : (await controleerWachtwoord(wachtwoord, "pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"), false);
  if (!gebruiker || !ok) {
    await telMislukt(env, sleutels);
    throw new Fout(401, "E-mailadres of wachtwoord klopt niet.");
  }
  await Promise.all(sleutels.map((k) => env.POGINGEN.delete(k)));
  return { token: await maakToken(env, gebruiker.email), naam: gebruiker.naam || gebruiker.email, geldigTot: Date.now() + TOKEN_DUUR * 1000 };
}

// ——— GitHub ———

async function gh<T = unknown>(env: Env, pad: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${env.GITHUB_API || "https://api.github.com"}/repos/${env.REPO}${pad}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "cartist-cms",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) throw new Fout(res.status === 409 || res.status === 422 ? 409 : 502, `GitHub antwoordde met ${res.status}.`);
  return (await res.json()) as T;
}

const tak = (env: Env) => env.BRANCH || "main";

async function leesWagens(env: Env, versie = tak(env)) {
  const r = await gh<{ content: string; sha: string }>(env, `/contents/${DATA_PAD}?ref=${encodeURIComponent(versie)}`);
  const tekst = new TextDecoder().decode(vanB64(r.content.replace(/\n/g, "")));
  return JSON.parse(tekst) as Record<string, unknown>[];
}

type Wijziging = { pad: string; inhoud?: { base64: string } | { tekst: string }; bestaandeSha?: string; verwijder?: true };

/** Alle wijzigingen samen als één commit (Git Data API); bij een gelijktijdige wijziging één keer opnieuw */
async function commit(env: Env, bericht: string, maakWijzigingen: (wagens: Record<string, unknown>[]) => Promise<Wijziging[]>) {
  for (let poging = 0; poging < 2; poging++) {
    const ref = await gh<{ object: { sha: string } }>(env, `/git/ref/heads/${encodeURIComponent(tak(env))}`);
    const basis = await gh<{ tree: { sha: string } }>(env, `/git/commits/${ref.object.sha}`);
    const wijzigingen = await maakWijzigingen(await leesWagens(env));
    const tree = await Promise.all(
      wijzigingen.map(async (w) => {
        if (w.verwijder) return { path: w.pad, mode: "100644", type: "blob", sha: null };
        // Bestaande foto op een (mogelijk nieuwe) plaats: dezelfde inhoud hergebruiken
        if (w.bestaandeSha) return { path: w.pad, mode: "100644", type: "blob", sha: w.bestaandeSha };
        const blob = await gh<{ sha: string }>(env, "/git/blobs", {
          method: "POST",
          body: JSON.stringify(
            w.inhoud && "base64" in w.inhoud
              ? { content: w.inhoud.base64, encoding: "base64" }
              : { content: (w.inhoud as { tekst: string }).tekst, encoding: "utf-8" },
          ),
        });
        return { path: w.pad, mode: "100644", type: "blob", sha: blob.sha };
      }),
    );
    const nieuweTree = await gh<{ sha: string }>(env, "/git/trees", {
      method: "POST",
      body: JSON.stringify({ base_tree: basis.tree.sha, tree }),
    });
    const nieuweCommit = await gh<{ sha: string }>(env, "/git/commits", {
      method: "POST",
      body: JSON.stringify({
        message: bericht,
        tree: nieuweTree.sha,
        parents: [ref.object.sha],
        author: { name: "Cartist CMS", email: "cms@cartist.invalid", date: new Date().toISOString() },
      }),
    });
    try {
      await gh(env, `/git/refs/heads/${encodeURIComponent(tak(env))}`, {
        method: "PATCH",
        body: JSON.stringify({ sha: nieuweCommit.sha, force: false }),
      });
      return nieuweCommit.sha;
    } catch (e) {
      if (!(e instanceof Fout && e.status === 409) || poging === 1) throw e;
    }
  }
  throw new Fout(409, "Er werd tegelijk iets anders gewijzigd. Probeer opnieuw.");
}

// ——— Validatie van een nieuwe wagen ———

const BRANDSTOFFEN = ["Diesel", "Benzine", "Plug-in hybride", "Elektrisch"];
const TRANSMISSIES = ["Automaat", "Manueel"];
const STATUSSEN = ["beschikbaar", "verkocht"];

function maakSlug(tekst: string) {
  return tekst
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function tekst(v: unknown, naam: string, max: number, verplicht = false) {
  if (v === undefined || v === null || v === "") {
    if (verplicht) throw new Fout(400, `${naam} is verplicht.`);
    return undefined;
  }
  if (typeof v !== "string") throw new Fout(400, `${naam} moet tekst zijn.`);
  const t = v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
  if (t.length > max) throw new Fout(400, `${naam} is te lang (max. ${max} tekens).`);
  if (verplicht && !t) throw new Fout(400, `${naam} is verplicht.`);
  return t || undefined;
}
function getal(v: unknown, naam: string, min: number, max: number) {
  if (v === undefined || v === null || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new Fout(400, `${naam} moet een getal tussen ${min} en ${max} zijn.`);
  return Math.round(n);
}
function keuze(v: unknown, naam: string, opties: string[]) {
  if (v === undefined || v === null || v === "") return undefined;
  if (typeof v !== "string" || !opties.includes(v)) throw new Fout(400, `${naam} is ongeldig.`);
  return v;
}
function lijst(v: unknown, naam: string, maxItems: number, maxLengte: number) {
  if (v === undefined || v === null) return undefined;
  if (!Array.isArray(v) || v.length > maxItems) throw new Fout(400, `${naam} is ongeldig.`);
  const items = v.map((x, i) => tekst(x, `${naam} ${i + 1}`, maxLengte)).filter((x): x is string => Boolean(x));
  return items.length ? items : undefined;
}
function maandJaar(v: unknown, naam: string) {
  const t = tekst(v, naam, 7);
  if (t && !/^(0[1-9]|1[0-2])\/(19|20)\d\d$/.test(t)) throw new Fout(400, `${naam}: gebruik MM/JJJJ.`);
  return t;
}
function url(v: unknown, naam: string) {
  const t = tekst(v, naam, 300);
  if (!t) return undefined;
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    throw new Fout(400, `${naam} is geen geldige link.`);
  }
  if (u.protocol !== "https:") throw new Fout(400, `${naam} moet met https:// beginnen.`);
  return u.toString();
}

/** Echte bestandssoort uit de eerste bytes (de naam of het opgegeven type wordt niet vertrouwd) */
function fotoSoort(b: Uint8Array): "jpg" | "webp" | "png" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (String.fromCharCode(...b.subarray(0, 4)) === "RIFF" && String.fromCharCode(...b.subarray(8, 12)) === "WEBP") return "webp";
  return null;
}

function valideerWagen(invoer: Record<string, unknown>) {
  const merk = tekst(invoer.merk, "Merk", 40, true)!;
  const uitvoering = tekst(invoer.uitvoering, "Uitvoering", 80, true)!;
  const korteUitvoering = tekst(invoer.korteUitvoering, "Korte naam", 30);
  if (korteUitvoering && !uitvoering.startsWith(korteUitvoering))
    throw new Fout(400, "De korte naam moet het begin van de uitvoering zijn (bv. \"C1\" bij \"C1 1.0 VTi Feel\").");
  const slug = maakSlug(`${merk} ${uitvoering}`);
  if (!slug) throw new Fout(400, "Merk en uitvoering geven geen geldige link.");
  const nu = new Date().getFullYear();
  const wagen: Record<string, unknown> = {
    slug,
    merk,
    uitvoering,
    korteUitvoering,
    reeks: tekst(invoer.reeks, "Reeks", 40) ?? uitvoering.split(/\s+/)[0],
    carPassUrl: url(invoer.carPassUrl, "Car-Pass-link"),
    inleiding: tekst(invoer.inleiding, "Korte beschrijving", 400),
    slot: lijst(invoer.slot, "Alinea", 3, 600),
    prijs: getal(invoer.prijs, "Prijs", 0, 5_000_000),
    bouwjaar: getal(invoer.bouwjaar, "Bouwjaar", 1900, nu + 1),
    eersteInschrijving: maandJaar(invoer.eersteInschrijving, "Eerste inschrijving"),
    kilometerstand: getal(invoer.kilometerstand, "Kilometerstand", 0, 2_000_000),
    brandstof: keuze(invoer.brandstof, "Brandstof", BRANDSTOFFEN),
    transmissie: keuze(invoer.transmissie, "Transmissie", TRANSMISSIES),
    versnellingen: getal(invoer.versnellingen, "Versnellingen", 1, 12),
    aandrijving: tekst(invoer.aandrijving, "Aandrijving", 40),
    carrosserie: tekst(invoer.carrosserie, "Carrosserie", 40),
    vermogenPk: getal(invoer.vermogenPk, "Vermogen (pk)", 1, 2000),
    vermogenKw: getal(invoer.vermogenKw, "Vermogen (kW)", 1, 1500),
    cilinderinhoudCc: getal(invoer.cilinderinhoudCc, "Cilinderinhoud", 50, 10000),
    cilinders: getal(invoer.cilinders, "Cilinders", 1, 16),
    verbruik: tekst(invoer.verbruik, "Verbruik", 40),
    co2: getal(invoer.co2, "CO₂", 0, 1000),
    euronorm: tekst(invoer.euronorm, "Euronorm", 20),
    zitplaatsen: getal(invoer.zitplaatsen, "Zitplaatsen", 1, 9),
    deuren: getal(invoer.deuren, "Deuren", 1, 6),
    kleur: tekst(invoer.kleur, "Kleur", 60),
    interieur: tekst(invoer.interieur, "Interieur", 60),
    vorigeEigenaars: getal(invoer.vorigeEigenaars, "Vorige eigenaars", 0, 20),
    laatsteOnderhoud: maandJaar(invoer.laatsteOnderhoud, "Laatste onderhoud"),
    onderhoudshistoriek: invoer.onderhoudshistoriek === true ? true : undefined,
    nietRoker: invoer.nietRoker === true ? true : undefined,
    garantie: tekst(invoer.garantie, "Garantie", 30),
    batterij: tekst(invoer.batterij, "Batterij", 60),
    opties: lijst(invoer.opties, "Optie", 150, 120) ?? [],
    status: keuze(invoer.status, "Status", STATUSSEN) ?? "beschikbaar",
  };
  for (const k of Object.keys(wagen)) if (wagen[k] === undefined) delete wagen[k];
  return wagen;
}

type NieuweFoto = { soort: "nieuw"; bytes: Uint8Array; ext: "jpg" | "webp" | "png" };
type BestaandeFoto = { soort: "bestaand"; src: string };

/** Foto's uit de aanvraag: nieuwe als base64-tekst, bestaande als { bestaand: "/images/wagens/<slug>/NN.ext" } */
function leesFotos(invoer: unknown, slug: string | null): (NieuweFoto | BestaandeFoto)[] {
  if (!Array.isArray(invoer) || invoer.length === 0) throw new Fout(400, "Voeg minstens één foto toe.");
  if (invoer.length > MAX_FOTOS) throw new Fout(400, `Maximaal ${MAX_FOTOS} foto's.`);
  return invoer.map((f, i) => {
    if (f && typeof f === "object" && typeof (f as { bestaand?: unknown }).bestaand === "string") {
      const src = (f as { bestaand: string }).bestaand;
      if (!slug || !new RegExp(`^/images/wagens/${slug}/\\d{2}\\.(jpg|webp|png)$`).test(src)) throw new Fout(400, `Foto ${i + 1} is ongeldig.`);
      return { soort: "bestaand", src };
    }
    if (typeof f !== "string") throw new Fout(400, `Foto ${i + 1} is ongeldig.`);
    const bytes = vanB64(f.replace(/^data:[^,]*,/, ""));
    if (bytes.length > MAX_FOTO) throw new Fout(400, `Foto ${i + 1} is te groot (max. 8 MB).`);
    const ext = fotoSoort(bytes);
    if (!ext) throw new Fout(400, `Foto ${i + 1} is geen JPEG-, WebP- of PNG-bestand.`);
    return { soort: "nieuw", bytes, ext };
  });
}

const fotoPad = (slug: string, i: number, ext: string) => `${FOTO_MAP}/${slug}/${String(i + 1).padStart(2, "0")}.${ext}`;

async function voegToe(env: Env, verzoek: Request, email: string) {
  const body = (await verzoek.json().catch(() => null)) as { wagen?: Record<string, unknown>; fotos?: unknown } | null;
  if (!body || typeof body.wagen !== "object" || !body.wagen) throw new Fout(400, "Ongeldige aanvraag.");
  const wagen = valideerWagen(body.wagen);
  const slug = wagen.slug as string;
  const naam = `${wagen.merk} ${wagen.uitvoering}`;
  const fotos = leesFotos(body.fotos, null) as NieuweFoto[];
  wagen.fotos = fotos.map((f, i) => ({ src: `/${fotoPad(slug, i, f.ext).replace(/^public\//, "")}`, alt: `${naam}, foto ${i + 1} van ${fotos.length}` }));

  const sha = await commit(env, `CMS: wagen toegevoegd — ${naam} (door ${email})`, async (wagens) => {
    if (wagens.some((w) => w.slug === slug)) throw new Fout(409, `Er staat al een wagen met de link /aanbod/${slug}/.`);
    return [
      { pad: DATA_PAD, inhoud: { tekst: JSON.stringify([...wagens, wagen], null, 2) + "\n" } },
      ...fotos.map((f, i) => ({ pad: fotoPad(slug, i, f.ext), inhoud: { base64: naarB64(f.bytes) } })),
    ];
  });
  return { ok: true, slug, sha, repo: env.REPO };
}

/**
 * Bestaande wagen bewerken. De link (slug) blijft altijd dezelfde, ook als merk of uitvoering wijzigt.
 * Velden uit het formulier worden vervangen (leeg = weg); wat het formulier niet kent (3D-draairender, status, …) blijft.
 * Foto's: de nieuwe volgorde wordt 01, 02, …; bestaande foto's worden hergebruikt (niet opnieuw opgeladen),
 * foto's die niet meer gebruikt worden verdwijnen.
 *
 * Verkocht: enkel de naam en de hoofdfoto blijven (voor de band "Verkocht"); alle andere foto's, de 3D-draairender en de
 * gegevens gaan uit de site. `verkochtBij` onthoudt de laatste versie (commit) waarin alles er nog stond: terug te koop
 * haalt de gegevens en foto's daar vanzelf weer op (GitHub bewaart elke versie).
 */
async function bewerk(env: Env, slug: string, verzoek: Request, email: string) {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) throw new Fout(400, "Ongeldige wagen.");
  const body = (await verzoek.json().catch(() => null)) as { wagen?: Record<string, unknown>; fotos?: unknown } | null;
  if (!body || typeof body.wagen !== "object" || !body.wagen) throw new Fout(400, "Ongeldige aanvraag.");
  const nieuw = valideerWagen(body.wagen);
  const fotos = leesFotos(body.fotos, slug);
  const naam = `${nieuw.merk} ${nieuw.uitvoering}`;

  const sha = await commit(env, `CMS: wagen bewerkt — ${naam} (door ${email})`, async (wagens) => {
    const index = wagens.findIndex((w) => w.slug === slug);
    if (index < 0) throw new Fout(404, "Deze wagen bestaat niet (meer).");
    const oud = wagens[index];

    // Huidige foto-bestanden (enkel NN.ext, niet de 3D-draairender) met hun inhoud-sha
    const ref = await gh<{ object: { sha: string } }>(env, `/git/ref/heads/${encodeURIComponent(tak(env))}`);
    const leesMap = async (versie: string) => {
      const boom = await gh<{ tree: { path: string; type: string; sha: string }[]; truncated?: boolean }>(env, `/git/trees/${versie}?recursive=1`);
      if (boom.truncated) throw new Fout(502, "GitHub gaf niet alle bestanden terug. Probeer opnieuw.");
      return boom.tree.filter((t) => t.type === "blob" && t.path.startsWith(`${FOTO_MAP}/${slug}/`));
    };
    const map = await leesMap(ref.object.sha);

    // Terug te koop (zonder nieuwe foto's): alles terug zoals vlak voor de verkoop
    if (oud.verkochtBij && nieuw.status === "beschikbaar" && fotos.every((f) => f.soort === "bestaand")) {
      const versie = String(oud.verkochtBij);
      const vroeger = (await leesWagens(env, versie)).find((w) => w.slug === slug);
      if (!vroeger) throw new Fout(409, "De vroegere gegevens van deze wagen zijn niet gevonden.");
      const toen = await leesMap(versie);
      const paden = new Set(toen.map((t) => t.path));
      const alle = [...wagens];
      // Wat intussen in het formulier ingevuld werd, gaat voor
      const ingevuld = Object.fromEntries(Object.entries(nieuw).filter(([k, v]) => k !== "reeks" && !(Array.isArray(v) && v.length === 0)));
      alle[index] = { ...vroeger, ...ingevuld, slug, status: "beschikbaar" };
      return [
        { pad: DATA_PAD, inhoud: { tekst: JSON.stringify(alle, null, 2) + "\n" } },
        ...toen.map((t) => ({ pad: t.path, bestaandeSha: t.sha })),
        ...map.filter((t) => !paden.has(t.path)).map((t) => ({ pad: t.path, verwijder: true as const })),
      ];
    }

    const huidige = new Map(
      map
        .filter((t) => t.type === "blob" && new RegExp(`^${FOTO_MAP}/${slug}/\\d{2}\\.(jpg|webp|png)$`).test(t.path))
        .map((t) => [t.path, t.sha]),
    );

    const wijzigingen: Wijziging[] = [];
    const nieuwePaden = new Set<string>();
    const lijst = fotos.map((f, i) => {
      if (f.soort === "nieuw") {
        const pad = fotoPad(slug, i, f.ext);
        wijzigingen.push({ pad, inhoud: { base64: naarB64(f.bytes) } });
        nieuwePaden.add(pad);
        return pad;
      }
      const bron = `public${f.src}`;
      const sha = huidige.get(bron);
      if (!sha) throw new Fout(409, `Foto ${i + 1} bestaat niet meer. Herlaad de pagina.`);
      const pad = fotoPad(slug, i, bron.split(".").pop()!);
      if (pad !== bron) wijzigingen.push({ pad, bestaandeSha: sha });
      nieuwePaden.add(pad);
      return pad;
    });
    for (const pad of huidige.keys()) if (!nieuwePaden.has(pad)) wijzigingen.push({ pad, verwijder: true });

    // Velden: wat het formulier beheert vervangen (ook de status: te koop of verkocht), de rest (draairender, …) behouden
    // (reeks zit niet in het formulier: die blijft zoals hij was, anders zou de filter "Reeks" verspringen)
    const beheerd = ["merk", "uitvoering", "korteUitvoering", "carPassUrl", "inleiding", "slot", "prijs", "bouwjaar", "eersteInschrijving", "kilometerstand", "brandstof", "transmissie", "versnellingen", "aandrijving", "carrosserie", "vermogenPk", "vermogenKw", "cilinderinhoudCc", "cilinders", "verbruik", "co2", "euronorm", "zitplaatsen", "deuren", "kleur", "interieur", "vorigeEigenaars", "laatsteOnderhoud", "onderhoudshistoriek", "nietRoker", "garantie", "batterij", "opties", "status"];
    const bijgewerkt: Record<string, unknown> = { ...oud };
    for (const k of beheerd) delete bijgewerkt[k];
    for (const k of beheerd) if (nieuw[k] !== undefined) bijgewerkt[k] = nieuw[k];
    bijgewerkt.slug = slug;
    bijgewerkt.fotos = lijst.map((pad, i) => ({ src: pad.replace(/^public/, ""), alt: `${naam}, foto ${i + 1} van ${lijst.length}` }));
    // Vaste volgorde van de sleutels (leesbaar bestand): zoals voorheen, nieuwe achteraan
    const volgorde = [...Object.keys(oud), ...Object.keys(bijgewerkt).filter((k) => !(k in oud))];
    const netjes = Object.fromEntries(volgorde.filter((k) => k in bijgewerkt).map((k) => [k, bijgewerkt[k]]));

    const alle = [...wagens];
    if (nieuw.status === "verkocht") {
      alle[index] = {
        slug,
        merk: nieuw.merk,
        uitvoering: nieuw.uitvoering,
        reeks: oud.reeks,
        opties: [],
        fotos: [{ src: lijst[0].replace(/^public/, ""), alt: naam }],
        status: "verkocht",
        verkochtBij: oud.verkochtBij ?? ref.object.sha,
      };
      return [
        { pad: DATA_PAD, inhoud: { tekst: JSON.stringify(alle, null, 2) + "\n" } },
        ...wijzigingen.filter((w) => w.pad === lijst[0] && !w.verwijder),
        ...map.filter((t) => t.path !== lijst[0]).map((t) => ({ pad: t.path, verwijder: true as const })),
      ];
    }
    delete netjes.verkochtBij;
    alle[index] = netjes;
    return [{ pad: DATA_PAD, inhoud: { tekst: JSON.stringify(alle, null, 2) + "\n" } }, ...wijzigingen];
  });
  return { ok: true, slug, sha, repo: env.REPO };
}

async function verwijder(env: Env, slug: string, email: string) {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) throw new Fout(400, "Ongeldige wagen.");
  let naam = slug;
  const sha = await commit(env, `CMS: wagen verwijderd — ${slug} (door ${email})`, async (wagens) => {
    const wagen = wagens.find((w) => w.slug === slug);
    if (!wagen) throw new Fout(404, "Deze wagen bestaat niet (meer).");
    naam = `${wagen.merk} ${wagen.uitvoering}`;
    // Alle bestanden van deze wagen (foto's én eventuele 3D-draairender) in public/images/wagens/<slug>/
    const ref = await gh<{ object: { sha: string } }>(env, `/git/ref/heads/${encodeURIComponent(tak(env))}`);
    const boom = await gh<{ tree: { path: string; type: string }[] }>(env, `/git/trees/${ref.object.sha}?recursive=1`);
    const bestanden = boom.tree.filter((t) => t.type === "blob" && t.path.startsWith(`${FOTO_MAP}/${slug}/`));
    return [
      { pad: DATA_PAD, inhoud: { tekst: JSON.stringify(wagens.filter((w) => w.slug !== slug), null, 2) + "\n" } },
      ...bestanden.map((b) => ({ pad: b.path, verwijder: true as const })),
    ];
  });
  return { ok: true, naam, sha, repo: env.REPO };
}

/** Slug uit de link; een kapotte codering (bv. "%E0") is een ongeldige aanvraag, geen serverfout */
function leesSlug(deel: string) {
  try {
    return decodeURIComponent(deel);
  } catch {
    throw new Fout(400, "Ongeldige wagen.");
  }
}

// ——— Foto's herkennen (volgorde in de galerij) ———

/** Soorten foto's; het beheer zet ze in deze volgorde (de galerij toont de eerste vier) */
const SOORTEN = ["voor_schuin", "stuur", "achter_schuin", "detail", "zijkant", "voorkant", "achterkant", "interieur", "koffer", "motor", "andere"] as const;
const HERKEN_VRAAG = `You classify photos of a used car for a car dealer website. Look carefully and answer with exactly ONE of these labels and nothing else:
voor_schuin = the WHOLE car from the outside, front three-quarter view: the front AND one side are clearly visible, the car is turned about 30-60 degrees
zijkant = the WHOLE car from the outside, side view: the side fills the picture, the front or rear is barely visible
achter_schuin = the WHOLE car from the outside, rear three-quarter view: the rear AND one side are clearly visible
voorkant = the WHOLE car from the outside, straight front view
achterkant = the WHOLE car from the outside, straight rear view
stuur = a WIDE view of the cockpit from the door or the back seat: steering wheel, dashboard AND front seats visible
interieur = other interior views (rear seats, door panels, headliner, seats only)
koffer = the trunk / boot
motor = the engine bay
detail = a CLOSE-UP of one part: instrument cluster / speedometer, screen, buttons, gear lever, wheel rim, tyre, badge, headlight, taillight, key
andere = anything else`;

async function herkenFoto(env: Env, data: string): Promise<string> {
  try {
    const uit = (await env.AI!.run("@cf/meta/llama-4-scout-17b-16e-instruct", {
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: HERKEN_VRAAG },
            { type: "image_url", image_url: { url: data } },
          ],
        },
      ],
      max_tokens: 8,
      temperature: 0,
    })) as { response?: string };
    const tekst = String(uit.response ?? "").toLowerCase();
    return SOORTEN.find((s) => tekst.includes(s)) ?? "andere";
  } catch {
    return "andere";
  }
}

async function herkenFotos(env: Env, verzoek: Request) {
  if (!env.AI) throw new Fout(501, "Beeldherkenning is niet ingesteld.");
  const body = (await verzoek.json().catch(() => null)) as { fotos?: unknown } | null;
  const fotos = body?.fotos;
  if (!Array.isArray(fotos) || fotos.length === 0 || fotos.length > MAX_FOTOS) throw new Fout(400, "Ongeldige aanvraag.");
  for (const f of fotos)
    if (typeof f !== "string" || !/^data:image\/(jpeg|webp|png);base64,/.test(f) || f.length > 400_000) throw new Fout(400, "Ongeldige foto.");
  // Hoogstens 6 tegelijk
  const soorten: string[] = new Array(fotos.length);
  let volgende = 0;
  await Promise.all(
    Array.from({ length: Math.min(6, fotos.length) }, async () => {
      while (volgende < fotos.length) {
        const i = volgende++;
        soorten[i] = await herkenFoto(env, fotos[i] as string);
      }
    }),
  );
  return { soorten };
}

// ——— Router ———

export default {
  async fetch(verzoek: Request, env: Env): Promise<Response> {
    const toegestaan = env.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean);
    const herkomst = verzoek.headers.get("Origin");
    const origin = herkomst && toegestaan.includes(herkomst) ? herkomst : null;

    if (verzoek.method === "OPTIONS") {
      if (!origin) return new Response(null, { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Authorization, Content-Type",
          "Access-Control-Max-Age": "600",
          Vary: "Origin",
        },
      });
    }
    // Enkel aanvragen vanaf de eigen site (browsers sturen altijd een Origin bij deze aanvragen)
    if (!origin) return antwoord({ fout: "Niet toegestaan." }, 403, null);

    try {
      const { pathname } = new URL(verzoek.url);
      if (verzoek.method === "POST" && pathname === "/login") return antwoord(await login(env, verzoek), 200, origin);
      if (verzoek.method === "POST" && pathname === "/aanvraag") return antwoord(await verwerkAanvraag(env, verzoek), 200, origin);

      const email = await controleerToken(env, verzoek);
      if (verzoek.method === "GET" && pathname === "/wagens") return antwoord({ wagens: await leesWagens(env) }, 200, origin);
      if (verzoek.method === "POST" && pathname === "/wagens") return antwoord(await voegToe(env, verzoek, email), 201, origin);
      if (verzoek.method === "POST" && pathname === "/fotos/herken") return antwoord(await herkenFotos(env, verzoek), 200, origin);
      const m = pathname.match(/^\/wagens\/([^/]+)$/);
      // Slug enkel uit [a-z0-9-] (zie verwijder/bewerk); een kapotte codering is gewoon een ongeldige aanvraag
      const slug = m ? leesSlug(m[1]) : "";
      if (verzoek.method === "DELETE" && m) return antwoord(await verwijder(env, slug, email), 200, origin);
      if (verzoek.method === "PUT" && m) return antwoord(await bewerk(env, slug, verzoek, email), 200, origin);
      return antwoord({ fout: "Niet gevonden." }, 404, origin);
    } catch (e) {
      if (e instanceof Fout || e instanceof AanvraagFout) return antwoord({ fout: e.message }, e.status, origin);
      // Geen technische details naar buiten
      console.error(e);
      return antwoord({ fout: "Er ging iets mis. Probeer het later opnieuw." }, 500, origin);
    }
  },
};
