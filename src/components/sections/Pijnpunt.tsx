import type { ReactNode } from "react";
import { Container } from "@/components/ui/basis";
import { stagger } from "@/lib/motion";
import { asset, cn } from "@/lib/utils";

/**
 * Herkenning (pijnpunt) + amplificatie.
 * Open rijen in plaats van kaarten: elk misbruik staat op een eigen regel, als een klachtenlijst.
 * De amplificatie volgt als groot statement over de volle breedte.
 *
 * variant="centraal" (homepagina, onderhoud): alles gecentreerd — titel, body, de punten in twee kolommen van drie,
 * dan de tweede body ("Zónder auto…") en tot slot het statement ("En jij staat stil.", half zo groot als een display-
 * titel). De tekstblokken onder de lijst zijn even breed als de lijst (max-w-4xl): zinnen die op één regel passen, staan
 * op één regel.
 */
export function Pijnpunt({
  titel,
  intro,
  punten,
  amplificatie,
  variant = "standaard",
  className,
  afbeelding,
  slotTekst,
}: {
  titel: ReactNode;
  intro?: ReactNode;
  punten: string[];
  amplificatie: string[];
  variant?: "standaard" | "centraal";
  /** Extra klasse op de sectie (bv. een overgang vanuit de sectie erboven) */
  className?: string;
  /** Kleine ronde foto boven de titel */
  afbeelding?: { src: string; alt: string };
  /** Tekst onder de punten, in deze volgorde (de eerste zin vetgedrukt); vervangt body + statement */
  slotTekst?: string[];
}) {
  const [eerste, ...rest] = amplificatie;
  if (variant === "centraal") {
    const helft = Math.ceil(punten.length / 2);
    const oneven = punten.length % 2 === 1;
    return (
      <section className={cn("vlak-donker", className)}>
        <Container className="py-16 text-center sm:py-20 lg:py-28">
          <div data-reveal="" className="mx-auto">
            {afbeelding && (
              // eslint-disable-next-line @next/next/no-img-element
              <img loading="lazy" decoding="async"
                src={asset(afbeelding.src)}
                alt={afbeelding.alt}
                width={88}
                height={88}
                className="mx-auto mb-6 size-20 rounded-full border-2 border-white/20 object-cover shadow-[0_12px_30px_-10px_rgb(0_0_0_/_0.8)] sm:size-22"
              />
            )}
            {/* Titel: op desktop op één lijn */}
            <h2 className="t-h1 text-balance lg:whitespace-nowrap">{titel}</h2>
            {intro && <div className="t-intro mx-auto mt-6 max-w-4xl text-balance text-tekst-2-donker">{intro}</div>}
          </div>

          {/* De punten: twee kolommen van drie (op gsm onder elkaar) */}
          {/* Oneven aantal (bv. 3): rij per rij, het laatste punt gecentreerd onder de andere twee */}
          <ul
            className={cn(
              "mx-auto mt-12 grid max-w-4xl gap-x-10 text-left sm:grid-cols-2",
              oneven ? "sm:grid-flow-row" : "sm:grid-flow-col",
            )}
            style={oneven ? undefined : { gridTemplateRows: `repeat(${helft}, auto)` }}
          >
            {punten.map((punt, i) => (
              <li
                key={punt}
                data-reveal=""
                style={stagger(i)}
                className={cn(
                  "flex items-center gap-3.5 border-b border-lijn-donker py-3.5 sm:py-4",
                  oneven && i === punten.length - 1 && "sm:col-span-2 sm:mx-auto sm:w-[calc(50%-1.25rem)]",
                )}
              >
                <KruisEmbleem />
                <span className="t-body">{punt}</span>
              </li>
            ))}
          </ul>

          {slotTekst ? (
            /* Slottekst in de opgegeven volgorde, de eerste zin vetgedrukt */
            <div data-reveal="" className="mx-auto mt-12 flex max-w-4xl flex-col items-center">
              <span aria-hidden="true" className="mb-6 block h-1 w-16 bg-vermiljoen" />
              {slotTekst.map((zin, i) =>
                i === 0 ? (
                  <p key={zin} className="t-h3 text-balance font-bold text-white">
                    {zin}
                  </p>
                ) : (
                  <p key={zin} className="t-intro mt-3 text-balance text-tekst-2-donker">
                    {zin}
                  </p>
                ),
              )}
            </div>
          ) : (
            <>
              {/* Tweede body */}
              {rest.length > 0 && (
                <div data-reveal="" className="t-intro mx-auto mt-12 max-w-4xl space-y-1 text-balance text-tekst-2-donker">
                  {rest.map((zin) => (
                    <p key={zin}>{zin}</p>
                  ))}
                </div>
              )}

              {/* Amplificatie */}
              <div data-reveal="" className="mt-8 flex flex-col items-center">
                <span aria-hidden="true" className="mb-6 block h-1 w-16 bg-vermiljoen" />
                <p className="pijn-slot text-balance">{eerste}</p>
              </div>
            </>
          )}
        </Container>
      </section>
    );
  }
  return (
    <section className={cn("vlak-donker", className)}>
      <Container className="py-16 sm:py-20 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div data-reveal="" className="lg:col-span-5">
            <h2 className="t-h2 text-balance">{titel}</h2>
            {intro && <div className="t-intro mt-6 text-tekst-2-donker">{intro}</div>}
          </div>

          <ul className="border-t border-lijn-donker lg:col-span-7">
            {punten.map((punt, i) => (
              <li
                key={punt}
                data-reveal=""
                style={stagger(i)}
                className="grid grid-cols-[2.5rem_1fr] items-baseline gap-x-3 border-b border-lijn-donker py-4 sm:py-5"
              >
                <span aria-hidden="true" className="font-display text-xl leading-none font-[650] text-vermiljoen">
                  ×
                </span>
                <span className="t-intro">{punt}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Amplificatie */}
        <div data-reveal="" className="mt-16 border-l-4 border-vermiljoen pl-6 sm:mt-20 sm:pl-8 lg:ml-[calc((100%+4rem)*5/12)]">
          <p className="t-h2 text-balance">{eerste}</p>
          <div className="t-intro mt-4 space-y-1 text-tekst-2-donker">
            {rest.map((zin) => (
              <p key={zin}>{zin}</p>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

/**
 * Rood embleem met een wit kruis: een munt met dikte (gestapelde randlagen) die traag en oneindig rond zijn
 * Y-as draait, in 3D. Alle emblemen draaien gelijktijdig. Voor- en achterkant zijn gelijk, zodat het kruis altijd
 * zichtbaar is. Bij "beperk beweging" staat het stil (zie "KRUISEMBLEEM" in globals.css).
 */
const RANDLAGEN = 10;

function KruisEmbleem() {
  const vlak = (achter: boolean) => (
    <span className={achter ? "kruis-vlak kruis-achter" : "kruis-vlak kruis-voor"}>
      <svg viewBox="0 0 24 24" className="size-[45%]" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    </span>
  );
  return (
    <span aria-hidden="true" className="kruis-embleem">
      <span className="kruis-draai">
        {/* Rand: lagen in de diepte geven de munt haar dikte */}
        {Array.from({ length: RANDLAGEN }, (_, i) => (
          <span key={i} className="kruis-rand" style={{ "--z": `${(i / (RANDLAGEN - 1) - 0.5) * 6}px` } as React.CSSProperties} />
        ))}
        {vlak(false)}
        {vlak(true)}
      </span>
    </span>
  );
}
