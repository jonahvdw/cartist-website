"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { KnopButton, Strepen } from "@/components/ui/basis";
import { IconKruis } from "@/components/ui/Icons";
import {
  GA_ID,
  GTM_ID,
  INSTELLINGEN_EVENT,
  PIXEL_ID,
  bewaarToestemming,
  leesToestemming,
  naarTagManager,
  type Toestemming,
} from "@/lib/toestemming";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  loaded?: boolean;
  version?: string;
  push?: unknown;
};
type Venster = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  fbq?: Fbq;
  _fbq?: unknown;
};

/** Consent Mode: wat Google-diensten (ook via Tag Manager) mogen gebruiken */
const consent = (t: { statistieken: boolean; marketing: boolean }) => ({
  analytics_storage: t.statistieken ? "granted" : "denied",
  ad_storage: t.marketing ? "granted" : "denied",
  ad_user_data: t.marketing ? "granted" : "denied",
  ad_personalization: t.marketing ? "granted" : "denied",
});

/** gtag-opdracht op de dataLayer (Google verwacht hier het echte `arguments`-object) */
const opdracht: (...args: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  (window as Venster).dataLayer!.push(arguments);
};

/** Google Tag Manager laden (enkel na toestemming voor statistieken en/of marketing) */
let gtmGeladen = false;
function laadTagManager(t: Toestemming) {
  if (!GTM_ID || gtmGeladen) return;
  gtmGeladen = true;
  const w = window as Venster;
  w.dataLayer = w.dataLayer || [];
  opdracht("consent", "default", consent(t));
  w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  document.head.appendChild(s);
}

/** Google Analytics 4 laden (enkel na toestemming voor statistieken) */
function laadAnalytics(marketing: boolean) {
  const w = window as Venster;
  if (!GA_ID || w.gtag) return;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: marketing ? "granted" : "denied",
    ad_user_data: marketing ? "granted" : "denied",
    ad_personalization: marketing ? "granted" : "denied",
  });
  w.gtag("js", new Date());
  // Cookies maximaal 13 maanden bewaren
  w.gtag("config", GA_ID, { cookie_expires: 13 * 30 * 24 * 60 * 60 });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(s);
}

/** Meta Pixel laden (enkel na toestemming voor marketing) */
function laadPixel() {
  const w = window as Venster;
  if (!PIXEL_ID || w.fbq) return;
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue!.push(args);
  }) as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  w.fbq = fbq;
  w._fbq = fbq;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);
  fbq("init", PIXEL_ID);
  fbq("track", "PageView");
}

/**
 * COOKIEMELDING in de stijl van Cartist (donker glas, strepen):
 * - Verschijnt na de intro zolang er geen (geldige) keuze is. "Alles accepteren" en "Enkel noodzakelijke" zijn even
 *   groot en even makkelijk; "Instellingen" opent een venster met de categorieën apart.
 * - Google Tag Manager laadt pas na toestemming voor statistieken en/of marketing.
 * - Statistieken (Google Analytics) en marketing (Meta Pixel) laden pas na toestemming én enkel als hun ID ingesteld is.
 * - Opnieuw openen kan altijd via "Cookie-instellingen" in de footer of op de pagina Cookiebeleid.
 * - Toestemming ingetrokken: de cookies van die dienst worden gewist en de pagina herlaadt (zo stopt het script).
 */
export function CookieMelding() {
  const id = useId();
  const pad = usePathname();
  const [toon, setToon] = useState(false);
  const [instellingen, setInstellingen] = useState(false);
  const [keuze, setKeuze] = useState({ statistieken: false, marketing: false });
  const dialoog = useRef<HTMLDialogElement>(null);
  const eersteKeer = useRef(true);

  // Diensten laden volgens de toestemming
  const pasToe = (t: Toestemming | null) => {
    if (!t) return;
    if (t.statistieken || t.marketing) laadTagManager(t);
    if (t.statistieken) laadAnalytics(t.marketing);
    if (t.marketing) laadPixel();
    const w = window as Venster;
    if (w.dataLayer) opdracht("consent", "update", consent(t));
    // Voor triggers in Tag Manager van diensten die Consent Mode niet kennen (bv. de Meta Pixel)
    naarTagManager({ event: "cookie_toestemming", statistieken: t.statistieken, marketing: t.marketing });
  };

  useEffect(() => {
    const t = leesToestemming();
    if (t) {
      pasToe(t);
    } else {
      // Pas tonen als de intro gedaan is (anders ligt de melding over het logo-filmpje)
      const html = document.documentElement;
      const klaar = () => html.dataset.intro !== "actief" && html.dataset.intro !== "landen";
      if (klaar()) {
        const raf = requestAnimationFrame(() => setToon(true));
        return () => cancelAnimationFrame(raf);
      } else {
        const w = new MutationObserver(() => {
          if (klaar()) {
            setToon(true);
            w.disconnect();
          }
        });
        w.observe(html, { attributes: true, attributeFilter: ["data-intro"] });
        return () => w.disconnect();
      }
    }
  }, []);

  // Opnieuw openen (footer, cookiebeleid)
  useEffect(() => {
    const open = () => {
      const t = leesToestemming();
      setKeuze({ statistieken: t?.statistieken ?? false, marketing: t?.marketing ?? false });
      setInstellingen(true);
    };
    window.addEventListener(INSTELLINGEN_EVENT, open);
    return () => window.removeEventListener(INSTELLINGEN_EVENT, open);
  }, []);

  // Paginabezoek doorgeven bij navigeren binnen de site (de eerste keer doen de scripts het zelf)
  useEffect(() => {
    if (eersteKeer.current) {
      eersteKeer.current = false;
      return;
    }
    const w = window as Venster;
    w.gtag?.("event", "page_view", { page_path: pad, page_location: location.href, page_title: document.title });
    w.fbq?.("track", "PageView");
  }, [pad]);

  useEffect(() => {
    const d = dialoog.current;
    if (!d) return;
    if (instellingen && !d.open) d.showModal();
    if (!instellingen && d.open) d.close();
  }, [instellingen]);

  const kies = (k: { statistieken: boolean; marketing: boolean }) => {
    const { t, ingetrokken } = bewaarToestemming(k);
    setKeuze(k);
    setToon(false);
    setInstellingen(false);
    if (ingetrokken) window.location.reload();
    else pasToe(t);
  };

  const categorieen = [
    {
      sleutel: "noodzakelijk" as const,
      titel: "Noodzakelijk",
      tekst: "Nodig om de website te laten werken en om je cookiekeuze te onthouden. Deze staan altijd aan.",
    },
    {
      sleutel: "statistieken" as const,
      titel: "Statistieken",
      tekst: "Helpen ons begrijpen hoe bezoekers de website gebruiken (Google Analytics), zodat we ze kunnen verbeteren.",
    },
    {
      sleutel: "marketing" as const,
      titel: "Marketing",
      tekst: "Laten ons toe om onze advertenties op Facebook en Instagram te meten en relevanter te maken (Meta Pixel).",
    },
  ];

  return (
    <>
      {/* Melding onderaan */}
      {toon && !instellingen && (
        <div role="region" aria-label="Cookiemelding" className="cookie-melding">
          <p className="t-bovenlabel flex items-center gap-3 text-white/70">
            <Strepen className="h-3.5 w-[17px] shrink-0" />
            Cookies
          </p>
          <p className="t-h3 mt-3 text-white">Even je toestemming.</p>
          <p className="t-klein mt-2 text-white/75">
            We gebruiken noodzakelijke cookies om de website te laten werken. Met jouw toestemming gebruiken we ook cookies
            voor statistieken en marketing. Je kiest zelf, en je kan je keuze altijd wijzigen. Meer in ons{" "}
            <Link href="/cookiebeleid/" className="font-[650] text-white underline underline-offset-2">
              cookiebeleid
            </Link>
            .
          </p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <KnopButton op="zwart" breed onClick={() => kies({ statistieken: true, marketing: true })}>
              Alles accepteren
            </KnopButton>
            <KnopButton op="zwart" breed onClick={() => kies({ statistieken: false, marketing: false })}>
              Enkel noodzakelijke
            </KnopButton>
          </div>
          <button
            type="button"
            onClick={() => setInstellingen(true)}
            className="t-klein mt-3 cursor-pointer font-[650] text-white underline underline-offset-4 hover:text-cyaan"
          >
            Instellingen aanpassen
          </button>
        </div>
      )}

      {/* Venster met de categorieën */}
      <dialog
        ref={dialoog}
        aria-labelledby={`${id}-titel`}
        className="dienst-popup formulier-sectie vlak-donker cookie-venster"
        onClose={() => setInstellingen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setInstellingen(false);
        }}
      >
        <div className="p-6 sm:p-8">
          <button
            type="button"
            onClick={() => setInstellingen(false)}
            aria-label="Sluiten"
            className="absolute top-4 right-4 inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white hover:text-black"
          >
            <IconKruis className="size-5" />
          </button>
          <p className="t-bovenlabel flex items-center gap-3 text-white/70">
            <Strepen className="h-3.5 w-[17px] shrink-0" />
            Cookies
          </p>
          <h2 id={`${id}-titel`} className="t-h2 mt-3 pr-12 text-white">
            Cookie-instellingen
          </h2>
          <p className="t-klein mt-3 text-white/75">
            Kies welke cookies we mogen gebruiken. Je keuze geldt 6 maanden en je kan ze hier altijd wijzigen.
          </p>
          <ul className="mt-6 space-y-3">
            {categorieen.map((c) => {
              const vast = c.sleutel === "noodzakelijk";
              const aan = vast ? true : keuze[c.sleutel];
              return (
                <li key={c.sleutel} className="review-glas rounded-2xl p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-[650] text-white">{c.titel}</p>
                      <p className="t-klein mt-1 text-white/70">{c.tekst}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={aan}
                      aria-label={c.titel}
                      disabled={vast}
                      onClick={() => !vast && setKeuze((k) => ({ ...k, [c.sleutel]: !k[c.sleutel as "statistieken" | "marketing"] }))}
                      className={cn("cookie-schakelaar mt-0.5 shrink-0", aan && "is-aan", vast && "is-vast")}
                    >
                      <span />
                    </button>
                  </div>
                  {vast && <p className="mt-2 text-xs font-[650] tracking-[0.08em] text-white/50 uppercase">Altijd aan</p>}
                </li>
              );
            })}
          </ul>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <KnopButton op="zwart" breed onClick={() => kies(keuze)}>
              Bewaar mijn keuze
            </KnopButton>
            <KnopButton op="zwart" breed onClick={() => kies({ statistieken: true, marketing: true })}>
              Alles accepteren
            </KnopButton>
          </div>
          <p className="t-klein mt-4 text-white/60">
            Meer uitleg in ons{" "}
            <Link href="/cookiebeleid/" className="text-white underline underline-offset-2" onClick={() => setInstellingen(false)}>
              cookiebeleid
            </Link>{" "}
            en{" "}
            <Link href="/privacybeleid/" className="text-white underline underline-offset-2" onClick={() => setInstellingen(false)}>
              privacybeleid
            </Link>
            .
          </p>
        </div>
      </dialog>
    </>
  );
}
