/**
 * CONTACT — er was geen copy voor deze pagina. Deze tekst is opgesteld op basis van de notities
 * en "Aanzetten tot actie", en goedgekeurd als algemene contacttekst.
 */
import type { FaqItem } from "./types";

export const contactHero = {
  titel: "Contact",
  ondertitel: "Een vraag? Bel, kom binnen of stuur een bericht.",
  tekst: "Geen ticketnummer, geen keuzemenu. Gewoon Steven of Isolde aan de andere kant.",
};

export const contactBelofte = {
  titel: "Wij contacteren je binnen de 24 uur.",
  verhaal: [
    "Toen Steven zijn eerste BMW kocht, reed die na zes maanden al niet meer. De verkoper? Die nam niet meer op.",
    "Sindsdien zweert Steven: wie bij Cartist aanklopt, krijgt altijd antwoord.",
  ],
};

export const contactFaq: FaqItem[] = [
  {
    vraag: "Werken jullie ook aan wagens die niet bij Cartist gekocht zijn?",
    antwoord: [
      {
        type: "p",
        tekst:
          "Zeker. Of je je wagen nu bij ons kocht of ergens anders: wij maken geen onderscheid. Jouw wagen krijgt dezelfde zorg.",
      },
    ],
  },
  {
    vraag: "Krijg ik een vervangwagen tijdens onderhoud of herstelling?",
    antwoord: [
      {
        type: "p",
        tekst:
          "Ja. Mobiliteit is heilig. Vraag ernaar bij het maken van je afspraak, dan staat er een vervangwagen voor je klaar.",
      },
    ],
  },
  {
    vraag: "Kan ik een wagen komen bekijken zonder meteen te kopen?",
    antwoord: [
      {
        type: "p",
        tekst: "Natuurlijk. Plan vrijblijvend een testrit. Je beslist wanneer jij er klaar voor bent. Wij wachten, niet pushen.",
      },
    ],
  },
];
