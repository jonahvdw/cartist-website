import type { Metadata } from "next";
import Image from "next/image";
import {
  onderhoudDiensten,
  onderhoudExtra,
  onderhoudFaq,
  onderhoudHero,
  onderhoudOplossing,
  onderhoudPijnpunt,
} from "@/content/onderhoud";
import { asset } from "@/lib/utils";
import { Container, Knop, Sectie } from "@/components/ui/basis";
import { Afsluiter, FotoHero, TitelOrnament, VinkLijst } from "@/components/sections/Gedeeld";
import { Faq } from "@/components/sections/Faq";
import { Pijnpunt } from "@/components/sections/Pijnpunt";
import { GoogleScore, ReviewSlider } from "@/components/sections/Reviews";

export const metadata: Metadata = {
  title: "Onderhoud en herstellingen voor je BMW",
  description:
    "Jouw persoonlijke pitstop voor je BMW. Geen overbodige werken. Wél op maat, met de techniek van vandaag en de service van vroeger.",
};

const dienstBeelden = ["/images/werkplaats-oliefilter.jpg", "/images/werkplaats-remmen.jpg"];

export default function OnderhoudPagina() {
  return (
    <>
      {/* ——— Hero ——— */}
      <FotoHero beeld="/images/werkplaats-motor.jpg" beeldPositie="70% 40%" dienstkleur="vermiljoen">
        <div className="max-w-3xl">
          <h1 className="t-h1">{onderhoudHero.titel}</h1>
          <p className="t-h3 mt-6">{onderhoudHero.ondertitel}</p>
          <div className="t-intro mt-6 text-tekst-2-donker">
            {onderhoudHero.tekst.map((zin) => (
              <p key={zin}>{zin}</p>
            ))}
          </div>
          <div className="mt-10">
            <Knop href={onderhoudHero.knop.href} op="zwart">
              {onderhoudHero.knop.label}
            </Knop>
          </div>
        </div>
      </FotoHero>

      {/* ——— Slider reviews ——— */}
      <Sectie className="bg-papier" label="Reviews">
        <Container>
          <GoogleScore className="mb-8" />
          <ReviewSlider filter="onderhoud" />
        </Container>
      </Sectie>

      {/* ——— Pijnpunt ——— */}
      <Pijnpunt
        titel={onderhoudPijnpunt.titel}
        intro={<p>{onderhoudPijnpunt.intro}</p>}
        punten={onderhoudPijnpunt.punten}
        amplificatie={
          <>
            <p className="font-[650]">{onderhoudPijnpunt.amplificatie[0]}</p>
            <p>{onderhoudPijnpunt.amplificatie[1]}</p>
            <p>{onderhoudPijnpunt.amplificatie[2]}</p>
            <p className="mt-2 text-tekst-2-donker">{onderhoudPijnpunt.amplificatie[3]}</p>
          </>
        }
      />

      {/* ——— Oplossing ——— */}
      <Sectie>
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <TitelOrnament />
            <h2 className="t-h2">{onderhoudOplossing.titel}</h2>
            <div className="t-intro mt-5 text-tekst-2">
              {onderhoudOplossing.tekst.map((zin) => (
                <p key={zin}>{zin}</p>
              ))}
            </div>
          </div>
          <div className="lg:col-span-7">
            <VinkLijst punten={onderhoudOplossing.punten} />
            <p className="t-h3 mt-8">{onderhoudOplossing.kortom[0]}</p>
            <p className="t-intro mt-3 text-tekst-2">{onderhoudOplossing.kortom[1]}</p>
          </div>
        </Container>
      </Sectie>

      {/* ——— Diensten ——— */}
      <Sectie className="bg-papier" label="Diensten">
        <Container>
          <div className="grid gap-6 md:grid-cols-2">
            {onderhoudDiensten.map((dienst, i) => (
              <article key={dienst.titel} className="flex flex-col border border-lijn bg-white">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image src={asset(dienstBeelden[i])} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-vermiljoen" />
                </div>
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <h2 className="t-h2">{dienst.titel}</h2>
                  <p className="t-h3 mt-3 text-tekst-2">{dienst.vraag}</p>
                  <div className="t-body mt-4 space-y-3">
                    {dienst.tekst.map((zin) => (
                      <p key={zin}>{zin}</p>
                    ))}
                  </div>
                  <div className="mt-auto pt-6">
                    <Knop href={dienst.knop.href}>{dienst.knop.label}</Knop>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Extra */}
          <div className="mt-6 border border-lijn bg-infovlak p-5 sm:p-6">
            <p className="t-bovenlabel mb-3 text-kobalt">{onderhoudExtra.label}</p>
            <div className="t-intro space-y-1 text-grafiet">
              {onderhoudExtra.tekst.map((zin) => (
                <p key={zin}>{zin}</p>
              ))}
            </div>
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
            <Faq items={onderhoudFaq} />
            <Afsluiter />
          </div>
        </Container>
      </Sectie>
    </>
  );
}
