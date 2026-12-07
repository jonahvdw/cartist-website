"use client";

import { useEffect, useRef } from "react";

/**
 * Kleine scroll-aanwijzer voor de scrollende hero's (aanbod, onderhoud & herstellingen):
 * een muisje met een bolletje dat naar beneden glijdt en het woord "Scroll". Op aanraakschermen (gsm, tablet)
 * in de plaats een vinger die naar boven veegt met het woord "Swipe".
 * Verdwijnt zodra de bezoeker begint te scrollen en komt terug bovenaan de pagina.
 */
export function ScrollWijzer({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const kijk = () => {
      raf = 0;
      el.classList.toggle("is-weg", window.scrollY > 40);
    };
    const opScroll = () => {
      if (!raf) raf = requestAnimationFrame(kijk);
    };
    kijk();
    window.addEventListener("scroll", opScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", opScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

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
      <span className="scroll-wijzer-tekst scroll-wijzer-tekst-muis">Scroll</span>
      <span className="scroll-wijzer-tekst scroll-wijzer-tekst-veeg">Swipe</span>
    </div>
  );
}
