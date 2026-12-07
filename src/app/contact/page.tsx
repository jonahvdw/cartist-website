import type { Metadata } from "next";
import { contactHero } from "@/content/contact";
import { homeFaq, homeFormulier } from "@/content/home";
import { site } from "@/content/site";
import { ContactSectie } from "@/components/sections/ContactSectie";
import { FaqSectie } from "@/components/sections/FaqSectie";

export const metadata: Metadata = {
  title: "Contact",
  description: `${site.bedrijf}, ${site.adres.join(", ")}`,
};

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
