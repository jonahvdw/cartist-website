/**
 * Vaste gegevens rond de reviews (type, bronnamen, scores), zonder de reviews zelf. Interactieve onderdelen
 * (ReviewKaart, ReviewSpotlight, WagenReviews) importeren enkel dit: zo komt reviews.json niet in hun JavaScript; de
 * reviews krijgen ze van de pagina mee.
 */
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
