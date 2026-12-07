"use client";

import { useEffect, useRef } from "react";

/**
 * Inkomende beweging van de hero: speelt bij het laden (na de intro) en opnieuw telkens de hero uit beeld is
 * geweest. Uit beeld zet ze de hero verborgen klaar (html[data-hero="uit"]); komt hij terug in beeld, dan speelt
 * de beweging opnieuw (data-hero="speel"). Na afloop: data-hero="klaar".
 */
export function HeroAfspeler() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const sectie = ref.current?.closest("section");
    if (!sectie) return;

    const klaar = (e: AnimationEvent) => {
      if (!(e.target as HTMLElement).hasAttribute("data-hero-laatste")) return;
      if (html.dataset.hero === "speel") html.dataset.hero = "klaar";
    };
    const waarnemer = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) {
        if (html.dataset.hero === "klaar") html.dataset.hero = "uit";
      } else if (html.dataset.hero === "uit") {
        html.dataset.hero = "speel";
      }
    });
    waarnemer.observe(sectie);
    sectie.addEventListener("animationend", klaar);
    return () => {
      waarnemer.disconnect();
      sectie.removeEventListener("animationend", klaar);
      if (html.dataset.hero === "uit") html.dataset.hero = "klaar";
    };
  }, []);

  return <span ref={ref} hidden />;
}
