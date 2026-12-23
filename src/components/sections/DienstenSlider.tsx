"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Beeld, type BeeldBron } from "@/components/ui/Beeld";
import { asset, cn } from "@/lib/utils";
import { Container, Strepen } from "@/components/ui/basis";
import { DienstAfspraak } from "./DienstAfspraak";

type Dienst = {
  titel: string;
  /** Korte titel op het kaartje (als de titel zelf te lang is) */
  kaart?: string;
  /** Keuze die in het formulier vooraf ingevuld staat (standaard de titel) */
  keuze?: string;
  vraag?: string;
  tekst: string[];
  knop: { label: string; href: string };
  beeld: { src: string; positie: string; staand?: string; vierkant?: string };
};

/** Tijd per dienst wanneer niemand de slider gebruikt */
const AUTO_MS = 8000;
/** Het kaartje groeit uit tot de nieuwe achtergrond */
const OVERGANG_MS = 1100;
/** De oude tekst verdwijnt eerst; daarna komt de nieuwe binnen */
const TEKST_WEG_MS = 320;
const ZACHT = "cubic-bezier(0.76, 0, 0.24, 1)";

const nr = (i: number) => String(i + 1).padStart(2, "0");

/**
 * DIENSTEN ALS SLIDER (onderhoudpagina), naar de screenrecording in /inspiratie (22/12).
 *
 * - De actieve dienst vult de hele sectie: foto als achtergrond; links het label, de titel groot, de vraag, de tekst en
 *   de knop (opent het formulier als popup, met de dienst al gekozen).
 * - Rechts de kaartjes van de volgende diensten. Bij een wissel (klik op een kaartje, de pijltjes, of vanzelf):
 *   1. de oude tekst schuift weg, de oude foto zakt licht terug en wordt donkerder;
 *   2. het kaartje groeit vanuit zijn eigen plaats en vorm uit tot de nieuwe achtergrond;
 *   3. de overige kaartjes schuiven op naar hun nieuwe plaats (FLIP), de vorige dienst sluit achteraan aan;
 *   4. de nieuwe tekst komt regel per regel binnen.
 * - Bovenaan loopt het donkerblauw van de reviews zacht over in de foto, onderaan de foto in het wit van de USP-banner
 *   (geen harde randen). Tekst en kaartjes staan verticaal in het midden, tussen beide overgangen.
 * - Pauzeert bij hover, focus, een open popup of buiten beeld. "Beperk beweging": enkel overvloeien, niet vanzelf.
 */
export function DienstenSlider({ diensten, onderwerp }: { diensten: Dienst[]; onderwerp: string }) {
  const n = diensten.length;
  const [actief, setActief] = useState(0);
  const [vorige, setVorige] = useState<number | null>(null);
  // Tekst die getoond wordt (volgt "actief" met een korte vertraging, zodat de oude tekst eerst kan verdwijnen)
  const [tekst, setTekst] = useState(0);
  const [tekstWeg, setTekstWeg] = useState(false);
  const [pauze, setPauze] = useState(false);
  const [inBeeld, setInBeeld] = useState(false);
  const [stil, setStil] = useState(false);
  // Snelheid: eerst enkel de eerste achtergrond; de andere pas zodra de sectie in beeld is (of bij hover/focus)
  const [allesLaden, setAllesLaden] = useState(false);
  const sectieRef = useRef<HTMLElement>(null);
  const lagen = useRef<(HTMLDivElement | null)[]>([]);
  const rand = useRef<HTMLDivElement>(null);
  const kaarten = useRef(new Map<number, HTMLLIElement>());
  const strook = useRef<HTMLDivElement>(null);
  // Slepen met de muis door de kaartjes (op touch scrolt de browser zelf); na slepen telt de klik niet
  const sleep = useRef<{ x: number; links: number; bewogen: boolean } | null>(null);
  const negeerKlik = useRef(false);
  const oudePlaatsen = useRef(new Map<number, DOMRect>());
  const nieuwKaartje = useRef<number | null>(null);
  const bezig = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const zet = () => setStil(mq.matches);
    zet();
    mq.addEventListener("change", zet);
    return () => mq.removeEventListener("change", zet);
  }, []);

  useEffect(() => {
    if (!inBeeld || allesLaden) return;
    const t = window.setTimeout(() => setAllesLaden(true), 1200);
    return () => window.clearTimeout(t);
  }, [inBeeld, allesLaden]);

  useEffect(() => {
    const el = sectieRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInBeeld(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const ga = useCallback(
    (i: number) => {
      const doel = ((i % n) + n) % n;
      if (doel === actief || bezig.current) return;
      const sectie = sectieRef.current;
      const laag = lagen.current[doel];
      const oud = lagen.current[actief];
      if (!sectie || !laag) return;

      // Plaatsen van de kaartjes nu (voor het opschuiven na de wissel)
      oudePlaatsen.current = new Map([...kaarten.current].map(([k, el]) => [k, el.getBoundingClientRect()]));
      nieuwKaartje.current = actief;

      const s = sectie.getBoundingClientRect();
      const kaart = kaarten.current.get(doel)?.getBoundingClientRect();
      // Kaartjes doorgeschoven? Terug naar het begin: de kaartjes schuiven vanaf hun zichtbare plaats (hierboven
      // gemeten) naar hun nieuwe plaats, zodat de volgende dienst weer vooraan in beeld staat
      if (strook.current) strook.current.scrollLeft = 0;
      // Vertrekpunt: het kaartje zelf, of (bv. bij "vorige") een smalle strook aan de rechterrand
      const r =
        kaart && kaart.width > 0
          ? kaart
          : { left: s.right - 8, top: s.top + s.height * 0.25, right: s.right, bottom: s.top + s.height * 0.75 };
      const vanaf = `inset(${r.top - s.top}px ${s.right - r.right}px ${s.bottom - r.bottom}px ${r.left - s.left}px round 20px)`;

      setVorige(actief);
      setActief(doel);
      setTekstWeg(true);

      if (stil) {
        setTekst(doel);
        setTekstWeg(false);
        return;
      }
      bezig.current = true;
      window.setTimeout(() => {
        setTekst(doel);
        setTekstWeg(false);
      }, TEKST_WEG_MS + 180);

      // Oude foto: zakt licht terug en wordt donkerder (diepte)
      oud?.animate(
        [
          { transform: "scale(1)", filter: "brightness(1)" },
          { transform: "scale(0.94)", filter: "brightness(0.45)" },
        ],
        { duration: OVERGANG_MS, easing: ZACHT },
      );
      // Nieuwe foto: groeit uit vanaf het kaartje
      const a = laag.animate(
        [{ clipPath: vanaf }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }],
        { duration: OVERGANG_MS, easing: ZACHT },
      );
      // Rode rand van het kaartje groeit mee met de foto en vervaagt op het einde
      rand.current?.animate(
        [
          { top: `${r.top - s.top}px`, left: `${r.left - s.left}px`, width: `${r.right - r.left}px`, height: `${r.bottom - r.top}px`, borderRadius: "20px", opacity: 1 },
          { opacity: 1, offset: 0.7 },
          { top: "0px", left: "0px", width: `${s.width}px`, height: `${s.height}px`, borderRadius: "0px", opacity: 0 },
        ],
        { duration: OVERGANG_MS, easing: ZACHT },
      );
      a.finished
        .catch(() => undefined)
        .finally(() => {
          bezig.current = false;
          setVorige(null);
        });
    },
    [actief, n, stil],
  );

  // Kaartjes die blijven schuiven van hun oude naar hun nieuwe plaats; het nieuwe kaartje (de vorige dienst) komt
  // achteraan binnen
  useLayoutEffect(() => {
    // Opnieuw naar het begin: na het herschikken houdt de browser anders (scroll-snap) het vorige kaartje vast
    if (strook.current) strook.current.scrollLeft = 0;
    const oud = oudePlaatsen.current;
    if (oud.size === 0 || stil) return;
    kaarten.current.forEach((el, k) => {
      const nu = el.getBoundingClientRect();
      const was = oud.get(k);
      if (k === nieuwKaartje.current || !was) {
        el.animate(
          [
            { opacity: 0, transform: "translateX(48px) scale(0.92)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 700, delay: 380, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)", fill: "backwards" },
        );
        return;
      }
      const dx = was.left - nu.left;
      if (Math.abs(dx) < 1) return;
      el.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], { duration: 800, delay: 120, easing: ZACHT, fill: "backwards" });
    });
    oudePlaatsen.current = new Map();
  }, [actief, stil]);

  // Vanzelf verder (niet bij hover/focus/popup, buiten beeld of "beperk beweging")
  const loopt = inBeeld && !pauze && !stil && n > 1;
  useEffect(() => {
    if (!loopt) return;
    const t = window.setTimeout(() => ga(actief + 1), AUTO_MS);
    return () => window.clearTimeout(t);
  }, [loopt, actief, ga]);

  const volgende = Array.from({ length: n - 1 }, (_, k) => (actief + 1 + k) % n);
  const d = diensten[tekst];

  return (
    <section
      ref={sectieRef}
      aria-label="Onze diensten"
      aria-roledescription="carrousel"
      className="relative isolate flex min-h-[44rem] items-center overflow-hidden bg-[#0a1430] text-white lg:min-h-[max(42rem,min(100svh,52rem))]"
      onPointerEnter={() => {
        setPauze(true);
        setAllesLaden(true);
      }}
      onPointerLeave={() => setPauze(false)}
      onFocus={() => {
        setPauze(true);
        setAllesLaden(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setPauze(false);
      }}
    >
      {/* Achtergronden: de actieve bovenaan, de vorige eronder tot de overgang klaar is */}
      {diensten.map((x, i) => (
        <div
          key={x.titel}
          ref={(el) => {
            lagen.current[i] = el;
          }}
          aria-hidden="true"
          className={cn(
            "absolute inset-0 origin-center",
            i === actief
              ? "z-[2] opacity-100 will-change-[clip-path,transform]"
              : i === vorige
                ? "z-[1] opacity-100 will-change-[clip-path,transform]"
                : "z-0 opacity-0",
            stil && "transition-opacity duration-700",
          )}
        >
          {(i === 0 || i === actief || i === vorige || allesLaden) && (
            <Beeld
              src={asset(x.beeld.src)}
              bronnen={kleinereBronnen(x.beeld)}
              alt=""
              fill
              sizes="100vw"
              className={cn("object-cover", i === actief && !stil && "diensten-slider-zoom")}
              style={{ objectPosition: x.beeld.positie }}
            />
          )}
        </div>
      ))}

      {/* Leesbaarheid: zacht donker links (geen zware vignet) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[3] bg-[linear-gradient(90deg,rgb(6_10_26/0.82)_0%,rgb(6_10_26/0.55)_32%,rgb(6_10_26/0.15)_62%,transparent_80%)]"
      />
      {/* Overgang vanuit de reviews: het donkerblauw (#0a1430) loopt in vele stappen zacht over in de foto */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[3] h-52 bg-[linear-gradient(180deg,#0a1430_0%,rgb(10_20_48/0.94)_14%,rgb(10_20_48/0.82)_28%,rgb(10_20_48/0.62)_44%,rgb(10_20_48/0.4)_60%,rgb(10_20_48/0.2)_76%,rgb(10_20_48/0.07)_90%,transparent_100%)] sm:h-64"
      />
      {/* Onderaan: de foto loopt zacht over in het wit van de USP-banner eronder */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-52 bg-[linear-gradient(0deg,#fff_0%,rgb(255_255_255/0.94)_12%,rgb(255_255_255/0.78)_25%,rgb(255_255_255/0.55)_40%,rgb(255_255_255/0.32)_56%,rgb(255_255_255/0.14)_72%,rgb(255_255_255/0.04)_88%,transparent_100%)] sm:h-64"
      />

      {/* Rode rand van het kaartje die tijdens de overgang meegroeit met de foto (enkel zichtbaar tijdens de animatie) */}
      <div ref={rand} aria-hidden="true" className="pointer-events-none absolute z-[3] border-2 border-vermiljoen opacity-0" />

      <Container className="relative z-[4] flex flex-col justify-center gap-12 py-40 sm:py-48 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 lg:py-44">
        {/* Tekst van de getoonde dienst */}
        <div
          className={cn(
            "transition-[opacity,translate] duration-300 ease-in lg:col-span-5",
            tekstWeg && !stil ? "-translate-y-3 opacity-0" : "translate-y-0 opacity-100",
          )}
          aria-live="polite"
        >
          <div key={tekst} className="diensten-slider-tekst">
            <p className="t-bovenlabel flex items-center gap-3 text-white/75">
              <Strepen className="h-3.5 w-[17px] shrink-0" />
              Onze diensten
            </p>
            <h2 className="t-h1 mt-5 text-balance">
              {/* Woorden met een koppelteken (bv. H₂-motorreiniging) niet afbreken */}
              {d.titel.split(" ").map((woord, w) => (
                <span key={w}>
                  {w > 0 && " "}
                  <span className="whitespace-nowrap">{woord}</span>
                </span>
              ))}
            </h2>
            {d.vraag && <p className="t-intro mt-4 text-white">{d.vraag}</p>}
            <div className="t-body mt-4 max-w-md space-y-2 text-white/75">
              {d.tekst.map((zin) => (
                <p key={zin}>{zin}</p>
              ))}
            </div>
            <div className="mt-8">
              <DienstAfspraak dienst={d.keuze ?? d.titel} label={d.knop.label} onderwerp={onderwerp} />
            </div>
          </div>
        </div>

        {/* Kaartjes van de volgende diensten + bediening */}
        <div className="lg:col-span-6 lg:col-start-7">
          {/* Meer kaartjes dan er plaats is? Dan lopen ze rechts uit beeld en kun je erdoor schuiven (swipen, trackpad
              of slepen met de muis). De strook loopt door tot de rechterrand van het scherm; de ruimte boven en onder
              houdt het optillen bij hover en de schaduw zichtbaar. */}
          <div
            ref={strook}
            className={cn(
              "no-scrollbar -mt-4 -mb-16 -ml-6 overflow-x-auto overscroll-x-contain pt-4 pb-16 pl-6",
              // Tot de rechterrand van het scherm: de ruimte tussen de container en de schermrand (zie Container)
              "[--rand-r:1rem] sm:[--rand-r:1.5rem] lg:[--rand-r:max(2rem,calc((100vw-80rem)/2+2rem))]",
              "mr-[calc(-1*var(--rand-r))] pr-[var(--rand-r)]",
              // Doorgeschoven kaartjes vervagen links zacht (in de lege marge; in rust valt er niets onder)
              "[mask-image:linear-gradient(90deg,transparent,#000_1.5rem)]",
              "cursor-grab snap-x snap-proximity scroll-pl-6 active:cursor-grabbing",
            )}
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse" || e.button !== 0 || !strook.current) return;
              sleep.current = { x: e.clientX, links: strook.current.scrollLeft, bewogen: false };
            }}
            onPointerMove={(e) => {
              const st = sleep.current;
              const el = strook.current;
              if (!st || !el) return;
              const dx = e.clientX - st.x;
              if (!st.bewogen && Math.abs(dx) < 6) return;
              if (!st.bewogen) {
                st.bewogen = true;
                el.setPointerCapture(e.pointerId);
                el.style.scrollSnapType = "none";
              }
              el.scrollLeft = st.links - dx;
            }}
            onPointerUp={(e) => {
              const st = sleep.current;
              sleep.current = null;
              if (!st?.bewogen || !strook.current) return;
              negeerKlik.current = true;
              strook.current.releasePointerCapture(e.pointerId);
              strook.current.style.scrollSnapType = "";
            }}
            onPointerCancel={() => {
              sleep.current = null;
              if (strook.current) strook.current.style.scrollSnapType = "";
            }}
            onClickCapture={(e) => {
              if (!negeerKlik.current) return;
              negeerKlik.current = false;
              e.preventDefault();
              e.stopPropagation();
            }}
            onDragStart={(e) => e.preventDefault()}
          >
          <ul className="flex w-max gap-3 sm:gap-4">
            {volgende.map((i) => (
              <li
                key={diensten[i].titel}
                className="shrink-0 snap-start"
                ref={(el) => {
                  if (el) kaarten.current.set(i, el);
                  else kaarten.current.delete(i);
                }}
              >
                <button
                  type="button"
                  onClick={() => ga(i)}
                  aria-label={`Toon ${diensten[i].kaart ?? diensten[i].titel}`}
                  className="group relative block aspect-[3/4] w-44 cursor-pointer overflow-hidden rounded-[20px] [container-type:inline-size] shadow-[0_30px_50px_-24px_rgb(0_0_0/0.9)] transition-[transform,box-shadow] duration-500 ease-out hover:-translate-y-1.5 sm:w-48 lg:w-56"
                >
                  <Beeld
                    src={asset(diensten[i].beeld.staand ?? diensten[i].beeld.src)}
                    alt=""
                    fill
                    sizes="14rem"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                    style={{ objectPosition: diensten[i].beeld.positie }}
                  />
                  {/* Witte overlay (lichter bij hover): groot contrast met de uitgelichte dienst; onderaan dekkender zodat de donkerblauwe titel goed leesbaar is */}
                  <span aria-hidden="true" className="absolute inset-0 bg-white/20 transition-opacity duration-500 group-hover:opacity-0" />
                  <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(0deg,rgb(255_255_255/0.92)_0%,rgb(255_255_255/0.6)_20%,rgb(255_255_255/0)_42%)]" />
                  {/* Rode rand bovenop de foto */}
                  <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[20px] border-2 border-vermiljoen" />
                  {/* Titel in hoofdletters op één lijn: de grootte volgt de breedte van het kaartje (cqw), zodat de langste
                      titel ("Officiële Forté verdeler") net past en alle kaartjes dezelfde lettergrootte hebben */}
                  <span className="absolute inset-x-[7cqw] bottom-[7cqw] text-left">
                    <span className="block text-[6cqw] leading-tight font-[700] tracking-[0.02em] whitespace-nowrap text-[#0a1430] uppercase">
                      {diensten[i].kaart ?? diensten[i].titel}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          </div>

          <div className="relative z-[1] mt-7 flex items-center gap-5 sm:mt-9">
            <div className="flex gap-2">
              {[
                { stap: -1, label: "Vorige dienst", pijl: "M15 6l-6 6 6 6" },
                { stap: 1, label: "Volgende dienst", pijl: "M9 6l6 6-6 6" },
              ].map((k) => (
                <button
                  key={k.label}
                  type="button"
                  onClick={() => ga(actief + k.stap)}
                  aria-label={k.label}
                  className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-white/30 backdrop-blur-sm transition-colors duration-300 hover:border-white hover:bg-white hover:text-black"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={k.pijl} />
                  </svg>
                </button>
              ))}
            </div>
            {/* Voortgang: één streepje per dienst; het actieve loopt vol tot de volgende */}
            <div className="flex flex-1 gap-1.5" aria-hidden="true">
              {diensten.map((x, i) => (
                <span key={x.titel} className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-white/20">
                  {i < actief && <span className="absolute inset-0 bg-white/70" />}
                  {i === actief && (
                    <span
                      key={`${actief}-balk`}
                      className={cn("diensten-slider-voortgang absolute inset-0 origin-left bg-vermiljoen", !loopt && "is-gepauzeerd")}
                      style={{ animationDuration: `${AUTO_MS}ms` } as CSSProperties}
                    />
                  )}
                </span>
              ))}
            </div>
            <p className="flex items-baseline gap-1.5 tabular-nums" aria-label={`Dienst ${actief + 1} van ${n}`}>
              <span className="t-h3">{nr(actief)}</span>
              <span className="t-klein text-white/50">/ {nr(n - 1)}</span>
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

/** Staande uitsnede op gsm, vierkante op tablet (als die er zijn); de brede blijft voor desktop */
function kleinereBronnen(b: Dienst["beeld"]): BeeldBron[] {
  return [
    ...(b.staand ? [{ media: "(max-width: 639px)", src: asset(b.staand) }] : []),
    ...(b.vierkant ? [{ media: "(max-width: 1023px)", src: asset(b.vierkant) }] : []),
  ];
}
