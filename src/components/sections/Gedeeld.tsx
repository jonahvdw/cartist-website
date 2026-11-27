import Image from "next/image";
import type { ReactNode } from "react";
import { afsluiter } from "@/content/home";
import { asset, cn } from "@/lib/utils";
import { Container, Knop, Strepen } from "@/components/ui/basis";
import { IconVinkje } from "@/components/ui/Icons";

/** Opsomming met vinkjes (USP's). */
export function VinkLijst({ punten, donker = false }: { punten: string[]; donker?: boolean }) {
  return (
    <ul className={cn("divide-y border-y", donker ? "divide-lijn-donker border-lijn-donker" : "divide-lijn border-lijn")}>
      {punten.map((punt) => (
        <li key={punt} className="t-body flex items-start gap-4 py-4">
          <span
            className={cn(
              "mt-0.5 inline-flex size-7 shrink-0 items-center justify-center",
              donker ? "bg-white text-black" : "bg-black text-white",
            )}
          >
            <IconVinkje className="size-4" />
          </span>
          {punt}
        </li>
      ))}
    </ul>
  );
}

/** "Heb je nog vragen of wens je een afspraak in te plannen?" + knop */
export function Afsluiter() {
  return (
    <div className="mt-12 flex flex-col items-start gap-6 border border-lijn bg-papier p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
      <p className="t-intro">{afsluiter.tekst}</p>
      <Knop href={afsluiter.knop.href} className="shrink-0">
        {afsluiter.knop.label}
      </Knop>
    </div>
  );
}

/**
 * Hero met foto. De dienstkleur (uit de notities) komt terug als dunne lijn bovenaan:
 * vermiljoen = onderhoud & herstellingen, kobalt = aanbod, cyaan = algemeen.
 */
export function FotoHero({
  beeld,
  beeldPositie = "50% 50%",
  dienstkleur,
  children,
  hoog = false,
}: {
  beeld: string;
  beeldPositie?: string;
  dienstkleur?: "vermiljoen" | "kobalt" | "cyaan";
  children: ReactNode;
  hoog?: boolean;
}) {
  return (
    <section className="vlak-donker relative isolate overflow-hidden">
      <Image
        src={asset(beeld)}
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover"
        style={{ objectPosition: beeldPositie }}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/80 to-black/10" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />
      {dienstkleur && (
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-x-0 top-0 h-1",
            dienstkleur === "vermiljoen" && "bg-vermiljoen",
            dienstkleur === "kobalt" && "bg-kobalt",
            dienstkleur === "cyaan" && "bg-cyaan",
          )}
        />
      )}
      <Container
        className={cn(
          "flex flex-col justify-center py-16 sm:py-20",
          hoog ? "min-h-[calc(100svh-5rem)] lg:min-h-[44rem]" : "min-h-[32rem] lg:min-h-[36rem]",
        )}
      >
        {children}
      </Container>
    </section>
  );
}

/** Kleine streep-ornament boven een sectietitel. */
export function TitelOrnament({ className }: { className?: string }) {
  return <Strepen className={cn("mb-5 h-6 w-7", className)} />;
}
