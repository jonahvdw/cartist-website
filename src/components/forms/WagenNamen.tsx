"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Namen van de wagens te koop, voor de keuzelijst van het contactformulier. De layout (server) geeft enkel de namen
 * door; zo zit niet het volledige aanbod (alle opties, foto's en verkochte wagens) in het script van elke pagina.
 */
const Namen = createContext<string[]>([]);

export function WagenNamen({ namen, children }: { namen: string[]; children: ReactNode }) {
  return <Namen.Provider value={namen}>{children}</Namen.Provider>;
}

export const useWagenNamen = () => useContext(Namen);
