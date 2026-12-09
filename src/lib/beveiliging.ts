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
  const lijst = (...x: (string | false)[]) => x.filter(Boolean).join(" ");
  return [
    "default-src 'self'",
    `script-src ${lijst("'self'", "'unsafe-inline'", ga && "https://www.googletagmanager.com", pixel && "https://connect.facebook.net")}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${lijst("'self'", "data:", "blob:", ga && "https://*.google-analytics.com https://www.googletagmanager.com", pixel && "https://www.facebook.com")}`,
    "font-src 'self'",
    `connect-src ${lijst("'self'", formulier, cms, cms && "https://api.github.com", ga && "https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com", pixel && "https://www.facebook.com https://connect.facebook.net")}`,
    "media-src 'self'",
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action ${lijst("'self'", formulier)}`,
  ].join("; ");
}
