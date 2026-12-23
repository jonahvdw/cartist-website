"use client";

import { BUDGET } from "@/lib/formulier";

const euro = (v: number) => `€ ${v.toLocaleString("nl-BE")}`;

/**
 * Budgetschuif in het formulier ("Mijn droomwagen vinden"): twee bolletjes, "tussen € … en € …", zoals de filters
 * van het aanbod (zelfde .aanbod-schuif), maar in de kleuren van het witte klembord. Het gekozen budget gaat mee
 * als verborgen veld "budget".
 */
export function BudgetSchuif({
  id,
  waarde,
  onChange,
}: {
  id: string;
  waarde: [number, number];
  onChange: (v: [number, number]) => void;
}) {
  const { min, max, stap } = BUDGET;
  const [van, tot] = waarde;
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  const tekst = `Tussen ${euro(van)} en ${euro(tot)}${tot >= max ? " of meer" : ""}`;
  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="kveld-label">
        Raming van je budget<span className="text-vermiljoen" aria-hidden="true"> *</span>
      </p>
      <input type="hidden" name="budget" value={tekst} />
      <p className="t-klein text-tekst-2" aria-live="polite">
        Tussen <strong className="font-[650] text-black">{euro(van)}</strong> en{" "}
        <strong className="font-[650] text-black">{euro(tot)}</strong>
        {tot >= max && " of meer"}
      </p>
      <div className="aanbod-schuif relative mt-4 h-6">
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-black/10" />
        <span
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-kobalt"
          style={{ left: `${pct(van)}%`, right: `${100 - pct(tot)}%` }}
        />
        <input
          type="range"
          aria-label="Budget: van"
          aria-valuetext={euro(van)}
          min={min}
          max={max}
          step={stap}
          value={van}
          onChange={(e) => onChange([Math.min(Number(e.target.value), tot), tot])}
          style={{ zIndex: van >= max - stap ? 3 : 1 }}
        />
        <input
          type="range"
          aria-label="Budget: tot"
          aria-valuetext={euro(tot)}
          min={min}
          max={max}
          step={stap}
          value={tot}
          onChange={(e) => onChange([van, Math.max(Number(e.target.value), van)])}
          style={{ zIndex: 2 }}
        />
      </div>
      <div className="t-klein mt-2 flex justify-between text-tekst-2">
        <span>{euro(min)}</span>
        <span>{euro(max)}</span>
      </div>
    </div>
  );
}
