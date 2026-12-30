"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Eindeloze animaties (loopbanden, draaiende logo's, de kleurgolf per letter, de rijdende wagen in de footer) lopen
 * enkel wanneer ze in beeld zijn. Uit beeld krijgt hun kader data-lus-uit en staan hun animaties stil (zie globals.css):
 * de browser hoeft dan niets te berekenen voor wat je niet ziet, wat scrollen en de rest van de pagina vlotter maakt.
 * Ze lopen verder waar ze stonden zodra ze weer in beeld komen.
 */
const KADERS = [
  ".usp-banner",
  ".review-scroller",
  ".verkocht-scroller",
  ".wagen-usp-band",
  ".aanbod-band",
  // De lijn, niet de wagen zelf: die wacht buiten beeld (links) en zou anders nooit "in beeld" komen en blijven stilstaan
  ".footer-rit-baan",
  ".ooh-rol-zij",
  ".ooh-rol-gsm",
  ".kruis-draai",
  ".samenvatting-kortom",
  ".klembord-auto",
  ".scroll-wijzer",
].join(",");

export function LusPauze() {
  const pad = usePathname();

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const waarnemer = new IntersectionObserver(
      (items) => {
        for (const { target, isIntersecting } of items) {
          target.toggleAttribute("data-lus-uit", !isIntersecting);
          // De USP-banner zet de starttijd van zijn animaties zelf gelijk (BannerKlok); daardoor volgen die de
          // CSS-pauze niet meer en moeten ze hier rechtstreeks stil- en verdergezet worden (allemaal samen: ze blijven
          // gelijk lopen)
          if (target.classList.contains("usp-banner"))
            for (const a of target.getAnimations({ subtree: true })) {
              if (isIntersecting) a.play();
              else a.pause();
            }
        }
      },
      { rootMargin: "100px 0px" },
    );
    const bekeken = new WeakSet<Element>();
    const zoek = () =>
      document.querySelectorAll(KADERS).forEach((el) => {
        if (bekeken.has(el)) return;
        bekeken.add(el);
        waarnemer.observe(el);
      });
    zoek();
    // Ook kaders die later verschijnen (popups, uitgeklapte onderdelen)
    let gepland = 0;
    const mutaties = new MutationObserver(() => {
      if (!gepland) gepland = requestAnimationFrame(() => ((gepland = 0), zoek()));
    });
    mutaties.observe(document.body, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(gepland);
      waarnemer.disconnect();
      mutaties.disconnect();
    };
  }, [pad]);

  return null;
}
