import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { wagenPagina } from "@/content/aanbod";
import { beschikbareWagens, gelijkaardigeWagens, vindWagen, wagenTitel } from "@/data/wagens";
import { formatKm, formatPrijs, TEKST_ONTBREEKT } from "@/lib/utils";
import { Container, Knop, Sectie, VoorbeeldLabel } from "@/components/ui/basis";
import { IconVinkje } from "@/components/ui/Icons";
import { TitelOrnament, VinkLijst } from "@/components/sections/Gedeeld";
import { ReviewSlider } from "@/components/sections/Reviews";
import { ContactFormulier } from "@/components/forms/ContactFormulier";
import { FotoGalerij } from "@/components/wagens/FotoGalerij";
import { TestritKnop } from "@/components/wagens/TestritKnop";
import { WagenKaart } from "@/components/wagens/WagenKaart";

/** Elke wagen krijgt een eigen, vooraf gebouwde pagina (nodig voor GitHub Pages). */
export function generateStaticParams() {
  return beschikbareWagens().map((w) => ({ slug: w.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/aanbod/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const wagen = vindWagen(slug);
  if (!wagen) return {};
  return {
    title: `${wagen.merk} ${wagen.uitvoering} (${wagen.bouwjaar}) – ${formatPrijs(wagen.prijs)}`,
    description: wagen.inleiding?.slice(0, 155),
  };
}

export default async function WagenPagina({ params }: PageProps<"/aanbod/[slug]">) {
  const { slug } = await params;
  const wagen = vindWagen(slug);
  if (!wagen || wagen.status !== "beschikbaar") notFound();

  const titel = wagenTitel(wagen);
  const naam = `${wagen.merk} ${wagen.uitvoering}`;

  const gegevens: [string, string][] = [
    ["Bouwjaar", String(wagen.bouwjaar)],
    ["Kilometerstand", `${formatKm(wagen.kilometerstand)} km`],
    ["Eerste inschrijving", wagen.eersteInschrijving],
    ["Brandstof", wagen.brandstof],
    ["Transmissie", wagen.transmissie],
    ["Vermogen", `${wagen.vermogenPk} pk`],
    ...(wagen.cilinderinhoudCc ? [["Cilinderinhoud", `${formatKm(wagen.cilinderinhoudCc)} cc`] as [string, string]] : []),
    ...(wagen.verbruik ? [["Verbruik", wagen.verbruik] as [string, string]] : []),
    ...(wagen.co2 !== undefined ? [["CO₂-uitstoot", `${wagen.co2} g/km`] as [string, string]] : []),
    ["Kleur", wagen.kleur],
  ];

  const taksen: [string, string][] = [
    ["BTW", wagen.btw],
    ...(wagen.verkeersbelasting ? [["Verkeersbelasting", wagen.verkeersbelasting] as [string, string]] : []),
    ...(wagen.biv ? [["Belasting op inverkeerstelling", wagen.biv] as [string, string]] : []),
  ];

  return (
    <>
      {/* ——— Titel + prijs ——— */}
      <section className="border-b border-lijn pt-10 pb-8 sm:pt-14">
        <Container>
          <nav aria-label="Kruimelpad" className="t-klein mb-6 text-tekst-2">
            <Link href="/aanbod/" className="tekstlink">
              Aanbod
            </Link>{" "}
            / {naam}
          </nav>
          {wagen.voorbeeld && <VoorbeeldLabel className="mb-4">Voorbeeldwagen</VoorbeeldLabel>}
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <h1 className="t-h1 lg:col-span-8">{titel}</h1>
            <div className="lg:col-span-4 lg:text-right">
              {wagen.prijsNieuw && (
                <p className="t-intro text-tekst-2">
                  <span className="sr-only">Nieuwprijs: </span>
                  <s>{formatPrijs(wagen.prijsNieuw)}</s>
                </p>
              )}
              <p className="font-[650] tracking-[-0.01em] text-kobalt tabular-nums text-[clamp(2.5rem,1.5rem+2.5vw,3.5rem)] leading-none">
                <span className="sr-only">Prijs Cartist: </span>
                {formatPrijs(wagen.prijs)}
              </p>
            </div>
          </div>
          {/* Korte inleiding */}
          <p className="t-intro mt-8 max-w-3xl text-tekst-2">{wagen.inleiding ?? TEKST_ONTBREEKT}</p>
        </Container>
      </section>

      {/* ——— Foto's ——— */}
      <section aria-label="Foto’s" className="pt-8">
        <Container>
          <FotoGalerij fotos={wagen.fotos} titel={naam} />
        </Container>
      </section>

      {/* ——— Relevante informatie + testrit ——— */}
      <Sectie className="pt-12 sm:pt-16 lg:pt-20">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="space-y-12 lg:col-span-7">
            <div>
              <h2 className="t-h2">Gegevens</h2>
              <dl className="mt-6 grid border-t border-lijn sm:grid-cols-2 sm:gap-x-10">
                {gegevens.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-lijn py-3">
                    <dt className="text-tekst-2">{k}</dt>
                    <dd className="text-right font-[650]">{v}</dd>
                  </div>
                ))}
              </dl>
              {wagen.carPassUrl && (
                <a
                  href={wagen.carPassUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="t-knop mt-6 inline-flex min-h-12 items-center gap-3 bg-carpass px-5 text-white hover:underline"
                >
                  <IconVinkje className="size-5" /> Bekijk de Car-Pass
                </a>
              )}
            </div>

            <div>
              <h2 className="t-h3">Taksen</h2>
              <dl className="mt-4 border-t border-lijn">
                {taksen.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-lijn py-3">
                    <dt className="text-tekst-2">{k}</dt>
                    <dd className="text-right font-[650]">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {wagen.opties.length > 0 && (
              <div>
                <h2 className="t-h3">Opties</h2>
                <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                  {wagen.opties.map((o) => (
                    <li key={o} className="flex items-start gap-3">
                      <IconVinkje className="mt-1 size-4 shrink-0 text-kobalt" />
                      {o}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <aside className="lg:col-span-5">
            <div className="border border-lijn bg-papier p-5 sm:p-6 lg:sticky lg:top-28">
              <p className="t-h3">{naam}</p>
              <p className="t-prijs mt-2 text-kobalt">{formatPrijs(wagen.prijs)}</p>
              <p className="t-klein mt-1 text-tekst-2">
                {wagen.bouwjaar} · {formatKm(wagen.kilometerstand)} km · {wagen.btw}
              </p>
              <div className="mt-6">
                <TestritKnop knopTekst={wagenPagina.testritKnop} slogan={wagenPagina.testritSlogan} wagenTitel={titel} />
              </div>
            </div>
          </aside>
        </Container>
      </Sectie>

      {/* ——— Waarom mensen voor een Cartist-wagen kiezen ——— */}
      <Sectie className="bg-papier">
        <Container>
          <TitelOrnament />
          <h2 className="t-h2 mb-10 max-w-3xl">{wagenPagina.reviewsTitel}</h2>
          <ReviewSlider filter="aankoop" />
        </Container>
      </Sectie>

      {/* ——— USP's ——— */}
      <Sectie>
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <TitelOrnament />
            <h2 className="t-h2">{wagenPagina.usps.titel}</h2>
            <p className="t-h3 mt-4 text-kobalt">{wagenPagina.usps.ondertitel}</p>
          </div>
          <div className="lg:col-span-7">
            <VinkLijst punten={wagenPagina.usps.punten} />
            <p className="t-intro mt-8">{wagenPagina.usps.slot}</p>
            <p className="t-body mt-6 inline-block bg-vermiljoen px-4 py-3 font-[650] text-black">{wagenPagina.usps.letOp}</p>
          </div>
        </Container>
      </Sectie>

      {/* ——— Formulier ——— */}
      <Sectie id="testrit" className="vlak-donker">
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <TitelOrnament />
            <h2 className="t-h2">{wagenPagina.formulier.titel}</h2>
            <p className="t-h3 mt-4">{wagenPagina.formulier.ondertitel}</p>
            <p className="t-intro mt-6 text-tekst-2-donker">{wagenPagina.formulier.tekst}</p>
          </div>
          <div className="lg:col-span-7">
            <ContactFormulier donker onderwerp={`Testrit — ${titel}`} knopTekst={wagenPagina.testritKnop} />
          </div>
        </Container>
      </Sectie>

      {/* ——— Andere wagens ——— */}
      <Sectie className="bg-papier">
        <Container>
          <TitelOrnament />
          <h2 className="t-h2">{wagenPagina.anderen.titel}</h2>
          <p className="t-intro mt-4 text-tekst-2">{wagenPagina.anderen.ondertitel}</p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gelijkaardigeWagens(wagen).map((w) => (
              <WagenKaart key={w.slug} wagen={w} />
            ))}
          </div>
          <div className="mt-10">
            <Knop href="/aanbod/">Aanbod tweedehands auto’s</Knop>
          </div>
        </Container>
      </Sectie>
    </>
  );
}
