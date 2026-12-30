/** Algemene gegevens die op elke pagina terugkomen (header, footer, contact). */
export const site = {
  naam: "Cartist",
  baseline: "Met de techniek van vandaag, de service van vroeger.",
  /** Uit de aangeleverde fiche van de BMW 118i Cabrio (map "Auto's") */
  bedrijf: "Cartist BV",
  adres: ["Roeselarestraat 75", "8840 Oostnieuwkerke"],
  /** Vast nummer van de garage (geen persoonlijke gsm-nummers op de website) */
  telefoon: { nummer: "051 24 24 17", tel: "+3251242417" },
  email: "info@cartist.be",
  /** Ondernemingsnummer (= btw-nummer) */
  btw: "BE 0649.616.720",
  openingsuren: "",
  social: {
    instagram: "https://www.instagram.com/cartist.be/",
    facebook: "https://www.facebook.com/profile.php?id=100045327679230&locale=nl_BE",
  },
};

export const navigatie = [
  { label: "Home", href: "/" },
  { label: "Aanbod", href: "/aanbod/" },
  { label: "Onderhoud & herstellingen", href: "/onderhoud-en-herstellingen/" },
  { label: "Over ons", href: "/over-ons/" },
  { label: "Contact", href: "/contact/" },
];

export const headerKnop = { label: "Neem contact met ons op", href: "/contact/" };
