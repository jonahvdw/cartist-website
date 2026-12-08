"use client";

import { useState, type ComponentType } from "react";
import { cn } from "@/lib/utils";
import { autoscoutScore, googleScore, reviews } from "@/data/reviews";
import { Container, Strepen } from "@/components/ui/basis";
import { BronLogo, ReviewKaart, Sterren } from "@/components/sections/ReviewKaart";
import { IconAttest, IconGlans, IconSchild, IconSleutel, IconWeg } from "@/components/ui/Icons";

/** Icoon per USP, in de volgorde van het kwaliteitslabel (zoals in de aanbod-hero) */
const ICONEN: ComponentType<{ className?: string }>[] = [IconSleutel, IconAttest, IconGlans, IconSchild, IconWeg];

/** Eerst reviews over een aankoop, dan de algemene, dan die over onderhoud */
const VOLGORDE = { aankoop: 0, algemeen: 1, onderhoud: 2 } as const;
const gesorteerd = [...reviews].sort((a, b) => VOLGORDE[a.onderwerp] - VOLGORDE[b.onderwerp]);

const PER_KEER = 8;

/**
 * Reviews + USP's op de pagina van een wagen, op donkerblauw (zoals de reviews op de onderhoudpagina):
 * - kop met de scores van Google en AutoScout24;
 * - raster van reviewkaarten in blauw glas, 8 per keer ("Meer laden");
 * - statement met een loopband van de USP-kaarten (zoals in de aanbod-hero).
 */
export function WagenReviews({
  titel,
  statement,
  ondertitel,
  usps,
}: {
  titel: string;
  statement: string;
  ondertitel: string;
  usps: string[];
}) {
  const [aantal, setAantal] = useState(PER_KEER);
  // Gsm: eerst maar 3 reviews (anders een erg lange lijst); na "Meer laden" alles wat geladen is
  const [uitgebreid, setUitgebreid] = useState(false);
  if (gesorteerd.length === 0) return null;
  const getoond = gesorteerd.slice(0, aantal);

  const lijst = (sleutel: string) => (
    <ul key={sleutel} className="wr-band-lijst flex shrink-0 gap-4 pr-4" aria-hidden={sleutel === "b" ? true : undefined}>
      {usps.map((usp, i) => {
        const Icoon = ICONEN[i % ICONEN.length];
        return (
          <li key={usp} className="aanbod-usp review-glas wr-usp">
            <span className="aanbod-usp-icoon">
              <Icoon className="size-5" />
            </span>
            {usp.replace(/\.$/, "")}
          </li>
        );
      })}
    </ul>
  );

  return (
    <section aria-label="Reviews" className="garage-reviews relative isolate overflow-hidden pt-20 pb-16 text-white sm:pt-28 sm:pb-24">
      <Container>
        <p className="t-bovenlabel flex items-center gap-3 text-white/70">
          <Strepen className="h-3.5 w-[17px] shrink-0" />
          Onze reviews
        </p>
        <h2 className="t-h2 mt-4 max-w-3xl text-balance">{titel}</h2>

        {/* Scores */}
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-white px-5 py-4 text-black sm:px-6">
          <p className="flex items-center gap-2.5">
            <BronLogo bron="google" className="size-6" />
            <span className="font-[650]">{googleScore.score.replace(".", ",")}</span>
            <Sterren aantal={5} className="[&_svg]:size-4" />
            <span className="t-klein text-tekst-2">({googleScore.aantal})</span>
          </p>
          <p className="flex items-center gap-2.5">
            <BronLogo bron="autoscout" className="size-6" />
            <span className="font-[650]">{autoscoutScore.score.replace(".", ",")}</span>
            <Sterren aantal={5} className="[&_svg]:size-4" />
            <span className="t-klein text-tekst-2">AutoScout24</span>
          </p>
          <p className="t-klein ml-auto hidden font-[650] text-tekst-2 md:block">{googleScore.tevreden} tevreden klanten</p>
        </div>

        {/* Raster van reviews */}
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {getoond.map((r, i) => (
            <li key={`${r.naam}-${i}`} className={!uitgebreid && i >= 3 ? "max-sm:hidden" : undefined}>
              <ReviewKaart review={r} volgorde={i} glas />
            </li>
          ))}
        </ul>
        {(aantal < gesorteerd.length || !uitgebreid) && (
          <div className={cn("mt-8 flex justify-center", aantal >= gesorteerd.length && "sm:hidden")}>
            <button
              type="button"
              onClick={() => {
                // Gsm: eerst de al geladen reviews tonen; daarna (en op grotere schermen) telkens 8 extra
                const gsm = window.matchMedia("(max-width: 639px)").matches;
                if (gsm && !uitgebreid) setUitgebreid(true);
                else setAantal((n) => n + PER_KEER);
                setUitgebreid(true);
              }}
              className="t-knop cursor-pointer rounded-full bg-white px-6 py-3 text-black transition-transform hover:underline hover:underline-offset-4 active:translate-y-px"
            >
              Meer laden
            </button>
          </div>
        )}

        {/* Statement */}
        <p className="t-h2 mx-auto mt-20 max-w-3xl text-center text-balance sm:mt-24">
          {statement}
          <span className="mt-1 block text-white/70">{ondertitel}</span>
        </p>
      </Container>

      {/* Loopband met de USP's (stil bij "beperk beweging") */}
      <ul className="sr-only">
        {usps.map((u) => (
          <li key={u}>{u}</li>
        ))}
      </ul>
      <div className="wr-band mt-10 overflow-hidden" aria-hidden="true">
        <div className="wr-band-baan flex w-max">
          {lijst("a")}
          {lijst("b")}
        </div>
      </div>
    </section>
  );
}
