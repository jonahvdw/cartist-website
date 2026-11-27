import Image from "next/image";
import Link from "next/link";
import type { Wagen } from "@/data/wagens";
import { asset, formatKm, formatPrijs } from "@/lib/utils";
import { Strepen, VoorbeeldLabel } from "@/components/ui/basis";

/** Kaart van een wagen in het aanbod. Bij hoveren verschijnt "Bekijk deze wagen". */
export function WagenKaart({ wagen, priority = false }: { wagen: Wagen; priority?: boolean }) {
  const foto = wagen.fotos[0];
  return (
    <Link
      href={`/aanbod/${wagen.slug}/`}
      className="group flex h-full flex-col border border-lijn bg-white text-black transition-colors hover:border-black"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-papier">
        <Image
          src={asset(foto.src)}
          alt={foto.alt}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 90vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {wagen.voorbeeld && <VoorbeeldLabel className="absolute top-3 left-3">Voorbeeldwagen</VoorbeeldLabel>}
        {/* CTA bij hoveren */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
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
          <li>{wagen.bouwjaar}</li>
          <li>{formatKm(wagen.kilometerstand)} km</li>
          <li>{wagen.brandstof}</li>
          <li>{wagen.transmissie}</li>
        </ul>
        <div className="mt-auto flex items-end justify-between gap-4 pt-6">
          <div>
            {wagen.prijsNieuw && (
              <p className="t-klein text-tekst-2">
                <span className="sr-only">Nieuwprijs: </span>
                <s>{formatPrijs(wagen.prijsNieuw)}</s>
              </p>
            )}
            <p className="t-prijs">
              <span className="sr-only">Prijs Cartist: </span>
              {formatPrijs(wagen.prijs)}
            </p>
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
    <div className="border border-lijn bg-white">
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={asset(foto.src)}
          alt={foto.alt}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 80vw"
          className="object-cover grayscale-[40%]"
        />
        <span className="t-bovenlabel absolute top-4 right-0 bg-black px-4 py-2 text-white">Verkocht</span>
        {wagen.voorbeeld && <VoorbeeldLabel className="absolute top-4 left-4">Voorbeeld</VoorbeeldLabel>}
      </div>
      <div className="p-5">
        <p className="t-h3 text-[1.375rem] leading-7">
          {wagen.merk} {wagen.uitvoering}
        </p>
        <p className="t-klein mt-1 text-tekst-2">
          {wagen.bouwjaar} · {formatKm(wagen.kilometerstand)} km
        </p>
      </div>
    </div>
  );
}
