"use client";

import { Beeld } from "@/components/ui/Beeld";
import { useEffect, useRef } from "react";
import { asset } from "@/lib/utils";

/**
 * "CARTIST TOONT DAT HET ANDERS KAN" — scrollanimatie met één foto.
 *
 * Desktop: tekst links, foto rechts in een vak.
 *  1. Verschijnen (terwijl de sectie in beeld schuift): het vak groeit van onder naar boven open.
 *  2. Verder scrollen (de sectie blijft staan): de foto groeit uit tot over de volledige sectie en de tekst schuift
 *     naar links uit beeld.
 * Gsm: titel boven de foto, body eronder; bij stap 2 schuift de titel naar boven en de body naar onder uit beeld.
 *
 * Werking: de foto groeit mee van de vorm van het vak (gemeten op een lege plaatshouder) naar de hele (vastgezette)
 * sectie; zo is ze in het vak niet extra ingezoomd. JavaScript zet twee getallen: --verschijn (0 → 1) en --groei (0 → 1); de rest
 * rekent CSS uit (zie "OPLOSSING" in globals.css). Zonder JavaScript of bij "beperk beweging" staat de foto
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
    const fotoVak = fotoRef.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    /*
     * Gsm en tablet: dezelfde beweging, maar zonder dat de opmaak bij elk scrollbeeld verandert. De foto staat op de
     * volle grootte van het podium; wat zichtbaar is bepaalt een uitsnede (clip-path) en het in-/uitzoomen een schaal
     * (transform, door de grafische chip). Voorheen veranderden positie en afmetingen van de foto bij elk beeld: de
     * browser moest dan telkens de opmaak herberekenen en de hele foto opnieuw schalen (haperen op gsm).
     */
    const aanraak = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    let vorm = { boven: 0, rechts: 0, onder: 0, links: 0, b: 1, h: 1 };
    const beeld = () => fotoVak.querySelector("img");
    sectie.dataset.scroll = "";

    const klem = (v: number) => Math.min(1, Math.max(0, v));
    let frame = 0;

    // Vorm van het vak t.o.v. het podium (opnieuw meten bij een andere schermgrootte)
    const meet = () => {
      const p = podium.getBoundingClientRect();
      const v = vak.getBoundingClientRect();
      podium.style.setProperty("--vak-boven", `${v.top - p.top}px`);
      podium.style.setProperty("--vak-rechts", `${p.right - v.right}px`);
      podium.style.setProperty("--vak-onder", `${p.bottom - v.bottom}px`);
      podium.style.setProperty("--vak-links", `${v.left - p.left}px`);
      vorm = { boven: v.top - p.top, rechts: p.right - v.right, onder: p.bottom - v.bottom, links: v.left - p.left, b: p.width, h: p.height };
    };

    const teken = () => {
      frame = 0;
      const r = sectie.getBoundingClientRect();
      const vh = window.innerHeight;
      // 1. Verschijnen: terwijl de bovenkant van de sectie van 85 % naar 15 % van het scherm schuift
      const verschijn = klem((vh * 0.85 - r.top) / (vh * 0.7));
      // 2. Groeien: tijdens het vastzetten (de sectie is hoger dan het scherm)
      const groei = klem(-r.top / Math.max(1, r.height - vh) / 0.85);
      if (aanraak) {
        // Vak (afgerond) dat van de plaatshouder naar het hele podium groeit; de foto erin schaalt mee
        const g = 1 - groei;
        const boven = vorm.boven * g;
        const rechts = vorm.rechts * g;
        const onder = vorm.onder * g;
        const links = vorm.links * g;
        const b = Math.max(1, vorm.b - links - rechts);
        const h = Math.max(1, vorm.h - boven - onder);
        const straal = 24 * g;
        fotoVak.style.clipPath = `inset(${(boven + (1 - verschijn) * h).toFixed(1)}px ${rechts.toFixed(1)}px ${onder.toFixed(1)}px ${links.toFixed(1)}px round ${straal.toFixed(1)}px)`;
        const schaal = Math.max(b / vorm.b, h / vorm.h);
        const img = beeld();
        if (img)
          img.style.transform = `translate3d(${(links + b / 2 - vorm.b / 2).toFixed(1)}px, ${(boven + h / 2 - vorm.h / 2).toFixed(1)}px, 0) scale(${schaal.toFixed(4)})`;
      } else {
        podium.style.setProperty("--verschijn", verschijn.toFixed(4));
        podium.style.setProperty("--groei", groei.toFixed(4));
      }
    };
    const plan = () => {
      if (!frame) frame = requestAnimationFrame(teken);
    };

    if (aanraak) {
      // Foto vast op de volle grootte van het podium (de CSS-variant met bewegende randen geldt dan niet)
      Object.assign(fotoVak.style, { top: "0px", right: "0px", bottom: "0px", left: "0px", borderRadius: "0px" });
      const img = beeld();
      if (img) img.style.willChange = "transform";
    }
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
      if (aanraak) {
        Object.assign(fotoVak.style, { top: "", right: "", bottom: "", left: "", borderRadius: "", clipPath: "" });
        const img = beeld();
        if (img) Object.assign(img.style, { transform: "", willChange: "" });
      }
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
          {foto}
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
