"use client";

import { useEffect, useRef } from "react";

/**
 * Getal dat optelt van 0 tot `tot` (bv. 1350 → "1350+", 4.9 → "4,9/5").
 *
 * - Zonder JavaScript staat meteen het eindgetal er (dat rendert de server).
 * - Met JavaScript start het pas wanneer het getal in beeld is én de intro (BMW → Cartist) voorbij is.
 * - Is het getal uit beeld geweest, dan telt het de volgende keer opnieuw op vanaf 0.
 * - Bij "beperk beweging" blijft het eindgetal gewoon staan.
 */
export function Teller({
  tot,
  decimalen = 0,
  achter = "",
  duur = 1600,
  vertraging = 0,
  className,
}: {
  tot: number;
  decimalen?: number;
  achter?: string;
  duur?: number;
  vertraging?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const tekst = (n: number) => n.toLocaleString("nl-BE", { minimumFractionDigits: decimalen, maximumFractionDigits: decimalen, useGrouping: false }) + achter;

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;
    let frame = 0;
    let wacht = 0;
    let gestart = false;
    let zichtbaar = false;

    el.textContent = tekst(0);
    el.dataset.gestart = "";

    const start = () => {
      if (gestart || !zichtbaar || html.dataset.intro === "actief") return;
      gestart = true;
      wacht = window.setTimeout(() => {
        const t0 = performance.now();
        const tik = (t: number) => {
          const k = Math.min(1, (t - t0) / duur);
          const zacht = 1 - Math.pow(1 - k, 3);
          el.textContent = tekst(tot * zacht);
          if (k < 1) frame = requestAnimationFrame(tik);
        };
        frame = requestAnimationFrame(tik);
      }, vertraging);
    };

    const waarnemer = new IntersectionObserver(([e]) => {
      zichtbaar = e.isIntersecting;
      if (!zichtbaar && gestart) {
        // Uit beeld: terug naar 0, zodat het opnieuw optelt
        gestart = false;
        cancelAnimationFrame(frame);
        clearTimeout(wacht);
        el.textContent = tekst(0);
      }
      start();
    });
    waarnemer.observe(el);
    // Wachten tot de intro klaar is
    const introWaarnemer = new MutationObserver(start);
    introWaarnemer.observe(html, { attributes: true, attributeFilter: ["data-intro"] });

    return () => {
      waarnemer.disconnect();
      introWaarnemer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(wacht);
      el.textContent = tekst(tot);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tot, decimalen, achter, duur, vertraging]);

  return (
    <span ref={ref} className={className}>
      {tekst(tot)}
    </span>
  );
}
