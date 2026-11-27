"use client";

import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/utils";
import { INTRO_SLEUTEL } from "./intro-script";

/**
 * OPENINGSANIMATIE
 * 1. Een metalen BMW-embleem (met dikte, chromen rand, licht en schaduw) verschijnt in het midden.
 * 2. Het tolt rond zijn verticale as, als een munt op tafel. Tijdens het tollen gaat het
 *    stilaan over in het Cartist-beeldmerk en verdwijnt het metalen lichaam.
 * 3. Het Cartist-beeldmerk vliegt naar het logo in de header en de website komt tevoorschijn.
 *
 * Alles wordt per beeld berekend (requestAnimationFrame), zodat licht, glans, rand en
 * schaduw meebewegen met de hoek van het embleem. Klikken of Escape slaat de intro over.
 */

// ---- Tijdlijn (milliseconden) ----
const VERSCHIJNEN = 650;
const DRAAI_START = 200;
const DRAAI_DUUR = 3800;
const OMWENTELINGEN = 4;
const STILSTAAN = 300;
const VLUCHT_DUUR = 950;

// ---- Embleem ----
const SCHIJVEN = 18; // lagen die samen de dikte (rand) van het embleem vormen
const DIKTE = 0.07; // dikte t.o.v. de diameter (een echt embleem is ±6–7 %)

// Lichtrichting (x = rechts, z = naar de kijker), van linksvoor
const LICHT = normaliseer(-0.55, 0.85);
const HALFWEG = normaliseer(LICHT[0], LICHT[1] + 1); // tussen licht en kijker (glanspunt)

function normaliseer(x: number, z: number): [number, number] {
  const l = Math.hypot(x, z);
  return [x / l, z / l];
}
const klem = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const stap = (a: number, b: number, v: number) => {
  const t = klem((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const inUit = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const uit = (t: number) => 1 - Math.pow(1 - t, 3);

export function Intro() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const podiumRef = useRef<HTMLDivElement>(null);
  const muntRef = useRef<HTMLDivElement>(null);
  const schaduwRef = useRef<HTMLDivElement>(null);
  const [weg, setWeg] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    // Geen intro deze keer: de CSS houdt de overlay al verborgen
    if (html.dataset.intro !== "actief") return;

    const overlay = overlayRef.current!;
    const podium = podiumRef.current!;
    const munt = muntRef.current!;
    const schaduw = schaduwRef.current!;
    const schijven = Array.from(munt.querySelectorAll<HTMLElement>("[data-schijf]"));
    const vlakken = Array.from(munt.querySelectorAll<HTMLElement>("[data-vlak]"));
    const per = (sel: string) => vlakken.map((v) => v.querySelector<HTMLElement>(sel)!);
    const bmwLagen = per("[data-bmw]");
    const cartistLagen = per("[data-cartist]");
    const glansBmw = per("[data-glans-bmw]");
    const glansCartist = per("[data-glans-cartist]");

    let frame = 0;
    let gestopt = false;
    let begin = 0;
    let vlucht: { dx: number; dy: number; schaal: number } | null = null;

    const afsluiten = () => {
      if (gestopt) return;
      gestopt = true;
      cancelAnimationFrame(frame);
      try {
        sessionStorage.setItem(INTRO_SLEUTEL, "1");
      } catch {}
      html.dataset.intro = "klaar"; // header-logo verschijnt (CSS-overgang)
      document.body.style.overflow = "";
      overlay
        .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 220, fill: "forwards" })
        .finished.then(() => setWeg(true), () => setWeg(true));
    };
    const toets = (e: KeyboardEvent) => e.key === "Escape" && afsluiten();

    const teken = (nu: number) => {
      if (gestopt) return;
      if (!begin) begin = nu;
      const t = nu - begin;
      const breedte = podium.offsetWidth;
      const dikte = breedte * DIKTE;

      // 1. Verschijnen
      const v = uit(klem(t / VERSCHIJNEN));

      // 2. Tollen + overgang BMW → Cartist
      const s = klem((t - DRAAI_START) / DRAAI_DUUR);
      const hoek = inUit(s) * 360 * OMWENTELINGEN;
      const rad = (hoek * Math.PI) / 180;
      const sin = Math.sin(rad);
      const cos = Math.cos(rad);
      const overgang = stap(0.28, 0.78, s); // BMW → Cartist
      const lichaam = 1 - stap(0.55, 0.93, s); // metalen lichaam verdwijnt
      const glans = 1 - stap(0.86, 1, s); // glans dooft uit: plat logo voor de landing

      // 3. Vlucht naar de header
      const vluchtStart = DRAAI_START + DRAAI_DUUR + STILSTAAN;
      const f = inUit(klem((t - vluchtStart) / VLUCHT_DUUR));
      if (f > 0 && !vlucht) {
        const doel = document.querySelector("[data-intro-doel] img")?.getBoundingClientRect();
        if (!doel) return afsluiten();
        const p = podium.getBoundingClientRect();
        // Het beeldmerk is het vierkant links in het horizontale logo
        vlucht = {
          dx: doel.left + doel.height / 2 - (p.left + p.width / 2),
          dy: doel.top + doel.height / 2 - (p.top + p.height / 2),
          schaal: doel.height / p.width,
        };
      }

      // --- Podium: verschijnen en vliegen ---
      const schaal = (0.72 + 0.28 * v) * (vlucht ? 1 + (vlucht.schaal - 1) * f : 1);
      const zweef = (1 - v) * 18; // zakt zacht op zijn plek
      podium.style.opacity = String(v);
      podium.style.transform = vlucht
        ? `translate(${vlucht.dx * f}px, ${vlucht.dy * f}px) scale(${schaal})`
        : `translateY(${zweef}px) scale(${schaal})`;
      overlay.style.backgroundColor = `rgb(255 255 255 / ${1 - stap(0.2, 0.85, f)})`;

      // --- Munt: draaien ---
      munt.style.transform = `rotateY(${hoek}deg)`;

      // Rand: lagen in de diepte; wordt dunner en verdwijnt met het lichaam
      const randLicht = 0.55 + 0.5 * Math.abs(sin);
      schijven.forEach((el, i) => {
        const z = (i / (SCHIJVEN - 1) - 0.5) * dikte * lichaam;
        el.style.transform = `translateZ(${z}px)`;
        el.style.opacity = String(stap(0, 0.25, lichaam));
        el.style.filter = `brightness(${randLicht})`;
      });

      // Vlakken: voor- en achterkant, elk met hun eigen belichting
      vlakken.forEach((el, i) => {
        const richting = i === 0 ? 1 : -1;
        const nx = sin * richting;
        const nz = cos * richting;
        const diffuus = Math.max(0, nx * LICHT[0] + nz * LICHT[1]);
        const spiegel = Math.pow(Math.max(0, nx * HALFWEG[0] + nz * HALFWEG[1]), 14);
        const licht = 1 - glans + glans * (0.5 + 0.62 * diffuus);
        el.style.transform = `${i === 0 ? "" : "rotateY(180deg) "}translateZ(${(dikte / 2) * lichaam + 0.5}px)`;
        el.style.filter = `brightness(${licht})`;

        // Glansband schuift over het oppervlak terwijl het draait
        const pos = `${50 - nx * 140}% 50%`;
        const sterkte = glans * (0.12 + 0.75 * spiegel);
        glansBmw[i].style.backgroundPosition = pos;
        glansCartist[i].style.backgroundPosition = pos;
        glansBmw[i].style.opacity = String(sterkte * (1 - overgang));
        glansCartist[i].style.opacity = String(sterkte * overgang * 0.8);
        bmwLagen[i].style.opacity = String(1 - overgang);
        cartistLagen[i].style.opacity = String(overgang);
      });

      // Schaduw op de "vloer": zo breed als het embleem vanuit de kijker gezien
      const zicht = Math.abs(cos) + DIKTE * lichaam * Math.abs(sin);
      schaduw.style.transform = `scaleX(${Math.max(zicht, 0.05)})`;
      schaduw.style.opacity = String(v * 0.55 * (1 - overgang * 0.6) * (1 - f));

      if (f >= 1) return afsluiten();
      frame = requestAnimationFrame(teken);
    };

    document.body.style.overflow = "hidden";
    overlay.addEventListener("click", afsluiten);
    window.addEventListener("keydown", toets);

    // Pas starten als de beelden klaar zijn (anders flitst er een leeg embleem)
    const beelden = Array.from(munt.querySelectorAll("img"));
    Promise.all(beelden.map((img) => img.decode().catch(() => undefined))).then(() => {
      if (!gestopt) frame = requestAnimationFrame(teken);
    });

    return () => {
      gestopt = true;
      cancelAnimationFrame(frame);
      overlay.removeEventListener("click", afsluiten);
      window.removeEventListener("keydown", toets);
      document.body.style.overflow = "";
    };
  }, []);

  if (weg) return null;

  return (
    <div
      ref={overlayRef}
      className="intro fixed inset-0 z-50 cursor-pointer items-center justify-center bg-white"
      aria-hidden="true"
    >
      <div
        ref={podiumRef}
        className="relative aspect-square w-[min(58vw,260px)] opacity-0 will-change-transform"
        style={{ perspective: "1100px" }}
      >
        {/* Schaduw op de vloer */}
        <div
          ref={schaduwRef}
          className="absolute top-[108%] left-[8%] h-[9%] w-[84%] rounded-[50%] opacity-0"
          style={{
            background: "radial-gradient(closest-side, rgb(0 0 0 / .55), rgb(0 0 0 / .18) 60%, transparent)",
            filter: "blur(6px)",
          }}
        />

        <div ref={muntRef} className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
          {/* Metalen rand: gestapelde schijven geven het embleem zijn dikte */}
          {Array.from({ length: SCHIJVEN }, (_, i) => (
            <span
              key={i}
              data-schijf=""
              className="absolute inset-[1.2%] rounded-full"
              style={{
                background:
                  "linear-gradient(180deg, #f4f6f8 0%, #8d959d 14%, #2b3036 30%, #c9ced3 47%, #ffffff 52%, #6d757d 66%, #1f2328 82%, #b7bec5 100%)",
              }}
            />
          ))}
          <Vlak />
          <Vlak />
        </div>
      </div>
    </div>
  );
}

/** Eén zijde van het embleem: BMW-logo en Cartist-beeldmerk boven elkaar, elk met eigen glans. */
function Vlak() {
  const bmw = asset("/logo/bmw-logo.png");
  return (
    <div data-vlak="" className="absolute inset-0" style={{ backfaceVisibility: "hidden" }}>
      <div data-bmw="" className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bmw} alt="" className="absolute inset-0 size-full" fetchPriority="high" draggable={false} />
        {/* Glans, enkel op het embleem zelf (gemaskeerd met het logo) */}
        <span
          data-glans-bmw=""
          className="absolute inset-0 mix-blend-screen"
          style={{ ...glansStijl, maskImage: `url(${bmw})`, WebkitMaskImage: `url(${bmw})` }}
        />
      </div>
      <div data-cartist="" className="absolute inset-0 opacity-0">
        <CartistBeeldmerk className="absolute inset-0 size-full" />
        <span data-glans-cartist="" className="absolute inset-0 mix-blend-screen" style={{ ...glansStijl, ...cartistMasker }} />
      </div>
    </div>
  );
}

const glansStijl: React.CSSProperties = {
  background:
    "linear-gradient(105deg, transparent 30%, rgb(255 255 255 / .25) 42%, rgb(255 255 255 / .95) 50%, rgb(255 255 255 / .25) 58%, transparent 70%)",
  backgroundSize: "300% 100%",
  maskSize: "100% 100%",
  WebkitMaskSize: "100% 100%",
};

/* ---- Cartist-beeldmerk als vector (scherp op elk formaat; zelfde maten als het PNG-logo) ---- */
const C = 182;
const R_BUITEN = 178;
const R_BINNEN = 88;
const punt = (r: number, graden: number) => {
  const a = (graden * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
};
const segment = (van: number, tot: number) =>
  `M${punt(R_BUITEN, van)}A${R_BUITEN} ${R_BUITEN} 0 0 1 ${punt(R_BUITEN, tot)}L${punt(R_BINNEN, tot)}A${R_BINNEN} ${R_BINNEN} 0 0 0 ${punt(R_BINNEN, van)}Z`;
const SEGMENTEN = [
  { d: segment(-45, 45), kleur: "#1d1d1d" }, // rechts: grafiet
  { d: segment(45, 135), kleur: "#e73d23" }, // onder: vermiljoen
  { d: segment(135, 225), kleur: "#119bd9" }, // links: cyaan
  { d: segment(225, 315), kleur: "#324f9b" }, // boven: kobalt
];
const cartistSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 364 364">${SEGMENTEN.map(
  (s) => `<path d="${s.d}" fill="black"/>`,
).join("")}</svg>`;
const cartistMasker: React.CSSProperties = {
  maskImage: `url("data:image/svg+xml,${encodeURIComponent(cartistSvg)}")`,
  WebkitMaskImage: `url("data:image/svg+xml,${encodeURIComponent(cartistSvg)}")`,
};

function CartistBeeldmerk({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 364 364" className={className} aria-hidden="true">
      {SEGMENTEN.map((s) => (
        <path key={s.kleur} d={s.d} fill={s.kleur} />
      ))}
    </svg>
  );
}
