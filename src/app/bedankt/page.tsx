import type { Metadata } from "next";
import Pagina from "../page";

/**
 * Bedankpagina: dezelfde pagina, met "/bedankt/" in de url (zie markeerBedankt in KlembordFormulier.tsx).
 * Bestaat zodat herladen of delen werkt; niet laten indexeren.
 */
export const metadata: Metadata = {
  title: "Bedankt",
  robots: { index: false, follow: false },
};

export default Pagina;
