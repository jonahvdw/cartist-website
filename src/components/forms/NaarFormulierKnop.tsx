"use client";

import type { ReactNode } from "react";
import { KnopButton } from "@/components/ui/basis";
import { KIES_REDEN } from "@/lib/formulier";

/**
 * Knop die zacht naar het formulier onderaan de pagina scrolt en er meteen een keuze in zet (bv. "Mijn droomwagen
 * vinden"). Zonder JavaScript: gewoon een sprong naar #formulier (via het formulier-id).
 */
export function NaarFormulierKnop({
  keuze,
  doel = "formulier",
  op = "zwart",
  children,
}: {
  keuze: string;
  doel?: string;
  op?: "wit" | "zwart";
  children: ReactNode;
}) {
  return (
    <KnopButton
      type="button"
      op={op}
      onClick={() => {
        window.dispatchEvent(new CustomEvent(KIES_REDEN, { detail: keuze }));
        const sectie = document.getElementById(doel);
        if (!sectie) return;
        const stil = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        sectie.scrollIntoView({ behavior: stil ? "auto" : "smooth", block: "start" });
        history.replaceState(null, "", `#${doel}`);
      }}
    >
      {children}
    </KnopButton>
  );
}
