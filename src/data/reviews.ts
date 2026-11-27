/**
 * REVIEWS
 *
 * LET OP: dit zijn VOORBEELDREVIEWS (voorbeeld: true), op vraag geschreven als plaatshouder.
 * Ze tonen een label "Voorbeeldreview" en MOGEN NIET online zolang ze niet vervangen zijn
 * door echte Google-reviews van Cartist (verzonnen reviews zijn in België verboden).
 */

export type Review = {
  naam: string;
  sterren: 1 | 2 | 3 | 4 | 5;
  tekst: string;
  onderwerp: "onderhoud" | "aankoop" | "algemeen";
  voorbeeld?: boolean;
};

export const reviews: Review[] = [
  {
    naam: "Voorbeeld — Pieter V.",
    sterren: 5,
    tekst:
      "Offerte vooraf gekregen en de factuur klopte tot op de euro. Steven belde zelf toen hij nog iets zag, en legde uit waarom het kon wachten. Zo hoort het.",
    onderwerp: "onderhoud",
    voorbeeld: true,
  },
  {
    naam: "Voorbeeld — Sofie D.",
    sterren: 5,
    tekst:
      "Mijn dochter kocht hier haar eerste BMW. Alles werd rustig uitgelegd, zonder druk. Car-Pass, garantie en papieren: Isolde regelde alles.",
    onderwerp: "aankoop",
    voorbeeld: true,
  },
  {
    naam: "Voorbeeld — Kurt M.",
    sterren: 5,
    tekst:
      "Na drie garages die niets vonden, had Steven het probleem binnen het uur gevonden. Correcte prijs en een vervangwagen voor de duur van de herstelling.",
    onderwerp: "onderhoud",
    voorbeeld: true,
  },
  {
    naam: "Voorbeeld — Els & Johan",
    sterren: 5,
    tekst:
      "De wagen stond op de afgesproken dag blinkend klaar. Een paar weken later belde Steven nog eens om te vragen of alles in orde was. Dat maak je zelden mee.",
    onderwerp: "aankoop",
    voorbeeld: true,
  },
  {
    naam: "Voorbeeld — Thomas B.",
    sterren: 5,
    tekst:
      "Geen receptie, geen nummertje. Gewoon een vriendelijk gesprek, een koffie en eerlijk advies. Ze zeiden zelfs wat ik níet moest laten doen.",
    onderwerp: "algemeen",
    voorbeeld: true,
  },
  {
    naam: "Voorbeeld — Nathalie R.",
    sterren: 5,
    tekst:
      "Op zaterdag met een platte band gebeld en meteen geholpen. Familiale zaak met echte vakmensen. Ik rij nergens anders meer naartoe.",
    onderwerp: "algemeen",
    voorbeeld: true,
  },
];

/** Google-score volgens de copy (Over ons) */
export const googleScore = {
  score: "4.9/5",
  aantal: 113,
  tevreden: "98%",
};
