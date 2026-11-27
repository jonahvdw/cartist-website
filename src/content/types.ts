/** Een antwoord in de veelgestelde vragen bestaat uit blokken: alinea, tussentitel, opsomming of voetnoot. */
export type FaqBlok =
  | { type: "p"; tekst: string }
  | { type: "kop"; tekst: string }
  | { type: "lijst"; punten: string[] }
  | { type: "noot"; tekst: string };

export type FaqItem = { vraag: string; antwoord: FaqBlok[] };
