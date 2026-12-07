"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { navigatie } from "@/content/site";
import { asset } from "@/lib/utils";

/**
 * Terwijl de laadanimatie van de site speelt (en daarna als de browser niets te doen heeft), alvast de startbeelden
 * van de hero's van de andere pagina's binnenhalen: de foto van de aanbod-hero en, op een staand gsm-scherm, de eerste
 * standen van de draaiende Alpina (onderhoud & herstellingen). De service worker bewaart ze, zodat die hero's bij het
 * openen meteen klaarstaan. Eén keer per bezoek, met lage voorrang (nooit vóór de beelden van de pagina zelf), en niet
 * bij databesparing of een trage verbinding.
 */
export function HeroVoorladen() {
  const router = useRouter();

  // De pagina's uit het menu alvast voorbereiden (code en inhoud), zodat wisselen meteen gaat. Op gsm staan de
  // menulinks in het dichte menu en werden ze anders pas voorbereid wanneer je het menu opent.
  useEffect(() => {
    const w = window as Window;
    const doe = () => navigatie.forEach((item) => router.prefetch(item.href));
    const id = w.requestIdleCallback ? w.requestIdleCallback(doe, { timeout: 4000 }) : w.setTimeout(doe, 2000);
    return () => (w.cancelIdleCallback ? w.cancelIdleCallback(id) : w.clearTimeout(id));
  }, [router]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const verbinding = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (verbinding?.saveData || /(^|-)2g|3g/.test(verbinding?.effectiveType ?? "")) return;
    const al = () => {
      try {
        return !!sessionStorage.getItem("hero-voorladen");
      } catch {
        return false;
      }
    };
    if (al()) return;

    const pad = location.pathname;
    const lijst: string[] = [];
    if (!pad.includes("/aanbod")) lijst.push("/images/aanbod-hero/poster.webp", "/images/aanbod-hero/klein.webp");
    if (!pad.includes("/onderhoud-en-herstellingen")) {
      // Zelfde keuze als in AlpinaHero: enkel voor staande gsm/tablet-schermen (de lichte reeks)
      const b = window.innerWidth;
      const h = window.innerHeight;
      if (b <= 1023 && b / h <= 1.2) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const nodig = Math.round(1080 * Math.max((b * dpr) / 1080, (h * dpr * 0.9) / 1920));
        const reeks = nodig <= 864 ? "mobiel-864" : "mobiel";
        for (let i = 0; i < 24; i++) lijst.push(`/images/wagens/alpina-b3/hero/${reeks}/${String(i).padStart(3, "0")}.webp`);
      }
    }

    let gestopt = false;
    const haal = async () => {
      // De service worker moet actief zijn om ze te bewaren (bij het allereerste bezoek pas na de eerste lading)
      await navigator.serviceWorker.ready;
      if (gestopt || al()) return;
      try {
        sessionStorage.setItem("hero-voorladen", "1");
      } catch {
        /* zonder sessionStorage: gewoon één keer per paginalading */
      }
      for (let i = 0; i < lijst.length && !gestopt; i += 4) {
        await Promise.all(
          lijst.slice(i, i + 4).map((u) => fetch(asset(u), { priority: "low" } as RequestInit).catch(() => undefined)),
        );
      }
    };
    const start = () => {
      const w = window as Window;
      if (w.requestIdleCallback) w.requestIdleCallback(() => void haal(), { timeout: 3000 });
      else w.setTimeout(() => void haal(), 1000);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      gestopt = true;
      window.removeEventListener("load", start);
    };
  }, []);

  return null;
}
