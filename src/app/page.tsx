import { homeFaq, homeFormulier, homeHero, homeOplossing, homePijnpunt, homeUsps } from "@/content/home";
import { beschikbareWagens, verkochteWagens } from "@/data/wagens";
import { Container } from "@/components/ui/basis";
import { Pijnpunt } from "@/components/sections/Pijnpunt";
import { OplossingScroll } from "@/components/sections/OplossingScroll";
import { ReviewSpotlight } from "@/components/sections/ReviewSpotlight";
import { UspBanner } from "@/components/sections/UspBanner";
import { Samenvatting } from "@/components/sections/Samenvatting";
import { reviews } from "@/data/reviews";
import { Slider } from "@/components/sections/Slider";
import { FaqSectie } from "@/components/sections/FaqSectie";
import { HomeHero } from "@/components/sections/HomeHero";
import { AanbodCarrousel } from "@/components/sections/AanbodCarrousel";
import { ContactSectie } from "@/components/sections/ContactSectie";
import { VerkochtKaart } from "@/components/wagens/WagenKaart";

export default function HomePagina() {
  const verkocht = verkochteWagens();

  return (
    <>
      {/* ——— 1. Hero: tekst links, fotokaart rechts met optellende cijfers en reviews op de foto ——— */}
      <HomeHero />

      {/* ——— 1b. Ons aanbod: carrousel met de wagens als 3D-draairender ——— */}
      <AanbodCarrousel wagens={beschikbareWagens().filter((w) => w.draairender)} />

      {/* ——— 2. Bewijs: verkochte wagens (zodra er echte verkochte wagens zijn) ——— */}
      {verkocht.length > 0 && (
        <section aria-label="Verkochte wagens" className="border-b border-lijn bg-papier py-10 sm:py-12">
          <Container>
            <Slider label="Verkochte wagens" itemKlasse="w-[78%] sm:w-[45%] lg:w-[24%]">
              {verkocht.map((w) => (
                <VerkochtKaart key={w.slug} wagen={w} />
              ))}
            </Slider>
          </Container>
        </section>
      )}

      {/* ——— 3. Herkenning ——— */}
      <Pijnpunt
        titel={homePijnpunt.titel}
        intro={<p>{homePijnpunt.intro}</p>}
        punten={homePijnpunt.punten}
        amplificatie={homePijnpunt.amplificatie}
        variant="centraal"
      />

      {/* ——— 4. Oplossing: foto die bij het scrollen de hele sectie vult, tekst schuift weg ——— */}
      <OplossingScroll titel={homeOplossing.titel} tekst={homeOplossing.tekst} overgang={homeOplossing.overgang} />

      {/* ——— 4b. Reviews: premium, donkerblauw, Google of AutoScout24, rouleert als een Rubik's cube ——— */}
      {reviews.length > 0 && <ReviewSpotlight reviews={reviews} />}

      {/* ——— 4c. USP-banner: loopband met de USP's en het draaiende beeldmerk ——— */}
      <UspBanner />

      {/* ——— 5. Om Cartist samen te vatten: de wagen rijdt de USP's tevoorschijn, daarna "Kortom" in het groot ——— */}
      <Samenvatting
        titel={homeUsps.titel}
        intro={homeUsps.intro}
        punten={homeUsps.punten}
        kortom={homeUsps.kortom}
        knoppen={homeHero.knoppen}
      />

      {/* ——— 6. Aanvraag: contactformulier (direct na "Kortom") ——— */}
      <ContactSectie
        titel={homeFormulier.titel}
        tekst={homeFormulier.tekst}
        onderwerp="Contactformulier homepagina"
      />
      {/* ——— 7. Veelgestelde vragen: accordeon in premium kaarten (één antwoord tegelijk open) ——— */}
      <FaqSectie items={homeFaq} />

    </>
  );
}
