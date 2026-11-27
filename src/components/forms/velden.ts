export type Veld = {
  naam: string;
  label: string;
  type?: "text" | "email" | "tel" | "textarea" | "select";
  verplicht?: boolean;
  opties?: string[];
  autoComplete?: string;
  standaard?: string;
};

/** Velden uit de notities: Naam & voornaam, E-mail, Telefoon */
export const standaardVelden: Veld[] = [
  { naam: "naam", label: "Naam & voornaam", verplicht: true, autoComplete: "name" },
  { naam: "email", label: "E-mail", type: "email", verplicht: true, autoComplete: "email" },
  { naam: "telefoon", label: "Telefoon", type: "tel", verplicht: true, autoComplete: "tel" },
];

export const contactVelden: Veld[] = [
  ...standaardVelden,
  {
    naam: "waarvoor",
    label: "Waarvoor contacteer je ons?",
    type: "select",
    opties: ["Onderhoud of herstelling", "Interesse in een wagen", "Iets anders"],
  },
  { naam: "bericht", label: "Je bericht", type: "textarea" },
];
