"use client";

import { useId, useMemo, useState } from "react";
import type { Wagen } from "@/data/wagens";
import { formatPrijs } from "@/lib/utils";
import { WagenKaart } from "./WagenKaart";

type Sortering = "nieuwste" | "prijs-laag" | "prijs-hoog" | "km-laag";

/** Alle beschikbare wagens met filters, zodat bezoekers snel hun wagen terugvinden. */
export function AanbodLijst({ wagens }: { wagens: Wagen[] }) {
  const id = useId();
  const [reeks, setReeks] = useState("");
  const [brandstof, setBrandstof] = useState("");
  const [maxPrijs, setMaxPrijs] = useState("");
  const [vanafJaar, setVanafJaar] = useState("");
  const [sortering, setSortering] = useState<Sortering>("nieuwste");

  const reeksen = useMemo(() => [...new Set(wagens.map((w) => w.reeks))].sort(), [wagens]);
  const brandstoffen = useMemo(() => [...new Set(wagens.map((w) => w.brandstof))].sort(), [wagens]);
  const jaren = useMemo(() => [...new Set(wagens.map((w) => w.bouwjaar))].sort((a, b) => b - a), [wagens]);
  const prijsGrenzen = [30000, 40000, 50000, 60000, 75000];

  const resultaat = useMemo(() => {
    const lijst = wagens.filter(
      (w) =>
        (!reeks || w.reeks === reeks) &&
        (!brandstof || w.brandstof === brandstof) &&
        (!maxPrijs || w.prijs <= Number(maxPrijs)) &&
        (!vanafJaar || w.bouwjaar >= Number(vanafJaar)),
    );
    return [...lijst].sort((a, b) => {
      if (sortering === "prijs-laag") return a.prijs - b.prijs;
      if (sortering === "prijs-hoog") return b.prijs - a.prijs;
      if (sortering === "km-laag") return a.kilometerstand - b.kilometerstand;
      return b.bouwjaar - a.bouwjaar;
    });
  }, [wagens, reeks, brandstof, maxPrijs, vanafJaar, sortering]);

  const filtersActief = reeks || brandstof || maxPrijs || vanafJaar;
  const wis = () => {
    setReeks("");
    setBrandstof("");
    setMaxPrijs("");
    setVanafJaar("");
  };

  const veld = "t-body w-full border border-veldrand bg-white px-3 py-3 text-black";
  const label = "t-bovenlabel mb-2 block text-tekst-2";

  return (
    <div>
      <form
        aria-label="Filter de wagens"
        onSubmit={(e) => e.preventDefault()}
        className="grid gap-4 border border-lijn bg-white p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-5"
      >
        <div>
          <label htmlFor={`${id}-reeks`} className={label}>
            Model
          </label>
          <select id={`${id}-reeks`} value={reeks} onChange={(e) => setReeks(e.target.value)} className={veld}>
            <option value="">Alle modellen</option>
            {reeksen.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-brandstof`} className={label}>
            Brandstof
          </label>
          <select id={`${id}-brandstof`} value={brandstof} onChange={(e) => setBrandstof(e.target.value)} className={veld}>
            <option value="">Alle brandstoffen</option>
            {brandstoffen.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-prijs`} className={label}>
            Maximumprijs
          </label>
          <select id={`${id}-prijs`} value={maxPrijs} onChange={(e) => setMaxPrijs(e.target.value)} className={veld}>
            <option value="">Geen maximum</option>
            {prijsGrenzen.map((p) => (
              <option key={p} value={p}>
                Tot {formatPrijs(p)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-jaar`} className={label}>
            Bouwjaar vanaf
          </label>
          <select id={`${id}-jaar`} value={vanafJaar} onChange={(e) => setVanafJaar(e.target.value)} className={veld}>
            <option value="">Alle bouwjaren</option>
            {jaren.map((j) => (
              <option key={j}>{j}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-sort`} className={label}>
            Sorteer op
          </label>
          <select
            id={`${id}-sort`}
            value={sortering}
            onChange={(e) => setSortering(e.target.value as Sortering)}
            className={veld}
          >
            <option value="nieuwste">Nieuwste bouwjaar</option>
            <option value="prijs-laag">Prijs: laag naar hoog</option>
            <option value="prijs-hoog">Prijs: hoog naar laag</option>
            <option value="km-laag">Minste kilometers</option>
          </select>
        </div>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="t-klein text-tekst-2" aria-live="polite">
          {resultaat.length} {resultaat.length === 1 ? "wagen" : "wagens"} beschikbaar
        </p>
        {filtersActief && (
          <button type="button" onClick={wis} className="tekstlink t-klein font-[650]">
            Wis alle filters
          </button>
        )}
      </div>

      {resultaat.length > 0 ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {resultaat.map((w, i) => (
            <WagenKaart key={w.slug} wagen={w} priority={i < 3} />
          ))}
        </div>
      ) : (
        <div className="mt-6 border border-lijn bg-white p-6">
          <p className="t-h3">Geen wagens gevonden met deze filters.</p>
          <button type="button" onClick={wis} className="tekstlink mt-3 font-[650]">
            Wis alle filters
          </button>
        </div>
      )}
    </div>
  );
}
