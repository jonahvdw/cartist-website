import { verkochteFotos } from "@/data/verkocht";
import { verkochteWagens } from "@/data/wagens";
import { Container, Strepen } from "@/components/ui/basis";
import { Beeld } from "@/components/ui/Beeld";

/**
 * VERKOCHTE WAGENS (aanbodpagina, onder de lijst): een band die vanzelf van rechts naar links loopt.
 * Alle kaarten zijn even groot (4:3); de foto wordt centraal bijgesneden, met een
 * diagonale rode "VERKOCHT"-banner rechtsboven. Titel boven, tekst onder de band, beide gecentreerd.
 * Eerst de wagens die in het CMS op "verkocht" staan (hun hoofdfoto, de eerste foto), daarna de vaste foto's uit
 * src/data/verkocht.ts. De lijst staat er twee keer in, zodat de band naadloos doorloopt; pauzeert bij hover.
 */
export function VerkochtBand({ titel, tekst }: { titel: string; tekst: string[] }) {
  const fotos = [
    ...verkochteWagens()
      .filter((w) => w.fotos[0])
      .map((w) => ({ src: w.fotos[0].src, alt: `${w.merk} ${w.uitvoering}, verkocht bij Cartist` })),
    ...verkochteFotos.map((f, i) => ({ src: f.src, alt: `Verkochte wagen ${i + 1} bij Cartist` })),
  ];
  if (fotos.length === 0) return null;

  const lijst = (verborgen: boolean) => (
    <ul className="verkocht-lijst" aria-hidden={verborgen || undefined}>
      {fotos.map((f) => (
        <li key={f.src} className="verkocht-kaart">
          <Beeld
            src={f.src}
            alt={verborgen ? "" : f.alt}
            fill
            sizes="(max-width: 640px) 70vw, (max-width: 1280px) 30vw, 24rem"
            className="object-cover"
          />
          <span className="verkocht-lint" aria-hidden="true">
            Verkocht
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-label="Verkochte wagens" className="verkocht-sectie relative isolate overflow-hidden pb-16 text-white sm:pb-20 lg:pb-24">
      <Container>
        <div data-reveal="" className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <p className="t-bovenlabel flex items-center gap-3 text-white/70">
            <Strepen className="h-3.5 w-[17px] shrink-0" />
            Verkocht
          </p>
          <h2 className="t-h2 mt-4 text-balance">{titel}</h2>
        </div>
      </Container>
      <div className="verkocht-scroller mt-10 sm:mt-12">
        <div className="verkocht-baan">
          {lijst(false)}
          {lijst(true)}
        </div>
      </div>
      <Container>
        <div data-reveal="" className="mx-auto mt-10 max-w-2xl space-y-2 text-center text-white/80 sm:mt-12">
          {tekst.map((zin) => (
            <p key={zin} className="text-pretty">{zin}</p>
          ))}
        </div>
      </Container>
    </section>
  );
}
