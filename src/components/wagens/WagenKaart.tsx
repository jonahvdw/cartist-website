import { Beeld } from "@/components/ui/Beeld";
import Link from "next/link";
import { garantieVan, type Wagen } from "@/data/wagens";
import { asset, formatKm, formatPrijs } from "@/lib/utils";
import { Strepen } from "@/components/ui/basis";
import { IconKalender, IconPijlSchuin, IconSchild, IconWeg } from "@/components/ui/Icons";

/** Kaart van een wagen in het aanbod. Bij hoveren verschijnt "Bekijk deze wagen". */
export function WagenKaart({ wagen, priority = false }: { wagen: Wagen; priority?: boolean }) {
  const foto = wagen.fotos[0];
  return (
    <Link
      href={`/aanbod/${wagen.slug}/`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-lijn bg-white text-black transition-[border-color,translate,box-shadow] duration-300 hover:-translate-y-1 hover:border-[#bfc3c9] hover:shadow-[0_30px_60px_-36px_rgb(15_27_61_/_0.45)] focus-visible:-translate-y-1 motion-reduce:hover:translate-y-0"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-papier">
        <Beeld
          src={asset(foto.src)}
          alt={foto.alt}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 90vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {/* CTA bij hoveren */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-2 opacity-0 transition-[translate,opacity] duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
          <span className="inline-flex min-h-12 items-stretch">
            <Strepen metVlak className="-mr-px h-auto w-[61px] shrink-0 text-black" />
            <span className="t-knop flex items-center bg-black py-3.5 pr-5 pl-4 text-white">Bekijk deze wagen</span>
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="t-h3">
          {wagen.merk} {wagen.uitvoering}
        </h3>
        <ul className="t-klein mt-3 flex flex-wrap gap-x-4 gap-y-1 text-tekst-2">
          {wagen.bouwjaar && <li>{wagen.bouwjaar}</li>}
          {wagen.kilometerstand !== undefined && <li>{formatKm(wagen.kilometerstand)} km</li>}
          {wagen.brandstof && <li>{wagen.brandstof}</li>}
          {wagen.transmissie && <li>{wagen.transmissie}</li>}
        </ul>
        <div className="mt-auto flex items-end justify-between gap-4 pt-6">
          <div>
            {wagen.prijsNieuw && (
              <p className="t-klein text-tekst-2">
                <span className="sr-only">Nieuwprijs: </span>
                <s>{formatPrijs(wagen.prijsNieuw)}</s>
              </p>
            )}
            {wagen.prijs !== undefined && (
              <p className="t-prijs">
                <span className="sr-only">Prijs Cartist: </span>
                {formatPrijs(wagen.prijs)}
              </p>
            )}
          </div>
          <span className="t-knop text-kobalt underline underline-offset-4 md:hidden">Bekijk deze wagen</span>
        </div>
      </div>
    </Link>
  );
}

/** Kaart van een verkochte wagen (slider "Verkocht"). */
export function VerkochtKaart({ wagen }: { wagen: Wagen }) {
  const foto = wagen.fotos[0];
  return (
    <div className="overflow-hidden rounded-2xl border border-lijn bg-white">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Beeld
          src={asset(foto.src)}
          alt={foto.alt}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 80vw"
          className="object-cover grayscale-[40%]"
        />
        <span className="t-bovenlabel absolute top-4 right-4 rounded-full bg-black px-4 py-2 text-white">Verkocht</span>
      </div>
      <div className="p-5">
        <p className="t-h3 text-[1.375rem] leading-7">
          {wagen.merk} {wagen.uitvoering}
        </p>
        <p className="t-klein mt-1 text-tekst-2">
          {[wagen.bouwjaar, wagen.kilometerstand !== undefined && `${formatKm(wagen.kilometerstand)} km`]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    </div>
  );
}

/**
 * Kaart van een wagen op de aanbodpagina: blauw glas, afgerond (op de donkerblauwe achtergrond van het aanbod).
 * Foto bovenaan, prijs, naam, brandstof en transmissie, een rij met kilometerstand, bouwjaar en garantie,
 * en rechtsonder een ronde knop naar de wagen. De hele kaart is klikbaar.
 */
export function AanbodKaart({ wagen, priority = false }: { wagen: Wagen; priority?: boolean }) {
  const foto = wagen.fotos[0];
  const naam = `${wagen.merk} ${wagen.uitvoering}`;
  const onder = [wagen.brandstof, wagen.transmissie].filter(Boolean).join(" · ");
  const kenmerken = [
    wagen.kilometerstand !== undefined && { Icoon: IconWeg, tekst: `${formatKm(wagen.kilometerstand)} km` },
    wagen.bouwjaar !== undefined && { Icoon: IconKalender, tekst: String(wagen.bouwjaar) },
    { Icoon: IconSchild, tekst: `${garantieVan(wagen)} garantie` },
  ].filter(Boolean) as { Icoon: typeof IconWeg; tekst: string }[];

  return (
    <Link
      href={`/aanbod/${wagen.slug}/`}
      aria-label={`Bekijk de ${naam}`}
      className="aanbod-kaart review-glas group flex h-full flex-col rounded-3xl p-2 text-white"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[1.1rem] bg-black/30">
        <Beeld
          src={asset(foto.src)}
          alt={foto.alt}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw"
          className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex flex-1 flex-col px-3 pt-4 pb-2 sm:px-4">
        <div className="flex flex-wrap items-baseline gap-x-2.5">
          {wagen.prijs !== undefined ? (
            <p className="font-display text-[1.625rem] leading-8 font-[650] tracking-[-0.015em] tabular-nums">
              <span className="sr-only">Prijs: </span>
              {formatPrijs(wagen.prijs)}
            </p>
          ) : (
            <p className="font-display text-xl leading-8 font-[650]">Prijs op aanvraag</p>
          )}
          {wagen.prijsNieuw && (
            <p className="t-klein text-white/55">
              <span className="sr-only">Nieuwprijs: </span>
              <s>{formatPrijs(wagen.prijsNieuw)}</s>
            </p>
          )}
        </div>
        <h3 className="mt-1 font-display text-lg leading-6 font-[650]">{naam}</h3>
        {onder && <p className="t-klein mt-1 text-white/60">{onder}</p>}

        {/* Vult op, zodat de onderste rij in elke kaart even laag staat */}
        <div className="min-h-5 flex-1" />
        <div className="flex items-center justify-between gap-3 border-t border-white/15 pt-4">
          <ul className="flex min-w-0 flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem] leading-5 text-white/75">
            {kenmerken.map(({ Icoon, tekst }) => (
              <li key={tekst} className="flex items-center gap-1.5 whitespace-nowrap">
                <Icoon className="size-4 shrink-0 text-cyaan" />
                {tekst}
              </li>
            ))}
          </ul>
          <span
            aria-hidden="true"
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-black transition-transform duration-300 group-hover:rotate-45 group-focus-visible:rotate-45"
          >
            <IconPijlSchuin className="size-[1.125rem]" />
          </span>
        </div>
      </div>
    </Link>
  );
}
