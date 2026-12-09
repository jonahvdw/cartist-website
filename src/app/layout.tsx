import type { Metadata, Viewport } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Intro } from "@/components/layout/Intro";
import { introScript } from "@/components/layout/intro-script";
import { NaarBoven } from "@/components/layout/NaarBoven";
import { RevealWaarnemer } from "@/components/layout/RevealWaarnemer";
import { BeeldWaarnemer } from "@/components/layout/BeeldWaarnemer";
import { HeroVoorladen } from "@/components/layout/HeroVoorladen";
import { LusPauze } from "@/components/layout/LusPauze";
import { CookieMelding } from "@/components/layout/CookieMelding";
import { ServiceWorker } from "@/components/layout/ServiceWorker";
import { PubliekeSite } from "@/components/layout/PubliekeSite";
import { archivo, dmSans } from "./fonts";
import { IS_LIVE, SITE_URL } from "@/lib/site";
import { contentSecurityPolicy } from "@/lib/beveiliging";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Cartist | Garage & Autohandel gespecialiseerd in BMW & Mini",
    template: "%s | Cartist",
  },
  description:
    "Garage & Autohandel gespecialiseerd in BMW & Mini. (Aan-)gedreven door passie, met de techniek van vandaag en de service van vroeger.",
  // Testsite (geen NEXT_PUBLIC_SITE_URL): niet laten indexeren. Live: indexeren, met canonieke links en deelbeeld.
  ...(IS_LIVE
    ? {
        metadataBase: new URL(SITE_URL),
        alternates: { canonical: "./" },
        openGraph: {
          type: "website",
          locale: "nl_BE",
          siteName: "Cartist",
          images: [{ url: "/og-beeld.jpg", width: 1200, height: 630, alt: "BMW Alpina bij Cartist" }],
        },
      }
    : { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="nl-BE" className={`${archivo.variable} ${dmSans.variable} antialiased`} suppressHydrationWarning>
      <head>
        {process.env.NODE_ENV === "production" && <meta httpEquiv="Content-Security-Policy" content={contentSecurityPolicy()} />}
        <meta name="referrer" content="strict-origin-when-cross-origin" />
      </head>
      <body className="t-body flex min-h-dvh flex-col">
        {/* Bepaalt vóór de eerste weergave of de intro speelt */}
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        <PubliekeSite>
          <Intro />
          <a
            href="#inhoud"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:px-4 focus:py-2"
          >
            Naar de inhoud
          </a>
          <Header />
        </PubliekeSite>
        <main id="inhoud" className="flex-1">
          {children}
        </main>
        <PubliekeSite>
          <Footer />
          <RevealWaarnemer />
          <BeeldWaarnemer />
          <LusPauze />
          <NaarBoven />
          <CookieMelding />
          <HeroVoorladen />
        </PubliekeSite>
        <ServiceWorker />
      </body>
    </html>
  );
}
