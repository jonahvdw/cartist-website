"use client";

import { useEffect } from "react";
import { asset } from "@/lib/utils";

/**
 * Registreert de service worker (public/sw.js): terugkerende bezoekers hoeven scripts, lettertypes en beelden niet
 * opnieuw te downloaden. Enkel in de gebouwde site (niet tijdens het ontwikkelen) en pas wanneer de pagina klaar is
 * met laden, zodat het nooit het eerste bezoek vertraagt.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const registreer = () => {
      navigator.serviceWorker.register(asset("/sw.js"), { scope: asset("/") }).catch(() => {
        /* zonder service worker werkt de site gewoon zoals voorheen */
      });
    };
    if (document.readyState === "complete") registreer();
    else window.addEventListener("load", registreer, { once: true });
  }, []);
  return null;
}
