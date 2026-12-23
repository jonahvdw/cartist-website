/**
 * ONDERHOUD EN HERSTELLINGEN — teksten letterlijk uit "Positionering_ Website copy.docx".
 */
import type { FaqItem } from "./types";

export const onderhoudHero = {
  eyebrow: "Onderhoud en herstellingen",
  titel: "Jouw persoonlijke pitstop voor je BMW of Mini.",
  ondertitel: "Rijd binnen met twijfel, vertrek vol zekerheid.",
  tekst: ["Geen overbodige werken.", "Wél op maat, met de techniek van vandaag en de service van vroeger."],
  knop: { label: "Maak een afspraak", href: "/contact/#formulier" },
};

export const onderhoudOplossing = {
  eyebrow: "Op maat van jouw wagen",
  titel: "Cartist = Puur Maatwerk.",
  tekst: ["Bij Cartist kies je voor een oplossing op maat.", "En dat nemen we letterlijk:"],
  // **…** = vetgedrukt (enkel opmaak, de tekst is letterlijk de copy)
  punten: [
    "**Diagnose** met professionele uitleesapparatuur. Herstelling met **originele onderdelen**.",
    "**Radicale transparantie.** Doen wat we zeggen - zeggen wat we doen.",
    "**Persoonlijk contact.** We ontvangen je zoals familie.",
    "**Aangedreven door passie.** Efficiënt, eerlijk en zonder gezever.",
    "Met een **technisch hart**, olie als bloed en maatwerk afgestemd op je wagen.",
  ],
  kortom: [
    "Kortom: Maatwerk, vakwerk en handwerk - Bóven papierwerk.",
    "Wij staan in voor de levensduur van je wagen.",
  ],
};

/** De diensten, in de volgorde van de slider (copy aangeleverd december 2026). De foto's zijn tijdelijke sfeerbeelden (zie FOTO-BRONNEN.md). */
export const onderhoudDiensten: {
  titel: string;
  /** Korte titel op het kaartje van de slider */
  kaart?: string;
  /** Keuze die in het formulier vooraf ingevuld staat (standaard de titel) */
  keuze?: string;
  vraag?: string;
  tekst: string[];
  knop: { label: string; href: string };
  /** `staand` (gsm) en `vierkant` (tablet): optionele andere uitsneden voor kleinere schermen */
  beeld: { src: string; positie: string; staand?: string; vierkant?: string };
}[] = [
  {
    titel: "H₂-motorflush",
    vraag: "Je motor reinigen zonder hem uit elkaar te halen.",
    tekst: [
      "Met waterstof pakken we koolstofaanslag aan. Zo kan je motor weer rustiger draaien en vlotter reageren wanneer je gas geeft.",
    ],
    knop: { label: "Plan een afspraak in", href: "/contact/#formulier" },
    beeld: {
      src: "/images/dienst-h2-motorflush.webp",
      positie: "50% 45%",
      staand: "/images/dienst-h2-motorflush-staand.webp",
      vierkant: "/images/dienst-h2-motorflush-vierkant.webp",
    },
  },
  {
    titel: "Automaat flushen",
    vraag: "Soepel blijven schakelen en slijtage beperken.",
    tekst: [
      "Door je automatische versnellingsbak te spoelen, vervangen we ook de olie die bij een gewone oliewissel achterblijft.",
    ],
    knop: { label: "Plan een afspraak in", href: "/contact/#formulier" },
    beeld: {
      src: "/images/dienst-automaat.webp",
      positie: "60% 50%",
      staand: "/images/dienst-automaat-staand.webp",
      vierkant: "/images/dienst-automaat-vierkant.webp",
    },
  },
  {
    titel: "Onderhoud",
    vraag: "Motor flushen? Oliefilter vervangen? Controle van vitale functies?",
    tekst: [
      "Geen standaardpakket: wij bepalen wat jouw BMW of Mini écht nodig heeft - op maat, efficiënt en mét behoud van garantie.",
      "Zo ben je zeker van de duurzaamheid van je wagen, optimaliseer je het verbruik en rijd je altijd veilig.",
    ],
    knop: { label: "Plan een afspraak in", href: "/contact/#formulier" },
    beeld: { src: "/images/werkplaats-oliefilter.jpg", positie: "50% 50%" },
  },
  {
    titel: "Herstellingen",
    vraag: "Banden? Elektrische storing? Airco?",
    tekst: [
      "Wij herstellen jouw wagen van bout tot carrosserie - gedetailleerd, snel en mét behoud van garantie.",
      "Zo ga jij weer vol vertrouwen, comfort en veiligheid de baan op.",
    ],
    knop: { label: "Plan een afspraak in", href: "/contact/#formulier" },
    beeld: { src: "/images/werkplaats-motor.jpg", positie: "60% 40%" },
  },
  {
    titel: "Banden en depannage",
    vraag: "Lekke band? Pech op de weg? Nood aan een bandenwissel?",
    tekst: [
      "We zorgen voor de juiste banden in elk seizoen, zodat je altijd maximale grip hebt.",
      "En vaste klanten? Die kunnen beroep doen op onze depannagedienst!",
    ],
    knop: { label: "Plan een afspraak in", href: "/contact/#formulier" },
    beeld: { src: "/images/werkplaats-remmen.jpg", positie: "60% 45%" },
  },
  {
    titel: "Cartist verdeelt het volledige Forté-gamma",
    kaart: "Forté-producten",
    keuze: "Advies over Forté-producten",
    vraag: "We adviseren je over reinigers en additieven voor je motor en brandstofsysteem.",
    tekst: ["Heeft je wagen er geen nodig? Dan zeggen we dat ook."],
    knop: { label: "Vraag advies", href: "/contact/#formulier" },
    beeld: {
      src: "/images/dienst-forte.webp",
      positie: "50% 62%",
      staand: "/images/dienst-forte-staand.jpg",
      vierkant: "/images/dienst-forte-vierkant.webp",
    },
  },
];

export const onderhoudFaq: FaqItem[] = [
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
          "Remblokken of remschijven vervangen we indien nodig",
          "Versnellingsbak olie wordt ververst en gespoeld met onze nieuwste apparatuur",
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
    vraag: "Kan Cartist mijn bandenwissel uitvoeren?",
    antwoord: [
      { type: "p", tekst: "Zeker weten. Bij ons verloopt jouw bandenwissel snel, professioneel én zonder gedoe." },
      { type: "kop", tekst: "Wat mag je verwachten?" },
      {
        type: "lijst",
        punten: [
          "Jouw zomer- of winterbanden liggen al klaar op het afgesproken moment",
          "Wij wisselen je banden meteen, ondertussen geniet jij van een korte pitstop, babbel en koffie.",
          "Geen gesleur of gestapel thuis, wij bieden ook stockageruimte aan.",
        ],
      },
      { type: "p", tekst: "Alles in één afspraak. Jij rijdt buiten met zekerheid en grip, klaar voor elk seizoen." },
    ],
  },
  {
    vraag: "Wanneer moet ik mijn auto laten uitbalanceren?",
    antwoord: [
      {
        type: "p",
        tekst:
          "Je auto laten balanceren doe je best wanneer je stuur of een ander onderdeel van je interieur trilt bij snelheden tussen de 100 en 140 km/uur.",
      },
      { type: "kop", tekst: "Waarom uitbalanceren belangrijk is:" },
      {
        type: "lijst",
        punten: [
          "Voorkomt schuine of overmatige slijtage aan je banden.",
          "Verbetert de grip op de weg en vergroot het wegcontact - minder kans op bijvoorbeeld aquaplaning (*)!",
          "Meer rijcomfort en veiligheid op de weg.",
        ],
      },
      {
        type: "noot",
        tekst:
          "(*) Aquaplaning is het fenomeen waarbij een laag water tussen de banden van een voertuig en het wegdek ontstaat, waardoor de banden tijdelijk de grip verliezen en het voertuig onbestuurbaar wordt.",
      },
      { type: "p", tekst: "Bij Cartist balanceren we je wagen nauwkeurig en snel." },
    ],
  },
  {
    vraag: "Gebruiken jullie originele stukken voor onderhoud en herstellingen?",
    antwoord: [
      {
        type: "p",
        tekst:
          "Wij gebruiken uitsluitend originele onderdelen bij elke herstelling of elk onderhoud. Geen brol of “komt wel goed”-oplossingen.",
      },
      {
        type: "p",
        tekst:
          "Zo ben je altijd zeker van de duurzaamheid van je wagen, behoud je je garantie en rijd je zelfverzekerd verder.",
      },
      { type: "p", tekst: "Kortom: Zoals het hoort." },
    ],
  },
];
