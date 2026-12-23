"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { autoscoutScore, googleScore, type Review } from "@/data/review-basis";
import { Container, Strepen } from "@/components/ui/basis";
import { BronLogo, ReviewKaart, Sterren } from "@/components/sections/ReviewKaart";

/** Eerst reviews over een aankoop, dan de algemene, dan die over onderhoud */
const VOLGORDE = { aankoop: 0, algemeen: 1, onderhoud: 2 } as const;

const PER_KEER = 8;

/**
 * Reviews op de pagina van een wagen, op donkerblauw (zoals de reviews op de onderhoudpagina):
 * - kop met de scores van Google en AutoScout24;
 * - raster van reviewkaarten in blauw glas, 8 per keer ("Meer laden"); daaronder "Minder tonen" (terug naar 8, of 3 op gsm).
 */
export function WagenReviews({ reviews, titel }: { reviews: Review[]; titel: string }) {
  const [aantal, setAantal] = useState(PER_KEER);
  // Gsm: eerst maar 3 reviews (anders een erg lange lijst); na "Meer laden" alles wat geladen is
  const [uitgebreid, setUitgebreid] = useState(false);
  const sectieRef = useRef<HTMLElement>(null);
  const gesorteerd = [...reviews].sort((a, b) => VOLGORDE[a.onderwerp] - VOLGORDE[b.onderwerp]);
  if (gesorteerd.length === 0) return null;
  const getoond = gesorteerd.slice(0, aantal);
  // Nog iets te tonen: meer reviews dan geladen, of (gsm) nog niet uitgeklapt
  const meerMogelijk = aantal < gesorteerd.length || !uitgebreid;

  return (
    <section ref={sectieRef} aria-label="Reviews" className="garage-reviews scroll-mt-20 relative isolate overflow-hidden pt-20 pb-16 text-white sm:pt-28 sm:pb-24">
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
            <Sterren aantal={5} />
            <span className="t-klein text-tekst-2">({googleScore.aantal})</span>
          </p>
          <p className="flex items-center gap-2.5">
            <BronLogo bron="autoscout" className="size-6" />
            <span className="font-[650]">{autoscoutScore.score.replace(".", ",")}</span>
            <Sterren aantal={5} />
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
        {/* "Meer laden" (zolang er meer is) en daaronder, eens er meer getoond wordt, "Minder tonen" */}
        {(meerMogelijk || uitgebreid) && (
          <div className="mt-8 flex flex-col items-center gap-2">
            {meerMogelijk && (
              <button
                type="button"
                onClick={() => {
                  // Gsm: eerst de al geladen reviews tonen; daarna (en op grotere schermen) telkens 8 extra
                  const gsm = window.matchMedia("(max-width: 639px)").matches;
                  if (gsm && !uitgebreid) setUitgebreid(true);
                  else setAantal((n) => n + PER_KEER);
                  setUitgebreid(true);
                }}
                className={cn(
                  "t-knop cursor-pointer rounded-full bg-white px-6 py-3 text-black transition-transform hover:underline hover:underline-offset-4 active:translate-y-px",
                  aantal >= gesorteerd.length && "sm:hidden",
                )}
              >
                Meer laden
              </button>
            )}
            {uitgebreid && (
              <button
                type="button"
                onClick={() => {
                  setAantal(PER_KEER);
                  setUitgebreid(false);
                  // Terug naar het begin van de reviews (anders sta je plots ver onder de sectie)
                  const stil = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                  sectieRef.current?.scrollIntoView({ behavior: stil ? "auto" : "smooth", block: "start" });
                }}
                className="group/sec t-klein inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-[650] text-white"
              >
                <span className="underline decoration-1 underline-offset-4 group-hover/sec:decoration-2">Minder tonen</span>
                <span aria-hidden="true" className="inline-block transition-transform duration-150 group-hover/sec:-translate-y-[3px]">
                  ↑
                </span>
              </button>
            )}
          </div>
        )}
      </Container>
    </section>
  );
}
