/**
 * AANBOD WAGENS + PAGINA PER WAGEN — teksten letterlijk uit "Positionering_ Website copy.docx"
 * (en waar vermeld uit "Notities.docx").
 */

export const aanbodHero = {
  titel: "Aanbod Tweedehands Auto’s",
  intro: ["Ontdek hier ons aanbod van tweedehands auto’s.", "Elke wagen bij Cartist wordt met zorg geselecteerd en voorbereid:"],
  kwaliteitslabel: [
    "Volledig technisch in orde.",
    "Car-Pass gecertificeerd.",
    "Grondig gereinigd, interieur en exterieur.",
    "Gekeurd, met één jaar garantie.",
    "Direct klaar om te rijden.",
  ],
  /** Statement in de hero na de zoom (met de fotoronde errond) — uit "Deze wagen is geselecteerd door Cartist zelf" */
  statement: ["Nieuw in gevoel,", "tweedehands in prijs."],
};

/** Uit de notities */
export const aanbodNietGevonden = {
  titel: "Niet gevonden waar je op zoek naar bent?",
  tekst: "Geen zorgen: Neem contact met ons op, vertel waar je naar op zoek bent en wij vinden jouw ideale wagen.",
  knop: { label: "Neem contact met ons op", href: "/contact/#formulier" },
};

/** Sectie onder de lijst, boven de verkochte wagens: knop scrolt naar het formulier en kiest "Mijn droomwagen vinden" */
export const aanbodDroomwagen = {
  titel: "Niet gevonden wat je zocht? Geen zorgen.",
  tekst: "Neem contact met ons op en vertel waar je naar op zoek bent en wat je budget is. Wij zoeken voor jou de ideale wagen op maat van je wensen.",
  ps: "PS: Ook voor een splinternieuwe BMW kun je bij ons terecht!",
  knop: "Neem contact met ons op",
  afbeelding: { src: "/images/droomwagen-bmw-cartist.jpg", alt: "BMW 2 Reeks Coupé voor de garage van Cartist" },
};

export const aanbodVerkocht = {
  titel: "Verkocht = Niet meer beschikbaar",
  tekst: [
    "Deze tweedehands auto’s vonden recent nog hun nieuwe eigenaar via Cartist.",
    "Ontdek hierboven of jouw ideale wagen er nog tussen staat… vóór ze ook vertrekken met een nieuwe bestuurder.",
  ],
};

/** Pagina per wagen */
export const wagenPagina = {
  testritKnop: "Plan nu een testrit in.",
  reviewsTitel: "Waarom mensen voor een Cartist-wagen kiezen:",
  usps: {
    titel: "Deze wagen is geselecteerd door Cartist zelf:",
    ondertitel: "Nieuw in gevoel, tweedehands in prijs.",
    punten: [
      "Volledig technisch op punt gezet door onszelf",
      "Car-Pass gecertificeerd + volledige onderhoudshistoriek",
      "Grondig gereinigd: interieur én exterieur",
      "Eén jaar garantie, zonder kleine lettertjes",
      "Geen verrassingen: gekeurd en klaar voor vertrek",
    ],
    slot: "Zo krijg jij een eerlijke, transparante prijs en weet jij exact waarop je kunt vertrouwen.",
    letOp: "Let op: Weg = weg. Wie het eerst beslist, rijdt ermee weg.",
  },
  formulier: {
    titel: "Deze wagen van dichtbij bekijken?",
    ondertitel: "Plan vrijblijvend een testrit in!",
    tekst: "Vul hieronder je gegevens in zodat we je binnen de 48 uur kunnen contacteren.",
  },
  anderen: {
    titel: "Andere tweedehandswagens in ons aanbod",
    ondertitel: "Misschien is dit ook iets voor jou:",
  },
  /** Uit de notities: "Plan een testrit! Zien is geloven. Rijden is weten." */
  testritSlogan: "Zien is geloven. Rijden is weten.",
};
