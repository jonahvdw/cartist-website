"use client";

import { useEffect, useRef } from "react";

/**
 * Houdt het draaiende logo en de tekstkleur van de USP-banner exact gelijk: alle animaties (logo's en letters)
 * krijgen dezelfde starttijd op de klok van de pagina. Zo lopen ze synchroon, ongeacht wanneer de browser elke
 * animatie startte (bv. na het laden van een afbeelding). De letters houden hun eigen korte vertraging (golf).
 */
export function BannerKlok() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const banner = ref.current?.closest(".usp-banner");
    if (!banner) return;
    // Eén keer alle animaties van de banner opvragen (getAnimations dwingt de browser de stijl te berekenen: per logo
    // en per letter apart kostte dat ± 100 ms per keer, wat bij het wisselen van pagina de hero liet haperen).
    const gelijkzetten = () => {
      // Uit beeld (zie LusPauze) blijven ze daarna stilstaan; een starttijd zetten laat ze anders weer lopen
      const uit = banner.hasAttribute("data-lus-uit");
      for (const a of banner.getAnimations({ subtree: true }))
        if (a instanceof CSSAnimation && /^usp-(logo-draaien|banner-kleur)$/.test(a.animationName)) {
          a.startTime = 0;
          if (uit) a.pause();
        }
    };
    // Na het laden van de logo's opnieuw (sommige browsers herstarten de animatie dan), maar samengevoegd:
    // hoeveel logo's er ook binnenkomen, hooguit één keer per beeld, en pas wanneer de browser tijd heeft
    let gepland = 0;
    const later = () => {
      if (gepland) return;
      const w = window as Window;
      gepland = w.requestIdleCallback
        ? w.requestIdleCallback(() => ((gepland = 0), gelijkzetten()), { timeout: 500 })
        : w.setTimeout(() => ((gepland = 0), gelijkzetten()), 100);
    };
    later();
    const logos = Array.from(banner.querySelectorAll("img"));
    logos.forEach((img) => img.addEventListener("load", later));
    return () => {
      logos.forEach((img) => img.removeEventListener("load", later));
      (window as Window).cancelIdleCallback?.(gepland);
      window.clearTimeout(gepland);
    };
  }, []);

  return <span ref={ref} hidden />;
}
