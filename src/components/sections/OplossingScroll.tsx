"use client";

import { Beeld } from "@/components/ui/Beeld";
import { useEffect, useRef } from "react";
import { asset } from "@/lib/utils";

/** Ware maat van de foto (bmw-embleem-cartist-1400.webp) */
const FOTO_B = 1400;
const FOTO_H = 1866;

/**
 * "CARTIST TOONT DAT HET ANDERS KAN" — scrollanimatie met één foto.
 *
 * Desktop: tekst links, foto rechts in een vak.
 *  1. Verschijnen (terwijl de sectie in beeld schuift): het vak groeit van onder naar boven open.
 *  2. Verder scrollen (de sectie blijft staan): de foto groeit uit tot over de volledige sectie en de tekst schuift
 *     naar links uit beeld.
 * Gsm en tablet (aanraakscherm): geen scrollanimatie; titel boven de foto, body eronder.
 *
 * Werking: de foto groeit mee van de vorm van het vak (gemeten op een lege plaatshouder) naar de hele (vastgezette)
 * sectie; zo is ze in het vak niet extra ingezoomd. Ze wordt enkel geschaald, verschoven en bijgesneden (clip-path),
 * wat de grafische chip doet: geen nieuwe opmaak per schermbeeld (zie ook "OPLOSSING" in globals.css). Zonder JavaScript of bij "beperk beweging" staat de foto
 * gewoon in haar vak.
 */
export function OplossingScroll({ titel, tekst, overgang }: { titel: string; tekst: string; overgang: string }) {
  const sectieRef = useRef<HTMLElement>(null);
  const podiumRef = useRef<HTMLDivElement>(null);
  const vakRef = useRef<HTMLDivElement>(null);
  const fotoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sectie = sectieRef.current!;
    const podium = podiumRef.current!;
    const vak = vakRef.current!;
    const foto = fotoRef.current!;
    const beeld = foto.firstElementChild as HTMLElement;
    const teksten = podium.querySelectorAll<HTMLElement>(".oplossing-titel, .oplossing-onder");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Gsm en tablet: geen scrollanimatie. De foto staat gewoon in haar vak, titel erboven en tekst eronder (het
    // vergroten haperde op gsm).
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
    sectie.dataset.scroll = "";

    const klem = (v: number) => Math.min(1, Math.max(0, v));
    let frame = 0;

    // Vorm van het vak t.o.v. het podium (opnieuw meten bij een andere schermgrootte)
    let W = 1;
    let H = 1;
    let rand = { boven: 0, rechts: 0, onder: 0, links: 0 };
    /** Schaal en plaats van de volledige foto in een vak, zoals object-fit: cover met object-position 50% 45% */
    const dek = (x: number, y: number, b: number, h: number) => {
      const s = Math.max(b / FOTO_B, h / FOTO_H);
      return { s, x: x + (b - FOTO_B * s) * 0.5, y: y + (h - FOTO_H * s) * 0.45 };
    };
    let vol = dek(0, 0, 1, 1);
    let vorige = "";
    const meet = () => {
      const p = podium.getBoundingClientRect();
      const v = vak.getBoundingClientRect();
      W = p.width;
      H = p.height;
      rand = { boven: v.top - p.top, rechts: p.right - v.right, onder: p.bottom - v.bottom, links: v.left - p.left };
      // De foto staat op haar grootste maat klaar; tijdens het groeien wordt ze enkel geschaald en verschoven
      vol = dek(0, 0, W, H);
      beeld.style.width = `${FOTO_B * vol.s}px`;
      beeld.style.height = `${FOTO_H * vol.s}px`;
      vorige = "";
    };

    const teken = () => {
      frame = 0;
      const r = sectie.getBoundingClientRect();
      const vh = window.innerHeight;
      // 1. Verschijnen: terwijl de bovenkant van de sectie van 85 % naar 15 % van het scherm schuift
      const verschijn = klem((vh * 0.85 - r.top) / (vh * 0.7));
      // 2. Groeien: tijdens het vastzetten (de sectie is hoger dan het scherm)
      const groei = klem(-r.top / Math.max(1, r.height - vh) / 0.85);
      const stand = `${verschijn.toFixed(4)} ${groei.toFixed(4)}`;
      if (stand === vorige) return; // niets veranderd (sectie niet in beeld): niets te doen
      vorige = stand;
      const k = 1 - groei;
      const boven = rand.boven * k;
      const rechts = rand.rechts * k;
      const onder = rand.onder * k;
      const links = rand.links * k;
      const hoog = H - boven - onder;
      const nu = dek(links, boven, W - links - rechts, hoog);
      foto.style.clipPath = `inset(${boven + (1 - verschijn) * hoog}px ${rechts}px ${onder}px ${links}px round ${1.5 * k}rem)`;
      beeld.style.transform = `translate3d(${nu.x}px, ${nu.y}px, 0) scale(${nu.s / vol.s})`;
      // Enkel op de teksten zelf (niet op het podium: dan moet de browser alles daarin opnieuw nakijken)
      for (const t of teksten) t.style.setProperty("--groei", groei.toFixed(4));
    };
    const plan = () => {
      if (!frame) frame = requestAnimationFrame(teken);
    };

    meet();
    teken();
    const waarnemer = new ResizeObserver(() => {
      meet();
      teken();
    });
    waarnemer.observe(podium);
    window.addEventListener("scroll", plan, { passive: true });
    return () => {
      waarnemer.disconnect();
      window.removeEventListener("scroll", plan);
      cancelAnimationFrame(frame);
      delete sectie.dataset.scroll;
    };
  }, []);

  const foto = (
    <Beeld
      src={asset("/images/cartist/bmw-embleem-cartist-1400.webp")}
      alt="BMW-embleem op de blauwe motorkap van een BMW, met de Cartist-sticker op de voorruit"
      fill
      sizes="100vw"
      className="object-cover object-[50%_45%]"
    />
  );

  return (
    <section ref={sectieRef} className="oplossing relative bg-white">
      <div ref={podiumRef} className="oplossing-podium relative overflow-hidden">
        {/* Foto over het hele podium, bijgesneden tot het vak (wordt groter bij het scrollen) */}
        <div ref={fotoRef} aria-hidden="true" className="oplossing-foto absolute inset-0">
          <div className="oplossing-beeld absolute top-0 left-0 size-full origin-top-left">{foto}</div>
        </div>

        <div className="mx-auto grid h-full w-full max-w-7xl grid-rows-[auto_1fr_auto] gap-6 px-4 pt-24 pb-10 sm:px-6 lg:grid-cols-12 lg:grid-rows-1 lg:items-center lg:gap-12 lg:px-8 lg:py-20">
          {/* Titel (gsm: boven de foto) */}
          <div className="oplossing-tekst oplossing-titel relative z-10 lg:col-span-5 lg:row-start-1">
            <h2 className="t-h1 text-balance">{titel}</h2>
            <div className="oplossing-body t-intro mt-6 hidden space-y-3 text-tekst-2 lg:block">
              <p>{tekst}</p>
              <p className="font-[650] text-black">{overgang}</p>
            </div>
          </div>

          {/* Plaatshouder: hier staat de foto in haar vak (zonder scrollanimatie ook echt de foto) */}
          <div ref={vakRef} className="oplossing-vak relative min-h-0 overflow-hidden rounded-3xl lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:h-[min(72svh,40rem)]">
            <div className="oplossing-vak-foto absolute inset-0">{foto}</div>
          </div>

          {/* Body (gsm: onder de foto) */}
          <div className="oplossing-tekst oplossing-onder relative z-10 t-intro space-y-3 text-tekst-2 lg:hidden">
            <p>{tekst}</p>
            <p className="font-[650] text-black">{overgang}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
