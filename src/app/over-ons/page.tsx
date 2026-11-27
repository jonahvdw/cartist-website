import type { Metadata } from "next";
import Image from "next/image";
import { overOnsCijfers, overOnsContact, overOnsOvergang, overOnsVerhaal } from "@/content/overons";
import { asset } from "@/lib/utils";
import { Container, Knop, Sectie, Strepen } from "@/components/ui/basis";
import { TitelOrnament } from "@/components/sections/Gedeeld";
import { ReviewSlider } from "@/components/sections/Reviews";

export const metadata: Metadata = {
  title: "Over ons: Steven en Isolde",
  description: "Met de techniek van vandaag, de service van vroeger. Leer Steven en Isolde van Cartist kennen.",
};

export default function OverOnsPagina() {
  return (
    <>
      {/* ——— Hero: cijfers ——— */}
      <section className="vlak-donker relative">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-cyaan" />
        <Container className="py-16 sm:py-20 lg:py-24">
          <h1 className="t-h1">Over ons</h1>
          <dl className="mt-12 grid gap-px border border-lijn-donker bg-lijn-donker md:grid-cols-3">
            {overOnsCijfers.map((c) => (
              <div key={c.label} className="flex flex-col-reverse gap-3 bg-black p-5 sm:p-6">
                <dt className="t-body text-tekst-2-donker">{c.label}</dt>
                <dd className="t-h2">{c.getal}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* ——— Verhaal Cartist ——— */}
      <Sectie>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <TitelOrnament />
            <h2 className="t-h2">{overOnsVerhaal.titel}</h2>
            <div className="t-intro mt-8 space-y-4 text-tekst-2">
              {overOnsVerhaal.alineas.map((a) => (
                <p key={a}>{a}</p>
              ))}
            </div>
            <p className="t-intro mt-8 text-tekst-2">{overOnsVerhaal.motto.inleiding}</p>
            <blockquote className="t-h2 mt-4 border-l-4 border-kobalt pl-6">{overOnsVerhaal.motto.tekst}</blockquote>
          </div>
          {/* Plaats voor een echte foto van Steven & Isolde */}
          <div className="lg:col-span-5">
            <div className="flex aspect-[4/5] flex-col items-center justify-center gap-4 border border-dashed border-veldrand bg-papier p-6 text-center">
              <Strepen className="h-8 w-10" />
              <p className="t-h3">Foto Steven & Isolde</p>
              <p className="t-klein text-tekst-2">Plaatshouder: hier komt een echte foto van Steven en Isolde.</p>
            </div>
          </div>
        </Container>
      </Sectie>

      {/* ——— Overgang: Car + Artist ——— */}
      <Sectie className="bg-papier">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="relative min-h-80 overflow-hidden lg:col-span-5">
            <Image
              src={asset("/images/werkplaats-remmen.jpg")}
              alt="Vakmanschap in de werkplaats"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="lg:col-span-7">
            <TitelOrnament />
            <h2 className="t-h1">{overOnsOvergang.titel}</h2>
            <div className="t-intro mt-6 space-y-1">
              {overOnsOvergang.alineas.map((a) => (
                <p key={a}>{a}</p>
              ))}
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {overOnsOvergang.personen.map((p) => (
                <div key={p.naam} className="border border-lijn bg-white p-5 sm:p-6">
                  <h3 className="t-h3">{p.naam}</h3>
                  <p className="t-body mt-3 text-tekst-2">{p.tekst}</p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </Sectie>

      {/* ——— Slider reviews ——— */}
      <Sectie label="Reviews">
        <Container>
          <ReviewSlider />
        </Container>
      </Sectie>

      {/* ——— Contact ——— */}
      <Sectie className="vlak-donker">
        <Container className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <TitelOrnament />
            <h2 className="t-h2">{overOnsContact.titel}</h2>
            <div className="t-intro mt-6 space-y-1 text-tekst-2-donker">
              {overOnsContact.tekst.map((zin) => (
                <p key={zin}>{zin}</p>
              ))}
            </div>
          </div>
          <Knop href={overOnsContact.knop.href} op="zwart" className="shrink-0">
            {overOnsContact.knop.label}
          </Knop>
        </Container>
      </Sectie>
    </>
  );
}
