/**
 * HOMEPAGINA — teksten letterlijk uit "Positionering_ Website copy.docx".
 * Pas teksten hier aan, niet in de componenten.
 */
import type { FaqItem } from "./types";

export const homeHero = {
  label: "Garage & Autohandel gespecialiseerd in BMW & Mini",
  titel: "Jouw persoonlijke (C-)Artist.",
  intro: ["(Aan-)gedreven door passie, met de techniek van vandaag en de service van vroeger."],
  slogan: "Vol goesting vertrekken. Vol vertrouwen toekomen.",
  knoppen: [
    { label: "Aanbod tweedehands auto’s", href: "/aanbod/" },
    { label: "Onderhoud en herstellingen", href: "/onderhoud-en-herstellingen/" },
  ],
  antwoordtermijn: "Wij antwoorden binnen de 48 uur.",
};

/**
 * Fotokaart rechts in de hero (naar "inspiratie/Screenshot 2026-12-03 at 10.53.56.png").
 * De foto is van Alexander Van Boekholdt, aangepast voor de hero (zonder nummerplaat en watermerk) — zie public/images/FOTO-BRONNEN.md.
 */
export const homeHeroFoto = {
  alt: "Zwarte BMW 3 Reeks Touring Alpina met Cartist-sticker op een bochtige bosweg, met Steven en Isolde aan boord",
  /** Cijfers uit de copy: rechtsboven op de foto, tellen op van 0 */
  cijfers: [
    { icoon: "klok", tot: 30, decimalen: 0, achter: "+", label: "jaar ervaring" },
    { icoon: "weg", tot: 1350, decimalen: 0, achter: "+", label: "mensen terug op weg geholpen" },
    { icoon: "ster", tot: 4.9, decimalen: 1, achter: "/5", labelGetal: 145, label: "Google Reviews" },
  ] as {
    icoon: "klok" | "weg" | "ster";
    tot: number;
    decimalen: number;
    achter: string;
    /** Getal vóór het label dat mee optelt (bv. 145 → "145 Google Reviews") */
    labelGetal?: number;
    label: string;
  }[],
};

export const homePijnpunt = {
  titel: "Te vaak gebeurt het…",
  intro: "Het vertrouwen in garagisten en autohandelaars brokkelt af. En terecht…",
  punten: [
    "Facturen véél hoger dan beloofd",
    "Verkopers zonder verantwoordelijkheid",
    "Geen verwittiging bij meerwerken",
    "Verborgen gebreken bij aankoop",
    "Foute diagnoses. Halve herstellingen",
    "Onduidelijke communicatie, of zelfs géén",
  ],
  amplificatie: [
    "En jij staat stil.",
    "Zónder auto. Zónder oplossing.",
    "Mét de last op je schouders, de oplopende factuur in je hand.",
  ],
};

export const homeOplossing = {
  titel: "Cartist toont dat het anders kan",
  tekst: "Geen valse beloftes. Maar échte passie voor jouw vorige, huidige en toekomstige wagen…",
  overgang: "En dat zeggen onze klanten, niet wijzelf:",
};

export const homeUsps = {
  titel: "Om Cartist samen te vatten:",
  intro: "Wij - Isolde en Steven - staan elke dag voor jou klaar:",
  // **…** = vetgedrukt. Persoonlijk contact staat bewust eerst.
  punten: [
    "**Persoonlijk contact.** We ontvangen je zoals familie.",
    "**Radicale transparantie.** Doen wat we zeggen en zeggen wat we doen.",
    "**Efficiënt, eerlijk** en zonder gezever.",
    "**Eén pitstop voor jouw wagen:** sleutelen, verkopen en aankopen.",
    "Met een **technisch hart**, olie als bloed en een aanpak afgestemd op jou.",
  ],
  kortom: "Kortom: Maatwerk vóór papierwerk.",
};

export const homeFormulier = {
  titel: "Vragen? Nood aan herstellingen of onderhoud? Geïnteresseerd in één van onze wagens?",
  tekst: "Neem gerust contact met ons op! Wij antwoorden binnen de 48 uur.",
};

export const homeFaq: FaqItem[] = [
  {
    vraag: "Hoe selecteert Cartist tweedehands auto’s?",
    antwoord: [
      { type: "p", tekst: "Elke tweedehandswagen selecteren we op basis van onze jarenlange ervaring:" },
      { type: "kop", tekst: "Elke wagen gaat volledig door onze handen:" },
      {
        type: "p",
        tekst:
          "Technisch nagekeken, hersteld waar nodig en tot in de puntjes gereinigd. Zo weten wij wat hij waard is en jij waar je op kunt vertrouwen.",
      },
      { type: "kop", tekst: "Het resultaat?" },
      { type: "p", tekst: "Een tweedehands auto die aanvoelt als nieuw, zónder de prijs van nieuw." },
    ],
  },
  {
    vraag: "Wat is het verschil tussen groot en klein onderhoud?",
    antwoord: [
      {
        type: "p",
        tekst: "Bij Cartist start élk onderhoud met een technische diagnose via professionele uitleesapparatuur:",
      },
      { type: "kop", tekst: "Klein onderhoud?" },
      {
        type: "p",
        tekst:
          "Dan verversen we je olie, vervangen we het oliefilter en checken we alle vitale functies zoals accu, remmen, banden en schokdempers. Ook alle vloeistoffen worden nagezien en aangevuld waar nodig.",
      },
      { type: "kop", tekst: "Groot onderhoud?" },
      { type: "p", tekst: "Dan doen we alles van klein onderhoud, plus:" },
      {
        type: "lijst",
        punten: [
          "Brandstof-, pollen- en luchtfilter worden vervangen",
          "Airco wordt nagezien en gereinigd",
          "Remblokken of -schijven vervangen we indien nodig",
          "Versnellingsbak olie wordt ververst én gespoeld met onze nieuwste apparatuur",
        ],
      },
      { type: "kop", tekst: "Transparantie is standaard:" },
      {
        type: "p",
        tekst:
          "Je weet op voorhand waar je aan toe bent. Geen verrassingen achteraf. Onnodig onderhoud uitvoeren en aanrekenen? Doen we niet. Afspraken = afspraken.",
      },
    ],
  },
  {
    vraag: "Kan ik mijn wagen aan Cartist verkopen? En hoe schatten jullie de waarde?",
    antwoord: [
      {
        type: "p",
        tekst:
          "Dat kan zeker! Je krijgt meteen een helder, transparant prijsvoorstel. En wil je verkopen? Dan kunnen we je wagen direct overnemen, zonder gedoe.",
      },
      {
        type: "p",
        tekst:
          "Wat bekijken we? Bouwjaar, model, kilometerstand, staat van onderhoud… We combineren marktdata, technische kennis én een volledige check - visueel en mechanisch.",
      },
      {
        type: "p",
        tekst:
          "Beslis je dat het niks voor jou is? Geen probleem: Cartist staat voor eerlijke overnames. Zonder verplichtingen. Zonder druk.",
      },
    ],
  },
];

export const afsluiter = {
  tekst: "Heb je nog vragen of wens je een afspraak in te plannen?",
  knop: { label: "Neem contact met ons op!", href: "/contact/" },
};
