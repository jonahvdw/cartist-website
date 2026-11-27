import type { Metadata } from "next";
import { aanbodHero, aanbodNietGevonden, aanbodVerkocht } from "@/content/aanbod";
import { beschikbareWagens, verkochteWagens } from "@/data/wagens";
import { Container, Knop, Sectie } from "@/components/ui/basis";
import { IconVinkje } from "@/components/ui/Icons";
import { FotoHero, TitelOrnament } from "@/components/sections/Gedeeld";
import { Slider } from "@/components/sections/Slider";
import { AanbodLijst } from "@/components/wagens/AanbodLijst";
import { VerkochtKaart } from "@/components/wagens/WagenKaart";

export const metadata: Metadata = {
  title: "Aanbod tweedehands BMW’s",
  description: "Ontdek hier ons aanbod van tweedehands auto’s. Elke wagen bij Cartist wordt met zorg geselecteerd en voorbereid.",
};

export default function AanbodPagina() {
  return (
    <>
      {/* ——— Hero met kwaliteitslabel ——— */}
      <FotoHero beeld="/images/showroom-wagens.jpg" beeldPositie="50% 60%" dienstkleur="kobalt">
        <div className="max-w-3xl">
          <h1 className="t-h1">{aanbodHero.titel}</h1>
          <div className="t-intro mt-6 text-tekst-2-donker">
            {aanbodHero.intro.map((zin) => (
              <p key={zin}>{zin}</p>
            ))}
          </div>
        </div>
        {/* Kwaliteitslabel: kort en visueel */}
        <ul className="mt-10 grid gap-px border border-lijn-donker bg-lijn-donker sm:grid-cols-2 lg:grid-cols-5">
          {aanbodHero.kwaliteitslabel.map((punt) => (
            <li key={punt} className="t-klein flex items-center gap-3 bg-black/85 p-4 font-[650] text-white">
              <span className="inline-flex size-6 shrink-0 items-center justify-center bg-white text-black">
                <IconVinkje className="size-3.5" />
              </span>
              {punt}
            </li>
          ))}
        </ul>
      </FotoHero>

      {/* ——— Wagens + filters ——— */}
      <Sectie className="bg-papier" label="Beschikbare wagens">
        <Container>
          <AanbodLijst wagens={beschikbareWagens()} />

          {/* Niet gevonden? (uit de notities) */}
          <div className="mt-12 flex flex-col items-start gap-6 border border-lijn bg-white p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="t-h3">{aanbodNietGevonden.titel}</p>
              <p className="mt-2 max-w-2xl text-tekst-2">{aanbodNietGevonden.tekst}</p>
            </div>
            <Knop href={aanbodNietGevonden.knop.href} className="shrink-0">
              {aanbodNietGevonden.knop.label}
            </Knop>
          </div>
        </Container>
      </Sectie>

      {/* ——— Verkochte wagens ——— */}
      <Sectie>
        <Container>
          <div className="max-w-3xl">
            <TitelOrnament />
            <h2 className="t-h2">{aanbodVerkocht.titel}</h2>
            <div className="t-intro mt-5 text-tekst-2">
              {aanbodVerkocht.tekst.map((zin) => (
                <p key={zin}>{zin}</p>
              ))}
            </div>
          </div>
          <div className="mt-10">
            <Slider label="Verkochte wagens" itemKlasse="w-[78%] sm:w-[45%] lg:w-[24%]">
              {verkochteWagens().map((w) => (
                <VerkochtKaart key={w.slug} wagen={w} />
              ))}
            </Slider>
          </div>
        </Container>
      </Sectie>
    </>
  );
}
