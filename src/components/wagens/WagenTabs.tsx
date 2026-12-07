"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type WagenTab = {
  label: string;
  titel: string;
  rijen: [string, string][];
};

/**
 * Tabbladen met gegevens van de wagen ("Technisch", "Extra info"), elk als raster van label + waarde.
 * Rechts naast de titel kan een badge staan (bv. Car-Pass). Tabbladen zonder gegevens vallen weg.
 */
export function WagenTabs({ tabs, badge, donker = false }: { tabs: WagenTab[]; badge?: ReactNode; donker?: boolean }) {
  const id = useId();
  const zichtbaar = tabs.filter((t) => t.rijen.length > 0);
  const [actief, setActief] = useState(0);
  if (zichtbaar.length === 0) return null;
  const tab = zichtbaar[Math.min(actief, zichtbaar.length - 1)];

  return (
    <div>
      {zichtbaar.length > 1 && (
        <div role="tablist" aria-label="Gegevens van de wagen" className="flex gap-1">
          {zichtbaar.map((t, i) => (
            <button
              key={t.label}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={tab === t}
              aria-controls={`${id}-paneel`}
              onClick={() => setActief(i)}
              className={cn(
                "t-klein cursor-pointer rounded-t-xl border border-b-0 px-4 py-2.5 font-[650] transition-colors",
                donker
                  ? tab === t
                    ? "wagen-tab-actief border-white/20 text-white"
                    : "border-transparent bg-white/5 text-white/60 hover:text-white"
                  : tab === t
                    ? "border-lijn bg-papier text-black"
                    : "border-transparent bg-lijn/50 text-tekst-2 hover:text-black",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}
      <div
        role="tabpanel"
        id={`${id}-paneel`}
        aria-labelledby={`${id}-tab-${zichtbaar.indexOf(tab)}`}
        className={cn(
          "rounded-2xl p-5 sm:p-7",
          donker ? "review-glas text-white" : "border border-lijn bg-papier",
          zichtbaar.length > 1 && "rounded-tl-none",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="t-h3">{tab.titel}</h2>
          {badge}
        </div>
        <dl className="mt-5 grid gap-2 sm:grid-cols-2 sm:gap-x-4">
          {tab.rijen.map(([k, v]) => (
            <div
              key={k}
              className={cn(
                "flex items-baseline justify-between gap-4 rounded-lg border px-3.5 py-2.5",
                donker ? "border-white/12 bg-white/[0.06]" : "border-lijn bg-white",
              )}
            >
              <dt className="t-klein font-[650]">{k}</dt>
              <dd className={cn("t-klein text-right", donker ? "text-white/70" : "text-tekst-2")}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
