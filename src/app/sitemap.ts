import type { MetadataRoute } from "next";
import { beschikbareWagens } from "@/data/wagens";
import { IS_LIVE, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** sitemap.xml met alle pagina's en elke wagen (leeg zolang de site een testsite is) */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!IS_LIVE) return [];
  const paginas = ["/", "/aanbod/", "/onderhoud-en-herstellingen/", "/over-ons/", "/contact/", "/privacybeleid/", "/cookiebeleid/", "/algemene-voorwaarden/"];
  return [
    ...paginas.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "monthly" as const, priority: p === "/" ? 1 : 0.7 })),
    ...beschikbareWagens().map((w) => ({ url: `${SITE_URL}/aanbod/${w.slug}/`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
