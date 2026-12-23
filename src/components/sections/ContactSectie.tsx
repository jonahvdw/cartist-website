import { site } from "@/content/site";
import { cn } from "@/lib/utils";
import { Container, Strepen } from "@/components/ui/basis";
import { IconMail, IconTelefoon } from "@/components/ui/Icons";
import { KlembordFormulier } from "@/components/forms/KlembordFormulier";

/**
 * CONTACTSECTIE (zoals op de homepagina): donkerblauw en luxueus. Links label, titel, tekst en contactkaarten
 * (bellen, mailen); rechts het klembord-formulier (map → wagen → "Bedankt").
 * Gebruikt op de homepagina, de contactpagina, Over ons, Onderhoud en de pagina van elke wagen.
 */
export function ContactSectie({
  id = "formulier",
  label = "Contact",
  titel,
  tekst,
  onderwerp,
  standaard,
  niveau = "h2",
  className,
}: {
  id?: string;
  label?: string;
  titel: string;
  tekst?: string;
  onderwerp: string;
  /** Vooraf gekozen antwoord op "Voor wat neem je contact op?" (bv. de wagen van de pagina) */
  standaard?: string;
  niveau?: "h1" | "h2";
  className?: string;
}) {
  const Kop = niveau;
  return (
    <section
      id={id}
      className={cn("formulier-sectie vlak-donker relative isolate scroll-mt-20 overflow-x-clip py-16 sm:py-20 lg:py-28", className)}
    >
      <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div data-reveal="" className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <p className="t-bovenlabel flex items-center gap-3 text-white/70">
              <Strepen className="h-3.5 w-[17px] shrink-0" />
              {label}
            </p>
            <Kop className={cn(niveau === "h1" ? "t-h1" : "t-h2", "mt-5 text-balance text-white")}>{titel}</Kop>
            {tekst && <p className="t-intro mt-5 text-white/75">{tekst}</p>}

            {/* Rechtstreeks contact: bellen of mailen */}
            <ul className="mt-10 grid gap-3">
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
            </ul>
          </div>
        </div>
        <div data-reveal="" className="min-w-0 pt-4 lg:col-span-7 lg:pl-6">
          {/* Klembord: bij versturen gaat het in een map, de map in de wagen, en de wagen rijdt weg */}
          <KlembordFormulier onderwerp={onderwerp} standaard={standaard} />
        </div>
      </Container>
    </section>
  );
}
