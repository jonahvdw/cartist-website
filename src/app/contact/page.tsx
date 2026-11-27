import type { Metadata } from "next";
import { contactBelofte, contactFaq, contactHero } from "@/content/contact";
import { site } from "@/content/site";
import { Container, Sectie } from "@/components/ui/basis";
import { TitelOrnament } from "@/components/sections/Gedeeld";
import { Faq } from "@/components/sections/Faq";
import { ContactFormulier } from "@/components/forms/ContactFormulier";
import { contactVelden } from "@/components/forms/velden";

export const metadata: Metadata = {
  title: "Contact",
  description: "Een vraag? Bel, kom binnen of stuur een bericht. Wij contacteren je binnen de 24 uur.",
};

export default function ContactPagina() {
  const gegevens: [string, string][] = [
    ["Adres", site.adres],
    ["Telefoon", site.telefoon],
    ["E-mail", site.email],
    ["Openingsuren", site.openingsuren],
  ];

  return (
    <>
      {/* ——— Hero ——— */}
      <section className="vlak-donker relative">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-cyaan" />
        <Container className="py-16 sm:py-20 lg:py-24">
          <h1 className="t-h1">{contactHero.titel}</h1>
          <p className="t-h3 mt-6 max-w-2xl">{contactHero.ondertitel}</p>
          <p className="t-intro mt-4 max-w-2xl text-tekst-2-donker">{contactHero.tekst}</p>
        </Container>
      </section>

      {/* ——— Belofte + formulier ——— */}
      <Sectie id="formulier" className="scroll-mt-20">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <TitelOrnament />
            <h2 className="t-h2">{contactBelofte.titel}</h2>
            <div className="t-intro mt-6 space-y-4 text-tekst-2">
              {contactBelofte.verhaal.map((zin) => (
                <p key={zin}>{zin}</p>
              ))}
            </div>

            <dl className="mt-10 border-t border-lijn">
              {gegevens.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 border-b border-lijn py-3">
                  <dt className="t-bovenlabel pt-1 text-tekst-2">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:col-span-7">
            <div className="border border-lijn bg-papier p-5 sm:p-8">
              <ContactFormulier onderwerp="Contactpagina" velden={contactVelden} knopTekst="Verstuur je bericht" />
            </div>
          </div>
        </Container>
      </Sectie>

      {/* ——— Kaart (plaatshouder tot het adres bekend is) ——— */}
      <section aria-label="Kaart" className="border-y border-lijn bg-papier">
        <Container className="flex min-h-64 items-center justify-center py-12 text-center">
          <p className="t-klein text-tekst-2">Plaatshouder: hier komt een kaart zodra het adres van Cartist bekend is.</p>
        </Container>
      </section>

      {/* ——— Veelgestelde vragen ——— */}
      <Sectie>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <TitelOrnament />
            <h2 className="t-h2">Veelgestelde vragen</h2>
          </div>
          <div className="lg:col-span-8">
            <Faq items={contactFaq} />
          </div>
        </Container>
      </Sectie>
    </>
  );
}
