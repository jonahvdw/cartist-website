import type { MetadataRoute } from "next";
import { IS_LIVE, SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** robots.txt: testsite = niets indexeren; live (NEXT_PUBLIC_SITE_URL ingesteld) = alles, met de sitemap */
export default function robots(): MetadataRoute.Robots {
  if (!IS_LIVE) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    // De bedankpagina's hebben zelf noindex (en moeten dus leesbaar blijven voor zoekmachines)
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
