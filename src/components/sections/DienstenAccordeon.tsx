"use client";

import { Beeld } from "@/components/ui/Beeld";
import { useId, useState } from "react";
import { asset, cn } from "@/lib/utils";
import { Container } from "@/components/ui/basis";
import { DienstAfspraak } from "./DienstAfspraak";

type Dienst = {
  titel: string;
  vraag?: string;
  tekst: string[];
  knop: { label: string; href: string };
  beeld: { src: string; positie: string };
};

/**
 * Diensten als accordeon (onderhoudpagina), op het donkerblauw tussen de reviews en de DDT-sectie.
 * - Dicht: enkel de titel en de vraag eronder. Open: de tekst en de knop (opent het formulier als popup).
 * - Openen en dichtklappen enkel door te klikken: op het plusje of op de volledige kaart. Eén dienst tegelijk open;
 *   de sectie start met Onderhoud open.
 * - Desktop: links de foto van de (laatst) geopende dienst, rechts het accordeon.
 * - Gsm en tablet: de foto staat in het open deel.
 */
export function DienstenAccordeon({ diensten, onderwerp }: { diensten: Dienst[]; onderwerp: string }) {
  const id = useId();
  // Open dienst (null = alles dicht); de foto toont de laatst geopende dienst
  const [actief, setActief] = useState<number | null>(0);
  const [beeld, setBeeld] = useState(0);

  const wissel = (i: number) => {
    setActief((a) => (a === i ? null : i));
    setBeeld(i);
  };

  return (
    <section aria-label="Onze diensten" className="diensten-sectie relative isolate text-white">
      <div className="py-16 sm:py-20 lg:py-24">
        <Container className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-14">
          {/* Foto van de open dienst (desktop) */}
          <div className="relative hidden aspect-[4/5] max-h-[72svh] w-full overflow-hidden rounded-3xl lg:col-span-6 lg:block">
            {diensten.map((d, i) => (
              <Beeld
                key={d.titel}
                src={asset(d.beeld.src)}
                alt=""
                fill
                sizes="45vw"
                priority={i === 0}
                className={cn(
                  "object-cover transition-[opacity,scale] duration-700 ease-out",
                  i === beeld ? "scale-100 opacity-100" : "scale-[1.04] opacity-0",
                )}
                style={{ objectPosition: d.beeld.positie }}
              />
            ))}
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
          </div>

          {/* Accordeon */}
          <ul className="space-y-3 lg:col-span-6">
            {diensten.map((d, i) => {
              const open = i === actief;
              return (
                <li
                  key={d.titel}
                  className={cn("diensten-item review-glas cursor-pointer rounded-3xl", open && "is-open")}
                  // Klikken op de volledige kaart klapt ze open of dicht (de knoppen erin doen hun eigen ding)
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest("button, a, dialog")) return;
                    wissel(i);
                  }}
                >
                  <h2>
                    <button
                      type="button"
                      id={`${id}-kop-${i}`}
                      aria-expanded={open}
                      aria-controls={`${id}-paneel-${i}`}
                      onClick={() => wissel(i)}
                      className="flex w-full cursor-pointer items-start justify-between gap-4 p-5 text-left sm:p-6"
                    >
                      <span>
                        <span className="t-h3 block">{d.titel}</span>
                        {d.vraag && <span className="mt-1.5 block font-[650] text-white/80">{d.vraag}</span>}
                      </span>
                      <span
                        aria-hidden="true"
                        className="diensten-plus mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-white/25"
                      >
                        <span className="relative block size-3.5">
                          <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded bg-current" />
                          <span className="diensten-plus-staand absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 rounded bg-current" />
                        </span>
                      </span>
                    </button>
                  </h2>
                  <div id={`${id}-paneel-${i}`} role="region" aria-labelledby={`${id}-kop-${i}`} className="diensten-paneel">
                    <div className="overflow-hidden">
                      <div className="px-5 pb-6 sm:px-6">
                        {/* Gsm en tablet: de foto in het open deel */}
                        <div className="relative mb-5 aspect-[16/10] overflow-hidden rounded-2xl lg:hidden">
                          <Beeld
                            src={asset(d.beeld.src)}
                            alt=""
                            fill
                            sizes="92vw"
                            className="object-cover"
                            style={{ objectPosition: d.beeld.positie }}
                          />
                        </div>
                        <div className="t-body space-y-3 text-white/75">
                          {d.tekst.map((zin) => (
                            <p key={zin}>{zin}</p>
                          ))}
                        </div>
                        <div className="mt-6">
                          <DienstAfspraak dienst={d.titel} label={d.knop.label} onderwerp={onderwerp} />
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Container>
      </div>
    </section>
  );
}
