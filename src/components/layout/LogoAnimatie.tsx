"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { asset, cn } from "@/lib/utils";

/**
 * Geanimeerd logo in de header (Cartist-Huisstijl/Logo/Logo animatie): het logo rolt open tot een gestreepte weg,
 * een wagen rijdt erover en alles sluit weer tot het logo. Oneindige lus van 7,2 s, transparante achtergrond.
 *
 * - Eerst staat het eerste frame er als stilstaand beeld (7 KB). Daarop landt de intro (BMW → Cartist).
 * - Pas wanneer de intro voorbij is, laadt de animatie (± 600 KB). Een vers geladen animatie begint bij frame 1,
 *   dat gelijk is aan het stilstaande beeld: de overgang is onzichtbaar.
 * - Het logo zelf beslaat 66 % van de hoogte van de animatie; de rest is ruimte voor de weg en de wagen.
 *   Daarom is het beeld 42/54 px hoog, zodat het logo even groot blijft als voorheen (28/36 px).
 *
 * `data-intro-ring` markeert de ring in het eerste frame: daar landt het beeldmerk van de intro.
 */
export function LogoAnimatie({ className }: { className?: string }) {
  const [laden, setLaden] = useState(false);
  const [geladen, setGeladen] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    let wacht = 0;
    const kijk = () => {
      // Pas starten als het laadscherm helemaal klaar is (niet tijdens het landen), zodat de animatie bij het begin start.
      // En pas wanneer de browser even niets te doen heeft: de ± 600 KB komt nooit vóór de beelden van de pagina zelf.
      if (wacht || html.dataset.intro === "actief" || html.dataset.intro === "landen") return;
      const w = window as Window;
      wacht = w.requestIdleCallback
        ? w.requestIdleCallback(() => setLaden(true), { timeout: 2500 })
        : w.setTimeout(() => setLaden(true), 800);
    };
    kijk();
    const waarnemer = new MutationObserver(kijk);
    waarnemer.observe(html, { attributes: true, attributeFilter: ["data-intro"] });
    return () => {
      waarnemer.disconnect();
      (window as Window).cancelIdleCallback?.(wacht);
      window.clearTimeout(wacht);
    };
  }, []);

  return (
    <Link
      href="/"
      aria-label="Cartist — naar de homepagina"
      data-intro-doel=""
      // De animatie heeft links 4,6 % lege rand: die schuift weg, zodat de ring op de rand van de container staat
      className={cn("relative inline-flex shrink-0 -ml-[7px] sm:-ml-[9px]", className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={asset("/logo/cartist-animatie-start.webp")}
        alt="Cartist"
        width={480}
        height={132}
        fetchPriority="high"
        className={cn("h-[42px] w-auto select-none sm:h-[54px]", geladen && "invisible")}
        draggable={false}
      />
      {laden && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={asset("/logo/cartist-animatie.webp")}
          alt=""
          aria-hidden="true"
          width={480}
          height={132}
          decoding="async"
          draggable={false}
          onLoad={() => setGeladen(true)}
          className={cn("absolute inset-0 h-full w-full select-none", !geladen && "invisible")}
        />
      )}
      {/* De ring in het eerste frame: 4,62 % van links, 16,85 % van boven, 18,17 % breed, 66,11 % hoog */}
      <span
        aria-hidden="true"
        data-intro-ring=""
        className="pointer-events-none absolute top-[16.85%] left-[4.62%] h-[66.11%] w-[18.17%]"
      />
    </Link>
  );
}
