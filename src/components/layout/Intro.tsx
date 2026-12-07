"use client";

import { useEffect, useRef, useState } from "react";
import cartistScene from "./cartist-scene";

/**
 * LAADSCHERM (vector, 3 seconden) — scène uit Cartist-Huisstijl/Logo/Logo animatie/Cartist-Website-Vector.
 * Het BMW-embleem komt via lichtsporen binnen, draait en wordt het Cartist-logo. Alles is vector (SVG): scherp op elk
 * scherm, zonder beeld- of videobestand. De scène past zich zelf aan liggende en staande schermen aan.
 *
 * - Speelt bij elke (her)lading van de pagina (zie intro-script.ts), niet bij "beperk beweging".
 * - Elk schermbeeld wordt de scène op tijd t getekend (requestAnimationFrame); vanaf 2,26 s staat het logo stil.
 * - Landen (LANDEN): het vectorlogo uit de scène vliegt zelf naar het logo in de header (scherp, identiek aan het
 *   eindlogo). Intussen vervaagt de achtergrond en vloeit de hero al in (data-intro="landen"). Bij aankomst staat het
 *   exact op het headerlogo, dat in één keer overneemt.
 * - Klikken, tikken of Escape slaat het laadscherm over.
 */
const LANDEN = 2.32; // s: het logo staat volledig en stil in beeld
const VLUCHT = 650; // ms
// Plaats van het logo binnen het startbeeld van het headerlogo (zie LogoAnimatie.tsx)
const HEADERLOGO = { links: 0.0462, boven: 0.1685, breed: 0.9035, hoog: 0.6611 };

type Binding = { attr: string; naam: string; el?: Element };

export function Intro() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const podiumRef = useRef<HTMLDivElement>(null);
  const achtergrondRef = useRef<HTMLDivElement>(null);
  const [weg, setWeg] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    // Geen intro deze keer: de CSS houdt de overlay al verborgen
    if (html.dataset.intro !== "actief") return;

    const overlay = overlayRef.current!;
    const podium = podiumRef.current!;
    const achtergrond = achtergrondRef.current!;
    let gestopt = false;
    let frame = 0;
    let klok = 0;
    let begin: number | undefined;
    let geland = false;

    // ——— Scène opbouwen (zelfde werkwijze als het originele cartist-loader.js) ———
    const bindingen: Binding[] = [];
    let camera = cartistScene.camera(Math.max(innerWidth, 1), Math.max(innerHeight, 1));
    let vorige: Record<string, string | number> = cartistScene.state(camera, 0);
    let opnieuwMeten = false;
    podium.innerHTML = (cartistScene.art as string).replace(/([\w-]+)="\{(\w+)\}"/g, (_m, attr: string, naam: string) => {
      const i = bindingen.push({ attr, naam }) - 1;
      return `${attr}="${vorige[naam]}" data-bind-${i}=""`;
    });
    bindingen.forEach((b, i) => {
      b.el = podium.querySelector(`[data-bind-${i}]`) ?? undefined;
      b.el?.removeAttribute(`data-bind-${i}`);
    });
    const teken = (t: number) => {
      if (opnieuwMeten) {
        const { width, height } = podium.getBoundingClientRect();
        camera = cartistScene.camera(Math.max(width, 1), Math.max(height, 1));
        opnieuwMeten = false;
      }
      const waarden = cartistScene.state(camera, t) as Record<string, string | number>;
      for (const { el, attr, naam } of bindingen) {
        if (el && waarden[naam] !== vorige[naam]) el.setAttribute(attr, String(waarden[naam]));
      }
      vorige = waarden;
    };
    const herschaal = () => {
      opnieuwMeten = true;
    };
    window.addEventListener("resize", herschaal);

    const afsluiten = () => {
      if (gestopt) return;
      gestopt = true;
      cancelAnimationFrame(frame);
      clearTimeout(klok);
      document.body.style.overflow = "";
      if (geland) {
        // Na de landing: het vliegende logo staat exact op het headerlogo → in één keer overdragen, zonder overgang
        html.classList.add("intro-overdracht");
        html.dataset.intro = "klaar";
        setWeg(true);
        requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove("intro-overdracht")));
        return;
      }
      // Overgeslagen (klik/Escape) of mislukt: alles samen zacht laten vervagen
      html.dataset.intro = "klaar";
      overlay
        .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" })
        .finished.then(() => setWeg(true), () => setWeg(true));
    };
    const toets = (e: KeyboardEvent) => e.key === "Escape" && afsluiten();

    /** Het Cartist-logo (ring + woordbeeld) in de SVG: links, rechts en verticaal midden op het scherm */
    const logoInScene = () => {
      const ring = podium.querySelector('[clip-path="url(#cp-shape)"]')?.getBoundingClientRect();
      const woord = podium.querySelector('[clip-path="url(#cp-text)"] path')?.getBoundingClientRect();
      if (!ring || !woord || ring.width === 0) return null;
      return { links: ring.left, rechts: Math.max(ring.right, woord.right), midden: ring.top + ring.height / 2 };
    };

    /** Hetzelfde voor het logo in de header (uit de verhoudingen van het startbeeld van het headerlogo) */
    const logoInHeader = () => {
      const r = document.querySelector<HTMLImageElement>("[data-intro-doel] img")?.getBoundingClientRect();
      if (!r || r.width === 0) return null;
      const links = r.left + HEADERLOGO.links * r.width;
      return {
        links,
        rechts: links + HEADERLOGO.breed * r.width,
        midden: r.top + (HEADERLOGO.boven + HEADERLOGO.hoog / 2) * r.height,
      };
    };

    /**
     * Landen: het vectorlogo uit het laadscherm vliegt zelf naar de header (blijft dus scherp en identiek aan het
     * eindlogo). De rest van de scène (achtergrond) verdwijnt, de achtergrond vervaagt en de hero vloeit al in.
     * Bij aankomst staat het exact op het headerlogo en neemt dat in één keer over.
     */
    const landen = () => {
      if (gestopt || geland) return;
      geland = true;
      const van = logoInScene();
      const naar = logoInHeader();
      if (!van || !naar) {
        geland = false;
        return afsluiten();
      }
      // De hero mag nu al invloeien (onder het vervagende laadscherm); het headerlogo blijft nog verborgen
      html.dataset.intro = "landen";

      // Achtergrond van de scène zelf weg (de aparte achtergrondlaag vervaagt hieronder)
      const sceneAchtergrond = podium.querySelector<SVGGElement>("#cp-bg");
      if (sceneAchtergrond) sceneAchtergrond.style.opacity = "0";

      // Schaal en verschuiving (vanaf de linkerbovenhoek van het scherm) zodat het logo op het headerlogo valt
      const schaal = (naar.rechts - naar.links) / (van.rechts - van.links);
      const tx = naar.links - van.links * schaal;
      const ty = naar.midden - van.midden * schaal;
      podium.style.transformOrigin = "0 0";
      podium.animate(
        [{ transform: "translate(0px, 0px) scale(1)" }, { transform: `translate(${tx}px, ${ty}px) scale(${schaal})` }],
        { duration: VLUCHT, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "forwards" },
      );
      achtergrond.animate([{ opacity: 1 }, { opacity: 0 }], { duration: VLUCHT, easing: "ease-in-out", fill: "forwards" });
      klok = window.setTimeout(afsluiten, VLUCHT);
    };

    const tik = (nu: number) => {
      if (gestopt) return;
      if (begin === undefined) begin = nu;
      const t = (nu - begin) / 1000;
      try {
        teken(Math.min(t, 3));
      } catch {
        return afsluiten();
      }
      if (t >= LANDEN) landen();
      if (!geland) frame = requestAnimationFrame(tik);
    };
    frame = requestAnimationFrame(tik);

    document.body.style.overflow = "hidden";
    overlay.addEventListener("pointerdown", afsluiten);
    window.addEventListener("keydown", toets);

    return () => {
      gestopt = true;
      cancelAnimationFrame(frame);
      clearTimeout(klok);
      overlay.removeEventListener("pointerdown", afsluiten);
      window.removeEventListener("keydown", toets);
      window.removeEventListener("resize", herschaal);
      document.body.style.overflow = "";
    };
  }, []);

  if (weg) return null;

  return (
    <div ref={overlayRef} className="intro fixed inset-0 z-50 cursor-pointer" aria-hidden="true">
      {/* Zelfde nachtachtergrond als de scène (vervaagt bij het landen, zodat de website tevoorschijn komt) */}
      <div ref={achtergrondRef} className="intro-achtergrond absolute inset-0" />
      {/* De vectorscène (SVG), gevuld door de code hierboven */}
      <div ref={podiumRef} className="absolute inset-0 [&>svg]:block [&>svg]:size-full" />
    </div>
  );
}
