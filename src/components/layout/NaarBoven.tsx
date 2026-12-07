"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Pagina's die de bezoeker terugvindt waar hij gebleven was (zolang de pagina niet herladen wordt). */
const ONTHOUDEN = ["/aanbod"];
const zuiver = (p: string) => p.replace(/\/$/, "") || "/";
const onthoudt = (p: string) => ONTHOUDEN.includes(zuiver(p));

// Bewust in het geheugen (niet in sessionStorage): bij herladen is alles weg en begint de pagina bovenaan.
const posities = new Map<string, number>();
// Tussen het vertrek (klik op een link) en de nieuwe pagina niets meer bijhouden: tijdens de wissel krimpt de pagina
// al terwijl de URL nog de oude is, en dan zou een verkeerde positie bewaard worden.
let vertrekt = false;

/**
 * Scrollpositie bij navigeren:
 * - Elke pagina begint bovenaan wanneer je ernaartoe gaat (menu, footer, knoppen, terug/vooruit).
 *   Next.js houdt standaard de scrollpositie vast zolang de nieuwe pagina "in beeld" is; dat zetten we hier recht.
 * - Uitzondering: de aanbodpagina landt terug waar de bezoeker gebleven was. Na herladen begint ze wel bovenaan.
 * - Een link naar een anker (bv. /contact/#formulier) laten we met rust.
 * - Klik je op de link van de pagina waar je al bent, dan scrolt de pagina zacht terug naar boven.
 */
export function NaarBoven() {
  const pad = usePathname();
  const eerste = useRef(true);
  const vorigPad = useRef(pad);

  useEffect(() => {
    // Klik op een link naar de huidige pagina (zonder anker): zacht naar boven
    const opKlik = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== location.origin || a.hash) return;
      if (zuiver(a.pathname) === zuiver(location.pathname)) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (onthoudt(location.pathname)) posities.set(zuiver(location.pathname), window.scrollY);
      vertrekt = true;
    };
    // Positie bijhouden op de pagina's die ze onthouden (ook bij de terugknop, die geen klik op een link is)
    const opScroll = () => {
      if (!vertrekt && onthoudt(location.pathname)) posities.set(zuiver(location.pathname), window.scrollY);
    };
    document.addEventListener("click", opKlik, true); // capture: vóór Next.js de klik afhandelt
    window.addEventListener("scroll", opScroll, { passive: true });
    return () => {
      document.removeEventListener("click", opKlik, true);
      window.removeEventListener("scroll", opScroll);
    };
  }, []);

  // useLayoutEffect: de scrollpositie staat juist vóór de effecten van de nieuwe pagina lopen. Anders las bv. de hero
  // van het aanbod nog de scrollpositie van de vorige pagina (diep naar beneden) en sprong hij naar zijn einde.
  useLayoutEffect(() => {
    // Enkel "/bedankt/" toegevoegd of weggehaald (formulier verstuurd): blijven staan
    const zonderBedankt = (p: string) => p.replace(/bedankt\/?$/, "");
    const enkelBedankt = zonderBedankt(vorigPad.current) === zonderBedankt(pad);
    vorigPad.current = pad;
    if (enkelBedankt && !eerste.current) return;
    if (eerste.current) {
      eerste.current = false; // eerste lading: het intro-script zet de pagina al bovenaan
      return;
    }
    vertrekt = false;
    if (location.hash) return;
    const doel = posities.get(zuiver(pad)) ?? 0;
    const zet = () => window.scrollTo({ top: doel, left: 0, behavior: "instant" });
    zet();
    // Next.js kan na de wissel nog zelf scrollen (nieuw segment in beeld brengen): één frame later nog eens rechtzetten
    const raf = requestAnimationFrame(() => {
      if (Math.abs(window.scrollY - doel) > 1) zet();
    });
    return () => cancelAnimationFrame(raf);
  }, [pad]);

  return null;
}
