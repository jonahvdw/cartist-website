"use client";

import { useEffect, useRef } from "react";

/**
 * Kleine scroll-aanwijzer voor de scrollende hero's (aanbod, onderhoud & herstellingen):
 * een muisje met een bolletje dat naar beneden glijdt en het woord "Scroll". Op aanraakschermen (gsm, tablet)
 * in de plaats een vinger die naar boven veegt met het woord "Swipe".
 * Verdwijnt zodra de bezoeker begint te scrollen en komt terug bovenaan de pagina. Met `totEinde` blijft hij staan tot
 * de scrollanimatie van de hero (de omringende <section>) voorbij is. Met `blijft` verdwijnt hij nooit (bv. "Scroll nu
 * verder en ontdek ons aanbod" na de finale van de aanbodhero).
 */
export function ScrollWijzer({
  className = "",
  totEinde = false,
  blijft = false,
  muisTekst = "Scroll",
  veegTekst = "Swipe",
}: {
  className?: string;
  totEinde?: boolean;
  /** Altijd blijven staan, ook na het scrollen */
  blijft?: boolean;
  /** Tekst bij een muis (computer) en bij een aanraakscherm (gsm, tablet) */
  muisTekst?: string;
  veegTekst?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || blijft) return;
    let raf = 0;
    const sectie = totEinde ? el.closest("section") : null;
    // Uitgefaded: het muisje/handje ook stilzetten (het bleef anders onzichtbaar verder bewegen)
    let stil = 0;
    let weg: boolean | null = null;
    const zetWeg = (nu: boolean) => {
      if (nu === weg) return;
      weg = nu;
      el.classList.toggle("is-weg", nu);
      window.clearTimeout(stil);
      if (nu) stil = window.setTimeout(() => el.setAttribute("data-stil", ""), 600);
      else el.removeAttribute("data-stil");
    };
    const kijk = () => {
      raf = 0;
      if (sectie) {
        // Weg zodra de vastgezette hero helemaal doorlopen is (de onderkant van de sectie bereikt de onderkant van het scherm)
        const r = sectie.getBoundingClientRect();
        zetWeg(r.bottom <= window.innerHeight + 2);
      } else zetWeg(window.scrollY > 40);
    };
    const opScroll = () => {
      if (!raf) raf = requestAnimationFrame(kijk);
    };
    kijk();
    window.addEventListener("scroll", opScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", opScroll);
      window.clearTimeout(stil);
      cancelAnimationFrame(raf);
    };
  }, [totEinde, blijft]);

  return (
    <div ref={ref} aria-hidden="true" className={`scroll-wijzer ${className}`}>
      <span className="scroll-wijzer-muis">
        <span className="scroll-wijzer-bol" />
      </span>
      <span className="scroll-wijzer-veeg">
        <span className="scroll-wijzer-spoor" />
        <svg
          className="scroll-wijzer-hand"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2" />
          <path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1" />
          <path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10" />
          <path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
        </svg>
      </span>
      <span className="scroll-wijzer-tekst scroll-wijzer-tekst-muis">{muisTekst}</span>
      <span className="scroll-wijzer-tekst scroll-wijzer-tekst-veeg">{veegTekst}</span>
    </div>
  );
}
