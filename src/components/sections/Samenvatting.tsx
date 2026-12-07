"use client";

import { Beeld } from "@/components/ui/Beeld";
import { useEffect, useRef, type CSSProperties } from "react";
import { asset } from "@/lib/utils";
import { Container, Knop } from "@/components/ui/basis";
import { IconBliksem, IconDiagnose, IconDruppel, IconHart, IconMensen, IconOog, IconSleutel } from "@/components/ui/Icons";

/**
 * "OM CARTIST SAMEN TE VATTEN" — witte sectie met foto's, de USP's en "Kortom: Maatwerk vóór papierwerk."
 *
 * 1. De USP's (persoonlijk contact eerst, kernwoorden vet) verschijnen niet zomaar: de wagen uit het logo rijdt over
 *    elke tekstregel (op de basislijn van de tekst). Achter de wagen groeien de letters één voor één uit de ondergrond
 *    omhoog. Op het einde van de regel rijdt de wagen naar rechts weg uit beeld en verschijnt hij aan het begin van de
 *    volgende regel / USP. Start zodra de lijst in beeld komt, en opnieuw telkens de sectie uit beeld is geweest of
 *    nadat "Kortom" groot stond. Tussen de USP's staat een lijn in de Cartist-kleuren (daar rijdt de wagen niet op).
 * 2. Verder scrollen: de sectie blijft staan (sticky), de foto's en USP's verdwijnen en de woorden van "Kortom: …"
 *    schuiven en groeien naar een grote opstelling die bijna het hele scherm vult. De twee knoppen (zoals in de hero) groeien mee en blijven eronder.
 *    Zodra het groeien begint, kleurt de tekst letter per letter van zwart naar kobaltblauw, rood, lichtblauw en terug
 *    naar zwart (los van het scrollen, zie globals.css).
 * Zonder JavaScript of bij "beperk beweging": alles staat er meteen, zonder wagen en zonder vastzetten.
 */
const ICOONSET = {
  mensen: IconMensen,
  oog: IconOog,
  bliksem: IconBliksem,
  sleutel: IconSleutel,
  hart: IconHart,
  druppel: IconDruppel,
  diagnose: IconDiagnose,
};
export type SamenvattingIcoon = keyof typeof ICOONSET;
/** Standaardvolgorde (homepagina): persoonlijk contact, transparantie, efficiënt, één pitstop, technisch hart */
const STANDAARD_ICONEN: SamenvattingIcoon[] = ["mensen", "oog", "bliksem", "sleutel", "hart"];
const SNELHEID = 700; // px per seconde terwijl de wagen over een regel rijdt
const EXTRA = 1.7; // extra scrollafstand (× schermhoogte) voor het groeien van "Kortom" (zacht, niet in één scroll)
const HEADER = 80; // hoogte van de header (px)
const KNOP_GROEI = 1.4; // zo groot wordt de knop

/**
 * "**vet** gewoon" → woorden; elk woord bestaat uit stukjes met een vet-vlag (zo blijft een leesteken direct na een
 * vet woord eraan vastzitten: "**hart**," → "hart" + ",").
 */
function woorden(punt: string) {
  const lijst: { t: string; vet: boolean }[][] = [];
  let vast = false; // plakt het volgende stuk aan het vorige woord (geen spatie ertussen)?
  punt.split("**").forEach((deel, i) => {
    const vet = i % 2 === 1;
    for (const stuk of deel.split(/(\s+)/)) {
      if (!stuk) continue;
      if (/^\s+$/.test(stuk)) {
        vast = false;
        continue;
      }
      if (vast && lijst.length > 0) lijst[lijst.length - 1].push({ t: stuk, vet });
      else lijst.push([{ t: stuk, vet }]);
      vast = true;
    }
  });
  return lijst;
}

/** Tekst als losse letters (voor het verschijnen achter de wagen) */
const Letters = ({ t }: { t: string }) =>
  Array.from(t).map((c, i) => (
    <span key={i} className="usp-letter inline-block">
      {c}
    </span>
  ));

const wacht = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

export function Samenvatting({
  titel,
  intro,
  punten,
  kortom,
  kortomOnder,
  iconen = STANDAARD_ICONEN,
  knoppen,
}: {
  titel: string;
  /** Eén zin, of meerdere regels onder elkaar */
  intro: string | string[];
  punten: string[];
  kortom: string;
  /** Extra zin onder "Kortom", boven de knoppen (groeit mee met de knoppen) */
  kortomOnder?: string;
  /** Icoon per USP, in de volgorde van de punten */
  iconen?: SamenvattingIcoon[];
  /** Knoppen onder "Kortom" (dezelfde als in de hero van de homepagina); ze groeien samen mee */
  knoppen: { label: string; href: string }[];
}) {
  const sectieRef = useRef<HTMLElement>(null);
  const podiumRef = useRef<HTMLDivElement>(null);
  const vervaagRef = useRef<HTMLDivElement>(null);
  const lijstRef = useRef<HTMLUListElement>(null);
  const kortomRef = useRef<HTMLParagraphElement>(null);
  const maatRef = useRef<HTMLDivElement>(null);
  const knopRef = useRef<HTMLDivElement>(null);
  const autoRef = useRef<HTMLSpanElement>(null);
  /** Brug tussen de rit (1) en het vastzetten (2): de rit opnieuw laten beginnen of tegenhouden */
  const ritRef = useRef({ reset: () => {}, opnieuw: () => {}, geblokkeerd: false });

  // ——— 1. De wagen rijdt de USP's regel per regel tevoorschijn ———
  useEffect(() => {
    const sectie = sectieRef.current!;
    const lijst = lijstRef.current!;
    const sjabloon = autoRef.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sectie.dataset.rit = "";
    let ronde = 0; // elke reset start een nieuwe ronde; een oude rit stopt dan vanzelf
    let gereden = false; // de rit is gestart (en loopt of is klaar) sinds de laatste reset
    let lijstInBeeld = false;
    const animaties: Animation[] = [];
    const banen: HTMLElement[] = [];
    const v = SNELHEID / 1000; // px per ms

    /** Eén regel: de wagen rijdt over de basislijn, de letters groeien achter hem */
    const regel = (li: HTMLElement, letters: HTMLElement[]) => {
      // Posities t.o.v. de li (offset*: zonder transform, dus ook terwijl de letters nog "plat" staan)
      const links = Math.min(...letters.map((l) => l.offsetLeft));
      const rechts = Math.max(...letters.map((l) => l.offsetLeft + l.offsetWidth));
      const boven = letters[0].offsetTop;
      const hoogte = letters[0].offsetHeight;
      const grootte = parseFloat(getComputedStyle(letters[0]).fontSize);
      const basislijn = boven + hoogte / 2 + grootte * 0.36;

      // De baan: van het begin van de regel tot de rechterrand van het scherm (de wagen komt links tevoorschijn)
      const auto = sjabloon.cloneNode(true) as HTMLElement;
      auto.classList.remove("usp-auto-sjabloon");
      const autoHoog = Math.round(grootte * 1.35);
      const autoBreed = Math.round(autoHoog * (1100 / 298));
      Object.assign(auto.style, { height: `${autoHoog}px`, width: `${autoBreed}px` });
      const baan = document.createElement("span");
      baan.className = "usp-baan";
      baan.setAttribute("aria-hidden", "true");
      const vanLinks = li.getBoundingClientRect().left + links;
      const baanBreed = Math.max(rechts - links + autoBreed, window.innerWidth - vanLinks);
      Object.assign(baan.style, {
        left: `${links}px`,
        top: `${basislijn - autoHoog + 2}px`,
        width: `${baanBreed}px`,
        height: `${autoHoog + 2}px`,
      });
      baan.appendChild(auto);
      li.appendChild(baan);
      banen.push(baan);

      const lengte = rechts - links;
      const start = -autoBreed;
      const duurA = (lengte - start) / v; // tot de achterkant van de wagen het einde van de regel voorbij is
      const duurB = (baanBreed - lengte) / (1.6 * v); // wegrijden: versnellen
      auto.classList.add("rijdt");
      const rit = auto.animate(
        [
          { transform: `translateX(${start}px)`, easing: "linear" },
          { transform: `translateX(${lengte}px)`, offset: duurA / (duurA + duurB), easing: "cubic-bezier(0.4, 0.25, 0.7, 0.6)" },
          { transform: `translateX(${baanBreed}px)` },
        ],
        { duration: duurA + duurB, fill: "forwards" },
      );
      animaties.push(rit);
      rit.finished.then(() => baan.remove(), () => undefined);

      // Elke letter groeit zodra de achterkant van de wagen haar midden voorbij is
      for (const l of letters) {
        const midden = l.offsetLeft - links + l.offsetWidth / 2;
        animaties.push(
          l.animate([{ transform: "translateY(30%) scaleY(0)" }, { transform: "none" }], {
            duration: 380,
            delay: (midden - start) / v,
            easing: "cubic-bezier(0.34, 1.45, 0.64, 1)",
            fill: "both",
          }),
        );
      }
      // Volgende regel: zodra deze wagen aan het wegrijden is
      return duurA + duurB * 0.35;
    };

    const usp = async (li: HTMLElement, mijn: number) => {
      const icoon = li.querySelector<HTMLElement>(".usp-icoon");
      if (icoon)
        animaties.push(
          icoon.animate([{ transform: "translateY(30%) scaleY(0)" }, { transform: "none" }], {
            duration: 420,
            easing: "cubic-bezier(0.34, 1.45, 0.64, 1)",
            fill: "both",
          }),
        );
      // Letters per regel groeperen (zelfde hoogte = zelfde regel)
      const regels = new Map<number, HTMLElement[]>();
      for (const l of li.querySelectorAll<HTMLElement>(".usp-letter")) {
        const sleutel = Math.round(l.offsetTop / 4);
        regels.set(sleutel, [...(regels.get(sleutel) ?? []), l]);
      }
      for (const letters of regels.values()) {
        if (mijn !== ronde) return;
        await wacht(regel(li, letters));
      }
    };

    /** De rit van alle USP's (één keer per ronde) */
    const speel = async () => {
      if (gereden || !lijstInBeeld || ritRef.current.geblokkeerd) return;
      gereden = true;
      const mijn = ronde;
      for (const li of lijst.querySelectorAll<HTMLElement>(":scope > li")) {
        if (mijn !== ronde) return;
        await usp(li, mijn);
      }
    };
    /** Alles terug naar de begintoestand (letters plat, geen wagens): de rit kan opnieuw */
    const reset = () => {
      ronde++;
      gereden = false;
      animaties.splice(0).forEach((a) => a.cancel());
      banen.splice(0).forEach((b) => b.remove());
    };
    ritRef.current.reset = reset;
    ritRef.current.opnieuw = speel;

    // Start zodra de lijst in beeld komt
    const lijstWaarnemer = new IntersectionObserver(
      (items) => {
        lijstInBeeld = items.some((i) => i.isIntersecting);
        speel();
      },
      { threshold: 0.35 },
    );
    lijstWaarnemer.observe(lijst);
    // Is de sectie helemaal uit beeld, dan begint de rit de volgende keer opnieuw
    const sectieWaarnemer = new IntersectionObserver((items) => {
      if (!items.some((i) => i.isIntersecting)) reset();
    });
    sectieWaarnemer.observe(sectie);
    return () => {
      lijstWaarnemer.disconnect();
      sectieWaarnemer.disconnect();
      reset();
      delete sectie.dataset.rit;
    };
  }, []);

  // ——— 2. Vastzetten bij het scrollen: foto's en USP's weg, "Kortom" schermvullend, knop groeit mee ———
  useEffect(() => {
    const sectie = sectieRef.current!;
    const podium = podiumRef.current!;
    const vervaag = vervaagRef.current!;
    const tekst = kortomRef.current!;
    const maat = maatRef.current!;
    const knopVak = knopRef.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sectie.dataset.pin = "";

    const klein = Array.from(tekst.querySelectorAll<HTMLElement>(".kortom-woord"));
    const groot = Array.from(maat.querySelectorAll<HTMLElement>(".kortom-woord"));
    let stand = { top: 0, extra: 1, knopDy: 0, groei: KNOP_GROEI, woorden: [] as { dx: number; dy: number; k: number }[] };
    let frame = 0;
    let wasGroot = false;
    /*
     * Gsm en tablet: de groei omgekeerd. De grote versie (die de site al heeft om de eindposities te meten) is wat je
     * ziet zodra de groei begint: eerst verkleind op de plaats van de kleine zin, daarna groeiend naar haar echte
     * grootte. Verkleinen kan de grafische chip zonder opnieuw te tekenen (en de tekst blijft scherp); de kleine zin
     * vergroten moest op gsm bij elk scrollbeeld opnieuw getekend worden.
     */
    const aanraak = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    if (aanraak) {
      maat.style.zIndex = "10";
      groot.forEach((w) => Object.assign(w.style, { transformOrigin: "0 0", willChange: "transform" }));
    }

    const meet = () => {
      const vh = window.innerHeight;
      const vw = podium.clientWidth;
      const hoog = podium.offsetHeight;
      const top = Math.min(0, vh - hoog);
      const extra = vh * EXTRA;
      sectie.style.height = `${hoog + extra}px`;
      podium.style.setProperty("--pin-top", `${top}px`);

      // Grote opstelling: zo groot mogelijk tussen de header en de (gegroeide) knop
      const kleinGrootte = parseFloat(getComputedStyle(tekst).fontSize);
      const regelVerhouding = parseFloat(getComputedStyle(tekst).lineHeight) / kleinGrootte || 1.1;
      // De knoppen groeien mee, maar nooit breder dan het scherm (op gsm staan ze onder elkaar)
      const groei = Math.max(1, Math.min(KNOP_GROEI, (vw - 32) / Math.max(1, knopVak.offsetWidth)));
      const knopHoog = knopVak.offsetHeight * groei;
      const ruimteBoven = HEADER + 24;
      const ruimteOnder = vh - 32 - knopHoog - 28; // onder de tekst: tussenruimte, knop, marge
      const breed = Math.min(vw - 40, 1500);
      maat.style.width = `${breed}px`;
      maat.style.left = `${(vw - breed) / 2}px`;
      const past = (g: number) => {
        maat.style.fontSize = `${g}px`;
        maat.style.lineHeight = `${g * regelVerhouding}px`;
        return maat.offsetHeight <= ruimteOnder - ruimteBoven && groot.every((w) => w.offsetWidth <= breed);
      };
      let lo = kleinGrootte;
      let hi = 400;
      for (let i = 0; i < 18; i++) {
        const mid = (lo + hi) / 2;
        if (past(mid)) lo = mid;
        else hi = mid;
      }
      past(lo);
      // Groep (tekst + knop) verticaal centreren in de vrije ruimte
      const tekstHoog = maat.offsetHeight;
      const groep = tekstHoog + 28 + knopHoog;
      const groepTop = ruimteBoven + Math.max(0, (vh - 32 - ruimteBoven - groep) / 2);
      maat.style.top = `${groepTop - top}px`;

      // Per woord: van zijn plek in de zin naar zijn plek in de grote opstelling (posities binnen het podium)
      const k = lo / kleinGrootte;
      const woorden = klein.map((w, i) => {
        const g = groot[i];
        return {
          dx: maat.offsetLeft + g.offsetLeft - (tekst.offsetLeft + w.offsetLeft),
          dy: maat.offsetTop + g.offsetTop - (tekst.offsetTop + w.offsetTop),
          k,
        };
      });
      // Knop: groeit (vanaf zijn bovenkant) en staat onder de grote tekst
      const knopDy = groepTop + tekstHoog + 28 - (top + knopVak.offsetTop);
      stand = { top, extra, knopDy, groei, woorden };
    };

    const teken = () => {
      frame = 0;
      const r = sectie.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (stand.top - r.top) / (stand.extra * 0.75)));
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; // zacht in en uit
      vervaag.style.opacity = String(1 - Math.min(1, p * 1.8));
      vervaag.style.pointerEvents = p > 0.4 ? "none" : "";
      if (aanraak) {
        tekst.style.visibility = p > 0 ? "hidden" : "";
        maat.style.visibility = p > 0 ? "visible" : "";
        maat.classList.toggle("kleur", p > 0);
        groot.forEach((w, i) => {
          const s = stand.woorden[i];
          if (!s) return;
          const f = 1 - e;
          w.style.transform = `translate3d(${(-s.dx * f).toFixed(2)}px, ${(-s.dy * f).toFixed(2)}px, 0) scale(${((1 + (s.k - 1) * e) / s.k).toFixed(5)})`;
        });
      } else
        klein.forEach((w, i) => {
          const s = stand.woorden[i];
          w.style.transform = p > 0 && s ? `translate(${s.dx * e}px, ${s.dy * e}px) scale(${1 + (s.k - 1) * e})` : "";
        });
      knopVak.style.transform = p > 0 ? `translateY(${stand.knopDy * e}px) scale(${1 + (stand.groei - 1) * e})` : "";
      // Kleurgolf: loopt vanaf het moment dat "Kortom" begint te groeien
      tekst.classList.toggle("kleur", p > 0);
      // De USP's zijn weg (Kortom groot): rit terugzetten. Weer helemaal terug: de wagen rijdt opnieuw.
      const rit = ritRef.current;
      if (p > 0.55 && !wasGroot) {
        wasGroot = true;
        rit.geblokkeerd = true;
        rit.reset();
      } else if (p === 0 && wasGroot) {
        wasGroot = false;
        rit.geblokkeerd = false;
        rit.opnieuw();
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
    window.addEventListener("resize", plan);
    return () => {
      waarnemer.disconnect();
      window.removeEventListener("scroll", plan);
      window.removeEventListener("resize", plan);
      cancelAnimationFrame(frame);
      delete sectie.dataset.pin;
      sectie.style.height = "";
      klein.forEach((w) => (w.style.transform = ""));
      groot.forEach((w) => Object.assign(w.style, { transform: "", transformOrigin: "", willChange: "" }));
      Object.assign(maat.style, { zIndex: "", visibility: "" });
      tekst.style.visibility = "";
      knopVak.style.transform = "";
      vervaag.style.opacity = "";
    };
  }, []);

  /**
   * Vaste kleur per letter (gsm): de kleurgolf zoals ze eruitziet op het moment dat ze start (zelfde berekening als
   * de CSS-animatie kortom-kleur: 4 s, vertraging i × 80 ms − 3 s; zwart → kobalt → rood → lichtblauw → zwart).
   */
  const vasteKleur = (i: number) => {
    const p = (((3 - i * 0.08) % 4) + 4) % 4 / 4;
    const stops: [number, [number, number, number]][] = [
      [0, [0, 0, 0]],
      [0.25, [0x32, 0x4f, 0x9b]],
      [0.5, [0xe7, 0x3d, 0x23]],
      [0.75, [0x11, 0x9b, 0xd9]],
      [1, [0, 0, 0]],
    ];
    const j = Math.min(3, Math.floor(p * 4));
    const t = (p - stops[j][0]) / 0.25;
    const [a, b] = [stops[j][1], stops[j + 1][1]];
    return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t)).join(" ")})`;
  };

  /** De woorden van "Kortom", met losse letters voor de kleurgolf */
  const kortomWoorden = () => {
    let letter = 0;
    return kortom.split(" ").map((woord, w) => (
      <span key={w}>
        <span className="kortom-woord inline-block whitespace-nowrap">
          {Array.from(woord).map((teken, t) => (
            <span
              key={t}
              className="kortom-letter"
              data-letter={teken}
              style={{ "--i": letter, "--vast": vasteKleur(letter++) } as CSSProperties}
            >
              {teken}
            </span>
          ))}
        </span>{" "}
      </span>
    ));
  };

  return (
    <section ref={sectieRef} aria-label={titel} className="samenvatting relative bg-white">
      <div ref={podiumRef} className="samenvatting-podium relative py-16 sm:py-20 lg:py-28">
        <Container>
          <div ref={vervaagRef}>
            <div data-reveal="" className="mx-auto max-w-4xl text-center">
              <h2 className="t-h1 text-balance">{titel}</h2>
              {/* Meerdere zinnen: elk een eigen alinea met wat ruimte ertussen */}
              <div className="t-intro mx-auto mt-6 max-w-2xl space-y-2 text-tekst-2">
                {(Array.isArray(intro) ? intro : [intro]).map((regel) => (
                  <p key={regel}>{regel}</p>
                ))}
              </div>
            </div>

            <div className="mt-14 grid gap-10 lg:mt-20 lg:grid-cols-12 lg:items-center lg:gap-12">
              {/* Bento */}
              <div data-reveal="" className="grid grid-cols-2 grid-rows-2 gap-3 lg:col-span-7 lg:gap-4">
                <figure className="relative row-span-2 min-h-[22rem] overflow-hidden rounded-2xl sm:min-h-[30rem]">
                  <Beeld
                    src={asset("/images/cartist/steven-isolde-gezin-1100.webp")}
                    alt="Steven en Isolde van Cartist met hun kinderen"
                    fill
                    sizes="(min-width: 1024px) 30vw, 50vw"
                    className="object-cover object-[50%_35%]"
                  />
                </figure>
                <figure className="relative overflow-hidden rounded-2xl">
                  <Beeld
                    src={asset("/images/cartist/garage-binnen-1080.webp")}
                    alt="De garage van Cartist met een gele BMW Z3 en andere BMW's"
                    fill
                    sizes="(min-width: 1024px) 28vw, 50vw"
                    className="object-cover"
                  />
                </figure>
                <figure className="relative overflow-hidden rounded-2xl">
                  <Beeld
                    src={asset("/images/cartist/steven-werkplaats-1400.webp")}
                    alt="Steven aan het werk aan een BMW-motor in de werkplaats van Cartist"
                    fill
                    sizes="(min-width: 1024px) 28vw, 50vw"
                    className="object-cover object-[62%_50%]"
                  />
                </figure>
              </div>

              {/* USP's: de wagen rijdt ze regel per regel tevoorschijn */}
              <ul ref={lijstRef} className="lg:col-span-5">
                {punten.map((punt, i) => {
                  const Icoon = ICOONSET[iconen[i % iconen.length]];
                  return (
                    <li key={punt} className="relative flex items-center gap-4 py-5 first:pt-0 last:pb-0">
                      <span className="usp-icoon inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-lijn bg-white">
                        <Icoon className="size-5" />
                      </span>
                      <p className="t-body text-tekst-2">
                        {woorden(punt).map((stukken, k) => (
                          <span key={k}>
                            <span className="inline-block whitespace-nowrap">
                              {stukken.map(({ t, vet }, j) =>
                                vet ? (
                                  <strong key={j} className="font-[650] text-black">
                                    <Letters t={t} />
                                  </strong>
                                ) : (
                                  <span key={j}>
                                    <Letters t={t} />
                                  </span>
                                ),
                              )}
                            </span>{" "}
                          </span>
                        ))}
                      </p>
                      {/* Lijn in de Cartist-kleuren tussen de USP's (de wagen rijdt niet op deze lijn) */}
                      {i < punten.length - 1 && (
                        <span aria-hidden="true" className="usp-streep absolute inset-x-0 bottom-0 h-[3px] rounded-full" />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Onderaan: "Kortom: Maatwerk vóór papierwerk." (groeit bij het scrollen) + knoppen (groeien mee, blijven eronder) */}
          <div className="mt-16 flex flex-col items-center gap-6 text-center lg:mt-20">
            <p ref={kortomRef} className="samenvatting-kortom t-h2 relative z-10 text-balance" aria-label={kortom}>
              {kortomWoorden()}
            </p>
            <div ref={knopRef} className="samenvatting-knop relative z-10 flex flex-col items-center gap-5">
              {kortomOnder && <p className="t-intro max-w-xl text-balance text-tekst-2">{kortomOnder}</p>}
              <div className="flex flex-col items-center gap-3 sm:flex-row">
                {knoppen.map((k) => (
                  <Knop key={k.href} href={k.href}>
                    {k.label}
                  </Knop>
                ))}
              </div>
            </div>
          </div>
        </Container>

        {/* Onzichtbare meetversie van de grote opstelling (bepaalt waar elk woord naartoe groeit) */}
        <div ref={maatRef} aria-hidden="true" className="kortom-maat t-h2 text-center text-balance">
          {kortomWoorden()}
        </div>

        {/* Sjabloon van de wagen (wordt per regel gekopieerd) */}
        <span ref={autoRef} aria-hidden="true" className="usp-auto usp-auto-sjabloon">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img loading="lazy" decoding="async" src={asset("/images/cartist/auto-silhouet-660.webp")} alt="" className="absolute inset-0 size-full" draggable={false} />
          {/* Draaiende wielen (exact boven de wielen van de silhouet) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img loading="lazy" decoding="async" src={asset("/images/cartist/auto-wiel-92.webp")} alt="" className="usp-wiel absolute top-[46.98%] left-[13.18%] h-[51%] w-[13.82%]" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img loading="lazy" decoding="async" src={asset("/images/cartist/auto-wiel-92.webp")} alt="" className="usp-wiel absolute top-[46.98%] left-[72.45%] h-[51%] w-[13.82%]" draggable={false} />
        </span>
      </div>
    </section>
  );
}
