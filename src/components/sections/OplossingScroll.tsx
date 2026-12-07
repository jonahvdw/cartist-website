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
     * Gsm en tablet: dezelfde beweging, volledig door de grafische chip (niets wordt per scrollbeeld opnieuw getekend):
     * - de foto staat stil op de volle grootte van het podium en zoomt mee met een schaal (transform);
     * - een wit masker met een afgeronde opening (een vlak met een enorme witte box-shadow) bepaalt wat zichtbaar is;
     *   het masker schuift en schaalt van het vak naar (iets meer dan) het hele podium;
     * - een wit dek schuift bij het verschijnen omhoog (de foto gaat van onder naar boven open).
     * Voorheen veranderden de afmetingen of de uitsnede van de foto bij elk beeld: op gsm moest die telkens volledig
     * opnieuw getekend worden (haperen).
     */
    const aanraak = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    let vorm = { boven: 0, links: 0, vb: 1, vh: 1, b: 1, h: 1 };
    const beeld = () => fotoVak.querySelector("img");
    let masker: HTMLDivElement | null = null;
    let dek: HTMLDivElement | null = null;
    if (aanraak) {
      const laag = (extra: Partial<CSSStyleDeclaration>) => {
        const el = document.createElement("div");
        el.setAttribute("aria-hidden", "true");
        Object.assign(el.style, {
          position: "absolute",
          left: "0px",
          top: "0px",
          zIndex: "1",
          pointerEvents: "none",
          transformOrigin: "0 0",
          willChange: "transform",
          ...extra,
        });
        fotoVak.after(el);
        return el;
      };
      dek = laag({ background: "#fff" });
      masker = laag({ borderRadius: "24px", boxShadow: "0 0 0 300vmax #fff" });
      Object.assign(fotoVak.style, { top: "0px", right: "0px", bottom: "0px", left: "0px", borderRadius: "0px", clipPath: "none" });
      const img = beeld();
      if (img) img.style.willChange = "transform";
    }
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
      vorm = { boven: v.top - p.top, links: v.left - p.left, vb: v.width, vh: v.height, b: p.width, h: p.height };
      for (const el of [masker, dek]) if (el) Object.assign(el.style, { width: `${v.width}px`, height: `${v.height}px` });
    };

    const teken = () => {
      frame = 0;
      const r = sectie.getBoundingClientRect();
      const vh = window.innerHeight;
      // 1. Verschijnen: terwijl de bovenkant van de sectie van 85 % naar 15 % van het scherm schuift
      const verschijn = klem((vh * 0.85 - r.top) / (vh * 0.7));
      // 2. Groeien: tijdens het vastzetten (de sectie is hoger dan het scherm)
      const groei = klem(-r.top / Math.max(1, r.height - vh) / 0.85);
      // Tekst (titel en body schuiven weg) en desktopfoto: via CSS
      podium.style.setProperty("--verschijn", verschijn.toFixed(4));
      podium.style.setProperty("--groei", groei.toFixed(4));
      if (masker && dek) {
        // Opening: van het vak naar 12 % ruimer dan het podium (de afgeronde hoeken vallen dan buiten beeld)
        const m = 0.12;
        const lerp = (a: number, b: number) => a + (b - a) * groei;
        const x = lerp(vorm.links, -vorm.b * m);
        const y = lerp(vorm.boven, -vorm.h * m);
        const b = lerp(vorm.vb, vorm.b * (1 + 2 * m));
        const h = lerp(vorm.vh, vorm.h * (1 + 2 * m));
        masker.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(b / vorm.vb).toFixed(4)}, ${(h / vorm.vh).toFixed(4)})`;
        dek.style.transform = `translate3d(${vorm.links.toFixed(1)}px, ${(vorm.boven - verschijn * vorm.vh).toFixed(1)}px, 0)`;
        dek.style.visibility = verschijn >= 1 ? "hidden" : "";
        // Foto: vult de opening (zoals voorheen: in het vak niet extra ingezoomd)
        const zb = Math.min(b, vorm.b), zh = Math.min(h, vorm.h);
        const zx = Math.max(x, 0), zy = Math.max(y, 0);
        const schaal = Math.max(zb / vorm.b, zh / vorm.h);
        const img = beeld();
        if (img)
          img.style.transform = `translate3d(${(zx + zb / 2 - vorm.b / 2).toFixed(1)}px, ${(zy + zh / 2 - vorm.h / 2).toFixed(1)}px, 0) scale(${schaal.toFixed(4)})`;
      }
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
      masker?.remove();
      dek?.remove();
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
