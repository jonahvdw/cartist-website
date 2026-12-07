"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Laat elementen met `data-reveal` zacht verschijnen wanneer hun bovenrand in beeld komt (ook bij hoge blokken zoals
 * het formulier: niet pas als 15 % ervan zichtbaar is, dan scrolde je eerst over een lege plek). Op computers opnieuw
 * telkens ze uit beeld zijn geweest; op gsm/tablet één keer (opnieuw verschijnen tijdens het vegen oogde slordig).
 * Werkt per pagina (ook na navigatie).
 * Zet html[data-reveal-actief], zodat het CSS-vangnet (alles tonen na 3 s) niet meer nodig is.
 */
export function RevealWaarnemer() {
  const pad = usePathname();

  useEffect(() => {
    const html = document.documentElement;
    const elementen = document.querySelectorAll<HTMLElement>("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      elementen.forEach((el) => el.setAttribute("data-zichtbaar", ""));
      return;
    }
    html.dataset.revealActief = "";
    // In beeld: tonen
    const binnen = new IntersectionObserver(
      (items) => {
        for (const item of items) if (item.isIntersecting) item.target.setAttribute("data-zichtbaar", "");
      },
      { threshold: 0, rootMargin: "0px 0px -6% 0px" },
    );
    // Helemaal uit beeld: terugzetten, zodat het de volgende keer opnieuw verschijnt
    const buiten = new IntersectionObserver((items) => {
      for (const item of items) if (!item.isIntersecting) item.target.removeAttribute("data-zichtbaar");
    });
    const aanraak = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    elementen.forEach((el) => {
      binnen.observe(el);
      if (!aanraak) buiten.observe(el);
    });
    return () => {
      binnen.disconnect();
      buiten.disconnect();
    };
  }, [pad]);

  return null;
}
