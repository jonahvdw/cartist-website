/**
 * REVIEWS — echte reviews van Cartist op Google en AutoScout24.
 *
 * Ze staan in `reviews.json`. Vul of ververs dat bestand met
 *   node scripts/reviews-importeren.mjs
 * (leest de Word-bestanden in de map "Reviews", zie README). Zonder reviews verbergt de site de reviewsecties.
 *
 * De popup ("Lees meer") toont bij elke review "Ook een tevreden klant worden?" + "Neem contact met ons op".
 * "onderwerp" (onderhoud / aankoop / algemeen) wordt bijgehouden door het importscript, maar stuurt die knop niet meer.
 */
import data from "./reviews.json";

export type Review = {
  naam: string;
  /** 1 tot 5, halve sterren kunnen (bv. 4.5) */
  sterren: number;
  tekst: string;
  bron: "google" | "autoscout";
  /** ISO-datum van de review */
  datum?: string;
  onderwerp: "onderhoud" | "aankoop" | "algemeen";
  /** Zelf aangepast onderwerp: blijft behouden bij een nieuwe import */
  onderwerpHandmatig?: boolean;
};

export const reviews = data as Review[];

/**
 * Google-reviews over de garage (onderhoud en herstellingen) — voor de onderhoudpagina. Handmatig nagekeken:
 * reviews die enkel over een aankoop gaan of te algemeen zijn ("Uitstekende service!"), vallen weg.
 */
export const garageReviews = reviews.filter((r) => r.bron === "google" && r.onderwerp === "onderhoud");

export const bronNaam: Record<Review["bron"], string> = { google: "Google", autoscout: "AutoScout24" };

/** Google-score (copy Over ons; aantal reviews bijgewerkt naar 145 op vraag van de klant) */
export const googleScore = {
  score: "4.9/5",
  aantal: 145,
  tevreden: "98%",
};

/** AutoScout24-score (opgegeven door de klant, december 2026). Aantal = de aangeleverde AutoScout24-reviews. */
export const autoscoutScore = {
  score: "4.9/5",
};
