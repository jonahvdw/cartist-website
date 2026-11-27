/** Voegt het basispad toe aan bestanden in /public (nodig op GitHub Pages zonder eigen domein). */
export function asset(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/** €35.900 */
export function formatPrijs(bedrag: number): string {
  return new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(bedrag);
}

/** 68.000 */
export function formatKm(km: number): string {
  return new Intl.NumberFormat("nl-BE").format(km);
}

/** Plakt CSS-klassen aan elkaar en laat lege waarden weg. */
export function cn(...klassen: Array<string | false | null | undefined>): string {
  return klassen.filter(Boolean).join(" ");
}

/** Markering voor tekst die nog ontbreekt in de copy. */
export const TEKST_ONTBREEKT = "[TEKST ONTBREEKT]";
