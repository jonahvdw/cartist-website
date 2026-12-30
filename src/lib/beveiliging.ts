import { IS_LIVE } from "./site";

/**
 * Content-Security-Policy (als <meta> in de <head>: GitHub Pages laat geen eigen HTTP-headers toe).
 * Beperkt waarvandaan scripts, beelden en verbindingen mogen komen; ingesloten kwaadaardige code (XSS) kan zo geen
 * scripts van elders laden of gegevens naar een vreemd adres sturen. Enkel in de gebouwde site (de ontwikkelserver
 * heeft eval nodig).
 *
 * 'unsafe-inline' voor scripts is nodig: Next.js zet de paginagegevens als inline scripts in een statische export
 * (zonder server kan er geen nonce per bezoek gemaakt worden). frame-ancestors en X-Frame-Options werken niet via
 * <meta>; /beheer/ weert inlijsten daarom zelf (zie Beheer.tsx). Met het CMS gekoppeld mag de site ook de openbare
 * GitHub-API lezen: /beheer/ volgt daar de publicatie na het opslaan.
 */
const herkomst = (url: string | undefined) => {
  try {
    return url ? new URL(url).origin : "";
  } catch {
    return "";
  }
};

export function contentSecurityPolicy() {
  const formulier = herkomst(process.env.NEXT_PUBLIC_FORM_ENDPOINT);
  const cms = herkomst(process.env.NEXT_PUBLIC_CMS_API);
  const ga = Boolean(process.env.NEXT_PUBLIC_GA_ID);
  const pixel = Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID);
  // Google Tag Manager, met de gangbare diensten die erin gezet worden: Analytics, Google Ads en de Meta Pixel (en de
  // voorbeeldmodus van Tag Manager). Een andere dienst in GTM? Voeg haar adres hier toe, anders houdt de browser ze tegen.
  const gtm = IS_LIVE;
  const GOOGLE = "https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.g.doubleclick.net https://www.google.com https://www.google.be https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com";
  const META = "https://www.facebook.com https://connect.facebook.net";
  const lijst = (...x: (string | false)[]) => x.filter(Boolean).join(" ");
  return [
    "default-src 'self'",
    `script-src ${lijst("'self'", "'unsafe-inline'", ga && "https://www.googletagmanager.com", pixel && "https://connect.facebook.net", gtm && "https://*.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://connect.facebook.net")}`,
    `style-src ${lijst("'self'", "'unsafe-inline'", gtm && "https://*.googletagmanager.com https://fonts.googleapis.com")}`,
    `img-src ${lijst("'self'", "data:", "blob:", ga && "https://*.google-analytics.com https://www.googletagmanager.com", pixel && "https://www.facebook.com", gtm && `${GOOGLE} ${META} https://fonts.gstatic.com https://ssl.gstatic.com https://www.gstatic.com`)}`,
    `font-src ${lijst("'self'", gtm && "https://fonts.gstatic.com")}`,
    `connect-src ${lijst("'self'", formulier, cms, cms && "https://api.github.com", ga && "https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com", pixel && META, gtm && `${GOOGLE} ${META}`)}`,
    "media-src 'self'",
    "worker-src 'self' blob:",
    `frame-src ${gtm ? "https://*.googletagmanager.com https://td.doubleclick.net" : "'none'"}`,
    "object-src 'none'",
    "base-uri 'self'",
    `form-action ${lijst("'self'", formulier)}`,
  ].join("; ");
}
