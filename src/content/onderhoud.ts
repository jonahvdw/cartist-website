/**
 * ONDERHOUD EN HERSTELLINGEN — teksten letterlijk uit "Positionering_ Website copy.docx".
 */
import type { FaqItem } from "./types";

export const onderhoudHero = {
  titel: "Onderhoud en herstellingen: Jouw persoonlijke pitstop voor je BMW.",
  ondertitel: "Rijd binnen met twijfel, vertrek vol zekerheid.",
  tekst: ["Geen overbodige werken.", "Wél op maat, met de techniek van vandaag en de service van vroeger."],
  knop: { label: "Maak een afspraak", href: "/contact/#formulier" },
};

export const onderhoudPijnpunt = {
  titel: "Te vaak zien we nog Dimitri De Tremmerie…",
  intro: "Niet alleen op TV bij FC De Kampioenen, maar ook in het wild bij garages:",
  punten: [
    "Onnodige herstellingen. Vage uitleg. Te hoge facturen.",
    "Foute analyses. Problemen blijven. Jij moet iedere keer terugkomen.",
    "Half werk. Je geraakt niet door de keuring. Te veel tijd verloren.",
  ],
  amplificatie: [
    "Niets is vervelender dan een onbetrouwbare garagist.",
    "Jij staat (letterlijk) stil.",
    "Maar die garagist? Die wrijft in zijn handen…",
    "En jij draagt de last op je schouders en de oplopende factuur in je hand.",
  ],
};

export const onderhoudOplossing = {
  titel: "Cartist bewijst dat het anders kan.",
  tekst: [
    "We kunnen het niet beter uitleggen dan onze dierbare klanten hierboven…",
    "En dat willen we ook niet.",
    "Maar toch… Om ons even samen te vatten:",
  ],
  punten: [
    "Radicale transparantie. Doen wat we zeggen - zeggen wat we doen.",
    "Persoonlijk contact. We ontvangen je zoals familie.",
    "(Aan-)gedreven door passie. Efficiënt, eerlijk en zonder gezever.",
    "Met een technisch hart, olie als bloed en maatwerk afgestemd op je wagen.",
    "Diagnose met professionele uitleesapparatuur. Herstelling met originele onderdelen.",
  ],
  kortom: [
    "Kortom: Maatwerk, vakwerk en handwerk - Bóven papierwerk.",
    "We lossen het niet enkel op. We voorkomen dat het opnieuw gebeurt.",
  ],
};

export const onderhoudDiensten = [
  {
    titel: "Onderhoud",
    vraag: "Motor flushen? Oliefilter vervangen? Controle van vitale functies?",
    tekst: [
      "Wij onderhouden je wagen van klein tot groot - op maat, efficiënt en mét behoud van garantie.",
      "Zo ben je zeker van de duurzaamheid van je wagen, optimaliseer je het verbruik en rijd je altijd veilig.",
    ],
    knop: { label: "Plan een afspraak in", href: "/contact/#formulier" },
  },
  {
    titel: "Herstellingen",
    vraag: "Banden? Elektrische storing? Airco?",
    tekst: [
      "Wij herstellen jouw wagen van bout tot carrosserie - gedetailleerd, snel en mét behoud van garantie.",
      "Zo ga jij weer vol vertrouwen, comfort en veiligheid de baan op.",
    ],
    knop: { label: "Plan een afspraak in", href: "/contact/#formulier" },
  },
];

export const onderhoudExtra = {
  label: "Extra:",
  tekst: [
    "We zorgen voor de juiste banden in elk seizoen, zodat je altijd maximale grip hebt.",
    "En vaste klanten? Die kunnen beroep doen op onze depannagedienst!",
  ],
};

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
