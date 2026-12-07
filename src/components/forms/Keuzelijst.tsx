"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

/**
 * Eigen keuzelijst (in plaats van de standaard <select>, die er per toestel anders en onafgewerkt uitziet).
 * - Knop met de gekozen waarde (of "Maak een keuze" in het lichtgrijs) en een pijltje dat meedraait.
 * - Een paneel met de keuzes zakt zacht open; de gekozen keuze krijgt een vinkje.
 * - Toetsenbord: pijltjes, Home/End, Enter/spatie kiest, Escape sluit; ook eerste letter springt naar een keuze.
 * - Verplicht: een onzichtbaar veld met dezelfde naam laat de browser-validatie gewoon werken.
 */
export function Keuzelijst({
  id,
  name,
  keuzes,
  standaard = "",
  verplicht = false,
  placeholder = "Maak een keuze",
  onChange,
}: {
  id: string;
  name: string;
  keuzes: string[];
  standaard?: string;
  verplicht?: boolean;
  placeholder?: string;
  /** Laat weten welke keuze gemaakt werd (bv. om een ander veld verplicht te maken) */
  onChange?: (waarde: string) => void;
}) {
  const lijstId = useId();
  const [waarde, setWaarde] = useState(standaard);
  const [open, setOpen] = useState(false);
  const [actief, setActief] = useState(0);
  const [fout, setFout] = useState(false);
  const knopRef = useRef<HTMLButtonElement>(null);
  const lijstRef = useRef<HTMLUListElement>(null);
  const veldRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Formulier gereset (na "Bedankt"): terug naar de standaardkeuze
  useEffect(() => {
    const form = veldRef.current?.form;
    if (!form) return;
    const reset = () => {
      setWaarde(standaard);
      setFout(false);
      onChange?.(standaard);
    };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [standaard, onChange]);

  // Klik buiten de lijst: sluiten
  useEffect(() => {
    if (!open) return;
    const buiten = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", buiten);
    return () => document.removeEventListener("pointerdown", buiten);
  }, [open]);

  // Actieve keuze in beeld houden
  useEffect(() => {
    if (!open) return;
    lijstRef.current?.children[actief]?.scrollIntoView({ block: "nearest" });
  }, [open, actief]);

  const openen = () => {
    setActief(Math.max(0, keuzes.indexOf(waarde)));
    setOpen(true);
  };
  const kies = (i: number) => {
    setWaarde(keuzes[i]);
    onChange?.(keuzes[i]);
    setFout(false);
    setOpen(false);
    knopRef.current?.focus({ preventScroll: true });
  };

  function toets(e: KeyboardEvent<HTMLButtonElement>) {
    const laatste = keuzes.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openen();
      }
      return;
    }
    if (e.key === "ArrowDown") setActief((a) => Math.min(laatste, a + 1));
    else if (e.key === "ArrowUp") setActief((a) => Math.max(0, a - 1));
    else if (e.key === "Home") setActief(0);
    else if (e.key === "End") setActief(laatste);
    else if (e.key === "Enter" || e.key === " ") kies(actief);
    else if (e.key === "Escape") setOpen(false);
    else if (e.key === "Tab") {
      setOpen(false);
      return;
    } else if (e.key.length === 1) {
      // Eerste letter: naar de volgende keuze die daarmee begint
      const l = e.key.toLowerCase();
      const volgende = keuzes.findIndex((k, i) => i > actief && k.toLowerCase().startsWith(l));
      const eerste = keuzes.findIndex((k) => k.toLowerCase().startsWith(l));
      const doel = volgende >= 0 ? volgende : eerste;
      if (doel >= 0) setActief(doel);
    } else return;
    e.preventDefault();
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={knopRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={lijstId}
        aria-activedescendant={open ? `${lijstId}-${actief}` : undefined}
        aria-invalid={fout || undefined}
        onClick={() => (open ? setOpen(false) : openen())}
        onKeyDown={toets}
        className={cn("kveld kveld-knop", !waarde && "kveld-leeg")}
      >
        <span className="truncate">{waarde || placeholder}</span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className="kveld-pijl">
          <path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Onzichtbaar veld: verstuurt de keuze en houdt de browser-validatie ("verplicht") */}
      <input
        ref={veldRef}
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        value={waarde}
        required={verplicht}
        onChange={() => undefined}
        onInvalid={() => {
          setFout(true);
          knopRef.current?.focus({ preventScroll: true });
        }}
        className="pointer-events-none absolute bottom-0 left-4 h-px w-px opacity-0"
      />

      <ul ref={lijstRef} id={lijstId} role="listbox" aria-labelledby={id} data-open={open || undefined} className="kveld-lijst">
        {keuzes.map((k, i) => (
          <li
            key={k}
            id={`${lijstId}-${i}`}
            role="option"
            aria-selected={k === waarde}
            data-actief={i === actief || undefined}
            onPointerEnter={() => setActief(i)}
            onPointerDown={(e) => e.preventDefault() /* focus blijft op de knop */}
            onClick={() => kies(i)}
            className="kveld-optie"
          >
            <span>{k}</span>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="kveld-vink">
              <path d="m4.5 10.5 3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </li>
        ))}
      </ul>
    </div>
  );
}
