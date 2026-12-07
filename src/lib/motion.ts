import type { CSSProperties } from "react";

/** Vertraging voor een gestaffelde reveal-groep (M2: max. 4 stappen van 70 ms). */
export function stagger(i: number): CSSProperties {
  return { "--vertraging": `${Math.min(i, 3) * 70}ms` } as CSSProperties;
}
