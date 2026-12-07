import type { ComponentType } from "react";
import { IconAttest, IconGlans, IconSchild, IconSleutel, IconWeg } from "@/components/ui/Icons";

/** Icoon per USP, in de volgorde van wagenPagina.usps.punten */
const ICONEN: ComponentType<{ className?: string }>[] = [
  IconSleutel, // Volledig technisch op punt gezet
  IconAttest, // Car-Pass + onderhoudshistoriek
  IconGlans, // Grondig gereinigd
  IconSchild, // Eén jaar garantie
  IconWeg, // Gekeurd en klaar voor vertrek
];

/**
 * Banner onderaan de uitgelichte foto op de pagina van een wagen: de USP's in blauw glas met een passend icoon, die eindeloos van rechts
 * naar links lopen (de lijst staat er dubbel in; zie .wagen-usp-band in globals.css). Stil bij "beperk beweging".
 */
export function WagenUspBand({ usps }: { usps: string[] }) {
  const lijst = (sleutel: string) => (
    <ul key={sleutel} className="flex shrink-0 gap-2 pr-2">
      {usps.map((usp, i) => {
        const Icoon = ICONEN[i % ICONEN.length];
        return (
          <li key={usp} className="aanbod-usp review-glas wr-usp">
            <span className="aanbod-usp-icoon">
              <Icoon className="size-5" />
            </span>
            {usp}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="wagen-usp-band">
      <ul className="sr-only">
        {usps.map((u) => (
          <li key={u}>{u}</li>
        ))}
      </ul>
      <div aria-hidden="true" className="wagen-usp-baan flex w-max">
        {lijst("a")}
        {lijst("b")}
      </div>
    </div>
  );
}
