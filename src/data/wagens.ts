/**
 * WAGENS
 *
 * Voorlopig staan hier VOORBEELDWAGENS (voorbeeld: true). Ze tonen een label "Voorbeeld" op de site.
 * Zodra de koppeling met AutoScout24 er is, komt de lijst uit `src/lib/autoscout.ts`
 * en blijft enkel het type `Wagen` hieronder nodig.
 */

export type Brandstof = "Diesel" | "Benzine" | "Plug-in hybride" | "Elektrisch";
export type Transmissie = "Automaat" | "Manueel";

export type Wagen = {
  /** Wordt de URL: /aanbod/<slug>/ — volgens SEO op naam van de wagen */
  slug: string;
  merk: string;
  model: string;
  /** bv. "520d xDrive M-Sport" */
  uitvoering: string;
  /** Reeks voor de filter, bv. "5 Reeks" of "X5" */
  reeks: string;
  bouwjaar: number;
  kilometerstand: number;
  /** Nieuwprijs (wordt doorstreept getoond) */
  prijsNieuw?: number;
  prijs: number;
  brandstof: Brandstof;
  transmissie: Transmissie;
  vermogenPk: number;
  cilinderinhoudCc?: number;
  /** liter per 100 km (of kWh bij elektrisch) */
  verbruik?: string;
  co2?: number;
  kleur: string;
  eersteInschrijving: string;
  carPassUrl?: string;
  /** "BTW aftrekbaar" of "Margewagen" */
  btw: "BTW aftrekbaar" | "Margewagen";
  verkeersbelasting?: string;
  biv?: string;
  /** Korte inleiding, vanuit het voordeel van de wagen. Leeg = nog geen tekst. */
  inleiding?: string;
  opties: string[];
  /** Eerste foto = schuinaanzicht, tweede = achter het stuur, derde = detail */
  fotos: { src: string; alt: string }[];
  status: "beschikbaar" | "verkocht";
  /** Voorbeeldwagen: tonen we met een label, mag nooit live. */
  voorbeeld?: boolean;
};

export const wagens: Wagen[] = [
  {
    slug: "bmw-520d-xdrive-m-sport-2020",
    merk: "BMW",
    model: "520d",
    uitvoering: "520d Xdrive M-Sport",
    reeks: "5 Reeks",
    bouwjaar: 2020,
    kilometerstand: 68000,
    prijsNieuw: 74000,
    prijs: 35900,
    brandstof: "Diesel",
    transmissie: "Automaat",
    vermogenPk: 190,
    cilinderinhoudCc: 1995,
    verbruik: "5,2 l/100 km",
    co2: 136,
    kleur: "Rood metaal",
    eersteInschrijving: "03/2020",
    carPassUrl: "https://www.car-pass.be",
    btw: "BTW aftrekbaar",
    verkeersbelasting: "€ 360 per jaar",
    biv: "€ 0 (overschrijving)",
    // Letterlijk uit de copy (voorbeeld wagenpagina)
    inleiding:
      "Deze BMW 520d Xdrive M-Sport uit 2020 met slechts 68.000 km op de teller biedt je de perfecte balans tussen kracht, comfort en uitstraling. Dankzij de vierwielaandrijving (Xdrive) geniet je van optimale grip in elk seizoen, terwijl het M-Sport pakket zorgt voor een sportieve uitstraling én rijervaring. Ideaal voor wie premium wil rijden zonder de nieuwprijs te betalen.",
    opties: [
      "M-Sport pakket",
      "xDrive vierwielaandrijving",
      "Navigatie Professional",
      "LED-koplampen",
      "Verwarmde sportzetels",
      "Parkeersensoren voor en achter",
      "Achteruitrijcamera",
      "Elektrische achterklep",
      "Adaptieve cruise control",
      "Apple CarPlay",
    ],
    fotos: [
      { src: "/images/bmw-520d-g30.jpg", alt: "BMW 520d xDrive M-Sport, schuin zijaanzicht" },
      { src: "/images/interieur-x4.jpg", alt: "Zicht achter het stuur" },
      { src: "/images/bmw-stuur.jpg", alt: "Detail stuur met BMW-logo" },
      { src: "/images/koplamp.jpg", alt: "Detail koplamp" },
    ],
    status: "beschikbaar",
    voorbeeld: true,
  },
  {
    slug: "bmw-m340i-xdrive-2023",
    merk: "BMW",
    model: "M340i",
    uitvoering: "M340i xDrive",
    reeks: "3 Reeks",
    bouwjaar: 2023,
    kilometerstand: 24500,
    prijsNieuw: 78500,
    prijs: 56900,
    brandstof: "Benzine",
    transmissie: "Automaat",
    vermogenPk: 374,
    cilinderinhoudCc: 2998,
    verbruik: "7,9 l/100 km",
    co2: 180,
    kleur: "Rood metaal",
    eersteInschrijving: "05/2023",
    carPassUrl: "https://www.car-pass.be",
    btw: "BTW aftrekbaar",
    verkeersbelasting: "€ 1.020 per jaar",
    biv: "€ 2.410",
    opties: [
      "M Sportdifferentieel",
      "Harman Kardon audio",
      "Schuifdak",
      "Head-up display",
      "Laserlicht",
      "Comfort Access",
      "Live Cockpit Professional",
    ],
    fotos: [
      { src: "/images/bmw-m340i-rood-1.jpg", alt: "BMW M340i xDrive, schuin vooraanzicht" },
      { src: "/images/interieur-2-reeks.jpg", alt: "Zicht achter het stuur" },
      { src: "/images/bmw-m340i-rood-2.jpg", alt: "BMW M340i xDrive, zijaanzicht" },
      { src: "/images/koplamp.jpg", alt: "Detail koplamp" },
    ],
    status: "beschikbaar",
    voorbeeld: true,
  },
  {
    slug: "bmw-m340i-xdrive-touring-2024",
    merk: "BMW",
    model: "M340i Touring",
    uitvoering: "M340i xDrive Touring",
    reeks: "3 Reeks",
    bouwjaar: 2024,
    kilometerstand: 15800,
    prijsNieuw: 84200,
    prijs: 64900,
    brandstof: "Benzine",
    transmissie: "Automaat",
    vermogenPk: 374,
    cilinderinhoudCc: 2998,
    verbruik: "8,1 l/100 km",
    co2: 184,
    kleur: "Grijs metaal",
    eersteInschrijving: "02/2024",
    carPassUrl: "https://www.car-pass.be",
    btw: "BTW aftrekbaar",
    verkeersbelasting: "€ 1.020 per jaar",
    biv: "€ 2.410",
    opties: [
      "M Sportpakket Pro",
      "Panoramadak",
      "Trekhaak",
      "Driving Assistant Professional",
      "Verwarmd stuur",
      "Ambient light",
    ],
    fotos: [
      { src: "/images/bmw-m340i-touring.jpg", alt: "BMW M340i xDrive Touring, zijaanzicht" },
      { src: "/images/interieur-x4.jpg", alt: "Zicht achter het stuur" },
      { src: "/images/bmw-stuur.jpg", alt: "Detail stuur" },
      { src: "/images/koplamp.jpg", alt: "Detail koplamp" },
    ],
    status: "beschikbaar",
    voorbeeld: true,
  },
  {
    slug: "bmw-x5-m50d-2020",
    merk: "BMW",
    model: "X5",
    uitvoering: "X5 M50d",
    reeks: "X5",
    bouwjaar: 2020,
    kilometerstand: 71200,
    prijsNieuw: 112000,
    prijs: 62500,
    brandstof: "Diesel",
    transmissie: "Automaat",
    vermogenPk: 400,
    cilinderinhoudCc: 2993,
    verbruik: "7,4 l/100 km",
    co2: 195,
    kleur: "Groen metaal",
    eersteInschrijving: "09/2020",
    carPassUrl: "https://www.car-pass.be",
    btw: "Margewagen",
    verkeersbelasting: "€ 1.250 per jaar",
    biv: "€ 1.240",
    opties: [
      "Luchtvering",
      "Panoramadak Sky Lounge",
      "Bowers & Wilkins audio",
      "Soft-close deuren",
      "Massagezetels",
      "360° camera",
      "Trekhaak",
    ],
    fotos: [
      { src: "/images/bmw-x5-groen-1.jpg", alt: "BMW X5 M50d, schuin vooraanzicht" },
      { src: "/images/interieur-x5.jpg", alt: "Zicht achter het stuur" },
      { src: "/images/bmw-x5-groen-2.jpg", alt: "BMW X5 M50d, achteraanzicht" },
      { src: "/images/bmw-stuur.jpg", alt: "Detail stuur" },
    ],
    status: "beschikbaar",
    voorbeeld: true,
  },
  {
    slug: "bmw-x3-xdrive30e-2023",
    merk: "BMW",
    model: "X3",
    uitvoering: "X3 xDrive30e M-Sport",
    reeks: "X3",
    bouwjaar: 2023,
    kilometerstand: 32900,
    prijsNieuw: 72400,
    prijs: 44900,
    brandstof: "Plug-in hybride",
    transmissie: "Automaat",
    vermogenPk: 292,
    cilinderinhoudCc: 1998,
    verbruik: "2,1 l/100 km",
    co2: 48,
    kleur: "Grijs metaal",
    eersteInschrijving: "06/2023",
    carPassUrl: "https://www.car-pass.be",
    btw: "BTW aftrekbaar",
    verkeersbelasting: "€ 290 per jaar",
    biv: "€ 0",
    opties: [
      "M-Sport pakket",
      "Laadkabel type 2",
      "Elektrische trekhaak",
      "Parking Assistant",
      "Stoelverwarming",
      "LED-koplampen",
    ],
    fotos: [
      { src: "/images/bmw-x3-grijs.jpg", alt: "BMW X3 xDrive30e, achteraanzicht" },
      { src: "/images/interieur-2-reeks.jpg", alt: "Zicht achter het stuur" },
      { src: "/images/bmw-stuur.jpg", alt: "Detail stuur" },
      { src: "/images/koplamp.jpg", alt: "Detail koplamp" },
    ],
    status: "beschikbaar",
    voorbeeld: true,
  },

  // ——— Verkochte wagens (voor de slider "Verkocht") ———
  {
    slug: "bmw-m340i-xdrive-2022-verkocht",
    merk: "BMW",
    model: "M340i",
    uitvoering: "M340i xDrive",
    reeks: "3 Reeks",
    bouwjaar: 2022,
    kilometerstand: 38000,
    prijs: 52900,
    brandstof: "Benzine",
    transmissie: "Automaat",
    vermogenPk: 374,
    kleur: "Rood metaal",
    eersteInschrijving: "04/2022",
    btw: "BTW aftrekbaar",
    opties: [],
    fotos: [{ src: "/images/bmw-m340i-rood-2.jpg", alt: "Verkochte BMW M340i xDrive" }],
    status: "verkocht",
    voorbeeld: true,
  },
  {
    slug: "bmw-x5-xdrive40d-2021-verkocht",
    merk: "BMW",
    model: "X5",
    uitvoering: "X5 xDrive40d",
    reeks: "X5",
    bouwjaar: 2021,
    kilometerstand: 59000,
    prijs: 58900,
    brandstof: "Diesel",
    transmissie: "Automaat",
    vermogenPk: 340,
    kleur: "Groen metaal",
    eersteInschrijving: "02/2021",
    btw: "Margewagen",
    opties: [],
    fotos: [{ src: "/images/bmw-x5-groen-2.jpg", alt: "Verkochte BMW X5" }],
    status: "verkocht",
    voorbeeld: true,
  },
  {
    slug: "bmw-530e-2021-verkocht",
    merk: "BMW",
    model: "530e",
    uitvoering: "530e M-Sport",
    reeks: "5 Reeks",
    bouwjaar: 2021,
    kilometerstand: 47000,
    prijs: 38500,
    brandstof: "Plug-in hybride",
    transmissie: "Automaat",
    vermogenPk: 292,
    kleur: "Rood metaal",
    eersteInschrijving: "07/2021",
    btw: "BTW aftrekbaar",
    opties: [],
    fotos: [{ src: "/images/bmw-520d-g30.jpg", alt: "Verkochte BMW 530e" }],
    status: "verkocht",
    voorbeeld: true,
  },
  {
    slug: "bmw-x3-xdrive20d-2022-verkocht",
    merk: "BMW",
    model: "X3",
    uitvoering: "X3 xDrive20d",
    reeks: "X3",
    bouwjaar: 2022,
    kilometerstand: 41000,
    prijs: 41900,
    brandstof: "Diesel",
    transmissie: "Automaat",
    vermogenPk: 190,
    kleur: "Grijs metaal",
    eersteInschrijving: "10/2022",
    btw: "BTW aftrekbaar",
    opties: [],
    fotos: [{ src: "/images/bmw-x3-grijs.jpg", alt: "Verkochte BMW X3" }],
    status: "verkocht",
    voorbeeld: true,
  },
];

export const beschikbareWagens = () => wagens.filter((w) => w.status === "beschikbaar");
export const verkochteWagens = () => wagens.filter((w) => w.status === "verkocht");
export const vindWagen = (slug: string) => wagens.find((w) => w.slug === slug);

/** Titel volgens de copy: "BMW 520d Xdrive M-Sport | 2020 | 68.000 KM" */
export function wagenTitel(w: Wagen): string {
  return `${w.merk} ${w.uitvoering} | ${w.bouwjaar} | ${new Intl.NumberFormat("nl-BE").format(w.kilometerstand)} KM`;
}

/** Drie gelijkaardige wagens: eerst dezelfde reeks, dan dichtst in prijs. */
export function gelijkaardigeWagens(w: Wagen, aantal = 3): Wagen[] {
  return beschikbareWagens()
    .filter((x) => x.slug !== w.slug)
    .sort((a, b) => {
      const reeksA = a.reeks === w.reeks ? 0 : 1;
      const reeksB = b.reeks === w.reeks ? 0 : 1;
      if (reeksA !== reeksB) return reeksA - reeksB;
      return Math.abs(a.prijs - w.prijs) - Math.abs(b.prijs - w.prijs);
    })
    .slice(0, aantal);
}
