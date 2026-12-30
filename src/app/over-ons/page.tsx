import type { Metadata } from "next";
import { paginaMeta } from "@/lib/seo";
import { Beeld } from "@/components/ui/Beeld";
import { overOnsContact, overOnsOvergang, overOnsVerhaal } from "@/content/overons";
import { asset } from "@/lib/utils";
import { Container, Sectie, Strepen } from "@/components/ui/basis";
import { IconKlok, IconSter, IconWeg } from "@/components/ui/Icons";
import { ArtistInKleur } from "@/components/ui/ArtistInKleur";
import { SectieKop } from "@/components/sections/Gedeeld";
import { OverOnsHero } from "@/components/sections/OverOnsHero";
import { stagger } from "@/lib/motion";
import { ReviewSpotlight } from "@/components/sections/ReviewSpotlight";
import { ContactSectie } from "@/components/sections/ContactSectie";
import { Initialen } from "@/components/sections/ReviewKaart";
import { reviews } from "@/data/reviews";

export const metadata: Metadata = paginaMeta({
  titel: "Over ons: BMW & Mini specialist sinds 2016",
  beschrijving:
    "Steven en Isolde startten Cartist in 2016: een familiale garage en autohandel in Oostnieuwkerke met 20+ jaar ervaring in BMW en Mini. Maak kennis.",
  pad: "/over-ons/",
});

/**
 * Cijfers in de hero (zoals op de homepagina, ze tellen op). De copy van Over ons had nog twee ontbrekende getallen
 * ("X +"); daarom staan hier de gekende cijfers van de homepagina.
 */
const cijfers = [
  { Icoon: IconKlok, tot: 20, decimalen: 0, achter: "+", label: "jaar ervaring" },
  { Icoon: IconWeg, tot: 5500, decimalen: 0, achter: "+", label: "klanten veilig op weg geholpen" },
  { Icoon: IconSter, tot: 4.9, decimalen: 1, achter: "/5", label: "145 Google Reviews - 98% tevreden" },
];

/** Schuine fotovakken in de hero (zonder titel of uitleg): Steven, de garage en het gezin */
const panelen = [
  {
    beeld: "/images/cartist/steven-werkplaats-1400.webp",
    positie: "62% 50%",
    alt: "Steven aan het werk aan een BMW-motor in de werkplaats van Cartist",
  },
  {
    beeld: "/images/cartist/garage-binnen-1080.webp",
    positie: "60% 55%",
    alt: "De werkplaats van Cartist in Oostnieuwkerke",
  },
  {
    beeld: "/images/cartist/steven-isolde-gezin-1100.webp",
    positie: "50% 30%",
    alt: "Steven en Isolde van Cartist met hun kinderen",
  },
];

export default function OverOnsPagina() {
  return (
    <>
      {/* ——— Hero: titel, drie fotopanelen, cijfers, motto en een BMW in zijaanzicht ——— */}
      <OverOnsHero
        titel="Over ons"
        intro="Garage en autohandel, gespecialiseerd in BMW & Mini."
        panelen={panelen}
        cijfers={cijfers}
      />

      {/* ——— Ons verhaal: label + titel, foto van Steven in de werkplaats, tekst ———
           Gsm: in die volgorde onder elkaar. Desktop: label, titel en tekst links (verticaal gecentreerd), foto rechts. */}
      <Sectie className="bg-white pt-4 pb-10 sm:pt-6 sm:pb-12 lg:pt-8 lg:pb-14">
        <Container className="grid gap-y-8 lg:grid-cols-12 lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-16 lg:gap-y-0">
          <SectieKop label="Ons verhaal" titel={overOnsVerhaal.titel} className="lg:col-span-7 lg:row-start-2" />
          <figure
            data-reveal=""
            className="relative aspect-[4/5] overflow-hidden rounded-3xl lg:col-span-5 lg:col-start-8 lg:row-span-4 lg:row-start-1"
          >
            <Beeld
              src={asset("/images/cartist/steven-werkplaats-1400.webp")}
              alt="Steven aan het werk aan een BMW-motor in de werkplaats van Cartist"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover object-[62%_50%]"
            />
          </figure>
          <div data-reveal="" className="t-intro max-w-3xl space-y-4 text-[var(--kleur-tekst-2)] lg:col-span-7 lg:row-start-3 lg:mt-8">
            {overOnsVerhaal.alineas.map((a) => (
              <p key={a}>{a}</p>
            ))}
          </div>
        </Container>
      </Sectie>

      {/* ——— Tussensectie: het motto, centraal, als quote in blauw glas (op wit) ——— */}
      <section aria-label="Ons motto" className="bg-white pb-6 sm:pb-8 lg:pb-10">
        <Container className="flex flex-col items-center text-center">
          <h2 data-reveal="" className="t-h2 text-balance">
            {overOnsVerhaal.motto.inleiding}
          </h2>
          <figure data-reveal="" className="glas-blauw motto-quote mt-8 w-full max-w-4xl">
            <span aria-hidden="true" className="motto-quote-teken">
              “
            </span>
            <blockquote className="t-h2 relative text-balance text-white">
              {overOnsVerhaal.motto.tekst.replace(/[“”]/g, "")}
            </blockquote>
            <figcaption className="t-bovenlabel relative mt-6 inline-flex items-center gap-3 text-white/75">
              <Strepen className="h-3.5 w-[17px] shrink-0" />
              Steven &amp; Isolde, Cartist
            </figcaption>
          </figure>
        </Container>
      </section>

      {/* ——— CARTIST (in kleur, zoals in de hero van de homepagina): Steven en Isolde ———
           Gsm: label + titel, foto, tekst en de kaarten van Steven en Isolde onder elkaar.
           Desktop: foto links, label, titel, tekst en kaarten rechts (verticaal gecentreerd). */}
      <Sectie className="bg-white pt-10 sm:pt-12 lg:pt-14">
        <Container className="grid gap-y-8 lg:grid-cols-12 lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-16 lg:gap-y-0">
          <SectieKop
            label="Wie zijn wij"
            titel={<ArtistInKleur woord={overOnsOvergang.titel} />}
            className="lg:col-span-7 lg:col-start-6 lg:row-start-2"
          />
          <figure
            data-reveal=""
            className="relative aspect-[4/5] overflow-hidden rounded-3xl lg:col-span-5 lg:col-start-1 lg:row-span-4 lg:row-start-1"
          >
            <Beeld
              src={asset("/images/cartist/steven-isolde-gezin-1100.webp")}
              alt="Steven en Isolde van Cartist met hun kinderen"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover object-[50%_35%]"
            />
          </figure>
          <div className="lg:col-span-7 lg:col-start-6 lg:row-start-3 lg:mt-5">
            <div data-reveal="" className="t-intro max-w-3xl space-y-1 text-[var(--kleur-tekst-2)]">
              {overOnsOvergang.alineas.map((a) => (
                <p key={a}>{a}</p>
              ))}
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {overOnsOvergang.personen.map((p, i) => (
                <div
                  key={p.naam}
                  data-reveal=""
                  style={stagger(i)}
                  className="glas-blauw rounded-2xl p-5 sm:p-6"
                >
                  <div className="flex items-center gap-3">
                    <Initialen naam={p.naam} volgorde={i} className="size-10 text-sm ring-2 ring-white/50" />
                    <h3 className="t-h3">{p.naam}</h3>
                  </div>
                  <p className="t-body mt-4 text-white/80">{p.tekst}</p>
                </div>
              ))}
            </div>
          </div>
        </Container>
      </Sectie>

      {/* ——— Reviews (zoals op de homepagina), bovenaan zacht overlopend van wit naar donkerblauw ——— */}
      {reviews.length > 0 && <ReviewSpotlight reviews={reviews} vanWit />}

      {/* ——— Contact: klembord-formulier ——— */}
      <ContactSectie
        titel={overOnsContact.titel}
        tekst={overOnsContact.tekst.join(" ")}
        onderwerp="Over ons"
      />
    </>
  );
}
