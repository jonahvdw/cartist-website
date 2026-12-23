import type { Metadata } from "next";
import { paginaMeta } from "@/lib/seo";
import { contactHero } from "@/content/contact";
import { homeFaq, homeFormulier } from "@/content/home";
import { ContactSectie } from "@/components/sections/ContactSectie";
import { FaqSectie } from "@/components/sections/FaqSectie";

export const metadata: Metadata = paginaMeta({
  titel: "Contact en afspraak in Oostnieuwkerke",
  beschrijving:
    "Plan een afspraak of testrit bij Cartist, Roeselarestraat 75, 8840 Oostnieuwkerke. Bel 051 24 24 17 of stuur ons een bericht via het formulier.",
  pad: "/contact/",
});

/** Contact: de donkerblauwe contactsectie van de homepagina als pagina (titel = h1), daarna de veelgestelde vragen. */
export default function ContactPagina() {
  return (
    <>
      <ContactSectie
        niveau="h1"
        label="Neem contact met ons op"
        titel={contactHero.titel}
        tekst={`${homeFormulier.titel} ${homeFormulier.tekst}`}
        onderwerp="Contactpagina"
        className="pt-32 sm:pt-36 lg:pt-40"
      />
      <FaqSectie items={homeFaq} />
    </>
  );
}
