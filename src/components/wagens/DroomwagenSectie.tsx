import { Container, Strepen } from "@/components/ui/basis";
import { Beeld } from "@/components/ui/Beeld";
import { NaarFormulierKnop } from "@/components/forms/NaarFormulierKnop";
import { DROOMWAGEN } from "@/lib/formulier";

/**
 * "NIET GEVONDEN WAT JE ZOCHT?" (aanbodpagina, tussen de lijst en de verkochte wagens). Gecentreerd: titel, grote foto,
 * daaronder tekst, PS en een knop die naar het formulier scrolt en daar "Mijn droomwagen vinden" kiest (met de
 * budgetschuif).
 */
export function DroomwagenSectie({
  titel,
  tekst,
  ps,
  knop,
  afbeelding,
}: {
  titel: string;
  tekst: string;
  ps: string;
  knop: string;
  afbeelding: { src: string; alt: string };
}) {
  return (
    <section aria-label={titel} className="relative bg-[#0a1430] isolate overflow-hidden pb-16 text-white sm:pb-20 lg:pb-24">
      <Container className="flex flex-col items-center text-center">
        <div data-reveal="" className="flex max-w-3xl flex-col items-center">
          <p className="t-bovenlabel flex items-center gap-3 text-white/70">
            <Strepen className="h-3.5 w-[17px] shrink-0" />
            Op maat
          </p>
          <h2 className="t-h2 mt-4 text-balance">{titel}</h2>
        </div>
        <div data-reveal="" className="relative mt-12 aspect-[4/3] w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)] sm:mt-14 lg:aspect-[16/9]">
          <Beeld
            src={afbeelding.src}
            alt={afbeelding.alt}
            fill
            sizes="(max-width: 1024px) 100vw, 64rem"
            className="object-cover"
            style={{ objectPosition: "50% 62%" }}
          />
        </div>
        <div data-reveal="" className="flex max-w-3xl flex-col items-center">
          <p className="t-intro mt-10 sm:mt-12 text-pretty text-white/80">{tekst}</p>
          <p className="mt-4 font-[650] text-pretty text-white">{ps}</p>
          <div className="mt-8">
            <NaarFormulierKnop keuze={DROOMWAGEN}>{knop}</NaarFormulierKnop>
          </div>
        </div>
      </Container>
    </section>
  );
}
