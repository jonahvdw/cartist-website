"use client";

import { useId, useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";
import { KnopButton } from "@/components/ui/basis";
import { standaardVelden, type Veld } from "./velden";

/**
 * Formulier dat aanvragen doorstuurt naar een formulierdienst (bv. Formspree).
 * Zet in `.env.local` (en later bij GitHub):  NEXT_PUBLIC_FORM_ENDPOINT=https://formspree.io/f/xxxxxxx
 * Zonder dat adres werkt het formulier in testmodus: er wordt niets verstuurd.
 */
const ENDPOINT = process.env.NEXT_PUBLIC_FORM_ENDPOINT || "";

type Status = "klaar" | "bezig" | "verstuurd" | "fout" | "test";

export function ContactFormulier({
  velden = standaardVelden,
  onderwerp,
  knopTekst = "Verstuur",
  donker = false,
  autoFocus = false,
}: {
  velden?: Veld[];
  /** Verborgen veld zodat Cartist weet waar de aanvraag vandaan komt */
  onderwerp: string;
  knopTekst?: string;
  donker?: boolean;
  autoFocus?: boolean;
}) {
  const id = useId();
  const [status, setStatus] = useState<Status>("klaar");

  async function verstuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!ENDPOINT) {
      setStatus("test");
      return;
    }
    setStatus("bezig");
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setStatus("verstuurd");
    } catch {
      setStatus("fout");
    }
  }

  const veldKlasse = cn(
    "t-body w-full border px-4 py-3 outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-3",
    donker
      ? "border-veldrand-donker bg-black text-white focus-visible:outline-white"
      : "border-veldrand bg-white text-black focus-visible:outline-black",
  );

  if (status === "verstuurd") {
    return (
      <div role="status" className={cn("border p-6", donker ? "border-lijn-donker" : "border-lijn bg-white")}>
        <p className="t-h3">Bedankt!</p>
        <p className="mt-2 text-[var(--kleur-tekst-2)]">We hebben je bericht goed ontvangen.</p>
      </div>
    );
  }

  return (
    <form onSubmit={verstuur} className="grid gap-5 sm:grid-cols-2">
      <input type="hidden" name="_subject" value={`Website Cartist — ${onderwerp}`} />
      <input type="hidden" name="onderwerp" value={onderwerp} />
      {velden.map((veld, i) => {
        const veldId = `${id}-${veld.naam}`;
        const breed = veld.type === "textarea" || veld.type === "select" || veld.naam === "naam";
        return (
          <div key={veld.naam} className={cn(breed && "sm:col-span-2")}>
            <label htmlFor={veldId} className="t-knop mb-2 block">
              {veld.label}
              {veld.verplicht && (
                <span className="text-[var(--kleur-tekst-2)]" aria-hidden="true">
                  {" "}
                  *
                </span>
              )}
            </label>
            {veld.type === "textarea" ? (
              <textarea id={veldId} name={veld.naam} required={veld.verplicht} rows={5} className={veldKlasse} defaultValue={veld.standaard} />
            ) : veld.type === "select" ? (
              <select id={veldId} name={veld.naam} required={veld.verplicht} className={veldKlasse} defaultValue={veld.standaard ?? ""}>
                <option value="" disabled>
                  Maak een keuze
                </option>
                {veld.opties?.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={veldId}
                name={veld.naam}
                type={veld.type ?? "text"}
                required={veld.verplicht}
                autoComplete={veld.autoComplete}
                defaultValue={veld.standaard}
                autoFocus={autoFocus && i === 0}
                className={veldKlasse}
              />
            )}
          </div>
        );
      })}
      <div className="pt-1 sm:col-span-2">
        <KnopButton type="submit" op={donker ? "zwart" : "wit"} disabled={status === "bezig"}>
          {status === "bezig" ? "Bezig met versturen…" : knopTekst}
        </KnopButton>
        {status === "fout" && (
          <p role="alert" className="t-klein mt-3 text-[var(--kleur-fout)]">
            Er ging iets mis bij het versturen. Probeer het opnieuw of bel ons.
          </p>
        )}
        {status === "test" && (
          <p role="status" className="t-klein mt-3 bg-amber-300 px-3 py-2 text-black">
            Testmodus: het formulier is nog niet gekoppeld aan een e-mailadres. Er werd niets verstuurd.
          </p>
        )}
      </div>
    </form>
  );
}
