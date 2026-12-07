/**
 * OVER ONS — teksten letterlijk uit "Positionering_ Website copy.docx".
 */
import { TEKST_ONTBREEKT } from "@/lib/utils";

export const overOnsCijfers = [
  // "X +" staat zo in de copy: het aantal ontbreekt nog
  { getal: `${TEKST_ONTBREEKT} +`, label: "klanten veilig op weg geholpen" },
  { getal: `${TEKST_ONTBREEKT} +`, label: "wagens vonden een nieuwe trotse bestuurder" },
  { getal: "4.9/5", label: "145 Google Reviews - en 98% tevreden" },
];

export const overOnsVerhaal = {
  titel: "Met (aan-)gedreven passie: van kinds af aan, tot de dag van vandaag.",
  alineas: [
    "Steven Bol groeide op tussen de geur van olie en het gekletter van moersleutels.",
    "Met vuile handen, grote ogen en een glimlach leerde hij het vak van zijn vader, Hugo.",
    "Hij volgde zijn passie, haalde zijn graduaat automechanica en werkte jaren zij aan zij met zijn vader.",
    `In ${TEKST_ONTBREEKT} besloten Steven en zijn levenspartner Isolde om hun eigen garage en autohandel te starten…`,
  ],
  motto: { inleiding: "…Onder het motto:", tekst: "“Met de techniek van vandaag, de service van vroeger.”" },
};

export const overOnsOvergang = {
  titel: "Car + Artist…",
  alineas: [
    "Want auto’s zijn geen nummer - en onze klanten zeker niet.",
    "Zo zit er vakmanschap van in de kleinste bout tot in de grootste bumper.",
  ],
  personen: [
    {
      naam: "Steven",
      tekst:
        "Steven kreeg automechanica met de paplepel mee en heeft intussen meer dan 30 jaar ervaring onder de motorkap. Hoor je een vreemde tik, blijft er een lampje branden of wil je advies over je BMW of MINI? Hij legt je helder uit wat je nodig hebt en begeleidt je naar de beste oplossing.",
    },
    {
      naam: "Isolde",
      tekst:
        "Isolde, zijn levenspartner, staat aan het stuur: planning, administratie en begeleiding bij aankoop - op maat van jouw wensen, budget en rijgedrag. Van verzekering tot nummerplaat: ze regelt alles discreet en tot in de puntjes.",
    },
  ],
};

export const overOnsContact = {
  titel: "Bij ons stopt je twijfel. En start je rit.",
  tekst: [
    "Heb je een vraag? Heb je nood aan onderhoud of herstellingen?",
    "Of ben je geïnteresseerd in één van onze wagens?",
    "Wat het ook is: wij staan klaar voor je!",
  ],
  knop: { label: "Neem contact met ons op", href: "/contact/" },
};
