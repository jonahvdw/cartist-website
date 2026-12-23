"use client";

import { useId, useState } from "react";
import { IconVinkje } from "@/components/ui/Icons";

const ZICHTBAAR = 5;

/** Opties van de wagen in blauw glas: de eerste 5 zichtbaar, de rest uit te klappen */
export function WagenOpties({ opties }: { opties: string[] }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  if (opties.length === 0) return null;
  const getoond = open ? opties : opties.slice(0, ZICHTBAAR);
  const verborgen = opties.length - ZICHTBAAR;

  return (
    <div>
      {/* Tabje zoals bij de technische info ernaast: zo starten beide blokken (en hun glazen vlak) op dezelfde lijn */}
      <div className="flex">
        <p className="wagen-tab-actief t-klein rounded-t-xl border border-b-0 border-white/20 px-4 py-2.5 font-[650] text-white">
          Opties
        </p>
      </div>
      <div className="review-glas rounded-2xl rounded-tl-none p-5 text-white sm:p-7">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="t-h3">Uitrusting</h2>
          <p className="t-klein text-white/60">{opties.length} in totaal</p>
        </div>
        <ul id={`${id}-lijst`} className="mt-5 flex flex-wrap gap-1.5">
          {getoond.map((o) => (
            <li
              key={o}
              className="t-klein inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.07] px-2.5 py-1 font-[650]"
            >
              <IconVinkje className="size-3.5 shrink-0 text-cyaan" />
              {o}
            </li>
          ))}
        </ul>
        {verborgen > 0 && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-lijst`}
            onClick={() => setOpen((o) => !o)}
            className="t-klein mt-4 inline-flex min-h-6 cursor-pointer items-center gap-2 font-[650] text-white underline underline-offset-4 hover:text-cyaan"
          >
            {open ? "Toon minder opties" : `Toon alle opties (+${verborgen})`}
          </button>
        )}
      </div>
    </div>
  );
}
