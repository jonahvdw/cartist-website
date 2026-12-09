import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { aanbodHero, wagenPagina } from "@/content/aanbod";
import { site } from "@/content/site";
import {
  beschikbareWagens,
  garantieVan,
  gelijkaardigeWagens,
  vindWagen,
  wagenTitel,
} from "@/data/wagens";
import { asset, formatKm, formatPrijs } from "@/lib/utils";
import { Container, Knop, Sectie, Strepen } from "@/components/ui/basis";
import { IconTelefoon, IconVinkje } from "@/components/ui/Icons";
import { SectieKop } from "@/components/sections/Gedeeld";
import { reviews } from "@/data/reviews";
import { stagger } from "@/lib/motion";
import { ContactSectie } from "@/components/sections/ContactSectie";
import { FotoGalerij } from "@/components/wagens/FotoGalerij";
import { WagenTabs } from "@/components/wagens/WagenTabs";
import { WagenOpties } from "@/components/wagens/WagenOpties";
import { WagenUspBand } from "@/components/wagens/WagenUspBand";
import { UspBanner } from "@/components/sections/UspBanner";
import { DienstAfspraak } from "@/components/sections/DienstAfspraak";
import { WagenReviews } from "@/components/wagens/WagenReviews";
import { WagenKaart } from "@/components/wagens/WagenKaart";

/** Elke wagen krijgt een eigen, vooraf gebouwde pagina (nodig voor GitHub Pages). */
export function generateStaticParams() {
  return beschikbareWagens().map((w) => ({ slug: w.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: PageProps<"/aanbod/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const wagen = vindWagen(slug);
  if (!wagen) return {};
  return {
    title: wagenTitel(wagen),
    description: wagen.inleiding?.slice(0, 155),
  };
}

export default async function WagenPagina({
  params,
}: PageProps<"/aanbod/[slug]">) {
  const { slug } = await params;
  const wagen = vindWagen(slug);
  if (!wagen || wagen.status !== "beschikbaar") notFound();

  const titel = wagenTitel(wagen);
  const naam = `${wagen.merk} ${wagen.uitvoering}`;

  // Enkel gekende gegevens tonen
  const rij = (
    k: string,
    v: string | number | undefined | false,
  ): [string, string][] =>
    v === undefined || v === false || v === "" ? [] : [[k, String(v)]];
  const jaNee = (v: boolean | undefined) =>
    v === undefined ? undefined : v ? "Ja" : "Nee";
  const technisch: [string, string][] = [
    ...rij("Merk", wagen.merk),
    ...rij("Model", wagen.uitvoering),
    ...rij("Carrosserie", wagen.carrosserie),
    ...rij("Bouwjaar", wagen.bouwjaar),
    ...rij("Eerste inschrijving", wagen.eersteInschrijving),
    ...rij(
      "Kilometerstand",
      wagen.kilometerstand !== undefined &&
        `${formatKm(wagen.kilometerstand)} km`,
    ),
    ...rij("Brandstof", wagen.brandstof),
    ...rij(
      "Transmissie",
      wagen.transmissie &&
        (wagen.versnellingen
          ? `${wagen.transmissie}, ${wagen.versnellingen} versnellingen`
          : wagen.transmissie),
    ),
    ...rij("Aandrijving", wagen.aandrijving),
    ...rij(
      "Vermogen",
      wagen.vermogenPk !== undefined &&
        (wagen.vermogenKw
          ? `${wagen.vermogenPk} pk (${wagen.vermogenKw} kW)`
          : `${wagen.vermogenPk} pk`),
    ),
    ...rij(
      "Cilinderinhoud",
      wagen.cilinderinhoudCc !== undefined &&
        `${formatKm(wagen.cilinderinhoudCc)} cc`,
    ),
    ...rij("Cilinders", wagen.cilinders),
    ...rij("Verbruik", wagen.verbruik),
    ...rij("CO₂-uitstoot", wagen.co2 !== undefined && `${wagen.co2} g/km`),
    ...rij("Euronorm", wagen.euronorm),
    ...rij("Kleur", wagen.kleur),
    ...rij("Interieur", wagen.interieur),
    ...rij("Zitplaatsen", wagen.zitplaatsen),
    ...rij("Deuren", wagen.deuren),
    ...rij("Batterij", wagen.batterij),
  ];
  const extra: [string, string][] = [
    ...rij("Garantie", garantieVan(wagen)),
    ...rij("Vorige eigenaars", wagen.vorigeEigenaars),
    ...rij("Laatste onderhoudsbeurt", wagen.laatsteOnderhoud),
    ...rij("Onderhoudshistoriek", jaNee(wagen.onderhoudshistoriek)),
    ...rij("Niet-rokerswagen", jaNee(wagen.nietRoker)),
    ...rij("BTW", wagen.btw),
    ...rij("Verkeersbelasting", wagen.verkeersbelasting),
    ...rij("Belasting op inverkeerstelling", wagen.biv),
  ];
  // Lange uitvoering (bv. "C1 1.0 VTi Feel"): in de titel enkel het model ("Citroën C1", op één lijn met de Car-Pass,
  // zoals bij de andere wagens); de rest ("1.0 VTi Feel") vooraan in de regel eronder
  const kortModel = wagen.korteUitvoering;
  const rest = kortModel && wagen.uitvoering.startsWith(kortModel) ? wagen.uitvoering.slice(kortModel.length).trim() : "";
  const kort = [
    rest,
    wagen.bouwjaar,
    wagen.kilometerstand !== undefined &&
      `${formatKm(wagen.kilometerstand)} km`,
    wagen.brandstof,
  ]
    .filter(Boolean)
    .join(" · ");
  const anderen = gelijkaardigeWagens(wagen);
  const beschrijving = wagen.inleiding || wagen.lijst || wagen.slot;

  // Car-Pass-logo bij de titel: klikbaar naar het Car-Pass-rapport van deze wagen (als de link gekend is)
  const carPassLogo = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={asset("/logo/car-pass.webp")}
      alt="Car-Pass"
      width={360}
      height={128}
      className="h-6 w-auto sm:h-7"
    />
  );

  return (
    <>
      {/* ——— Wagen: donker; de USP's lopen als banner onderaan de uitgelichte foto ——— */}
      <section className="wagen-kop vlak-donker relative isolate overflow-hidden pb-16 text-white sm:pb-24">
        <div className="pt-16 sm:pt-20" />

        {/* Gsm: titel + knoppen, foto's, korte beschrijving, technische info, opties.
            Desktop: links de foto's (rij 1-2) en de opties (rij 3); rechts de titel (rij 1), de beschrijving (rij 2)
            en de technische info (rij 3). Opties en technische info starten zo op dezelfde lijn. */}
        <Container className="mt-10 grid gap-10 sm:mt-12 lg:grid-cols-2 lg:grid-rows-[auto_1fr_auto] lg:items-start lg:gap-x-12 lg:gap-y-8">
          {/* Titel, Car-Pass, prijs en knoppen */}
          <div className="lg:col-start-2 lg:row-start-1">
            <nav
              aria-label="Kruimelpad"
              className="t-bovenlabel mb-5 flex items-center gap-3 text-white/60"
            >
              <Strepen className="h-3.5 w-[17px] shrink-0" />
              <Link
                href="/aanbod/"
                className="underline-offset-4 hover:underline"
              >
                Aanbod
              </Link>{" "}
              / {naam}
            </nav>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <h1 className="t-h1">
                {kortModel ? (
                  <>
                    {wagen.merk} {kortModel}
                    {rest && <span className="sr-only"> {rest}</span>}
                  </>
                ) : (
                  naam
                )}
              </h1>
              {wagen.carPassUrl ? (
                <a
                  href={wagen.carPassUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wagen-carpass"
                  aria-label={`Bekijk het Car-Pass-rapport van deze ${naam} (opent in een nieuw venster)`}
                >
                  {carPassLogo}
                </a>
              ) : (
                <span className="wagen-carpass">{carPassLogo}</span>
              )}
            </div>
            {kort && <p className="t-intro mt-3 text-white/70">{kort}</p>}
            {wagen.prijs !== undefined && (
              <div className="mt-5 flex items-center gap-3">
                <p className="rounded-full bg-kobalt px-5 py-2 text-[clamp(1.5rem,1.1rem+1.2vw,2rem)] leading-tight font-[650] tracking-[-0.01em] text-white tabular-nums">
                  <span className="sr-only">Prijs Cartist: </span>
                  {formatPrijs(wagen.prijs)}
                </p>
                {wagen.prijsNieuw && (
                  <p className="t-klein leading-tight text-white/60">
                    <span className="block text-[0.6875rem] font-[650] tracking-[0.08em] uppercase">
                      Nieuwprijs
                    </span>
                    <s>{formatPrijs(wagen.prijsNieuw)}</s>
                  </p>
                )}
              </div>
            )}
            {/* Onder de prijs: testrit (popup met deze wagen al gekozen) of bellen */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <DienstAfspraak
                dienst={`Interesse in de ${naam}`}
                label={wagenPagina.testritKnop}
                onderwerp={`Testrit: ${titel}`}
              />
              <a
                href={`tel:${site.telefoon.tel}`}
                className="t-knop inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-white transition-colors hover:border-white/60"
              >
                <IconTelefoon className="size-4" />
                {site.telefoon.nummer}
              </a>
            </div>
          </div>

          {/* Foto's */}
          <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <FotoGalerij
              fotos={wagen.fotos}
              titel={naam}
              overlay={<WagenUspBand usps={wagenPagina.usps.punten} />}
            />
          </div>

          {/* Korte beschrijving */}
          <div className="lg:col-start-2 lg:row-start-2">
            {beschrijving && (
              <div className="t-body space-y-4 text-white/80">
                {wagen.inleiding && (
                  <p className="t-intro text-white">{wagen.inleiding}</p>
                )}
                {wagen.lijst && (
                  <div>
                    <p className="font-[650] text-white">{wagen.lijst.titel}</p>
                    <ul className="mt-3 space-y-2">
                      {wagen.lijst.punten.map((punt) => (
                        <li key={punt} className="flex items-start gap-3">
                          <IconVinkje className="mt-1 size-4 shrink-0 text-cyaan" />
                          {punt}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {wagen.slot?.map((zin) => (
                  <p key={zin}>{zin}</p>
                ))}
              </div>
            )}
          </div>

          {/* Technische en extra info */}
          <div className="lg:col-start-2 lg:row-start-3">
            <WagenTabs
              donker
              tabs={[
                {
                  label: "Technisch",
                  titel: "Technische info",
                  rijen: technisch,
                },
                { label: "Extra info", titel: "Extra info", rijen: extra },
              ]}
            />
          </div>

          {/* Opties: start op dezelfde lijn als de technische info */}
          <div className="lg:col-start-1 lg:row-start-3">
            <WagenOpties opties={wagen.opties} />
          </div>
        </Container>
      </section>

      {/* ——— Banner die van kleur verandert (zoals op de homepagina), tussen de wagen en de reviews ——— */}
      <UspBanner />

      {/* ——— Reviews, statement en USP-loopband (donkerblauw) ——— */}
      <WagenReviews
        reviews={reviews}
        titel={wagenPagina.reviewsTitel}
        statement={wagenPagina.usps.ondertitel}
        ondertitel={wagenPagina.usps.titel}
        usps={aanbodHero.kwaliteitslabel}
      />

      {/* ——— Testrit: klembord-formulier (zoals op de homepagina) ——— */}
      <ContactSectie
        id="testrit"
        label="Testrit"
        titel={wagenPagina.formulier.titel}
        tekst={`${wagenPagina.formulier.ondertitel} ${wagenPagina.formulier.tekst}`}
        onderwerp={`Testrit: ${titel}`}
      />

      {/* ——— Andere wagens ——— */}
      {anderen.length > 0 && (
        <Sectie className="bg-papier">
          <Container>
            <SectieKop
              label="Ons aanbod"
              titel={wagenPagina.anderen.titel}
              intro={<p>{wagenPagina.anderen.ondertitel}</p>}
            />
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {anderen.map((w, i) => (
                <li key={w.slug} data-reveal="" style={stagger(i)}>
                  <WagenKaart wagen={w} />
                </li>
              ))}
            </ul>
            <div className="mt-10">
              <Knop href="/aanbod/">Aanbod tweedehands auto’s</Knop>
            </div>
          </Container>
        </Sectie>
      )}
    </>
  );
}
