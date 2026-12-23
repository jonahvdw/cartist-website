import type { Metadata } from "next";
import { aanbodDroomwagen, aanbodHero, aanbodNietGevonden, aanbodVerkocht } from "@/content/aanbod";
import { beschikbareWagens } from "@/data/wagens";
import { Container } from "@/components/ui/basis";
import { AanbodHero } from "@/components/sections/AanbodHero";
import { AanbodLijst } from "@/components/wagens/AanbodLijst";
import { ContactSectie } from "@/components/sections/ContactSectie";
import { VerkochtBand } from "@/components/wagens/VerkochtBand";
import { DroomwagenSectie } from "@/components/wagens/DroomwagenSectie";

export const metadata: Metadata = {
  title: "Aanbod tweedehands auto’s",
  description: "Ontdek hier ons aanbod van tweedehands auto’s. Elke wagen bij Cartist wordt met zorg geselecteerd en voorbereid.",
};

export default function AanbodPagina() {
  return (
    <>
      {/* ——— Hero: drie wagens in de spotlight, zoom bij het scrollen, daarna het statement met de USP-kaarten ——— */}
      <AanbodHero
        titel={aanbodHero.titel}
        intro={aanbodHero.intro}
        usps={aanbodHero.kwaliteitslabel}
        statement={aanbodHero.statement}
      />

      {/* ——— Wagens + filters: glazen blauwe kaarten op donkerblauw (loopt over uit het zwart van de hero) ——— */}
      <section aria-label="Beschikbare wagens" className="aanbod-lijst relative isolate overflow-hidden py-16 text-white sm:py-20 lg:py-24">
        <Container>
          <AanbodLijst wagens={beschikbareWagens()} />
        </Container>
      </section>

      {/* ——— Niet gevonden wat je zocht? Knop scrolt naar het formulier en kiest "Mijn droomwagen vinden" ——— */}
      <DroomwagenSectie {...aanbodDroomwagen} />

      {/* ——— Verkochte wagens: band met foto's en een rode "Verkocht"-banner ——— */}
      <VerkochtBand titel={aanbodVerkocht.titel} tekst={aanbodVerkocht.tekst} />

      {/* ——— Niet gevonden? (uit de notities): contact via het klembord-formulier ——— */}
      <ContactSectie
        titel={aanbodNietGevonden.titel}
        tekst={aanbodNietGevonden.tekst}
        onderwerp="Aanbod"
      />
    </>
  );
}
