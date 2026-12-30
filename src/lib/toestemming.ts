/**
 * COOKIETOESTEMMING — bewaart de keuze van de bezoeker in één noodzakelijke cookie (`cartist_toestemming`).
 *
 * - Noodzakelijk: altijd aan (enkel deze cookie zelf).
 * - Google Tag Manager: laadt zodra statistieken en/of marketing toegelaten zijn (Consent Mode geeft door welke).
 * - Statistieken: Google Analytics 4 (enkel als NEXT_PUBLIC_GA_ID ingesteld is).
 * - Marketing: Meta Pixel (enkel als NEXT_PUBLIC_META_PIXEL_ID ingesteld is).
 *
 * De keuze blijft 6 maanden geldig; daarna vragen we opnieuw (aanbeveling Gegevensbeschermingsautoriteit).
 * Verandert de versie (bv. nieuwe categorie), dan vragen we ook opnieuw.
 */

import { IS_LIVE } from "./site";

export type Toestemming = {
  /** Versie van de cookiemelding */
  v: number;
  statistieken: boolean;
  marketing: boolean;
  /** ISO-datum van de keuze */
  datum: string;
};

export const COOKIE_NAAM = "cartist_toestemming";
export const VERSIE = 1;
const ZES_MAANDEN = 182 * 24 * 60 * 60;

/** Gebeurtenis wanneer de keuze verandert (detail = Toestemming) */
export const TOESTEMMING_EVENT = "cartist:toestemming";
/** Gebeurtenis om de cookie-instellingen (opnieuw) te openen, bv. vanuit de footer of het cookiebeleid */
export const INSTELLINGEN_EVENT = "cartist:cookie-instellingen";

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID || "";
export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";
/** Google Tag Manager: enkel op de echte website, niet op de testsite (die zou de cijfers vervuilen) */
export const GTM_ID = IS_LIVE ? "GTM-5VJSW77L" : "";

/** Gebeurtenis voor Google Tag Manager; doet niets zolang die (zonder toestemming) niet geladen is */
export function naarTagManager(gegevens: Record<string, unknown>) {
  const w = window as Window & { dataLayer?: unknown[] };
  if (GTM_ID && w.dataLayer) w.dataLayer.push(gegevens);
}

export function leesToestemming(): Toestemming | null {
  if (typeof document === "undefined") return null;
  const rauw = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${COOKIE_NAAM}=`))
    ?.slice(COOKIE_NAAM.length + 1);
  if (!rauw) return null;
  try {
    const t = JSON.parse(decodeURIComponent(rauw)) as Toestemming;
    return t.v === VERSIE ? t : null;
  } catch {
    return null;
  }
}

export function bewaarToestemming(keuze: { statistieken: boolean; marketing: boolean }) {
  const vorige = leesToestemming();
  const t: Toestemming = { v: VERSIE, ...keuze, datum: new Date().toISOString() };
  const veilig = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE_NAAM}=${encodeURIComponent(JSON.stringify(t))}; Max-Age=${ZES_MAANDEN}; Path=/; SameSite=Lax${veilig}`;
  // Toestemming ingetrokken: cookies van die diensten wissen
  if (vorige?.statistieken && !t.statistieken) wisCookies(/^_ga/);
  if (vorige?.marketing && !t.marketing) wisCookies(/^_fbp$|^_fbc$|^_gcl/);
  window.dispatchEvent(new CustomEvent(TOESTEMMING_EVENT, { detail: t }));
  return { t, ingetrokken: (vorige?.statistieken && !t.statistieken) || (vorige?.marketing && !t.marketing) };
}

/** Cookies wissen op dit domein en het hoofddomein (Google en Meta zetten ze op ".domein") */
function wisCookies(patroon: RegExp) {
  const namen = document.cookie.split("; ").map((c) => c.split("=")[0]).filter((n) => patroon.test(n));
  const delen = location.hostname.split(".");
  const domeinen = ["", location.hostname, ...delen.map((_, i) => "." + delen.slice(i).join(".")).slice(0, -1)];
  for (const naam of namen)
    for (const d of domeinen) document.cookie = `${naam}=; Max-Age=0; Path=/${d ? `; Domain=${d}` : ""}`;
}

export function openCookieInstellingen() {
  window.dispatchEvent(new Event(INSTELLINGEN_EVENT));
}
