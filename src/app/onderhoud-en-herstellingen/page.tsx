import type { Metadata } from "next";
import { paginaMeta } from "@/lib/seo";
import {
  onderhoudDiensten,
  onderhoudFaq,
  onderhoudHero,
  onderhoudOplossing,
} from "@/content/onderhoud";
import { AlpinaHero } from "@/components/sections/AlpinaHero";
import { FaqSectie } from "@/components/sections/FaqSectie";
import { ContactSectie } from "@/components/sections/ContactSectie";
import { GarageReviews } from "@/components/sections/GarageReviews";
import { DienstenSlider } from "@/components/sections/DienstenSlider";
import { Samenvatting } from "@/components/sections/Samenvatting";
import { UspBanner } from "@/components/sections/UspBanner";

export const metadata: Metadata = paginaMeta({
  titel: "Onderhoud en herstellingen BMW & Mini",
  beschrijving:
    "Onderhoud, herstellingen, banden, H₂-motorreiniging en automaat flushen voor je BMW of Mini in Oostnieuwkerke. Op maat, met behoud van garantie.",
  pad: "/onderhoud-en-herstellingen/",
});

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

      {/* ——— Diensten: slider over de volle breedte (foto als achtergrond, kaartjes met de volgende diensten) ——— */}
      <DienstenSlider diensten={onderhoudDiensten} onderwerp="Onderhoud en herstellingen" />

      {/* ——— USP-banner (zoals op de homepagina boven "Om Cartist samen te vatten") ——— */}
      <UspBanner zonderLijn />

      {/* ——— Oplossing: zelfde sectie als "Om Cartist samen te vatten" op de homepagina, met de copy van deze pagina ——— */}
      <Samenvatting
        eyebrow={onderhoudOplossing.eyebrow}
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
