"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Wagen } from "@/data/wagens";
import { cn, formatKm } from "@/lib/utils";
import { stagger } from "@/lib/motion";
import { IconKruis, IconLoep, IconVinkje } from "@/components/ui/Icons";
import { AanbodKaart } from "./WagenKaart";

type Sortering =
  "standaard" | "nieuwste" | "prijs-laag" | "prijs-hoog" | "km-laag";
type Bereik = [number, number];
type Keuzeveld = "merk" | "carrosserie" | "brandstof" | "transmissie";

/** Bouwjaar van de eerste inschrijving ("10/2016" → 2016), anders het bouwjaar */
const jaarVan = (w: Wagen) => {
  const uitInschrijving = w.eersteInschrijving?.match(/(\d{4})/)?.[1];
  return uitInschrijving ? Number(uitInschrijving) : w.bouwjaar;
};

/** Alles waarop de zoekbalk zoekt, in kleine letters */
const zoektekst = (w: Wagen) =>
  [
    w.merk,
    w.uitvoering,
    w.reeks,
    w.brandstof,
    w.transmissie,
    w.carrosserie,
    w.kleur,
    jaarVan(w),
    ...w.opties,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

const KM_STAP = 5000;
const DIT_JAAR = new Date().getFullYear();

/**
 * Alle beschikbare wagens met een zoekbalk en filters:
 * - zoekbalk over de volle breedte (merk, model, brandstof, opties, …);
 * - Automerk, Carrosserie, Brandstof en Transmissie: meerkeuze (aanvinken);
 * - Kilometers en Bouwjaar (eerste inschrijving): schuifregelaar "tussen … en …".
 * Alles zit in één glazen filterbalk; op gsm klappen de filters open met de knop "Filters". Elke filter opent een
 * paneel. Onder de balk: het aantal wagens, de gekozen filters als labels (klik = weg) en de sortering. Wagens zonder een gegeven vallen pas weg als je op dat gegeven filtert.
 */
export function AanbodLijst({ wagens }: { wagens: Wagen[] }) {
  const id = useId();
  const [zoek, setZoek] = useState("");
  const [gekozen, setGekozen] = useState<Record<Keuzeveld, string[]>>({
    merk: [],
    carrosserie: [],
    brandstof: [],
    transmissie: [],
  });
  const [sortering, setSortering] = useState<Sortering>("standaard");
  const [open, setOpen] = useState<string | null>(null);
  // Enkel op gsm: zijn de filters uitgeklapt?
  const [uitgeklapt, setUitgeklapt] = useState(false);

  // Mogelijke waarden uit het aanbod
  const keuzes = useMemo(() => {
    const uniek = (veld: Keuzeveld) =>
      [
        ...new Set(
          wagens
            .map((w) => w[veld])
            .filter((x): x is NonNullable<typeof x> => x !== undefined),
        ),
      ].sort();
    return {
      merk: uniek("merk"),
      carrosserie: uniek("carrosserie"),
      brandstof: uniek("brandstof"),
      transmissie: uniek("transmissie"),
    };
  }, [wagens]);

  // Grenzen van de schuifregelaars: kilometers in stappen van 5.000 km; bouwjaar tot dit jaar
  const kmMax = useMemo(() => {
    const hoogste = Math.max(0, ...wagens.map((w) => w.kilometerstand ?? 0));
    return Math.max(50000, Math.ceil(hoogste / KM_STAP) * KM_STAP);
  }, [wagens]);
  const jaarMin = useMemo(() => {
    const jaren = wagens
      .map(jaarVan)
      .filter((j): j is number => j !== undefined);
    return Math.min(DIT_JAAR - 10, ...jaren);
  }, [wagens]);
  const [km, setKm] = useState<Bereik>([0, kmMax]);
  const [jaar, setJaar] = useState<Bereik>([jaarMin, DIT_JAAR]);
  const kmActief = km[0] > 0 || km[1] < kmMax;
  const jaarActief = jaar[0] > jaarMin || jaar[1] < DIT_JAAR;

  const sorteringen: [Sortering, string][] = [
    ["nieuwste", "Nieuwste eerst"],
    ["prijs-laag", "Prijs: laag naar hoog"],
    ["prijs-hoog", "Prijs: hoog naar laag"],
    ["km-laag", "Minste kilometers"],
  ];

  const resultaat = useMemo(() => {
    const termen = zoek.toLowerCase().split(/\s+/).filter(Boolean);
    const past = (veld: Keuzeveld, w: Wagen) => {
      const lijst = gekozen[veld];
      const v = w[veld];
      return lijst.length === 0 || (v !== undefined && lijst.includes(v));
    };
    const lijst = wagens.filter((w) => {
      const tekst = zoektekst(w);
      const j = jaarVan(w);
      return (
        termen.every((t) => tekst.includes(t)) &&
        past("merk", w) &&
        past("carrosserie", w) &&
        past("brandstof", w) &&
        past("transmissie", w) &&
        (!kmActief ||
          (w.kilometerstand !== undefined &&
            w.kilometerstand >= km[0] &&
            w.kilometerstand <= km[1])) &&
        (!jaarActief || (j !== undefined && j >= jaar[0] && j <= jaar[1]))
      );
    });
    // Onbekende waarden achteraan
    const getal = (v: number | undefined, achteraan: number) => v ?? achteraan;
    return [...lijst].sort((a, b) => {
      if (sortering === "prijs-laag")
        return getal(a.prijs, Infinity) - getal(b.prijs, Infinity);
      if (sortering === "prijs-hoog")
        return getal(b.prijs, -Infinity) - getal(a.prijs, -Infinity);
      if (sortering === "km-laag")
        return (
          getal(a.kilometerstand, Infinity) - getal(b.kilometerstand, Infinity)
        );
      if (sortering === "nieuwste")
        return getal(jaarVan(b), -Infinity) - getal(jaarVan(a), -Infinity);
      return 0;
    });
  }, [wagens, zoek, gekozen, km, kmActief, jaar, jaarActief, sortering]);

  const filtersActief =
    Boolean(zoek) ||
    Object.values(gekozen).some((l) => l.length > 0) ||
    kmActief ||
    jaarActief;
  const wis = () => {
    setZoek("");
    setGekozen({ merk: [], carrosserie: [], brandstof: [], transmissie: [] });
    setKm([0, kmMax]);
    setJaar([jaarMin, DIT_JAAR]);
  };

  // Paneel sluiten bij klikken buiten de filters of met Escape
  const filtersRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const klik = (e: PointerEvent) => {
      if (!filtersRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const toets = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", klik);
    document.addEventListener("keydown", toets);
    return () => {
      document.removeEventListener("pointerdown", klik);
      document.removeEventListener("keydown", toets);
    };
  }, [open]);

  // Gekozen filters als labels onder de balk
  const labels: { sleutel: string; tekst: string; weg: () => void }[] = [
    ...(Object.keys(gekozen) as Keuzeveld[]).flatMap((veld) =>
      gekozen[veld].map((o) => ({
        sleutel: `${veld}-${o}`,
        tekst: o,
        weg: () =>
          setGekozen((g) => ({ ...g, [veld]: g[veld].filter((x) => x !== o) })),
      })),
    ),
    ...(kmActief
      ? [
          {
            sleutel: "km",
            tekst: `${formatKm(km[0])} – ${formatKm(km[1])} km`,
            weg: () => setKm([0, kmMax]),
          },
        ]
      : []),
    ...(jaarActief
      ? [
          {
            sleutel: "jaar",
            tekst: `${jaar[0]} – ${jaar[1]}`,
            weg: () => setJaar([jaarMin, DIT_JAAR]),
          },
        ]
      : []),
  ];
  const aantalTekst = `${resultaat.length} ${resultaat.length === 1 ? "wagen" : "wagens"}`;

  const wissel = (sleutel: string) =>
    setOpen((o) => (o === sleutel ? null : sleutel));

  const meerkeuze = (
    veld: Keuzeveld,
    label: string,
    uitlijning?: Uitlijning,
  ) => {
    const lijst = gekozen[veld];
    const zet = (nieuw: string[]) =>
      setGekozen((g) => ({ ...g, [veld]: nieuw }));
    return (
      <Filter
        sleutel={veld}
        label={label}
        waarde={
          lijst.length === 0
            ? undefined
            : lijst.length === 1
              ? lijst[0]
              : `${lijst.length} gekozen`
        }
        open={open === veld}
        onToggle={() => wissel(veld)}
        onWis={() => zet([])}
        onSluit={() => setOpen(null)}
        aantalTekst={aantalTekst}
        uitlijning={uitlijning}
      >
        {keuzes[veld].length === 0 ? (
          <p className="t-klein px-2.5 py-2 text-white/60">
            Nog geen gegevens in ons aanbod.
          </p>
        ) : (
          <ul className="space-y-1">
            {keuzes[veld].map((o) => {
              const aan = lijst.includes(o);
              const aantal = wagens.filter((w) => w[veld] === o).length;
              return (
                <li key={o}>
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/10">
                    <input
                      type="checkbox"
                      checked={aan}
                      onChange={() =>
                        zet(aan ? lijst.filter((g) => g !== o) : [...lijst, o])
                      }
                      className="peer sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "inline-flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white",
                        aan
                          ? "border-white bg-white text-kobalt"
                          : "border-white/40",
                      )}
                    >
                      {aan && <IconVinkje className="size-3.5" />}
                    </span>
                    <span className="t-klein flex-1 font-[650]">{o}</span>
                    <span className="t-klein text-white/50">{aantal}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </Filter>
    );
  };

  return (
    <div>
      {/* Filterbalk: zoeken bovenaan, filters eronder */}
      <div ref={filtersRef} className="aanbod-filterbalk relative z-20 rounded-3xl p-2">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <label htmlFor={`${id}-zoek`} className="sr-only">
              Zoek in ons aanbod
            </label>
            <IconLoep className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-white/60" />
            <input
              id={`${id}-zoek`}
              type="search"
              value={zoek}
              onChange={(e) => setZoek(e.target.value)}
              placeholder="Zoek je wagen"
              autoComplete="off"
              className="aanbod-zoek h-14 w-full rounded-2xl pr-12 pl-12 text-base text-ellipsis text-white placeholder:text-white/60 focus:outline-none"
            />
            {zoek && (
              <button
                type="button"
                onClick={() => setZoek("")}
                aria-label="Zoekterm wissen"
                className="absolute top-1/2 right-2.5 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white"
              >
                <IconKruis className="size-4" />
              </button>
            )}
          </div>
          {/* Gsm: filters in- en uitklappen */}
          <button
            type="button"
            onClick={() => {
              setUitgeklapt((u) => !u);
              setOpen(null);
            }}
            aria-expanded={uitgeklapt}
            aria-controls={`${id}-filters`}
            className="t-klein inline-flex h-14 shrink-0 cursor-pointer items-center gap-2 rounded-2xl bg-white px-4 font-[650] text-black sm:hidden"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-4">
              <path
                d="M3 7h10M19 7h2M3 17h2M11 17h10"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="16" cy="7" r="2.5" stroke="currentColor" strokeWidth="2" />
              <circle cx="8" cy="17" r="2.5" stroke="currentColor" strokeWidth="2" />
            </svg>
            Filters
            {labels.length > 0 && (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-kobalt text-xs text-white">
                {labels.length}
              </span>
            )}
          </button>
        </div>

        <div
          id={`${id}-filters`}
          className={cn(
            "mt-2 border-t border-white/12 pt-2 sm:grid sm:grid-cols-3 sm:gap-1 lg:grid-cols-6",
            !uitgeklapt && "hidden",
          )}
        >
          {meerkeuze("merk", "Automerk")}
          {meerkeuze("carrosserie", "Carrosserie")}
          {meerkeuze("brandstof", "Brandstof", "rechts-tablet")}
          {meerkeuze("transmissie", "Transmissie")}

          <Filter
            sleutel="km"
            label="Kilometers"
            waarde={
              kmActief
                ? `${formatKm(km[0])} – ${formatKm(km[1])} km`
                : undefined
            }
            open={open === "km"}
            onToggle={() => wissel("km")}
            onWis={() => setKm([0, kmMax])}
            onSluit={() => setOpen(null)}
            aantalTekst={aantalTekst}
            uitlijning="rechts"
          >
            <Schuif
              label="Kilometerstand"
              min={0}
              max={kmMax}
              stap={KM_STAP}
              waarde={km}
              onChange={setKm}
              toon={(v) => `${formatKm(v)} km`}
            />
          </Filter>

          <Filter
            sleutel="jaar"
            label="Bouwjaar"
            waarde={jaarActief ? `${jaar[0]} – ${jaar[1]}` : undefined}
            open={open === "jaar"}
            onToggle={() => wissel("jaar")}
            onWis={() => setJaar([jaarMin, DIT_JAAR])}
            onSluit={() => setOpen(null)}
            aantalTekst={aantalTekst}
            uitlijning="rechts"
          >
            <Schuif
              label="Eerste inschrijving"
              min={jaarMin}
              max={DIT_JAAR}
              stap={1}
              waarde={jaar}
              onChange={setJaar}
              toon={String}
            />
          </Filter>
        </div>
      </div>

      {/* Aantal wagens, gekozen filters en sortering */}
      <div className="mt-5 flex items-start justify-between gap-4">
        <div className="flex min-h-11 min-w-0 flex-wrap items-center gap-2">
          <p aria-live="polite" className="mr-2 font-[650] text-white">
            {aantalTekst}
          </p>
          {labels.map((l) => (
            <button
              key={l.sleutel}
              type="button"
              onClick={l.weg}
              aria-label={`Filter ${l.tekst} verwijderen`}
              className="t-klein inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 py-1.5 pr-2.5 pl-3.5 text-white transition-colors hover:border-white/40 hover:bg-white/20"
            >
              {l.tekst}
              <IconKruis className="size-3.5 text-white/70" />
            </button>
          ))}
          {filtersActief && (
            <button
              type="button"
              onClick={wis}
              className="t-klein cursor-pointer px-2 py-1.5 text-white/75 underline underline-offset-4 hover:text-white"
            >
              Alles wissen
            </button>
          )}
        </div>
        <label className="relative shrink-0">
          <span className="sr-only">Sorteer op</span>
          <select
            value={sortering}
            onChange={(e) => setSortering(e.target.value as Sortering)}
            className="aanbod-keuze t-klein h-11 cursor-pointer appearance-none rounded-full pr-10 pl-4 font-[650] text-white focus:outline-none [&>option]:text-black"
          >
            <option value="standaard">Sorteer</option>
            {sorteringen.map(([waarde, tekst]) => (
              <option key={waarde} value={waarde}>
                {tekst}
              </option>
            ))}
          </select>
          <Pijltje className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-white/70" />
        </label>
      </div>

      {resultaat.length > 0 ? (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {resultaat.map((w, i) => (
            // Eigen animatie bij het verschijnen (ook na het wissen van een filter); niet via data-reveal,
            // want die waarnemer kent enkel de kaarten die er bij het laden van de pagina al waren
            <div key={w.slug} className="aanbod-kaart-in" style={stagger(i)}>
              <AanbodKaart wagen={w} priority={i < 3} />
            </div>
          ))}
        </div>
      ) : (
        <div className="review-glas mt-5 rounded-3xl p-6 text-white sm:p-8">
          <p className="t-h3">Geen wagens gevonden met deze filters.</p>
          <button
            type="button"
            onClick={wis}
            className="t-klein mt-3 cursor-pointer font-[650] underline underline-offset-4"
          >
            Wis alle filters
          </button>
        </div>
      )}
    </div>
  );
}

/** Kant waarmee het paneel onder de knop uitlijnt (zodat het nooit buiten het scherm valt) */
type Uitlijning = "links" | "rechts" | "rechts-tablet";

function Pijltje({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
    >
      <path
        d="M6 9l6 6 6-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Eén filter in de balk. Op gsm klapt het paneel open onder de knop (accordeon);
 * vanaf tablet zweeft het onder de balk.
 */
function Filter({
  sleutel,
  label,
  waarde,
  open,
  onToggle,
  onWis,
  onSluit,
  aantalTekst,
  uitlijning = "links",
  children,
}: {
  sleutel: string;
  label: string;
  waarde?: string;
  open: boolean;
  onToggle: () => void;
  onWis: () => void;
  onSluit: () => void;
  aantalTekst: string;
  uitlijning?: Uitlijning;
  children: ReactNode;
}) {
  const paneelId = `filter-${sleutel}`;
  return (
    <div className="aanbod-filter relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={open ? paneelId : undefined}
        className={cn(
          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-left text-white transition-colors hover:bg-white/8",
          open && "bg-white/12",
        )}
      >
        <span className="min-w-0">
          <span className="block text-[0.8125rem] leading-5 text-white/65">
            {label}
          </span>
          <span className="flex items-center gap-2 leading-6 font-[650]">
            {waarde && (
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-cyaan"
              />
            )}
            <span className="truncate">{waarde ?? "Alle"}</span>
          </span>
        </span>
        <Pijltje
          className={cn(
            "text-white/60 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <div
          id={paneelId}
          role="group"
          aria-label={label}
          className={cn(
            "aanbod-paneel z-20 my-2 rounded-2xl p-3 text-white sm:absolute sm:top-full sm:my-0 sm:mt-4 sm:w-80",
            uitlijning === "links" && "sm:left-0",
            uitlijning === "rechts" && "sm:right-0",
            uitlijning === "rechts-tablet" &&
              "sm:right-0 lg:right-auto lg:left-0",
          )}
        >
          <div className="max-h-72 overflow-y-auto">{children}</div>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/12 pt-3">
            <button
              type="button"
              onClick={onWis}
              disabled={!waarde}
              className="t-klein cursor-pointer px-2.5 py-2 text-white/80 underline underline-offset-4 hover:text-white disabled:cursor-default disabled:no-underline disabled:opacity-45"
            >
              Wissen
            </button>
            <button
              type="button"
              onClick={onSluit}
              className="t-klein cursor-pointer rounded-full bg-white px-4 py-2 font-[650] text-black transition-colors hover:bg-white/85"
            >
              Toon {aantalTekst}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Schuifregelaar met twee bolletjes: "tussen … en …" */
function Schuif({
  label,
  min,
  max,
  stap,
  waarde,
  onChange,
  toon,
}: {
  label: string;
  min: number;
  max: number;
  stap: number;
  waarde: Bereik;
  onChange: (v: Bereik) => void;
  toon: (v: number) => string;
}) {
  const [van, tot] = waarde;
  const pct = (v: number) => ((v - min) / Math.max(1, max - min)) * 100;
  return (
    <div className="px-2.5 pt-1 pb-2">
      <p className="t-klein text-white/70">
        {label}: tussen{" "}
        <strong className="font-[650] text-white">{toon(van)}</strong> en{" "}
        <strong className="font-[650] text-white">{toon(tot)}</strong>
      </p>
      <div className="aanbod-schuif relative mt-5 h-6">
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/20" />
        <span
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-cyaan"
          style={{ left: `${pct(van)}%`, right: `${100 - pct(tot)}%` }}
        />
        <input
          type="range"
          aria-label={`${label}: van`}
          min={min}
          max={max}
          step={stap}
          value={van}
          onChange={(e) =>
            onChange([Math.min(Number(e.target.value), tot), tot])
          }
          // Normaal ligt het rechtse bolletje bovenop; staan beide helemaal rechts, dan het linkse (anders zit het vast)
          style={{ zIndex: van >= max - stap ? 3 : 1 }}
        />
        <input
          type="range"
          aria-label={`${label}: tot`}
          min={min}
          max={max}
          step={stap}
          value={tot}
          onChange={(e) =>
            onChange([van, Math.max(Number(e.target.value), van)])
          }
          style={{ zIndex: 2 }}
        />
      </div>
      <div className="t-klein mt-2 flex justify-between text-white/50">
        <span>{toon(min)}</span>
        <span>{toon(max)}</span>
      </div>
    </div>
  );
}
