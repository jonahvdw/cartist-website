"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { asset, cn } from "@/lib/utils";
import { KnopButton, Strepen } from "@/components/ui/basis";
import { naarTagManager } from "@/lib/toestemming";
import { useWagenNamen } from "./WagenNamen";
import { Keuzelijst } from "./Keuzelijst";
import { BudgetSchuif } from "./BudgetSchuif";
import { BUDGET, DROOMWAGEN, KIES_REDEN } from "@/lib/formulier";

/**
 * CONTACTFORMULIER ALS KLEMBORD (homepagina).
 *
 * Vragen: waarvoor (keuzelijst: onderhoud, herstellingen, een wagen uit ons aanbod, mijn droomwagen vinden, mijn
 * tweedehandswagen verkopen; bij "Mijn droomwagen vinden" verschijnt een budgetschuif van 5.000 tot 200.000 euro),
 * volledige naam, e-mail, telefoon, adres (optioneel) en meer informatie (optioneel). In elk veld staat een lichtgrijs voorbeeld dat verdwijnt
 * zodra je begint te typen.
 *
 * Versturen (zie verstuur):
 *  1. Het klembord verkleint en schuift in een map.
 *  2. De wagen uit het logo rijdt binnen, de map gaat in de wagen.
 *  3. De wagen vertrekt en rijdt rechts uit beeld; intussen verschijnt "Bedankt".
 * Mislukt het versturen, dan komt het klembord terug met een foutmelding. Bij "beperk beweging": meteen "Bedankt".
 *
 * Verstuurt naar NEXT_PUBLIC_FORM_ENDPOINT: de Cartist-Worker (<adres van NEXT_PUBLIC_CMS_API>/aanvraag), die een
 * opgemaakte e-mail van een no-reply-adres naar info@cartist.be stuurt (zie cms-worker/src/aanvraag.ts en de README
 * daar). Zonder adres: testmodus (er wordt niets verstuurd, de animatie speelt wel, met een melding).
 */
const ENDPOINT = process.env.NEXT_PUBLIC_FORM_ENDPOINT || "";
const ANDERE_VRAGEN = "Andere vragen";

/**
 * Verstuurd: "/bedankt/" achter de url van de pagina (zonder herladen), zodat de aanvraag als conversie
 * gemeten kan worden. Met toestemming gaat er ook meteen een conversie naar Google Tag Manager (gebeurtenis
 * "generate_lead"), Google Analytics en de Meta Pixel.
 * Voor elke pagina met een formulier bestaat ook een echte /bedankt/-pagina (bij herladen of delen).
 */
function markeerBedankt(onderwerp: string) {
  const pad = location.pathname;
  if (!pad.endsWith("/bedankt/")) window.history.pushState(null, "", `${pad.replace(/\/?$/, "/")}bedankt/`);
  const w = window as Window & { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void };
  naarTagManager({ event: "generate_lead", form_name: onderwerp });
  w.gtag?.("event", "generate_lead", { form_name: onderwerp });
  w.fbq?.("track", "Lead", { content_name: onderwerp });
}

/** Terug naar de gewone url (bv. bij opnieuw invullen of het sluiten van de popup) */
export function verwijderBedankt() {
  const pad = location.pathname;
  if (pad.endsWith("/bedankt/")) window.history.replaceState(null, "", pad.replace(/bedankt\/$/, ""));
}
const ZACHT = "cubic-bezier(0.65, 0, 0.35, 1)";

type Fase = "invullen" | "onderweg" | "bedankt";

export function KlembordFormulier({
  onderwerp,
  standaard = "",
  email = "",
}: {
  /** Onderwerp van de e-mail (verborgen veld; zo weet Cartist van welke pagina het bericht komt) */
  onderwerp: string;
  /** Vooraf gekozen keuze: enkel wanneer de bezoeker via een specifieke knop komt (bv. "Plan een afspraak in") */
  standaard?: string;
  /** Vooraf ingevuld e-mailadres */
  email?: string;
}) {
  const id = useId();
  const [fase, setFase] = useState<Fase>("invullen");
  const [fout, setFout] = useState(false);
  const [test, setTest] = useState(false);
  const podiumRef = useRef<HTMLDivElement>(null);
  const groepRef = useRef<HTMLDivElement>(null);
  const klembordRef = useRef<HTMLDivElement>(null);
  const achterRef = useRef<HTMLDivElement>(null);
  const voorRef = useRef<HTMLDivElement>(null);
  const autoRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const animaties = useRef<Animation[]>([]);

  const wagenNamen = useWagenNamen();
  // Overal op de site dezelfde keuzes (de wagens uit het aanbod komen er vanzelf bij)
  const keuzes = [
    "H₂-motorreiniging",
    "Automaat flushen",
    "Onderhoud",
    "Herstellingen",
    "Banden en depannage",
    "Advies over Forté-producten",
    ...wagenNamen.map((naam) => `Interesse in de ${naam}`),
    DROOMWAGEN,
    "Mijn tweedehandswagen verkopen",
    ANDERE_VRAGEN,
  ];
  // Bij "Andere vragen" moet "Meer informatie" ingevuld worden (anders weten we niet waarover het gaat)
  const [reden, setReden] = useState(standaard);
  const meerVerplicht = reden === ANDERE_VRAGEN;
  const [budget, setBudget] = useState<[number, number]>([BUDGET.min, BUDGET.max]);

  // Een knop elders op de pagina (bv. "Niet gevonden wat je zocht?") kiest een reden: de keuzelijst begint opnieuw
  // met die keuze (nieuwe key), zodat ook het budgetvak meteen verschijnt
  const [voorkeuze, setVoorkeuze] = useState("");
  useEffect(() => {
    const kies = (e: Event) => {
      const keuze = (e as CustomEvent<string>).detail;
      if (!keuze || fase !== "invullen") return;
      setVoorkeuze(keuze);
      setReden(keuze);
    };
    window.addEventListener(KIES_REDEN, kies);
    return () => window.removeEventListener(KIES_REDEN, kies);
  }, [fase]);

  const stuurDoor = async (form: HTMLFormElement) => {
    if (!ENDPOINT) return "test" as const;
    const res = await fetch(ENDPOINT, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(String(res.status));
    return "ok" as const;
  };

  const terugzetten = () => {
    animaties.current.splice(0).forEach((a) => a.cancel());
    for (const el of [achterRef.current, voorRef.current, autoRef.current]) if (el) el.removeAttribute("style");
    autoRef.current?.classList.remove("rijdt");
    if (podiumRef.current) podiumRef.current.style.height = "";
  };

  async function verstuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (fase !== "invullen") return;
    const form = e.currentTarget;
    setFout(false);
    const verzending = stuurDoor(form);

    const podium = podiumRef.current!;
    const groep = groepRef.current!;
    const klembord = klembordRef.current!;
    const achter = achterRef.current!;
    const voor = voorRef.current!;
    const auto = autoRef.current!;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      try {
        setTest((await verzending) === "test");
        setFase("bedankt");
        markeerBedankt(onderwerp);
      } catch {
        setFout(true);
      }
      return;
    }

    setFase("onderweg");
    // Het begin van het formulier in beeld brengen: de animatie speelt bovenaan het klembord. Op gsm staat de
    // verstuurknop onderaan een lang formulier en speelde alles anders buiten beeld af.
    const podiumBoven = podium.getBoundingClientRect().top;
    if (podiumBoven < 72) window.scrollTo({ top: window.scrollY + podiumBoven - 88, behavior: "smooth" });
    const speel = (el: Element, kf: Keyframe[], opties: KeyframeAnimationOptions) => {
      const a = el.animate(kf, { fill: "both", easing: ZACHT, ...opties });
      animaties.current.push(a);
      return a;
    };

    // ——— Maten (binnen het podium; het klembord staat linksboven) ———
    const W = klembord.offsetWidth;
    const H = klembord.offsetHeight;
    podium.style.height = `${H}px`; // geen sprong in de pagina tijdens de animatie
    const s = Math.min(0.5, 300 / W, 320 / H); // verkleining (ook begrensd op de hoogte: gsm)
    const w = W * s;
    const h = H * s;
    // Map: altijd in dezelfde verhouding (zoals op een computer). Op gsm is het klembord veel hoger dan breed; de map
    // volgde dat en zag er uitgerekt uit. Het (smalle) klembord schuift er gewoon in het midden in.
    const fh = h * 1.1;
    const fw = Math.min(W * 0.92, Math.max(w * 1.16, fh * 0.84));
    const fx = (W - fw) / 2;
    const fy = Math.max(16, H * 0.08);
    const cx = (W - w) / 2;
    const cyBoven = fy - h * 0.55; // boven de map
    const cyIn = fy + fh * 0.07; // in de map
    Object.assign(achter.style, { left: `${fx}px`, top: `${fy}px`, width: `${fw}px`, height: `${fh}px` });
    Object.assign(voor.style, { left: `${fx}px`, top: `${fy + fh * 0.3}px`, width: `${fw}px`, height: `${fh * 0.7}px` });

    const autoW = Math.min(W * 0.75, 360);
    const autoH = autoW * (298 / 1100);
    const autoX = (W - autoW) / 2;
    const autoY = Math.min(H - autoH - 8, fy + fh + 48);
    const podiumLinks = podium.getBoundingClientRect().left;
    const vanLinks = -podiumLinks - autoW - 20; // links buiten beeld: daar wacht de wagen
    Object.assign(auto.style, {
      left: "0px",
      top: `${autoY}px`,
      width: `${autoW}px`,
      height: `${autoH}px`,
      transform: `translateX(${vanLinks}px)`,
    });

    // 1. Klembord verkleint (boven de map), de map verschijnt; dan schuift het klembord in de map
    speel(achter, [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 450, delay: 150 });
    speel(voor, [{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 450, delay: 150 });
    speel(
      klembord,
      [
        { transformOrigin: "0 0", transform: "none" },
        { transformOrigin: "0 0", transform: `translate(${cx}px, ${cyBoven}px) scale(${s})`, offset: 0.55 },
        { transformOrigin: "0 0", transform: `translate(${cx}px, ${cyIn}px) scale(${s})` },
      ],
      { duration: 1000 },
    );

    // Wachten op het versturen (loopt al sinds de klik)
    let resultaat: "ok" | "test";
    try {
      [resultaat] = await Promise.all([verzending, wacht(1000)]);
    } catch {
      terugzetten();
      setFase("invullen");
      setFout(true);
      return;
    }
    setTest(resultaat === "test");

    // 2. De wagen rijdt binnen (van links buiten beeld) en stopt onder de map
    auto.classList.add("rijdt");
    const binnen = speel(auto, [{ transform: `translateX(${vanLinks}px)` }, { transform: `translateX(${autoX}px)` }], {
      duration: 900,
      easing: "cubic-bezier(0.2, 0.7, 0.3, 1)",
    });
    await binnen.finished.catch(() => undefined);
    auto.classList.remove("rijdt");

    // 3. De map (met het klembord) verkleint en gaat in de wagen
    const doelX = autoX + autoW * 0.5;
    const doelY = autoY + autoH * 0.38;
    const mapMidX = fx + fw / 2;
    const mapMidY = fy + fh / 2;
    const m = (autoW * 0.22) / fw;
    const inWagen = speel(
      groep,
      [
        { transformOrigin: `${mapMidX}px ${mapMidY}px`, transform: "none", opacity: 1 },
        { transformOrigin: `${mapMidX}px ${mapMidY}px`, transform: `translate(${doelX - mapMidX}px, ${doelY - mapMidY}px) scale(${m})`, opacity: 1, offset: 0.92 },
        { transformOrigin: `${mapMidX}px ${mapMidY}px`, transform: `translate(${doelX - mapMidX}px, ${doelY - mapMidY}px) scale(${m * 0.6})`, opacity: 0 },
      ],
      { duration: 700 },
    );
    await inWagen.finished.catch(() => undefined);

    // 4. De wagen vertrekt naar rechts uit beeld; "Bedankt" verschijnt
    auto.classList.add("rijdt");
    setFase("bedankt");
    markeerBedankt(onderwerp);
    const naarRechts = window.innerWidth - podiumLinks + 20;
    const weg = speel(auto, [{ transform: `translateX(${autoX}px)` }, { transform: `translateX(${naarRechts}px)` }], {
      duration: 1000,
      easing: "cubic-bezier(0.5, 0, 0.9, 0.6)",
    });
    await weg.finished.catch(() => undefined);
    auto.classList.remove("rijdt");
    form.reset();
    // Het podium krimpt zacht tot rond "Bedankt" (geen grote lege ruimte)
    const bedankt = podium.querySelector<HTMLElement>("[role=status]");
    if (bedankt) podium.style.height = `${bedankt.offsetTop + bedankt.offsetHeight + 24}px`;
  }

  /** Opnieuw invullen (na "Bedankt") */
  const opnieuw = () => {
    verwijderBedankt();
    terugzetten();
    formRef.current?.reset();
    setBudget([BUDGET.min, BUDGET.max]);
    setTest(false);
    setFase("invullen");
  };

  /** Velden: zacht grijs vlak, bij focus wit met een kobaltblauwe rand en zachte gloed (zie .kveld in globals.css) */
  const veld = "kveld";

  return (
    <div ref={podiumRef} className="klembord-podium relative transition-[height] duration-500">
      {/* Klembord + map (worden samen verplaatst wanneer de map in de wagen gaat) */}
      <div ref={groepRef} className={cn("relative", fase === "bedankt" && "invisible")}>
        <div ref={achterRef} aria-hidden="true" className="klembord-map-achter" />
        <div ref={klembordRef} className="klembord relative z-[2]">
          {/* Klem */}
          <div aria-hidden="true" className="klembord-klem">
            <span className="klembord-klem-gat" />
          </div>
          {/* Blad */}
          <div className="klembord-blad">
            <div className="flex items-center justify-between gap-4 border-b border-lijn pb-4">
              <p className="t-bovenlabel flex items-center gap-3 text-tekst-2">
                <Strepen className="h-3.5 w-[17px] shrink-0" />
                Contactformulier
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img decoding="async" src={asset("/logo/cartist-beeldmerk-160.webp")} alt="" width={32} height={32} className="size-7" />
            </div>

            <form ref={formRef} onSubmit={verstuur} className="mt-6 grid gap-5 sm:grid-cols-2">
              <input type="hidden" name="onderwerp" value={onderwerp} />
              {/* Lokveld tegen spambots (de Worker verstuurt niets als "_gotcha" ingevuld is): onzichtbaar voor
                  mensen en schermlezers, niet bereikbaar met Tab */}
              <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" className="pointer-events-none absolute -left-[9999px] size-px opacity-0" />

              <div className="sm:col-span-2">
                <label htmlFor={`${id}-reden`} className="kveld-label">
                  Voor wat neem je contact op?<span className="text-vermiljoen" aria-hidden="true"> *</span>
                </label>
                <Keuzelijst
                  key={voorkeuze}
                  id={`${id}-reden`}
                  name="reden"
                  keuzes={keuzes}
                  standaard={voorkeuze || standaard}
                  verplicht
                  onChange={setReden}
                />
              </div>

              {/* Mijn droomwagen vinden: raming van het budget (verschijnt enkel bij die keuze) */}
              {reden === DROOMWAGEN && (
                <div className="sm:col-span-2">
                  <BudgetSchuif id={`${id}-budget`} waarde={budget} onChange={setBudget} />
                </div>
              )}

              <div className="sm:col-span-2">
                <label htmlFor={`${id}-naam`} className="kveld-label">
                  Volledige naam<span className="text-vermiljoen" aria-hidden="true"> *</span>
                </label>
                <input id={`${id}-naam`} name="naam" maxLength={100} required autoComplete="name" placeholder="bv. Jan Peeters" className={veld} />
              </div>
              <div>
                <label htmlFor={`${id}-email`} className="kveld-label">
                  E-mail<span className="text-vermiljoen" aria-hidden="true"> *</span>
                </label>
                <input id={`${id}-email`} name="email" maxLength={200} type="email" required autoComplete="email" defaultValue={email} placeholder="bv. jan.peeters@gmail.com" className={veld} />
              </div>
              <div>
                <label htmlFor={`${id}-telefoon`} className="kveld-label">
                  Telefoon<span className="text-vermiljoen" aria-hidden="true"> *</span>
                </label>
                <input id={`${id}-telefoon`} name="telefoon" maxLength={40} type="tel" required autoComplete="tel" placeholder="bv. 0470 12 34 56" className={veld} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor={`${id}-adres`} className="kveld-label">
                  Adres <span className="kveld-optioneel">(optioneel)</span>
                </label>
                <input id={`${id}-adres`} name="adres" maxLength={200} autoComplete="street-address" placeholder="bv. Kerkstraat 1, 8840 Oostnieuwkerke" className={veld} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor={`${id}-bericht`} className="kveld-label">
                  Meer informatie{" "}
                  {meerVerplicht ? (
                    <span className="text-vermiljoen" aria-hidden="true">
                      *
                    </span>
                  ) : (
                    <span className="kveld-optioneel">(optioneel)</span>
                  )}
                </label>
                <textarea
                  id={`${id}-bericht`}
                  name="bericht"
                  rows={4}
                  maxLength={4000}
                  required={meerVerplicht}
                  placeholder={meerVerplicht ? "Wat wil je ons vragen?" : "Laat ons weten waarmee we je kunnen helpen"}
                  className={cn(veld, "kveld-tekst")}
                />
              </div>

              <div className="flex flex-col items-center pt-1 text-center sm:col-span-2">
                <KnopButton type="submit" disabled={fase !== "invullen"}>
                  Verstuur
                </KnopButton>
                {/* Informatie over de verwerking van de gegevens (AVG) */}
                <p className="mt-3 max-w-sm text-xs leading-5 text-tekst-2">
                  We gebruiken je gegevens enkel om je vraag te beantwoorden. Meer daarover in ons{" "}
                  <Link href="/privacybeleid/" className="font-[650] text-black underline underline-offset-2">
                    privacybeleid
                  </Link>
                  .
                </p>
                {fout && (
                  <p role="alert" className="t-klein mt-3 text-[var(--kleur-fout)]">
                    Er ging iets mis bij het versturen. Probeer het opnieuw of bel ons.
                  </p>
                )}
              </div>
            </form>
          </div>
        </div>
        <div ref={voorRef} aria-hidden="true" className="klembord-map-voor">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img decoding="async" src={asset("/logo/cartist-beeldmerk-160.webp")} alt="" width={48} height={48} className="aspect-square h-auto w-[22%] max-w-12 opacity-90" />
        </div>
      </div>

      {/* De wagen die de map wegbrengt */}
      <div ref={autoRef} aria-hidden="true" className="klembord-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" decoding="async" src={asset("/images/cartist/auto-silhouet-wit-660.webp")} alt="" className="absolute inset-0 size-full" draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" decoding="async" src={asset("/images/cartist/auto-wiel-wit-92.webp")} alt="" className="usp-wiel absolute top-[46.98%] left-[13.18%] h-[51%] w-[13.82%]" draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img loading="lazy" decoding="async" src={asset("/images/cartist/auto-wiel-wit-92.webp")} alt="" className="usp-wiel absolute top-[46.98%] left-[72.45%] h-[51%] w-[13.82%]" draggable={false} />
      </div>

      {/* Bedankt */}
      <div role="status" aria-live="polite" className="pointer-events-none absolute inset-x-0 top-[12%] text-center">
        {fase === "bedankt" && (
          <div className="klembord-bedankt pointer-events-auto">
            <p className="t-h1 text-white">Bedankt!</p>
            <p className="t-intro mx-auto mt-4 max-w-md text-white/75">
              Je aanvraag is onderweg. We nemen binnen de 48 uur contact met je op.
            </p>
            {test && (
              <p className="t-klein mx-auto mt-4 max-w-md bg-amber-300 px-3 py-2 text-black">
                Testmodus: het formulier is nog niet gekoppeld aan een e-mailadres. Er werd niets verstuurd.
              </p>
            )}
            <button type="button" onClick={opnieuw} className="t-klein mt-6 cursor-pointer font-[650] text-white underline underline-offset-4">
              Nog een aanvraag versturen
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const wacht = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
