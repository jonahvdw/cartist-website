import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * De drie schuine strepen uit de Cartist-knop (kobalt, vermiljoen, cyaan).
 * Vorm op 48 px hoogte: elke streep 11 px breed, 3 px tussenruimte, bovenzijde 18 px naar rechts.
 */
export function Strepen({ className, metVlak = false }: { className?: string; metVlak?: boolean }) {
  return (
    <svg
      viewBox={metVlak ? "0 0 61 48" : "0 0 57 48"}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <polygon points="0,48 18,0 29,0 11,48" fill="var(--color-kobalt)" />
      <polygon points="14,48 32,0 43,0 25,48" fill="var(--color-vermiljoen)" />
      <polygon points="28,48 46,0 57,0 39,48" fill="var(--color-cyaan)" />
      {metVlak && <polygon points="42,48 60,0 61,0 61,48" fill="currentColor" />}
    </svg>
  );
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>{children}</div>;
}

/**
 * DE CARTIST-KNOP
 * - op="wit": zwart knopvlak met wit label (op witte/lichte achtergrond)
 * - op="zwart": wit knopvlak met zwart label (op zwarte/donkere achtergrond)
 * Hover: onderlijning. Indrukken: zakt 1 px. Focus: buitenlijn 2 px met 3 px ruimte.
 */
type KnopProps = {
  children: ReactNode;
  op?: "wit" | "zwart";
  className?: string;
  breed?: boolean;
  /** Lagere knop (36 px), bv. in een kaart */
  klein?: boolean;
};

function knopKlassen(op: "wit" | "zwart", breed?: boolean, className?: string, klein?: boolean) {
  return cn(
    "group/knop inline-flex items-stretch align-top transition-transform active:translate-y-px",
    klein ? "min-h-9" : "min-h-11",
    op === "wit" ? "text-black [--kleur-focus:#000]" : "text-white [--kleur-focus:#fff]",
    breed && "w-full",
    className,
  );
}

function KnopInhoud({ children, op, klein }: { children: ReactNode; op: "wit" | "zwart"; klein?: boolean }) {
  return (
    <>
      <Strepen metVlak className={cn("-mr-px h-auto shrink-0", klein ? "w-[38px]" : "w-[46px]")} />
      <span
        className={cn(
          "t-knop flex flex-1 items-center justify-center text-center text-balance sm:whitespace-nowrap group-hover/knop:underline group-hover/knop:underline-offset-4",
          klein ? "py-2 pr-3.5 pl-2.5" : "py-3 pr-4 pl-3",
          op === "wit" ? "bg-black text-white" : "bg-white text-black",
        )}
      >
        {children}
      </span>
    </>
  );
}

export function Knop({ href, op = "wit", className, breed, klein, children }: KnopProps & { href: string }) {
  const extern = href.startsWith("http");
  if (extern) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={knopKlassen(op, breed, className, klein)}>
        <KnopInhoud op={op} klein={klein}>
          {children}
        </KnopInhoud>
      </a>
    );
  }
  return (
    <Link href={href} className={knopKlassen(op, breed, className, klein)}>
      <KnopInhoud op={op} klein={klein}>
        {children}
      </KnopInhoud>
    </Link>
  );
}

export function KnopButton({
  op = "wit",
  className,
  breed,
  children,
  ...rest
}: KnopProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} className={cn(knopKlassen(op, breed, className), "cursor-pointer disabled:cursor-wait disabled:opacity-60")}>
      <KnopInhoud op={op}>{children}</KnopInhoud>
    </button>
  );
}

/**
 * SECUNDAIRE KNOP — voor een tweede, kleinere actie naast de inhoud (bv. "Lees meer").
 * Geen strepen: tekst met onderlijning, pijltje schuift 3 px bij hover. Neemt de tekstkleur over.
 */
export function KnopSecundair({ className, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        "group/sec t-klein inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 font-[650]",
        className,
      )}
    >
      {/* Enkel de tekst onderlijnd, niet het pijltje */}
      <span className="underline decoration-1 underline-offset-4 group-hover/sec:decoration-2">{children}</span>
      <span aria-hidden="true" className="inline-block no-underline transition-transform duration-150 group-hover/sec:translate-x-[3px]">
        →
      </span>
    </button>
  );
}

/** Bovenlabel: DM Sans 650, 12 px, hoofdletters, kobalt (of lichtblauw op zwart). */
export function Bovenlabel({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("t-bovenlabel mb-4 text-[var(--kleur-link)]", className)}>{children}</p>;
}

/** Sectie met standaard verticale ruimte. */
export function Sectie({
  children,
  className,
  id,
  label,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  label?: string;
}) {
  return (
    <section id={id} aria-label={label} className={cn("py-16 sm:py-20 lg:py-28", className)}>
      {children}
    </section>
  );
}
