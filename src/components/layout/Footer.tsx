import Link from "next/link";
import { navigatie, site } from "@/content/site";
import { autoscoutScore, googleScore, reviews } from "@/data/reviews";
import { asset } from "@/lib/utils";
import { Container, Strepen } from "@/components/ui/basis";
import { IconFacebook, IconInstagram, IconLocatie, IconMail, IconSter, IconTelefoon } from "@/components/ui/Icons";
import { Logo } from "./Logo";
import { CookieInstellingenKnop } from "./CookieInstellingenKnop";

/**
 * FOOTER — zwart (zoals het menu), in de stijl van de homepagina:
 * - onderaan de lijn in de Cartist-kleuren, waar af en toe de witte wagen uit het logo overheen rijdt;
 * - logo met baseline, reviewbadges (Google en AutoScout24) en sociale media, menu, en contactkaarten (zoals bij het formulier).
 */
/** Google Maps: route vanaf de huidige locatie van de bezoeker naar de garage */
const ROUTE = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${site.bedrijf}, ${site.adres.join(", ")}`)}`;

const aantalAutoscout = reviews.filter((r) => r.bron === "autoscout").length;

const SOCIAL = [
  { naam: "Instagram", href: site.social.instagram, Icoon: IconInstagram },
  { naam: "Facebook", href: site.social.facebook, Icoon: IconFacebook },
];

/** Badge met logo, score en aantal reviews */
function ReviewBadge({ logo, score, tekst }: { logo: string; score: string; tekst: string }) {
  return (
    <p className="inline-flex items-center gap-3 rounded-full border border-white/12 bg-white/5 py-2 pr-4 pl-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img loading="lazy" decoding="async" src={asset(logo)} alt="" className="size-7 rounded-full bg-white object-contain p-1" />
      <span className="text-sm">
        <span className="inline-flex items-center gap-1 font-[650] text-white">
          {score.replace(".", ",")}
          <IconSter className="size-3.5 text-vermiljoen" />
        </span>{" "}
        <span className="text-white/60">· {tekst}</span>
      </span>
    </p>
  );
}

export function Footer() {
  return (
    <footer className="footer vlak-donker relative isolate overflow-x-clip">
      <Container className="pt-16 pb-8 lg:pt-20">
        <div className="grid gap-12 md:grid-cols-12">
          {/* Logo, baseline en Google-score */}
          <div className="md:col-span-12 lg:col-span-5">
            {/* Kopregel: even hoog in elke kolom, zodat alles eronder op dezelfde lijn begint */}
            <div className="footer-kop">
              <Logo donker />
            </div>
            <p className="t-intro max-w-sm text-white/75">{site.baseline}</p>
            {/* Reviewbadges: Google en AutoScout24 */}
            <ul className="mt-6 flex flex-col items-start gap-2.5">
              <li>
                <ReviewBadge logo="/logo/google-g.webp" score={googleScore.score} tekst={`${googleScore.aantal} Google Reviews`} />
              </li>
              <li>
                <ReviewBadge logo="/logo/autoscout24.webp" score={autoscoutScore.score} tekst={`${aantalAutoscout} reviews op AutoScout24`} />
              </li>
            </ul>
            {/* Sociale media */}
            <ul className="mt-6 flex gap-3">
              {SOCIAL.map(({ naam, href, Icoon }) => (
                <li key={naam}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Cartist op ${naam} (opent in een nieuw tabblad)`}
                    className="inline-flex size-11 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white transition-colors hover:border-white/30 hover:bg-white/15"
                  >
                    <Icoon className="size-5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Menu */}
          <nav aria-label="Footermenu" className="md:col-span-4 lg:col-span-3">
            <h2 className="footer-kop t-bovenlabel gap-3 text-white/60">
              <Strepen className="h-3 w-[15px] shrink-0" />
              Menu
            </h2>
            <ul className="space-y-3">
              {navigatie.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="footer-link t-nav whitespace-nowrap">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div className="md:col-span-8 lg:col-span-4">
            <h2 className="footer-kop t-bovenlabel gap-3 text-white/60">
              <Strepen className="h-3 w-[15px] shrink-0" />
              Contact
            </h2>
            {/* Bellen, mailen en de route (opent Google Maps) */}
            <ul className="grid gap-3">
              <li>
                <a href={`tel:${site.telefoon.tel}`} className="formulier-contact">
                  <span className="formulier-contact-icoon">
                    <IconTelefoon className="size-4" />
                  </span>
                  <span>
                    <span className="block text-xs tracking-[0.08em] text-white/60 uppercase">Bel ons</span>
                    <span className="block font-[650] text-white">{site.telefoon.nummer}</span>
                  </span>
                </a>
              </li>
              <li>
                <a href={`mailto:${site.email}`} className="formulier-contact">
                  <span className="formulier-contact-icoon">
                    <IconMail className="size-4" />
                  </span>
                  <span>
                    <span className="block text-xs tracking-[0.08em] text-white/60 uppercase">Mail ons</span>
                    <span className="block font-[650] text-white">{site.email}</span>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={ROUTE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="formulier-contact"
                  aria-label={`Route naar ${site.adres.join(", ")} (opent Google Maps)`}
                >
                  <span className="formulier-contact-icoon">
                    <IconLocatie className="size-4" />
                  </span>
                  <span>
                    <span className="block text-xs tracking-[0.08em] text-white/60 uppercase">Plan je route</span>
                    <address className="block font-[650] text-white not-italic">
                      {site.adres.map((regel) => (
                        <span key={regel} className="block">
                          {regel}
                        </span>
                      ))}
                    </address>
                  </span>
                </a>
              </li>
            </ul>
            {site.openingsuren && <p className="mt-4 text-white/75">{site.openingsuren}</p>}
          </div>
        </div>
      </Container>

      {/* Lijn in de Cartist-kleuren met de wagen die eroverheen rijdt */}
      <div aria-hidden="true" className="footer-rit-baan relative mt-6 h-[3px]">
        <span className="usp-streep absolute inset-0" />
        <span className="footer-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img loading="lazy" decoding="async" src={asset("/images/cartist/auto-silhouet-wit-660.webp")} alt="" className="absolute inset-0 size-full" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img loading="lazy" decoding="async" src={asset("/images/cartist/auto-wiel-wit-92.webp")} alt="" className="footer-wiel absolute top-[46.98%] left-[13.18%] h-[51%] w-[13.82%]" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img loading="lazy" decoding="async" src={asset("/images/cartist/auto-wiel-wit-92.webp")} alt="" className="footer-wiel absolute top-[46.98%] left-[72.45%] h-[51%] w-[13.82%]" draggable={false} />
        </span>
      </div>

      <div>
        {/* Links de copyright, in het midden de juridische links, rechts de specialisatie */}
        <Container className="t-klein grid gap-3 py-6 text-white/60 lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-8">
          <p>
            © {new Date().getFullYear()} {site.bedrijf} · BTW {site.btw}
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 lg:justify-center">
            <li>
              <Link href="/privacybeleid/" className="footer-link">
                Privacybeleid
              </Link>
            </li>
            <li>
              <Link href="/cookiebeleid/" className="footer-link">
                Cookiebeleid
              </Link>
            </li>
            <li>
              <Link href="/algemene-voorwaarden/" className="footer-link">
                Algemene voorwaarden
              </Link>
            </li>
            <li>
              <CookieInstellingenKnop alsLink className="footer-link cursor-pointer" />
            </li>
          </ul>
          <p className="flex items-center gap-3 lg:justify-end">
            <Strepen className="h-4 w-5" />
            Gespecialiseerd in BMW &amp; Mini
          </p>
        </Container>
        <Container className="pb-6 text-xs text-white/60 lg:text-center">
          <p>Built by:</p>
          {/* Logo-animatie van 2Bee, loopt eindeloos (de lus zit in de SVG); stilstaand bij "beperk beweging" */}
          <a
            href="https://www.2bee.be/"
            target="_blank"
            rel="noopener"
            aria-label="2Bee (opent in een nieuw tabblad)"
            className="mt-1 inline-block transition-opacity hover:opacity-80"
          >
            <picture>
              <source media="(prefers-reduced-motion: reduce)" srcSet={asset("/logo/2bee-stil.svg")} />
              <img src={asset("/logo/2bee-animatie.svg")} alt="" width={1449} height={445} className="h-auto w-18" draggable={false} />
            </picture>
          </a>
        </Container>
      </div>
    </footer>
  );
}
