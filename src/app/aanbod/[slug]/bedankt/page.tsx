import type { Metadata } from "next";
import { beschikbareWagens } from "@/data/wagens";
import WagenPagina from "../page";

/**
 * Bedankpagina van een wagen: dezelfde pagina, met "/bedankt/" in de url (zie markeerBedankt in KlembordFormulier.tsx).
 * Bestaat zodat herladen of delen werkt; niet laten indexeren.
 */
export function generateStaticParams() {
  return beschikbareWagens().map((w) => ({ slug: w.slug }));
}
export const dynamicParams = false;

export const metadata: Metadata = {
  title: "Bedankt",
  robots: { index: false, follow: false },
};

export default WagenPagina;
