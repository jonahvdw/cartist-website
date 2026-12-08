"use client";

import { useEffect, useRef, useState } from "react";
import { bronNaam, type Review } from "@/data/reviews";
import { asset, cn } from "@/lib/utils";
import { IconKruis, IconSter } from "@/components/ui/Icons";
import { Knop, KnopSecundair } from "@/components/ui/basis";

/** Sterren in vermiljoen; een halve ster (bv. 4,5) is half gevuld op een gedimde ster */
export function Sterren({ aantal = 5, className }: { aantal?: number; className?: string }) {
  const vol = Math.floor(aantal);
  const half = aantal - vol >= 0.5;
  const label = `${String(aantal).replace(".", ",")} op 5 sterren`;
  return (
    <span className={cn("flex gap-0.5 text-vermiljoen", className)} role="img" aria-label={label}>
      {Array.from({ length: vol }).map((_, i) => (
        <IconSter key={i} />
      ))}
      {half && (
        <span className="relative inline-flex">
          <IconSter className="size-4 opacity-25" />
          <span className="absolute inset-y-0 left-0 w-1/2 overflow-hidden">
            <IconSter />
          </span>
        </span>
      )}
    </span>
  );
}

/** De vier kleuren van het Cartist-logo, in de volgorde waarin ze afwisselen: lichtblauw, rood, zwart, donkerblauw */
const LOGOKLEUREN = ["bg-cyaan", "bg-vermiljoen", "bg-grafiet", "bg-kobalt"] as const;

/** "Diler A." → "DA", "Peter" → "P", "J. D." → "JD" */
function initialen(naam: string) {
  const woorden = naam.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean);
  if (woorden.length === 0) return "?";
  const eerste = woorden[0][0];
  const laatste = woorden.length > 1 ? woorden[woorden.length - 1][0] : "";
  return (eerste + laatste).toUpperCase();
}

/**
 * Bolletje met de initialen, in één van de vier logokleuren. In een rij (`volgorde` = plaats in de rij) wisselen ze
 * af: lichtblauw, rood, zwart, donkerblauw, lichtblauw, … Los (zonder volgorde): vast per naam.
 */
export function Initialen({ naam, className, volgorde }: { naam: string; className?: string; volgorde?: number }) {
  let h = volgorde ?? 0;
  if (volgorde === undefined) for (const teken of naam) h = (h * 31 + teken.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-[650] tracking-[0.02em] text-white",
        LOGOKLEUREN[h % LOGOKLEUREN.length],
        className,
      )}
    >
      {initialen(naam)}
    </span>
  );
}

/** Logo van het platform (Google of AutoScout24) */
export function BronLogo({ bron, className }: { bron: Review["bron"]; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={asset(bron === "google" ? "/logo/google-g.webp" : "/logo/autoscout24.webp")}
      alt={`Review op ${bronNaam[bron]}`}
      width={20}
      height={20}
      loading="lazy"
      className={cn("size-5 shrink-0", bron === "autoscout" && "rounded-[4px]", className)}
    />
  );
}

const datumTekst = (iso?: string) =>
  iso ? new Intl.DateTimeFormat("nl-BE", { month: "long", year: "numeric" }).format(new Date(iso)) : undefined;

/**
 * Eén review: maximaal 2 lijnen zichtbaar, de rest wordt ingekort met "…".
 * Is de tekst langer, dan verschijnt "Lees meer" en opent de volledige review in een popup.
 */
export function ReviewKaart({
  review,
  donker = false,
  glas = false,
  compact = false,
  volgorde,
  className,
}: {
  review: Review;
  /** Plaats in de rij: de kleur van de initialen wisselt af in de logokleuren */
  volgorde?: number;
  donker?: boolean;
  /** Blauw glas (op een donkerblauwe achtergrond) */
  glas?: boolean;
  /** Kleiner (op de foto in de hero) */
  compact?: boolean;
  className?: string;
}) {
  const tekstRef = useRef<HTMLQuoteElement>(null);
  const dialoogRef = useRef<HTMLDialogElement>(null);
  const [ingekort, setIngekort] = useState(false);

  // Meten of de tekst meer dan 2 lijnen nodig heeft (ook na het herschalen van het venster)
  useEffect(() => {
    const el = tekstRef.current;
    if (!el) return;
    const meet = () => setIngekort(el.scrollHeight > el.clientHeight + 1);
    meet();
    const waarnemer = new ResizeObserver(meet);
    waarnemer.observe(el);
    return () => waarnemer.disconnect();
  }, [review.tekst]);

  // De popup staat pas in de pagina wanneer ze geopend wordt (de reviewbanners tonen honderden kaarten: anders
  // honderden verborgen popups in de HTML, wat de pagina zwaar en traag maakte)
  const [toon, setToon] = useState(false);
  useEffect(() => {
    if (toon && !dialoogRef.current?.open) dialoogRef.current?.showModal();
  }, [toon]);
  const open = () => setToon(true);
  const sluit = () => dialoogRef.current?.close();

  return (
    <figure
      className={cn(
        "flex h-full flex-col rounded-2xl border",
        compact ? "gap-2 rounded-xl p-3.5" : "gap-4 p-5",
        glas
          ? "review-glas text-white [--kleur-tekst-2:rgb(255_255_255_/_0.7)]"
          : donker
          ? "border-lijn-donker bg-black/80 text-white backdrop-blur-sm"
          : // ook in een donkere zone (hero): de grijstinten van een witte achtergrond gebruiken
            "border-lijn bg-white text-black [--kleur-tekst-2:var(--color-tekst-2)] [--kleur-link:var(--color-link)]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5">
          <Initialen naam={review.naam} volgorde={volgorde} className={compact ? "size-6 text-[0.625rem]" : undefined} />
          <Sterren aantal={review.sterren} className={compact ? "[&_svg]:size-3.5" : undefined} />
        </span>
        <BronLogo bron={review.bron} className={compact ? "size-4" : undefined} />
      </div>
      <blockquote ref={tekstRef} className={cn("line-clamp-2", compact ? "text-[0.8125rem] leading-5" : "t-body")}>
        {review.tekst}
      </blockquote>
      <div className="mt-auto flex items-center justify-between gap-4">
        <figcaption className={cn("font-[650] text-[var(--kleur-tekst-2)]", compact ? "text-xs" : "t-klein")}>{review.naam}</figcaption>
        {ingekort && (
          <KnopSecundair onClick={open} aria-haspopup="dialog">
            Lees meer
          </KnopSecundair>
        )}
      </div>

      {/* Popup met de volledige review */}
      {toon && (
      <dialog
        ref={dialoogRef}
        aria-label={`Review van ${review.naam}`}
        onClose={() => setToon(false)}
        onClick={(e) => e.target === dialoogRef.current && sluit()}
        className="review-dialoog m-auto w-[min(40rem,calc(100vw-2rem))] rounded-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto bg-white p-0 text-black"
      >
        <div className="relative p-6 sm:p-8">
          <button
            type="button"
            onClick={sluit}
            aria-label="Sluiten"
            className="absolute top-3 right-3 inline-flex size-11 items-center justify-center rounded-full hover:bg-papier"
          >
            <IconKruis className="size-5" />
          </button>
          <div className="flex items-center gap-3 pr-12">
            <Initialen naam={review.naam} volgorde={volgorde} className="size-9 text-xs" />
            <Sterren aantal={review.sterren} />
            <BronLogo bron={review.bron} />
          </div>
          <p className="t-body mt-5 whitespace-pre-line">{review.tekst}</p>
          <p className="t-klein mt-5 font-[650] text-tekst-2">
            {review.naam}
            <span className="font-normal">
              {" "}
              · review op {bronNaam[review.bron]}
              {review.datum && <> · {datumTekst(review.datum)}</>}
            </span>
          </p>

          <div className="mt-8 border-t border-lijn pt-6">
            <p className="t-klein mb-3 italic text-tekst-2">Ook een tevreden klant worden?</p>
            <Knop href="/contact/#formulier">Neem contact met ons op</Knop>
          </div>
        </div>
      </dialog>
      )}
    </figure>
  );
}

/**
 * Automatische, oneindige scroller met alle reviews (hero van de homepagina), van rechts naar links.
 * Pauzeert bij hover, toetsenbordfocus en een open popup.
 * Bij "beperk beweging" staat de lijst stil en kun je zelf scrollen.
 *
 * Met `sleepbaar`: de lijst wordt door JavaScript bewogen in plaats van CSS, en je kunt hem met de muis of je vinger
 * verslepen (met naloop); na het loslaten loopt hij vanzelf verder. Een klik op "Lees meer" blijft werken, behalve
 * na het slepen. Bij "beperk beweging" loopt hij niet vanzelf, maar slepen kan wel.
 */
const MAX_IN_BAND = 30;

export function ReviewScroller({
  reviews,
  className,
  compact = false,
  glas = false,
  sleepbaar = false,
}: {
  reviews: Review[];
  className?: string;
  compact?: boolean;
  /** Kaarten in blauw glas */
  glas?: boolean;
  /** Zelf verslepen met muis of vinger */
  sleepbaar?: boolean;
}) {
  const kaderRef = useRef<HTMLDivElement>(null);
  const baanRef = useRef<HTMLDivElement>(null);
  const lijstRef = useRef<HTMLUListElement>(null);
  // Snelheid: ±6 s per review, zodat lange en korte lijsten even rustig bewegen
  const seconden = Math.max(Math.min(reviews.length, MAX_IN_BAND) * 6, 24);

  useEffect(() => {
    if (!sleepbaar) return;
    const kader = kaderRef.current;
    const baan = baanRef.current;
    const lijst = lijstRef.current;
    if (!kader || !baan || !lijst) return;
    const rustig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x = 0; // verschuiving in px (negatief = naar links)
    let snelheid = 0; // naloop na het slepen (px/ms)
    let vorige = performance.now();
    let raf = 0;
    let hover = false;
    let sleep: { id: number; startX: number; startPos: number; laatsteX: number; laatsteT: number; bewogen: boolean } | null = null;
    let klikBlokkeren = false;

    const breedte = () => lijst.offsetWidth; // één volledige lijst (incl. tussenruimte)
    const zet = () => {
      const b = breedte();
      if (b > 0) x = ((x % b) - b) % b; // altijd tussen -b en 0: naadloze lus
      baan.style.transform = `translate3d(${x}px,0,0)`;
    };
    const gepauzeerd = () => hover || kader.contains(document.activeElement) || !!kader.querySelector("dialog[open]");

    const stap = (nu: number) => {
      const dt = Math.min(64, nu - vorige);
      vorige = nu;
      // Uit beeld (zie LusPauze): niets bewegen of tekenen
      if (!sleep && kader.hasAttribute("data-lus-uit")) {
        raf = requestAnimationFrame(stap);
        return;
      }
      if (!sleep) {
        if (Math.abs(snelheid) > 0.01) {
          // naloop, zacht uitlopend
          x += snelheid * dt;
          snelheid *= Math.pow(0.94, dt / 16);
        } else if (!rustig && !gepauzeerd()) {
          x -= (breedte() / (seconden * 1000)) * dt;
        }
        zet();
      }
      raf = requestAnimationFrame(stap);
    };
    raf = requestAnimationFrame(stap);

    const neer = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary) return;
      sleep = { id: e.pointerId, startX: e.clientX, startPos: x, laatsteX: e.clientX, laatsteT: performance.now(), bewogen: false };
      snelheid = 0;
    };
    const beweeg = (e: PointerEvent) => {
      if (!sleep || e.pointerId !== sleep.id) return;
      const dx = e.clientX - sleep.startX;
      if (!sleep.bewogen && Math.abs(dx) > 6) {
        sleep.bewogen = true;
        try {
          kader.setPointerCapture(e.pointerId);
        } catch {
          /* de aanraking is al voorbij (bv. geannuleerd): gewoon verder slepen zonder vangen */
        }
        kader.classList.add("sleept");
      }
      if (!sleep.bewogen) return;
      const nu = performance.now();
      const v = (e.clientX - sleep.laatsteX) / Math.max(1, nu - sleep.laatsteT);
      snelheid = snelheid * 0.6 + v * 0.4;
      sleep.laatsteX = e.clientX;
      sleep.laatsteT = nu;
      x = sleep.startPos + dx;
      zet();
    };
    const los = (e: PointerEvent) => {
      if (!sleep || e.pointerId !== sleep.id) return;
      if (sleep.bewogen) {
        klikBlokkeren = true;
        // Te oude beweging telt niet als zwaai
        if (performance.now() - sleep.laatsteT > 80) snelheid = 0;
        snelheid = Math.max(-3, Math.min(3, snelheid));
      }
      const wasSlepen = sleep.bewogen;
      sleep = null;
      kader.classList.remove("sleept");
      vorige = performance.now();
      // Na het slepen draait de band vanzelf verder zoals ervoor: niet blijven pauzeren omdat de muis er nog boven
      // hangt of omdat een kaartje de focus kreeg (pas bij een volgende keer erover bewegen pauzeert hij weer)
      if (wasSlepen) {
        hover = false;
        const actief = document.activeElement;
        if (actief instanceof HTMLElement && kader.contains(actief)) actief.blur();
      }
    };
    // Na het slepen geen klik op een kaart ("Lees meer")
    const klik = (e: MouseEvent) => {
      if (klikBlokkeren) {
        e.preventDefault();
        e.stopPropagation();
        klikBlokkeren = false;
      }
    };
    const pijlNeer = (e: PointerEvent) => {
      if (e.pointerType === "mouse") klikBlokkeren = false;
    };
    // Pauzeren met de muis erboven (om te lezen); een aanraking telt niet als "erboven"
    const binnen = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && !sleep) hover = true;
    };
    const buiten = () => (hover = false);

    kader.addEventListener("pointerdown", pijlNeer, true);
    kader.addEventListener("pointerdown", neer);
    kader.addEventListener("pointermove", beweeg);
    kader.addEventListener("pointerup", los);
    kader.addEventListener("pointercancel", los);
    kader.addEventListener("click", klik, true);
    kader.addEventListener("pointerenter", binnen);
    kader.addEventListener("pointerleave", buiten);
    return () => {
      cancelAnimationFrame(raf);
      kader.removeEventListener("pointerdown", pijlNeer, true);
      kader.removeEventListener("pointerdown", neer);
      kader.removeEventListener("pointermove", beweeg);
      kader.removeEventListener("pointerup", los);
      kader.removeEventListener("pointercancel", los);
      kader.removeEventListener("click", klik, true);
      kader.removeEventListener("pointerenter", binnen);
      kader.removeEventListener("pointerleave", buiten);
    };
  }, [sleepbaar, seconden]);

  if (reviews.length === 0) return null;
  // Maximaal 30 reviews in de band (de lijst staat er twee keer in voor de lus): met alle 127 was de bewegende strook
  // ± 60.000 px breed, wat op gsm veel geheugen vroeg. In de grote reviewsectie blijven alle reviews te lezen.
  const getoond = reviews.slice(0, MAX_IN_BAND);
  const lijst = (kopie: boolean) => (
    <ul
      ref={kopie ? undefined : lijstRef}
      className="review-scroller-lijst"
      aria-hidden={kopie || undefined}
      // De kopie is enkel visueel (voor de naadloze lus): niet focusbaar. Bij slepen blijft ze klikbaar ("Lees meer").
      {...(kopie && !sleepbaar ? { inert: true } : {})}
    >
      {getoond.map((r, i) => (
        <li key={i} className="review-scroller-item">
          <ReviewKaart review={r} volgorde={i} compact={compact} glas={glas} />
        </li>
      ))}
    </ul>
  );
  return (
    <div
      ref={kaderRef}
      className={cn("review-scroller", compact && "review-scroller-compact", sleepbaar && "review-scroller-sleep", className)}
      style={{ "--duur": `${seconden}s` } as React.CSSProperties}
    >
      <div ref={baanRef} className="review-scroller-baan">
        {lijst(false)}
        {lijst(true)}
      </div>
    </div>
  );
}
