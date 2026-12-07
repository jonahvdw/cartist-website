"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Foto's (Beeld, data-laad) verschijnen met een korte vervaging zodra ze geladen zijn, in plaats van er (vooral op een
 * trage gsm-verbinding) plots in te springen. Zet data-geladen op elk geladen (of mislukt) beeld. Vangnet in CSS:
 * na 4 s staat alles hoe dan ook zichtbaar.
 */
export function BeeldWaarnemer() {
  const pad = usePathname();

  useEffect(() => {
    const klaar = (e: Event) => {
      const el = e.target;
      if (el instanceof HTMLImageElement && el.hasAttribute("data-laad")) el.setAttribute("data-geladen", "");
    };
    document.addEventListener("load", klaar, true);
    document.addEventListener("error", klaar, true);
    return () => {
      document.removeEventListener("load", klaar, true);
      document.removeEventListener("error", klaar, true);
    };
  }, []);

  // Wat al geladen was voor deze code draaide (of na een paginawissel uit de cache kwam): meteen tonen
  useEffect(() => {
    const zet = () =>
      document.querySelectorAll<HTMLImageElement>("img[data-laad]:not([data-geladen])").forEach((img) => {
        if (img.complete) img.setAttribute("data-geladen", "");
      });
    zet();
    const t = window.setTimeout(zet, 50);
    return () => window.clearTimeout(t);
  }, [pad]);

  return null;
}
