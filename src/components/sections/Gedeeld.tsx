import { Beeld } from "@/components/ui/Beeld";
import type { ReactNode } from "react";
import { afsluiter } from "@/content/home";
import { asset, cn } from "@/lib/utils";
import { Container, Knop, Strepen } from "@/components/ui/basis";
import { stagger } from "@/lib/motion";

/**
 * Sectiekop: klein label met de drie strepen, kop en optionele inleiding.
 * Het label zegt welke vraag de sectie beantwoordt; de strepen zijn het enige ornament.
 */
export function SectieKop({
  label,
  titel,
  intro,
  niveau = "h2",
  className,
}: {
  label?: string;
  titel: ReactNode;
  intro?: ReactNode;
  niveau?: "h1" | "h2";
  className?: string;
}) {
  const Kop = niveau;
  return (
    <div data-reveal="" className={cn("max-w-3xl", className)}>
      {label && (
        <p className="t-bovenlabel mb-5 flex items-center gap-3 text-[var(--kleur-tekst-2)]">
          <Strepen className="h-3.5 w-[17px] shrink-0" />
          {label}
        </p>
      )}
      <Kop className={cn(niveau === "h1" ? "t-h1" : "t-h2", "text-balance")}>{titel}</Kop>
      {intro && <div className="t-intro mt-5 space-y-1 text-[var(--kleur-tekst-2)]">{intro}</div>}
    </div>
  );
}

/**
 * Genummerde argumenten als technische rijen (werkbon-stijl): 01, 02, …
 * Vervangt de vinkjeslijst: elk punt krijgt een vaste plek en leest als een belofte.
 */
export function NummerLijst({
  punten,
  accent = "kobalt",
  className,
}: {
  punten: string[];
  accent?: "kobalt" | "vermiljoen";
  className?: string;
}) {
  return (
    <ol className={cn("border-t border-[var(--kleur-lijn)]", className)}>
      {punten.map((punt, i) => {
        // "Kop. Rest van de zin" → kop vet, rest gewoon
        const [kop, ...rest] = punt.split(/(?<=\.)\s/);
        return (
          <li
            key={punt}
            data-reveal=""
            style={stagger(i)}
            className="grid grid-cols-[3rem_1fr] gap-x-4 border-b border-[var(--kleur-lijn)] py-5 sm:grid-cols-[4rem_1fr]"
          >
            <span
              aria-hidden="true"
              className={cn(
                "font-display text-lg font-[650] tabular-nums",
                accent === "kobalt" ? "text-[var(--kleur-link)]" : "text-vermiljoen",
              )}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <p className="t-body">
              <strong className="font-[650]">{kop}</strong>
              {rest.length > 0 && <span className="text-[var(--kleur-tekst-2)]"> {rest.join(" ")}</span>}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

/** "Heb je nog vragen of wens je een afspraak in te plannen?" + knop — donkerblauwe kaart (stijl homepagina) */
export function Afsluiter() {
  return (
    <div
      data-reveal=""
      className="afsluiter vlak-donker mt-12 flex flex-col items-start gap-6 rounded-3xl p-6 sm:p-8 md:flex-row md:items-center md:justify-between"
    >
      <p className="t-intro text-white">{afsluiter.tekst}</p>
      <Knop href={afsluiter.knop.href} op="zwart" className="shrink-0">
        {afsluiter.knop.label}
      </Knop>
    </div>
  );
}

/**
 * Hero met foto in de stijl van de homepagina: foto als volledige achtergrond, witte tekst links met een zachte
 * schaduw (leesbaar op elke foto), optioneel label met de strepen erboven. Hoogte volgt de inhoud.
 * Mobiel: egaal donkerder; desktop: verloop enkel achter de tekst.
 */
export function FotoHero({
  beeld,
  beeldPositie = "50% 50%",
  label,
  children,
  onder,
  hoog = false,
}: {
  beeld: string;
  beeldPositie?: string;
  /** Klein label boven de titel (met de Cartist-strepen) */
  label?: string;
  /** @deprecated niet meer getoond (de homepagina gebruikt geen gekleurde lijn) */
  dienstkleur?: "vermiljoen" | "kobalt" | "cyaan";
  children: ReactNode;
  /** Inhoud onderaan de hero, bv. een kwaliteitslabel */
  onder?: ReactNode;
  hoog?: boolean;
}) {
  return (
    <section className="foto-hero vlak-donker relative isolate overflow-hidden">
      <Beeld
        src={asset(beeld)}
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover"
        style={{ objectPosition: beeldPositie }}
      />
      <div aria-hidden="true" className="foto-hero-waas absolute inset-0 -z-10" />
      <Container
        className={cn(
          "fhero-schaduw flex flex-col justify-end pt-24 pb-12 sm:pt-28 sm:pb-16",
          hoog ? "min-h-[min(48rem,calc(100svh-5rem))]" : "min-h-[28rem] sm:min-h-[32rem] lg:min-h-[36rem]",
        )}
      >
        <div className="max-w-3xl">
          {label && (
            <p className="t-bovenlabel mb-5 flex items-center gap-3 text-white/85">
              <Strepen className="h-3.5 w-[17px] shrink-0" />
              {label}
            </p>
          )}
          {children}
        </div>
        {onder && <div className="mt-10 sm:mt-12">{onder}</div>}
      </Container>
    </section>
  );
}
