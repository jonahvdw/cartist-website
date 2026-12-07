"use client";

import { useEffect, useRef, useState } from "react";
import { KnopButton } from "@/components/ui/basis";
import { IconKruis } from "@/components/ui/Icons";
import { KlembordFormulier, verwijderBedankt } from "@/components/forms/KlembordFormulier";

/**
 * Knop die het contactformulier (klembord) als popup op het scherm opent, met een keuze al ingevuld bij
 * "Voor wat neem je contact op?" (bv. een dienst, of "Interesse in de BMW 330e" op de pagina van een wagen). De rest van het formulier is hetzelfde als onderaan
 * de pagina. Sluiten: kruisje, Escape of klikken naast het formulier. Bij elke opening een vers formulier.
 */
export function DienstAfspraak({
  dienst,
  label,
  onderwerp,
  op = "zwart",
}: {
  /** Keuze die vooraf ingevuld staat bij "Voor wat neem je contact op?" */
  dienst: string;
  label: string;
  onderwerp: string;
  /** Kleur van de knop: "zwart" op een donkere achtergrond, "wit" op een lichte */
  op?: "wit" | "zwart";
}) {
  const dialoog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [teller, setTeller] = useState(0);

  const openen = () => {
    setTeller((t) => t + 1);
    setOpen(true);
  };
  const sluiten = () => dialoog.current?.close();

  useEffect(() => {
    const d = dialoog.current;
    if (!d || !open) return;
    if (!d.open) d.showModal();
    // Pagina achter de popup niet laten scrollen
    const html = document.documentElement;
    const vorige = html.style.overflow;
    html.style.overflow = "hidden";
    const dicht = () => {
      setOpen(false);
      verwijderBedankt();
    };
    d.addEventListener("close", dicht);
    return () => {
      html.style.overflow = vorige;
      d.removeEventListener("close", dicht);
    };
  }, [open]);

  return (
    <>
      <KnopButton type="button" op={op} onClick={openen} aria-haspopup="dialog" breed={op === "wit"}>
        {label}
      </KnopButton>

      <dialog
        ref={dialoog}
        aria-label="Contactformulier"
        className="dienst-popup formulier-sectie vlak-donker"
        onClick={(e) => {
          if (e.target === e.currentTarget) sluiten();
        }}
      >
        <button
          type="button"
          onClick={sluiten}
          aria-label="Sluiten"
          className="absolute top-3 right-3 z-10 inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white hover:text-black sm:top-4 sm:right-4"
        >
          <IconKruis className="size-5" />
        </button>
        {open && (
          <div className="px-4 pt-14 pb-6 sm:px-8 sm:pt-12 sm:pb-8">
            <KlembordFormulier key={teller} onderwerp={onderwerp} standaard={dienst} />
          </div>
        )}
      </dialog>
    </>
  );
}
