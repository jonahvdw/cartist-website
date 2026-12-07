import type { Metadata } from "next";
import {
  onderhoudDiensten,
  onderhoudFaq,
  onderhoudHero,
  onderhoudOplossing,
  onderhoudPijnpunt,
} from "@/content/onderhoud";
import { AlpinaHero } from "@/components/sections/AlpinaHero";
import { FaqSectie } from "@/components/sections/FaqSectie";
import { ContactSectie } from "@/components/sections/ContactSectie";
import { Pijnpunt } from "@/components/sections/Pijnpunt";
import { GarageReviews } from "@/components/sections/GarageReviews";
import { DienstenAccordeon } from "@/components/sections/DienstenAccordeon";
import { Samenvatting } from "@/components/sections/Samenvatting";
import { UspBanner } from "@/components/sections/UspBanner";

export const metadata: Metadata = {
  title: "Onderhoud en herstellingen",
  description:
    "Jouw persoonlijke pitstop voor je BMW. Geen overbodige werken. Wél op maat, met de techniek van vandaag en de service van vroeger.",
};

export default function OnderhoudPagina() {
  return (
    <>
      {/* ——— Hero: draaiende Alpina met lopende titel en glazen kaart ——— */}
      <AlpinaHero
        eyebrow={onderhoudHero.eyebrow}
        titel={onderhoudHero.titel}
        label="Onderhoud & herstellingen"
        ondertitel={onderhoudHero.ondertitel}
        tekst={onderhoudHero.tekst}
        knop={onderhoudHero.knop}
      />

      {/* ——— Reviews: enkel Google-reviews over de garage, als automatische banner in blauw glas ——— */}
      <GarageReviews />

      {/* ——— Diensten: accordeon op het donkerblauw van de reviews (loopt naadloos over in de DDT-sectie) ——— */}
      <DienstenAccordeon diensten={onderhoudDiensten} onderwerp="Onderhoud en herstellingen" />

      {/* ——— Pijnpunt ——— */}
      <Pijnpunt
        titel={onderhoudPijnpunt.titel}
        intro={<p>{onderhoudPijnpunt.intro}</p>}
        punten={onderhoudPijnpunt.punten}
        amplificatie={onderhoudPijnpunt.amplificatie}
        variant="centraal"
        className="ddt-overgang"
        afbeelding={onderhoudPijnpunt.afbeelding}
        slotTekst={onderhoudPijnpunt.amplificatie}
      />

      {/* ——— USP-banner (zoals op de homepagina boven "Om Cartist samen te vatten") ——— */}
      <UspBanner />

      {/* ——— Oplossing: zelfde sectie als "Om Cartist samen te vatten" op de homepagina, met de copy van deze pagina ——— */}
      <Samenvatting
        titel={onderhoudOplossing.titel}
        intro={onderhoudOplossing.tekst}
        punten={onderhoudOplossing.punten}
        iconen={["diagnose", "oog", "mensen", "hart", "druppel"]}
        kortom={onderhoudOplossing.kortom[0]}
        kortomOnder={onderhoudOplossing.kortom[1]}
        knoppen={[{ label: "Neem contact met ons op", href: "#formulier" }]}
      />

      {/* ——— Contact: klembord-formulier ——— */}
      <ContactSectie
        titel="Heb je nog vragen of wens je een afspraak in te plannen?"
        tekst="Laat het ons weten via het formulier of bel ons gerust. Wij antwoorden binnen de 48 uur."
        onderwerp="Onderhoud en herstellingen"
      />

      {/* ——— Veelgestelde vragen: altijd na het formulier, vlak voor de footer (zoals op elke pagina) ——— */}
      <FaqSectie items={onderhoudFaq} />
    </>
  );
}
