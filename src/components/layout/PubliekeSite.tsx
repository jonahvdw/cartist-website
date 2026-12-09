"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Onderdelen van de publieke site (menu, voettekst, cookiemelding, laadintro, …) die niet in het beheer (/beheer/)
 * horen: dat heeft een eigen, rustige omgeving.
 */
export function PubliekeSite({ children }: { children: ReactNode }) {
  const pad = usePathname();
  if (pad?.startsWith("/beheer")) return null;
  return <>{children}</>;
}
