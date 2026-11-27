import type { ReactNode } from "react";
import { Container } from "@/components/ui/basis";
import { IconKruis } from "@/components/ui/Icons";

/** Pijnpunt + amplificatie: zwarte sectie met kruisjes in vermiljoen. */
export function Pijnpunt({
  titel,
  intro,
  punten,
  amplificatie,
}: {
  titel: ReactNode;
  intro?: ReactNode;
  punten: string[];
  amplificatie: ReactNode;
}) {
  return (
    <section className="vlak-donker">
      <Container className="grid gap-12 py-16 sm:py-20 lg:grid-cols-12 lg:gap-16 lg:py-28">
        <div className="lg:col-span-5">
          <h2 className="t-h2">{titel}</h2>
          {intro && <div className="t-intro mt-6 text-tekst-2-donker">{intro}</div>}
        </div>
        <div className="lg:col-span-7">
          <ul className="grid gap-px border border-lijn-donker bg-lijn-donker sm:grid-cols-2">
            {punten.map((punt) => (
              <li key={punt} className="flex items-start gap-4 bg-black p-5 sm:p-6">
                <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center bg-vermiljoen text-black">
                  <IconKruis className="size-4" />
                </span>
                <span className="t-body">{punt}</span>
              </li>
            ))}
          </ul>
          <div className="t-intro mt-10 border-l-4 border-vermiljoen pl-6">{amplificatie}</div>
        </div>
      </Container>
    </section>
  );
}
