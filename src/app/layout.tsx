import type { Metadata, Viewport } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Intro } from "@/components/layout/Intro";
import { introScript } from "@/components/layout/intro-script";
import { archivo, dmSans } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Cartist | Garage & Autohandel gespecialiseerd in BMW & Mini",
    template: "%s | Cartist",
  },
  description:
    "Garage & Autohandel gespecialiseerd in BMW & Mini. (Aan-)gedreven door passie, met de techniek van vandaag en de service van vroeger.",
  // Testsite: niet laten indexeren door zoekmachines. Verwijderen wanneer de echte site live gaat.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="nl-BE" className={`${archivo.variable} ${dmSans.variable} antialiased`} suppressHydrationWarning>
      <body className="t-body flex min-h-dvh flex-col">
        {/* Bepaalt vóór de eerste weergave of de intro speelt */}
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        <Intro />
        <a
          href="#inhoud"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:px-4 focus:py-2"
        >
          Naar de inhoud
        </a>
        <Header />
        <main id="inhoud" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
