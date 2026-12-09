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
import type { Review } from "./review-basis";

export * from "./review-basis";

export const reviews = data as Review[];

/**
 * Google-reviews over de garage (onderhoud en herstellingen) — voor de onderhoudpagina. Handmatig nagekeken:
 * reviews die enkel over een aankoop gaan of te algemeen zijn ("Uitstekende service!"), vallen weg.
 */
export const garageReviews = reviews.filter((r) => r.bron === "google" && r.onderwerp === "onderhoud");
