"use client";

import { useId, useState, type FormEvent } from "react";
import { KnopButton } from "@/components/ui/basis";

/**
 * "Plan nu een testrit in." — eerst het e-mailadres; daarna scrollt de pagina naar het klembord-formulier
 * (sectie #testrit), met het e-mailadres al ingevuld en de cursor in het eerste lege veld.
 */
export function TestritKnop({ knopTekst, slogan }: { knopTekst: string; slogan?: string; wagenTitel?: string }) {
  const id = useId();
  const [email, setEmail] = useState("");

  function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const sectie = document.getElementById("testrit");
    const form = sectie?.querySelector("form");
    const veld = form?.querySelector<HTMLInputElement>("input[name=email]");
    // Rechtstreeks uit het veld lezen (altijd de laatst getypte waarde)
    const ingevuld = e.currentTarget.querySelector<HTMLInputElement>("input[type=email]")?.value ?? email;
    if (veld) veld.value = ingevuld;
    sectie?.scrollIntoView({ behavior: "smooth", block: "start" });
    // Na het scrollen: cursor in de naam (zonder opnieuw te verspringen)
    window.setTimeout(() => form?.querySelector<HTMLInputElement>("input[name=naam]")?.focus({ preventScroll: true }), 700);
  }

  return (
    <form onSubmit={start} className="flex flex-col gap-3">
      {slogan && <p className="t-klein text-tekst-2">{slogan}</p>}
      <label htmlFor={`${id}-email`} className="t-knop">
        Je e-mailadres
      </label>
      <input
        id={`${id}-email`}
        type="email"
        required
        autoComplete="email"
        placeholder="bv. jan.peeters@gmail.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="t-body w-full rounded-xl border border-lijn bg-white px-4 py-3 text-black transition-colors placeholder:text-[#b4b4b4] focus:border-kobalt focus:outline-none"
      />
      <KnopButton type="submit" breed>
        {knopTekst}
      </KnopButton>
    </form>
  );
}
