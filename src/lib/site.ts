/**
 * Adres van de echte website, bv. https://www.cartist.be (zonder slash op het einde).
 *
 * Zolang NEXT_PUBLIC_SITE_URL niet ingesteld is, is dit een testsite: zoekmachines mogen ze niet tonen
 * (noindex + robots.txt "Disallow: /") en er is geen sitemap. Zet het adres in .env.local vóór de build die online
 * gaat: dan wordt de site vindbaar, krijgt elke pagina een canonieke link en deelbeeld, en komt er een sitemap.xml.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/+$/, "");
export const IS_LIVE = SITE_URL !== "";
