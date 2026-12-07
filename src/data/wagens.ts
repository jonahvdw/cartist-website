/**
 * WAGENS — het aanbod van Cartist.
 *
 * Bron: de map "Auto's" (foto's per wagen, en voor de 118i Cabrio een PDF met beschrijving en optielijst).
 * Citroën C1: gegevens uit de AutoScout24-advertentie, foto's en 3D-render in "Auto's/Citroën C1".
 * Kilometerstanden zijn afgelezen van de tellerfoto's; uitrusting bij de 330e en i3 is enkel wat duidelijk zichtbaar is
 * op de foto's (geen optielijst aangeleverd). Kleur volgt de naam van de 3D-render ("BMW-3-Reeks-Blauw", "BMW-i3-Blauw").
 * Alleen aangeleverde gegevens: wat niet gekend is (prijs, bouwjaar, …) blijft leeg en wordt niet getoond.
 */

import data from "./wagens.json";

export type Brandstof = "Diesel" | "Benzine" | "Plug-in hybride" | "Elektrisch";
export type Transmissie = "Automaat" | "Manueel";

export type Wagen = {
  /** Wordt de URL: /aanbod/<slug>/ — volgens SEO op naam van de wagen */
  slug: string;
  merk: string;
  /** bv. "118i Cabrio" */
  uitvoering: string;
  /** Korte naam in de titel van de aanbodcarrousel (één regel), bv. "C1" i.p.v. "C1 1.0 VTi Feel" */
  korteUitvoering?: string;
  /** Reeks voor de filter, bv. "1 Reeks" of "i3" */
  reeks: string;
  bouwjaar?: number;
  kilometerstand?: number;
  /** Nieuwprijs (wordt doorstreept getoond) */
  prijsNieuw?: number;
  prijs?: number;
  brandstof?: Brandstof;
  transmissie?: Transmissie;
  vermogenPk?: number;
  vermogenKw?: number;
  /** bv. "Berline" */
  carrosserie?: string;
  /** bv. "Achterwielaandrijving" */
  aandrijving?: string;
  versnellingen?: number;
  cilinders?: number;
  zitplaatsen?: number;
  deuren?: number;
  /** bv. "Euro 6b" */
  euronorm?: string;
  /** bv. "Grijs, gedeeltelijk leder" */
  interieur?: string;
  vorigeEigenaars?: number;
  /** bv. "08/2026" */
  laatsteOnderhoud?: string;
  onderhoudshistoriek?: boolean;
  nietRoker?: boolean;
  cilinderinhoudCc?: number;
  /** liter per 100 km (of kWh bij elektrisch) */
  verbruik?: string;
  co2?: number;
  kleur?: string;
  /** Elektrisch / plug-in: batterijcapaciteit, bv. "28,2 kWh (max. capaciteit)" */
  batterij?: string;
  /** Duur van de garantie, enkel de duur (bv. "24 maanden"). Niet ingevuld = de standaard: 12 maanden. */
  garantie?: string;
  eersteInschrijving?: string;
  carPassUrl?: string;
  btw?: "BTW aftrekbaar" | "Margewagen";
  verkeersbelasting?: string;
  biv?: string;
  /** Korte inleiding (letterlijk uit de aangeleverde beschrijving) */
  inleiding?: string;
  /** Lijst onder de inleiding, bv. recent vernieuwde onderdelen */
  lijst?: { titel: string; punten: string[] };
  /** Slotzin(nen) van de beschrijving */
  slot?: string[];
  opties: string[];
  /**
   * 3D-draairender voor de aanbodcarrousel op de homepagina: 121 frames van vooraanzicht (000) via
   * zijaanzicht met de neus naar links (060) tot achteraanzicht (120).
   * Bestanden: /images/wagens/<slug>/draai/{1200,720}/000.webp … 120.webp (aanmaken met scripts/draairenders-importeren.mjs).
   */
  draairender?: boolean;
  /** Eerste foto = schuinaanzicht, tweede = achter het stuur, derde = detail */
  fotos: { src: string; alt: string }[];
  status: "beschikbaar" | "verkocht";
};

/**
 * De wagens zelf staan in wagens.json: dat bestand wordt aangepast door het CMS op /beheer/ (via de Cloudflare
 * Worker in /cms-worker, die er een commit van maakt; GitHub bouwt en publiceert de site daarna opnieuw).
 * Foto's: /public/images/wagens/<slug>/01.jpg, 02.webp, … (in de volgorde van "fotos").
 * Bronnen van de huidige gegevens: de AutoScout24-advertenties (december 2026) en de map "Auto's".
 */
export const wagens: Wagen[] = data as unknown as Wagen[];

/** Garantie zoals getoond: altijd enkel de duur; standaard 12 maanden */
export const garantieVan = (w: Wagen) => w.garantie ?? "12 maanden";

export const beschikbareWagens = () => wagens.filter((w) => w.status === "beschikbaar");
export const verkochteWagens = () => wagens.filter((w) => w.status === "verkocht");
/** Groot model achter de wagen in de carrousel: "118i Cabrio" → "118i", "330e" → "330e", "i3" → "i3" */
export const modelTeken = (w: Wagen) => w.uitvoering.split(/\s+/)[0];

export const vindWagen = (slug: string) => wagens.find((w) => w.slug === slug);

/** Titel volgens de copy: "BMW 520d Xdrive M-Sport | 2020 | 68.000 KM" (onbekende delen vallen weg) */
export function wagenTitel(w: Wagen): string {
  return [
    `${w.merk} ${w.uitvoering}`,
    w.bouwjaar && String(w.bouwjaar),
    w.kilometerstand !== undefined && `${new Intl.NumberFormat("nl-BE").format(w.kilometerstand)} KM`,
  ]
    .filter(Boolean)
    .join(" | ");
}

/** Gelijkaardige wagens: eerst dezelfde reeks, dan dichtst in prijs (als die gekend is). */
export function gelijkaardigeWagens(w: Wagen, aantal = 3): Wagen[] {
  return beschikbareWagens()
    .filter((x) => x.slug !== w.slug)
    .sort((a, b) => {
      const reeksA = a.reeks === w.reeks ? 0 : 1;
      const reeksB = b.reeks === w.reeks ? 0 : 1;
      if (reeksA !== reeksB) return reeksA - reeksB;
      if (w.prijs === undefined || a.prijs === undefined || b.prijs === undefined) return 0;
      return Math.abs(a.prijs - w.prijs) - Math.abs(b.prijs - w.prijs);
    })
    .slice(0, aantal);
}
