import { Beeld } from "@/components/ui/Beeld";
import type { ComponentType } from "react";
import { asset } from "@/lib/utils";
import { Container, Strepen } from "@/components/ui/basis";
import { Teller } from "@/components/sections/Teller";
import { stagger } from "@/lib/motion";

type Paneel = { beeld: string; positie: string; alt: string };
type Cijfer = {
  Icoon: ComponentType<{ className?: string }>;
  tot: number;
  decimalen: number;
  achter: string;
  label: string;
};

const MAP = "/images/over-ons-hero";

/**
 * Eén "Over ons" in de rollende band: de drie Cartist-strepen ervoor, en elke O aan het begin van een woord wordt
 * het (ronddraaiende) Cartist-logo, zoals in de USP-banner op de homepagina.
 */
function RolWoord({ tekst }: { tekst: string }) {
  return (
    <span className="ooh-rol-woord">
      <span className="ooh-rol-strepen">
        <Strepen />
      </span>
      {tekst.split(" ").map((woord, i) =>
        /^o/i.test(woord) ? (
          <span key={i} className="ooh-rol-deel">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={asset("/logo/cartist-beeldmerk-160.webp")}
              alt=""
              width={160}
              height={160}
              draggable={false}
              className="ooh-rol-logo"
            />
            {woord.slice(1)}
          </span>
        ) : (
          <span key={i} className="ooh-rol-deel">
            {woord}
          </span>
        ),
      )}
    </span>
  );
}

/**
 * Hero van Over ons: vult één scherm, alles horizontaal gecentreerd.
 * 1. Links en rechts een grote, rollende "Over ons" (lettertype van de titel op onderhoud & herstellingen).
 * 2. Podium: de studio (achtergrond), drie schuine fotovakken in de vorm van de Cartist-strepen (rand in de kleuren
 *    van het logo) en ervoor de BMW Alpina Touring met open deuren. De vensters en deuropeningen van de wagen zijn
 *    halfdoorzichtig, zodat de foto's erachter erdoor schemeren; de onderkant van de vakken valt achter de carrosserie.
 * 3. Intro.
 * 4. Cijfers.
 * Beelden: scripts/over-ons-hero-assets.mjs (uit de map "Hero Over ons"). Maten: zie .ooh in globals.css.
 */
export function OverOnsHero({
  titel,
  intro,
  panelen,
  cijfers,
}: {
  titel: string;
  intro: string;
  panelen: Paneel[];
  cijfers: Cijfer[];
}) {
  return (
    <section className="ooh vlak-donker relative isolate overflow-hidden">
      {/* Desktop en tablet: links en rechts een grote, eindeloos rollende "Over ons" (links van boven naar onder,
          rechts van onder naar boven). Gsm: één band van links naar rechts boven de strepen en de wagen (zie verder). */}
      {(["links", "rechts"] as const).map((kant) => (
        <div
          key={kant}
          aria-hidden="true"
          className={`ooh-rol ooh-rol-zij ooh-rol-${kant}`}
        >
          <div className="ooh-rol-baan">
            {Array.from({ length: 8 }, (_, i) => (
              <RolWoord key={i} tekst={titel} />
            ))}
          </div>
        </div>
      ))}

      <Container className="ooh-binnen flex flex-col items-center text-center">
        {/* De titel staat in de rollende banden; voor zoekmachines en schermlezers hier als h1 */}
        <h1 className="sr-only">{titel}</h1>

        {/* Gsm: één band van links naar rechts boven de strepen en de wagen */}
        <div aria-hidden="true" className="ooh-rol ooh-rol-gsm">
          <div className="ooh-rol-baan">
            {Array.from({ length: 8 }, (_, i) => (
              <RolWoord key={i} tekst={titel} />
            ))}
          </div>
        </div>

        {/* 2. Podium: studio, strepen en wagen */}
        <div className="ooh-podium">
          {/* Studio: de horizon valt net boven de wielen, zodat de wagen op de vloer staat */}
          {/* AVIF eerst (kleiner), WebP als terugval voor oudere browsers */}
          <picture className="ooh-studio">
            <source media="(min-width: 960px)" type="image/avif" srcSet={asset(`${MAP}/studio-1672.avif`)} />
            <source
              media="(min-width: 960px)"
              srcSet={asset(`${MAP}/studio-1672.webp`)}
            />
            <source type="image/avif" srcSet={asset(`${MAP}/studio-960.avif`)} />
            <img
              src={asset(`${MAP}/studio-960.webp`)}
              alt=""
              width={1672}
              height={941}
            />
          </picture>

          {/* Drie schuine fotovakken met een rand in de kleuren van het logo (donkerblauw, rood, lichtblauw) */}
          <ul className="ooh-vakken">
            {panelen.map((p, i) => (
              <li
                key={p.beeld}
                data-reveal=""
                style={stagger(i)}
                className={`ooh-vak ooh-vak-${i + 1}`}
              >
                <span className="ooh-vak-foto">
                  <Beeld
                    src={asset(p.beeld)}
                    alt={p.alt}
                    fill
                    priority
                    sizes="(min-width: 640px) 22rem, 36vw"
                    className="object-cover"
                    style={{ objectPosition: p.positie }}
                  />
                  <span aria-hidden="true" className="ooh-vak-waas" />
                </span>
              </li>
            ))}
          </ul>

          {/* BMW Alpina Touring met open deuren */}
          <div className="ooh-wagen">
            {/* Schaduw op de vloer: een zachte onder de hele wagen en een donkere onder elk wiel */}
            <span aria-hidden="true" className="ooh-schaduw" />
            <span
              aria-hidden="true"
              className="ooh-schaduw-wiel ooh-schaduw-voor"
            />
            <span
              aria-hidden="true"
              className="ooh-schaduw-wiel ooh-schaduw-achter"
            />
            <picture>
              <source media="(min-width: 700px)" type="image/avif" srcSet={asset(`${MAP}/alpina-1540.avif`)} />
              <source
                media="(min-width: 700px)"
                srcSet={asset(`${MAP}/alpina-1540.webp`)}
              />
              <source type="image/avif" srcSet={asset(`${MAP}/alpina-900.avif`)} />
              <img
                src={asset(`${MAP}/alpina-900.webp`)}
                alt=""
                width={1540}
                height={534}
                fetchPriority="high"
              />
            </picture>
          </div>
        </div>

        {/* 3. Intro */}
        <p className="t-intro ooh-intro max-w-xl text-white/80">{intro}</p>

        {/* 4. Cijfers (tellen op) */}
        <ul className="ooh-cijfers grid w-full max-w-3xl grid-cols-3 gap-3 sm:gap-8">
          {cijfers.map(({ Icoon, ...c }, i) => (
            <li
              key={c.label}
              className="flex flex-col items-center text-center"
            >
              <span className="flex items-center gap-2">
                <Icoon className="size-4 shrink-0 text-vermiljoen" />
                <Teller
                  tot={c.tot}
                  decimalen={c.decimalen}
                  achter={c.achter}
                  vertraging={300 + i * 140}
                  className="font-display text-xl leading-7 font-[650] tracking-[-0.02em] tabular-nums sm:text-2xl sm:leading-8"
                />
              </span>
              <span className="mt-0.5 block text-[0.6875rem] leading-4 text-white/65 sm:text-sm sm:leading-5">
                {c.label}
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
