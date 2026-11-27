import { TEKST_ONTBREEKT } from "@/lib/utils";

/** Algemene gegevens die op elke pagina terugkomen (header, footer, contact). */
export const site = {
  naam: "Cartist",
  baseline: "Met de techniek van vandaag, de service van vroeger.",
  // Nog aan te leveren door Cartist:
  adres: TEKST_ONTBREEKT,
  telefoon: TEKST_ONTBREEKT,
  email: TEKST_ONTBREEKT,
  openingsuren: TEKST_ONTBREEKT,
};

export const navigatie = [
  { label: "Aanbod", href: "/aanbod/" },
  { label: "Onderhoud & herstellingen", href: "/onderhoud-en-herstellingen/" },
  { label: "Over ons", href: "/over-ons/" },
  { label: "Contact", href: "/contact/" },
];

export const headerKnop = { label: "Neem contact met ons op", href: "/contact/" };
