"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { autoscoutScore, bronNaam, googleScore, type Review } from "@/data/review-basis";
import { cn } from "@/lib/utils";
import { Container, Strepen } from "@/components/ui/basis";
import { IconPijl, IconPijlLinks } from "@/components/ui/Icons";
import { BronLogo, Initialen, Sterren } from "./ReviewKaart";

/**
 * REVIEWSPOTLIGHT — premium reviewsectie (donkerblauw), onder "Cartist toont dat het anders kan".
 *
 * - Schakelaar: Google of AutoScout24. Google toont de officiële score (googleScore, zoals elders op de site),
 *   AutoScout24 de score die de klant opgaf (autoscoutScore) met het aantal aangeleverde reviews.
 * - Bovenaan één uitgelichte review (vaste grootte). Eronder ALLE andere reviews van die bron in één rij, even breed
 *   als de uitgelichte review en er exact op uitgelijnd (desktop 3, tablet 2 kaartjes in beeld).
 * - Pijltjes onder de rij én automatisch (7 s na elke wissel):
 *     → de eerste review van de rij wordt uitgelicht; alle andere schuiven één plaats naar links; de vorige uitgelichte
 *       komt achteraan in de rij.   ← precies omgekeerd.
 *   Een kaartje aanklikken haalt dat kaartje naar voren (de vorige uitgelichte gaat achteraan).
 * - Beweging (zie verplaats), zonder vervagen: eerst vergroot het meest linkse kaartje en schuift het naar de plaats
 *   van de uitgelichte review, terwijl de vorige uitgelichte naar rechts wegschuift. Pas daarna schuift de rij naadloos
 *   van rechts naar links op, met rechts een nieuwe review.
 *   Bij "beperk beweging": gewoon wisselen, niet automatisch.
 */
const INTERVAL = 7000;
const DUUR = 650; // ms: nieuwe uitgelichte naar boven, vorige naar rechts weg
const RIJ_DUUR = 500; // ms: daarna schuift de rij op
const RIJ_START = Math.round(DUUR * 0.55); // ms: de rij vertrekt al terwijl de nieuwe uitgelichte nog landt
const ZACHT = "cubic-bezier(0.65, 0, 0.35, 1)";
/** Aantal kaartjes vooraan in de rij dat gemeten en bewogen wordt (de rest is buiten beeld) */
const MEEBEWEGEN = 6;
const RIJ_STAP = 10;

type Bron = Review["bron"];
type Richting = "volgende" | "vorige";

const scoreVan = (b: Bron, aantal: number) =>
  b === "google"
    ? `${googleScore.score.replace(".", ",")} · ${googleScore.aantal} reviews`
    : `${autoscoutScore.score.replace(".", ",")} · ${aantal} reviews`;
const rustig = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ReviewSpotlight({
  reviews,
  titel = "Wat onze klanten zeggen",
  label = "Reviews",
  vanWit = false,
}: {
  reviews: Review[];
  titel?: string;
  label?: string;
  /** Bovenaan zacht overlopen van de witte sectie erboven */
  vanWit?: boolean;
}) {
  const perBron = (b: Bron) => reviews.filter((r) => r.bron === b);
  const [bron, zetBron] = useState<Bron>("google");
  const lijst = perBron(bron);
  // Volgorde als lijst met indexen: [uitgelicht, rij…]
  const [volgorde, setVolgorde] = useState<number[]>(() => perBron("google").map((_, i) => i));
  const volgordeRef = useRef(volgorde);
  useLayoutEffect(() => {
    volgordeRef.current = volgorde;
  }, [volgorde]);
  const [open, setOpen] = useState(false);
  const openRef = useRef(open);
  useLayoutEffect(() => {
    openRef.current = open;
  }, [open]);
  // Hoeveel kaartjes van de rij er in de pagina staan: eerst RIJ_STAP, en telkens RIJ_STAP meer zodra je naar het einde
  // schuift (alle reviews blijven bereikbaar, maar elke wissel blijft licht)
  const [aantalInRij, setAantalInRij] = useState(RIJ_STAP);
  const rijRef = useRef<HTMLUListElement>(null);
  const figuurRef = useRef<HTMLElement>(null);
  const inhoudRef = useRef<HTMLDivElement>(null);
  const bezig = useRef(false);

  /**
   * Nieuwe volgorde zetten, in één beweging:
   * 1. De nieuwe uitgelichte review (bij → het meest linkse kaartje onderaan) vergroot en schuift van zijn plek in de
   *    rij naar de plaats van de uitgelichte review. De tekst blijft zichtbaar, er vervaagt niets.
   * 2. De vorige uitgelichte review schuift naar rechts weg (binnen de rand van het uitgelichte vak).
   * 3. Daarna (pas als de nieuwe bovenaan staat) schuift de rij naadloos één plaats op (→: van rechts naar links, met
   *    rechts een nieuwe review die binnenschuift).
   */
  /**
   * ← Exact de omgekeerde beweging van →:
   * 1. Eerst schuift de rij één plaats naar rechts (links komt een lege plek vrij, rechts verdwijnt een kaartje).
   * 2. Daarna verkleint de uitgelichte review en zakt ze in die lege plek, terwijl de vorige uitgelichte review van
   *    rechts terug het vak in schuift.
   */
  const terug = (nieuw: number[], oud: number[], rij: HTMLUListElement, figuur: HTMLElement) => {
    const eerste = () => Array.from(rij.children).slice(0, MEEBEWEGEN) as HTMLElement[];
    const kaartjes = eerste();
    const stap = kaartjes.length > 1 ? kaartjes[1].offsetLeft - kaartjes[0].offsetLeft : rij.clientWidth / 3;
    const vak = figuur.getBoundingClientRect();
    const stijl = getComputedStyle(figuur);

    // De huidige uitgelichte review als kopie op haar plaats: die verkleint straks naar de rij
    const krimp = figuur.cloneNode(true) as HTMLElement;
    Object.assign(krimp.style, {
      position: "absolute", // op de pagina, zodat de kopie meescrolt
      left: `${vak.left + window.scrollX}px`,
      top: `${vak.top + window.scrollY}px`,
      width: `${vak.width}px`,
      height: `${vak.height}px`,
      margin: "0",
      zIndex: "5",
      pointerEvents: "none",
      transformOrigin: "0 0",
      willChange: "transform",
      color: stijl.color,
      fontFamily: stijl.fontFamily,
    });
    document.body.appendChild(krimp);

    // ——— Wissel ———
    rij.style.scrollSnapType = "none";
    flushSync(() => {
      setOpen(false);
      setVolgorde(nieuw);
    });
    rij.scrollLeft = 0;
    const kaartjesNa = eerste();
    const plek = kaartjesNa[0]; // hier landt de verkleinende review
    const doel = plek?.getBoundingClientRect();

    // 1. Rij: elk kaartje schuift één plaats naar rechts (van zijn oude naar zijn nieuwe plek)
    const oudePlek = new Map(oud.slice(1).map((x, k) => [String(x), k]));
    kaartjesNa.forEach((el, nieuwePlek) => {
      if (el === plek) return;
      const was = oudePlek.get(el.dataset.sleutel!);
      const plaatsen = was !== undefined ? was - nieuwePlek : -1;
      const dx = Math.max(-1, Math.min(1, plaatsen)) * stap;
      if (Math.abs(dx) > 0.5)
        el.animate([{ transform: `translateX(${dx}px)` }, { transform: "translateX(0)" }], { duration: RIJ_DUUR, easing: ZACHT });
    });
    // 2a. De uitgelichte review verkleint en zakt in de lege plek, exact tot de maat van het kaartje. In het laatste
    //     stuk van de beweging gaat ze vloeiend over in het echte kaartje (geen sprong op het einde).
    const naarRij = doel
      ? `translate(${doel.left - vak.left}px, ${doel.top - vak.top}px) scale(${doel.width / vak.width})`
      : "translate(0, 40px) scale(0.3)";
    // Eén schaal (niet apart in breedte en hoogte): de tekst wordt niet uitgerekt. De kopie vloeit weg terwijl het echte
    // kaartje eronder verschijnt; de rij is dan al bijna op haar plaats (beide stappen lopen in elkaar over).
    const tijd = { duration: DUUR, delay: Math.round(RIJ_DUUR * 0.45), easing: ZACHT };
    krimp
      .animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 1 },
          { opacity: 0.6, offset: 0.25 },
          { opacity: 0, offset: 0.55 },
          { transform: naarRij, opacity: 0 },
        ],
        { ...tijd, fill: "forwards" },
      )
      .finished.finally(() => krimp.remove());
    // Het echte kaartje: onzichtbaar tot de overgang, dan vloeiend zichtbaar onder de landende kopie
    plek?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1, offset: 0.85 }, { opacity: 1 }], { ...tijd, fill: "backwards" });

    // 2b. De vorige uitgelichte schuift van rechts terug het vak in (binnen de rand van het vak)
    inhoudRef.current?.animate(
      [
        { transform: "translateX(100%)", opacity: 0 },
        { opacity: 0.4, offset: 0.45 },
        { transform: "translateX(0)", opacity: 1 },
      ],
      { duration: DUUR, delay: tijd.delay, easing: ZACHT, fill: "backwards" },
    );

    window.setTimeout(() => {
      rij.style.scrollSnapType = "";
      bezig.current = false;
    }, tijd.delay + DUUR + 30);
  };
  const terugRef = useRef(terug);
  useLayoutEffect(() => {
    terugRef.current = terug;
  });

  const schuif = useCallback((nieuw: number[], richting: Richting) => {
    const oud = volgordeRef.current;
    if (bezig.current || nieuw[0] === oud[0]) return;
    const rij = rijRef.current;
    const figuur = figuurRef.current;
    if (rustig() || !rij || !figuur) {
      setOpen(false);
      setVolgorde(nieuw);
      return;
    }
    bezig.current = true;
    if (richting === "vorige") return terugRef.current(nieuw, oud, rij, figuur);

    // ——— Meten vóór de wissel ———
    const rijVak = rij.getBoundingClientRect();
    const eerste = () => Array.from(rij.children).slice(0, MEEBEWEGEN) as HTMLElement[];
    const kaartjes = eerste();
    const stap = kaartjes.length > 1 ? kaartjes[1].offsetLeft - kaartjes[0].offsetLeft : rijVak.width / 3;
    const kaartBreedte = kaartjes[0]?.getBoundingClientRect().width ?? rijVak.width / 3;
    const inBeeld = (r: DOMRect) => r.right > rijVak.left - 1 && r.left < rijVak.right + stap;
    // Vanwaar komt de nieuwe uitgelichte? Het zichtbare kaartje, anders de rechterrand van de rij
    const gekozen = kaartjes.find((el) => el.dataset.sleutel === String(nieuw[0]));
    const gekozenRect = gekozen?.getBoundingClientRect();
    const van =
      gekozenRect && inBeeld(gekozenRect) ? gekozenRect : new DOMRect(rijVak.right - kaartBreedte, rijVak.top, kaartBreedte, rijVak.height);
    const vakVoor = figuur.getBoundingClientRect();

    // De vorige uitgelichte review als kopie in een venster op de plaats van het vak: schuift naar rechts weg
    const venster = document.createElement("div");
    // In de sectie zelf (absoluut t.o.v. de sectie, scrolt mee) en ónder de nieuwe uitgelichte review (z 4 < 5):
    // de nieuwe review groeit over de wegschuivende heen, nooit eronder
    const sectie = (figuur.closest("section") as HTMLElement | null) ?? document.body;
    const sectieVak = sectie.getBoundingClientRect();
    Object.assign(venster.style, {
      position: "absolute",
      left: `${vakVoor.left - sectieVak.left}px`,
      top: `${vakVoor.top - sectieVak.top}px`,
      width: `${vakVoor.width}px`,
      height: `${vakVoor.height}px`,
      overflow: "hidden",
      borderRadius: "1.5rem",
      zIndex: "4",
      pointerEvents: "none",
    });
    const kopie = figuur.cloneNode(true) as HTMLElement;
    // De kopie staat buiten de sectie: tekstkleur en lettertype van het origineel meegeven (anders zwarte naam)
    const stijl = getComputedStyle(figuur);
    Object.assign(kopie.style, {
      margin: "0",
      width: "100%",
      height: "100%",
      willChange: "transform",
      color: stijl.color,
      fontFamily: stijl.fontFamily,
    });
    venster.appendChild(kopie);
    sectie.appendChild(venster);

    // ——— Wissel ———
    // Tijdens de beweging niet vastklikken op een kaartje: anders scrolt de browser mee met de verschoven kaartjes
    // en is de verschuiving onzichtbaar
    rij.style.scrollSnapType = "none";
    flushSync(() => {
      setOpen(false);
      setVolgorde(nieuw);
    });
    rij.scrollLeft = 0;
    const vakNa = figuur.getBoundingClientRect();

    // 2. Vorige uitgelichte: naar rechts weg
    // (vervaagt mee: de nieuwe uitgelichte is half doorzichtig glas, de vorige mag er niet doorheen schemeren)
    kopie
      .animate(
        [
          { transform: "translateX(0)", opacity: 1 },
          { opacity: 0.35, offset: 0.4 },
          { transform: "translateX(100%)", opacity: 0 },
        ],
        { duration: DUUR, easing: ZACHT, fill: "forwards" },
      )
      .finished.finally(() => venster.remove());

    // 1. Nieuwe uitgelichte: groeit en schuift van zijn plek in de rij naar het vak (boven de wegschuivende).
    //    Enkel transform, clip-path en opacity (geen breedte, witruimte of lettergrootte per beeld: dat liet de browser
    //    elke frame de tekst opnieuw opmaken en haperde). Het vak start exact op de maat van het kaartje (verschuiving +
    //    uitsnede) en groeit open. Daarin ligt eerst een kopie van het kaartje zelf (op zijn eigen maat), die wegvloeit
    //    terwijl het vak opengaat; daarna verschijnt de volledige review meteen op volle grootte (geen tekst die groeit en
    //    geen twee teksten door elkaar).
    const tijd = { duration: DUUR, easing: ZACHT };
    const rechts = Math.max(0, vakNa.width - van.width);
    const onder = Math.max(0, vakNa.height - van.height);
    figuur.style.zIndex = "5";
    figuur.style.willChange = "transform, clip-path";
    const inhoud = inhoudRef.current;
    if (inhoud) {
      inhoud.style.willChange = "transform, opacity";
      inhoud
        .animate(
          [
            { opacity: 0, transform: "translateY(12px)" },
            { opacity: 0, transform: "translateY(12px)", offset: 0.45 },
            { opacity: 1, transform: "translateY(0)" },
          ],
          tijd,
        )
        .finished.finally(() => (inhoud.style.willChange = ""));
    }
    const kaartKnop = gekozenRect && inBeeld(gekozenRect) ? (gekozen?.firstElementChild as HTMLElement | null) : null;
    if (kaartKnop) {
      const kaart = kaartKnop.cloneNode(true) as HTMLElement;
      kaart.removeAttribute("aria-label");
      kaart.setAttribute("aria-hidden", "true");
      kaart.tabIndex = -1;
      Object.assign(kaart.style, {
        position: "absolute",
        left: "0",
        top: "0",
        width: `${van.width}px`,
        height: `${van.height}px`,
        zIndex: "20",
        pointerEvents: "none",
        willChange: "opacity",
      });
      figuur.appendChild(kaart);
      kaart
        .animate(
          [
            { opacity: 1 },
            { opacity: 1, offset: 0.12 },
            { opacity: 0, offset: 0.45 },
            { opacity: 0 },
          ],
          { ...tijd, fill: "forwards" },
        )
        .finished.finally(() => kaart.remove());
    }
    figuur
      .animate(
        [
          {
            transform: `translate(${van.left - vakNa.left}px, ${van.top - vakNa.top}px)`,
            clipPath: `inset(0px ${rechts}px ${onder}px 0px round 16px)`,
          },
          { transform: "translate(0px, 0px)", clipPath: "inset(0px 0px 0px 0px round 24px)" },
        ],
        tijd,
      )
      .finished.finally(() => {
        figuur.style.zIndex = "";
        figuur.style.willChange = "";
      });

    // 3. Rij: pas wanneer de nieuwe uitgelichte bovenaan staat, schuift de rij op. Tot dan blijft elk kaartje op zijn
    //    oude plek staan (fill: backwards); daarna schuift het naar zijn nieuwe plek, nieuwe kaartjes schuiven mee binnen.
    //    De verschuiving volgt uit de volgorde zelf (oude plek − nieuwe plek in de rij), niet uit metingen.
    const oudePlek = new Map(oud.slice(1).map((x, k) => [String(x), k]));
    eerste().forEach((el, nieuwePlek) => {
      const was = oudePlek.get(el.dataset.sleutel!);
      const plaatsen = was !== undefined ? was - nieuwePlek : richting === "volgende" ? 1 : -1;
      const dx = Math.max(-1, Math.min(1, plaatsen)) * stap;
      if (Math.abs(dx) > 0.5)
        el.animate([{ transform: `translateX(${dx}px)` }, { transform: "translateX(0)" }], {
          duration: RIJ_DUUR,
          delay: RIJ_START,
          easing: ZACHT,
          fill: "backwards",
        });
    });
    rij.scrollLeft = 0;
    window.setTimeout(() => {
      rij.style.scrollSnapType = "";
      bezig.current = false;
    }, Math.max(DUUR, RIJ_START + RIJ_DUUR) + 30);
  }, []);

  /**
   * Wissel starten. Staat de uitgelichte review opengeklapt ("Lees meer")? Dan klapt ze eerst vloeiend in tot haar
   * gewone hoogte, en pas daarna volgt de verschuiving.
   */
  const verplaats = useCallback(
    (nieuw: number[], richting: Richting) => {
      const figuur = figuurRef.current;
      if (bezig.current || nieuw[0] === volgordeRef.current[0]) return;
      if (!openRef.current || !figuur || rustig()) return schuif(nieuw, richting);

      bezig.current = true;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const doel = (window.matchMedia("(min-width: 640px)").matches ? 21 : 23) * rem;
      const van = figuur.getBoundingClientRect().height;
      const inklappen = figuur.animate([{ height: `${van}px` }, { height: `${doel}px` }], {
        duration: Math.min(500, Math.max(250, (van - doel) * 0.8)),
        easing: ZACHT,
        fill: "forwards",
      });
      const verder = () => {
        // Ingeklapt: dichtgeklapte inhoud tonen (zelfde hoogte), animatie loslaten en de verschuiving starten
        flushSync(() => setOpen(false));
        inklappen.cancel();
        bezig.current = false;
        schuif(nieuw, richting);
      };
      inklappen.finished.then(verder, verder);
    },
    [schuif],
  );

  /** → de eerste van de rij wordt uitgelicht, de vorige uitgelichte gaat achteraan */
  const volgende = useCallback(() => {
    const v = volgordeRef.current;
    if (v.length > 1) verplaats([...v.slice(1), v[0]], "volgende");
  }, [verplaats]);

  /** ← omgekeerd: de laatste wordt uitgelicht, de vorige uitgelichte wordt de eerste van de rij */
  const vorige = useCallback(() => {
    const v = volgordeRef.current;
    if (v.length > 1) verplaats([v[v.length - 1], ...v.slice(0, -1)], "vorige");
  }, [verplaats]);

  /** Kaartje op plaats p in de rij (0 = eerste) naar voren; de vorige uitgelichte gaat achteraan */
  const kies = (p: number) => {
    const v = volgordeRef.current;
    const gekozen = v[p + 1];
    verplaats([gekozen, ...v.slice(1).filter((x) => x !== gekozen), v[0]], "volgende");
  };

  const setBron = (b: Bron) => {
    if (b === bron || bezig.current) return;
    zetBron(b);
    setVolgorde(perBron(b).map((_, i) => i));
    setAantalInRij(RIJ_STAP);
    setOpen(false);
    rijRef.current?.scrollTo({ left: 0 });
  };

  // Automatisch rouleren: telkens INTERVAL na de laatste wissel (ook na een klik begint het opnieuw te tellen).
  // Enkel stil terwijl een review opengeklapt is of het tabblad niet zichtbaar is.
  useEffect(() => {
    if (rustig() || lijst.length < 2 || open) return;
    let klok = 0;
    const tik = () => {
      if (document.hidden) {
        klok = window.setTimeout(tik, 1000);
        return;
      }
      volgende();
    };
    klok = window.setTimeout(tik, INTERVAL);
    return () => window.clearTimeout(klok);
  }, [volgorde, volgende, lijst.length, open]);

  const uitgelicht = lijst[volgorde[0]];
  const rij = volgorde
    .slice(1, 1 + aantalInRij)
    .map((i) => ({ i, r: lijst[i] }))
    .filter((x) => Boolean(x.r));
  const meerInRij = volgorde.length - 1 > aantalInRij;

  return (
    <section aria-label="Reviews van klanten" className={cn(
        "review-spotlight relative isolate overflow-hidden py-20 text-white sm:py-24 lg:py-28",
        vanWit && "review-spotlight-van-wit pt-44 sm:pt-52 lg:pt-60",
      )}>
      <Container>
        {/* Kop + schakelaar */}
        <div className="flex flex-col items-center gap-8 text-center">
          <div>
            <p className="t-bovenlabel flex items-center justify-center gap-3 text-link-donker">
              <Strepen className="h-3.5 w-[17px] shrink-0" />
              {label}
            </p>
            <h2 className="t-h1 mt-3 text-balance">{titel}</h2>
          </div>
          <div role="tablist" aria-label="Kies de bron van de reviews" className="inline-flex rounded-full border border-white/15 bg-white/5 p-1.5">
            {(["google", "autoscout"] as const).map((b) => {
              const actief = b === bron;
              return (
                <button
                  key={b}
                  type="button"
                  role="tab"
                  aria-selected={actief}
                  onClick={() => setBron(b)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-full py-2 pr-4 pl-2.5 text-left transition-colors duration-200",
                    actief ? "bg-white text-black" : "text-white/80 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <span className={cn("inline-flex size-8 items-center justify-center rounded-full", actief ? "bg-papier" : "bg-white")}>
                    <BronLogo bron={b} className="size-5" />
                  </span>
                  <span>
                    <span className="block text-sm leading-4 font-[650]">{bronNaam[b]}</span>
                    <span className={cn("block text-xs leading-4", actief ? "text-tekst-2" : "text-white/60")}>{scoreVan(b, perBron(b).length)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Uitgelichte review: vast vak; de inhoud schuift (spoor met de vorige en de nieuwe review) */}
        {uitgelicht && (
          <figure
            ref={figuurRef}
            aria-live="polite"
            className={cn(
              "review-uitgelicht relative mx-auto mt-12 max-w-4xl overflow-hidden rounded-3xl border border-white/15",
              open ? "min-h-[23rem] sm:min-h-[21rem]" : "h-[23rem] sm:h-[21rem]",
            )}
          >
            <span aria-hidden="true" className="pointer-events-none absolute -top-6 right-6 z-10 font-display text-[9rem] leading-none text-white/[0.06] sm:right-10">
              &ldquo;
            </span>
            <div ref={inhoudRef} className="h-full">
              <ReviewInhoud review={uitgelicht} volgorde={volgorde[0]} open={open} onOpen={() => setOpen((o) => !o)} />
            </div>
          </figure>
        )}

        {/* Alle andere reviews, in één rij (horizontaal schuifbaar), uitgelijnd op de uitgelichte review */}
        <ul
          ref={rijRef}
          className="review-rij mx-auto mt-6 flex max-w-4xl snap-x gap-3 overflow-x-auto pb-2"
          aria-label={`Alle reviews op ${bronNaam[bron]}`}
          onScroll={(e) => {
            const u = e.currentTarget;
            if (meerInRij && u.scrollLeft + u.clientWidth > u.scrollWidth - u.clientWidth) setAantalInRij((a) => a + RIJ_STAP);
          }}
        >
          {rij.map(({ i, r }, plaats) => (
            <li
              key={`${bron}-${i}`}
              data-sleutel={i}
              className="w-[85%] shrink-0 snap-start sm:w-[calc((100%-0.75rem)/2)] lg:w-[calc((100%-1.5rem)/3)]"
            >
              <button
                type="button"
                onClick={() => kies(plaats)}
                aria-label={`Toon de review van ${r.naam}`}
                className="flex h-full w-full cursor-pointer flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-4 text-left transition-colors duration-200 hover:border-white/25 hover:bg-white/[0.1]"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <Initialen naam={r.naam} volgorde={i} className="size-6 text-[0.625rem]" />
                    <Sterren aantal={r.sterren} maat={12} />
                  </span>
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-white">
                    <BronLogo bron={r.bron} className="size-4" />
                  </span>
                </span>
                <span className="line-clamp-2 text-[0.8125rem] leading-5 text-white/80">{r.tekst}</span>
                <span className="mt-auto text-xs font-[650] text-white/60">{r.naam}</span>
              </button>
            </li>
          ))}
        </ul>

        {/* Pijltjes onder de reviews */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={vorige}
            aria-label="Vorige review uitlichten"
            className="inline-flex size-12 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-colors hover:bg-white hover:text-black"
          >
            <IconPijlLinks className="size-5" />
          </button>
          <button
            type="button"
            onClick={volgende}
            aria-label="Volgende review uitlichten"
            className="inline-flex size-12 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-colors hover:bg-white hover:text-black"
          >
            <IconPijl className="size-5" />
          </button>
        </div>
      </Container>
    </section>
  );
}

/** Inhoud van het uitgelichte vak (één review); open/onOpen enkel voor de huidige review */
function ReviewInhoud({
  review,
  volgorde,
  open = false,
  onOpen,
}: {
  review: Review;
  /** Plaats van de review in de lijst (kleur van de initialen, zie Initialen) */
  volgorde?: number;
  open?: boolean;
  onOpen?: () => void;
}) {
  const tekstRef = useRef<HTMLParagraphElement>(null);
  const [lang, setLang] = useState(false);
  // Meten vóór het tekenen, zodat "Lees meer" niet een beeld later verschijnt (geen flikkering tijdens het schuiven)
  useLayoutEffect(() => {
    const el = tekstRef.current;
    if (el) setLang(el.scrollHeight > el.clientHeight + 2);
  }, [review.tekst]);

  return (
    <div className="flex h-full min-w-0 flex-1 basis-0 flex-col p-7 sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Initialen naam={review.naam} volgorde={volgorde} className="size-11 text-sm" />
          <div>
            <figcaption className="font-[650]">{review.naam}</figcaption>
            <Sterren aantal={review.sterren} className="mt-1" />
          </div>
        </div>
        <span className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-[650] text-black">
          <BronLogo bron={review.bron} className="size-4" />
          {bronNaam[review.bron]}
        </span>
      </div>
      <blockquote>
        <p ref={tekstRef} className={cn("t-intro mt-6 whitespace-pre-line text-white/90", !open && "line-clamp-5")}>
          {review.tekst}
        </p>
      </blockquote>
      {onOpen && (lang || open) && (
        <button
          type="button"
          onClick={onOpen}
          className="group/sec t-klein mt-auto inline-flex min-h-11 cursor-pointer items-center gap-1.5 self-start pt-3 font-[650] text-white"
        >
          <span className="underline decoration-1 underline-offset-4 group-hover/sec:decoration-2">{open ? "Minder tonen" : "Lees meer"}</span>
          <span aria-hidden="true" className="inline-block text-vermiljoen">
            {open ? "↑" : "↓"}
          </span>
        </button>
      )}
    </div>
  );
}
