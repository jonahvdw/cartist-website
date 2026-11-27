import Link from "next/link";
import { navigatie, site } from "@/content/site";
import { Container, Knop, Strepen } from "@/components/ui/basis";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="vlak-donker">
      <Container className="grid gap-12 py-16 md:grid-cols-12 lg:py-20">
        <div className="md:col-span-5">
          <Logo donker />
          <p className="t-intro mt-8 max-w-sm">{site.baseline}</p>
          <div className="mt-8">
            <Knop href="/contact/" op="zwart">
              Neem contact met ons op
            </Knop>
          </div>
        </div>

        <nav aria-label="Footermenu" className="md:col-span-3">
          <h2 className="t-bovenlabel mb-5 text-tekst-2-donker">Menu</h2>
          <ul className="space-y-3">
            <li>
              <Link href="/" className="t-nav hover:underline">
                Home
              </Link>
            </li>
            {navigatie.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="t-nav hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-4">
          <h2 className="t-bovenlabel mb-5 text-tekst-2-donker">Contact</h2>
          <dl className="t-body space-y-3 text-tekst-2-donker">
            <div>
              <dt className="sr-only">Adres</dt>
              <dd>{site.adres}</dd>
            </div>
            <div>
              <dt className="sr-only">Telefoon</dt>
              <dd>{site.telefoon}</dd>
            </div>
            <div>
              <dt className="sr-only">E-mail</dt>
              <dd>{site.email}</dd>
            </div>
            <div>
              <dt className="sr-only">Openingsuren</dt>
              <dd>{site.openingsuren}</dd>
            </div>
          </dl>
        </div>
      </Container>
      <div className="border-t border-lijn-donker">
        <Container className="t-klein flex flex-col gap-3 py-6 text-tekst-2-donker sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Cartist</p>
          <p className="flex items-center gap-3">
            <Strepen className="h-4 w-5" />
            Specialist in BMW en MINI
          </p>
        </Container>
      </div>
    </footer>
  );
}
