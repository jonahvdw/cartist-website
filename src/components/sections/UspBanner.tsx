import type { CSSProperties } from "react";
import { asset, cn } from "@/lib/utils";
import { BannerKlok } from "./BannerKlok";

/**
 * USP-BANNER — loopband tussen de reviewsectie en "Om Cartist samen te vatten".
 * De USP's schuiven traag en eindeloos van rechts naar links; naast elke USP draait het Cartist-beeldmerk rond.
 * De tekst kleurt mee met het draaiende logo: telkens een kleur van de ring naar de tekst wijst, kleurt de tekst
 * geleidelijk naar die kleur, letter per letter vanaf het logo (zwart → kobalt → lichtblauw → rood → zwart).
 * Zuivere CSS (zie "USP-BANNER" in globals.css): de lijst staat er twee keer in, de band schuift één lijst op en
 * begint dan naadloos opnieuw. Bij "beperk beweging" staat alles stil.
 */
const USPS = ["Gespecialiseerd in BMW & Mini", "20+ jaar ervaring", "Techniek van vandaag en de service van vroeger"];

/** Een lijst lang genoeg voor brede schermen: de USP's een paar keer na elkaar */
const RONDE = [...USPS, ...USPS];

/** zonderLijn: geen scheidingslijn onderaan (bv. op de onderhoudpagina, waar de foto erboven al naadloos in het wit overloopt) */
export function UspBanner({ zonderLijn = false }: { zonderLijn?: boolean }) {
  const lijst = (sleutel: string) => (
    <ul key={sleutel} className="usp-banner-lijst flex shrink-0 items-center">
      {RONDE.map((usp, i) => (
        <li key={i} className="flex shrink-0 items-center gap-4 pr-8 sm:gap-5 sm:pr-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img loading="lazy" decoding="async"
            src={asset("/logo/cartist-beeldmerk-160.webp")}
            alt=""
            width={160}
            height={160}
            draggable={false}
            className="usp-banner-logo size-6 select-none sm:size-8"
          />
          <span className="usp-banner-woord t-h3 whitespace-nowrap">
            {Array.from(usp).map((teken, t) => (
              <span key={t} className="usp-banner-letter" style={{ "--i": t } as CSSProperties}>
                {teken}
              </span>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-label="Waarom Cartist" className={cn("usp-banner overflow-hidden bg-white py-5 sm:py-7", !zonderLijn && "border-b border-lijn")}>
      {/* Voor schermlezers: de USP's één keer, gewoon als lijst */}
      <ul className="sr-only">
        {USPS.map((usp) => (
          <li key={usp}>{usp}</li>
        ))}
      </ul>
      <BannerKlok />
      <div className="usp-banner-baan flex w-max" aria-hidden="true">
        {lijst("a")}
        {lijst("b")}
      </div>
    </section>
  );
}
