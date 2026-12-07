"use client";

import { useId, useState } from "react";
import type { FaqBlok, FaqItem } from "@/content/types";
import { cn } from "@/lib/utils";

function Blok({ blok }: { blok: FaqBlok }) {
  if (blok.type === "kop") return <p className="mt-5 font-[650] text-black">{blok.tekst}</p>;
  if (blok.type === "lijst")
    return (
      <ul className="mt-2 space-y-1.5 pl-5 [list-style:square] marker:text-kobalt">
        {blok.punten.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    );
  if (blok.type === "noot") return <p className="t-klein mt-4 text-tekst-2">{blok.tekst}</p>;
  return <p className="mt-2 first:mt-0">{blok.tekst}</p>;
}

/**
 * VEELGESTELDE VRAGEN — accordeon in premium kaarten.
 * - Er staat altijd maximaal één antwoord open: een andere vraag openen sluit de vorige.
 * - Openen en sluiten gebeurt vloeiend (de hoogte groeit mee, zie "FAQ" in globals.css).
 * - De eerste vraag staat open bij het laden. Alle antwoorden staan in de HTML (vindbaar voor zoekmachines).
 */
export function Faq({ items }: { items: FaqItem[] }) {
  const id = useId();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        const isOpen = open === i;
        const knopId = `${id}-v${i}`;
        const paneelId = `${id}-a${i}`;
        return (
          <div key={item.vraag} className={cn("faq-kaart", isOpen && "faq-open")}>
            <h3>
              <button
                id={knopId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={paneelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full cursor-pointer items-center gap-4 px-5 py-5 text-left sm:gap-6 sm:px-7 sm:py-6"
              >
                <span aria-hidden="true" className="faq-nummer">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="t-h3 flex-1 text-balance">{item.vraag}</span>
                <span aria-hidden="true" className="faq-icoon">
                  <span className="faq-icoon-lijn" />
                  <span className="faq-icoon-lijn faq-icoon-lijn-staand" />
                </span>
              </button>
            </h3>
            <div id={paneelId} role="region" aria-labelledby={knopId} className="faq-paneel" inert={!isOpen}>
              <div className="overflow-hidden">
                <div className="t-body max-w-3xl px-5 pb-7 text-tekst-2 sm:pr-7 sm:pl-[4.75rem]">
                  {item.antwoord.map((blok, j) => (
                    <Blok key={j} blok={blok} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
