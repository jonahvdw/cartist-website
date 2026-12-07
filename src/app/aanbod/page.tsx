import type { Metadata } from "next";
import { aanbodHero, aanbodNietGevonden, aanbodVerkocht } from "@/content/aanbod";
import { beschikbareWagens, verkochteWagens } from "@/data/wagens";
import { Container, Sectie } from "@/components/ui/basis";
import { SectieKop } from "@/components/sections/Gedeeld";
import { AanbodHero } from "@/components/sections/AanbodHero";
import { Slider } from "@/components/sections/Slider";
import { AanbodLijst } from "@/components/wagens/AanbodLijst";
import { ContactSectie } from "@/components/sections/ContactSectie";
import { VerkochtKaart } from "@/components/wagens/WagenKaart";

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

      {/* ——— Verkochte wagens (zodra er echte verkochte wagens zijn) ——— */}
      {verkochteWagens().length > 0 && (
      <Sectie>
        <Container>
          <SectieKop
            label="Verkocht"
            titel={aanbodVerkocht.titel}
            intro={aanbodVerkocht.tekst.map((zin) => (
              <p key={zin}>{zin}</p>
            ))}
          />
          <div data-reveal="" className="mt-10">
            <Slider label="Verkochte wagens" itemKlasse="w-[78%] sm:w-[45%] lg:w-[24%]">
              {verkochteWagens().map((w) => (
                <VerkochtKaart key={w.slug} wagen={w} />
              ))}
            </Slider>
          </div>
        </Container>
      </Sectie>
      )}

      {/* ——— Niet gevonden? (uit de notities): contact via het klembord-formulier ——— */}
      <ContactSectie
        titel={aanbodNietGevonden.titel}
        tekst={aanbodNietGevonden.tekst}
        onderwerp="Aanbod"
      />
    </>
  );
}
