import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Strepen } from "@/components/ui/basis";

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
