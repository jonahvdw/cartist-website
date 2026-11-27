import Image from "next/image";
import Link from "next/link";
import {
  homeFaq,
  homeFormulier,
  homeHero,
  homeOplossing,
  homePijnpunt,
  homeSpotlight,
  homeUsps,
} from "@/content/home";
import { beschikbareWagens, verkochteWagens } from "@/data/wagens";
import { asset } from "@/lib/utils";
import { Bovenlabel, Container, Knop, Sectie, Strepen } from "@/components/ui/basis";
import { IconPijl } from "@/components/ui/Icons";
import { Pijnpunt } from "@/components/sections/Pijnpunt";
import { GoogleScore, ReviewSlider } from "@/components/sections/Reviews";
import { Slider } from "@/components/sections/Slider";
import { Faq } from "@/components/sections/Faq";
import { Afsluiter, FotoHero, TitelOrnament, VinkLijst } from "@/components/sections/Gedeeld";
import { ContactFormulier } from "@/components/forms/ContactFormulier";
import { contactVelden } from "@/components/forms/velden";
import { VerkochtKaart, WagenKaart } from "@/components/wagens/WagenKaart";

export default function HomePagina() {
  const spotlight = beschikbareWagens().slice(0, 3);
  const verkocht = verkochteWagens();
  const [knopAanbod, knopOnderhoud] = homeHero.knoppen;

  return (
    <>
      {/* ——— Hero ——— */}
      <FotoHero beeld="/images/showroom-avond.jpg" beeldPositie="65% 60%" hoog>
        <div className="max-w-3xl">
          <Bovenlabel>{homeHero.label}</Bovenlabel>
          <h1 className="t-display">{homeHero.titel}</h1>
          <div className="t-intro mt-6 max-w-xl text-tekst-2-donker">
            {homeHero.intro.map((zin) => (
              <p key={zin}>{zin}</p>
            ))}
          </div>
          <p className="t-h3 mt-6">{homeHero.slogan}</p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
            <Knop href={knopAanbod.href} op="zwart">
              {knopAanbod.label}
            </Knop>
            <Knop href={knopOnderhoud.href} op="zwart">
              {knopOnderhoud.label}
            </Knop>
          </div>
        </div>
      </FotoHero>

      {/* ——— Slider: verkochte wagens ——— */}
      <section aria-label="Verkochte wagens" className="border-b border-lijn bg-papier py-10 sm:py-12">
        <Container>
          <Slider label="Verkochte wagens" itemKlasse="w-[78%] sm:w-[45%] lg:w-[24%]">
            {verkocht.map((w) => (
              <VerkochtKaart key={w.slug} wagen={w} />
            ))}
          </Slider>
        </Container>
      </section>

      {/* ——— Pijnpunt + amplificatie ——— */}
      <Pijnpunt
        titel={homePijnpunt.titel}
        intro={<p>{homePijnpunt.intro}</p>}
        punten={homePijnpunt.punten}
        amplificatie={
          <>
            <p className="font-[650]">{homePijnpunt.amplificatie[0]}</p>
            <p>{homePijnpunt.amplificatie[1]}</p>
            <p className="mt-2 text-tekst-2-donker">{homePijnpunt.amplificatie[2]}</p>
          </>
        }
      />

      {/* ——— Oplossing + reviews ——— */}
      <Sectie>
        <Container>
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <TitelOrnament />
              <h2 className="t-h2">{homeOplossing.titel}</h2>
              <p className="t-intro mt-5 max-w-2xl text-tekst-2">{homeOplossing.tekst}</p>
            </div>
            <div className="lg:col-span-4 lg:flex lg:justify-end">
              <GoogleScore />
            </div>
          </div>
          <p className="t-h3 mt-12 mb-6">{homeOplossing.overgang}</p>
          <ReviewSlider />
        </Container>
      </Sectie>

      {/* ——— Onze diensten: 2 grote knoppen (uit de notities; geen extra tekst in de copy) ——— */}
      <Sectie label="Onze diensten" className="bg-papier">
        <Container className="grid gap-6 md:grid-cols-2">
          {[
            { ...knopOnderhoud, beeld: "/images/werkplaats-motor.jpg", kleur: "bg-vermiljoen" },
            { ...knopAanbod, beeld: "/images/wagens-buiten.jpg", kleur: "bg-kobalt" },
          ].map((dienst) => (
            <Link key={dienst.href} href={dienst.href} className="group flex flex-col border border-lijn bg-white hover:border-black">
              <div className="relative aspect-[16/9] overflow-hidden">
                <Image
                  src={asset(dienst.beeld)}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <span aria-hidden="true" className={`absolute inset-x-0 bottom-0 h-1 ${dienst.kleur}`} />
              </div>
              <div className="flex flex-1 items-center justify-between gap-6 p-5 sm:p-6">
                <p className="t-h2 group-hover:underline group-hover:underline-offset-[6px]">{dienst.label}</p>
                <span className="inline-flex h-12 shrink-0 items-stretch" aria-hidden="true">
                  <Strepen metVlak className="-mr-px h-12 w-[61px] text-black" />
                  <span className="flex w-12 items-center justify-center bg-black text-white">
                    <IconPijl className="size-5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </Container>
      </Sectie>

      {/* ——— USP's ——— */}
      <Sectie>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="relative min-h-96 overflow-hidden lg:col-span-5">
            <Image
              src={asset("/images/werkplaats-oliefilter.jpg")}
              alt="Onderhoud in de werkplaats van Cartist"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="lg:col-span-7">
            <TitelOrnament />
            <h2 className="t-h2">{homeUsps.titel}</h2>
            <p className="t-intro mt-5 text-tekst-2">{homeUsps.intro}</p>
            <div className="mt-8">
              <VinkLijst punten={homeUsps.punten} />
            </div>
            <p className="t-h3 mt-8">{homeUsps.kortom}</p>
            <div className="mt-8">
              <Knop href={homeUsps.knop.href}>{homeUsps.knop.label}</Knop>
            </div>
          </div>
        </Container>
      </Sectie>

      {/* ——— Tweedehands auto's in de spotlight ——— */}
      <Sectie className="bg-papier">
        <Container>
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <TitelOrnament />
              <h2 className="t-h2">{homeSpotlight.titel}</h2>
              <div className="t-intro mt-5 text-tekst-2">
                {homeSpotlight.tekst.map((zin) => (
                  <p key={zin}>{zin}</p>
                ))}
              </div>
            </div>
            <Knop href={knopAanbod.href} className="shrink-0">
              {knopAanbod.label}
            </Knop>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {spotlight.map((w) => (
              <WagenKaart key={w.slug} wagen={w} />
            ))}
          </div>
        </Container>
      </Sectie>

      {/* ——— Formulier ——— */}
      <Sectie id="formulier" className="vlak-donker scroll-mt-20">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <TitelOrnament />
            <h2 className="t-h2">{homeFormulier.titel}</h2>
            <p className="t-intro mt-6 text-tekst-2-donker">{homeFormulier.tekst}</p>
          </div>
          <div className="lg:col-span-7">
            <ContactFormulier donker onderwerp="Contactformulier homepagina" velden={contactVelden} knopTekst="Verstuur je bericht" />
          </div>
        </Container>
      </Sectie>

      {/* ——— Veelgestelde vragen ——— */}
      <Sectie>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <TitelOrnament />
            <h2 className="t-h2">Veelgestelde vragen</h2>
          </div>
          <div className="lg:col-span-8">
            <Faq items={homeFaq} />
            <Afsluiter />
          </div>
        </Container>
      </Sectie>
    </>
  );
}
