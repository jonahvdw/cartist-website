import { Beeld } from "@/components/ui/Beeld";
import Link from "next/link";
import { asset, cn } from "@/lib/utils";

/**
 * Horizontaal logo (Cartist-03-Logovariaties).
 * - licht oppervlak: transparante versie (zwart woordbeeld)
 * - donker oppervlak: zelfde versie zonder draagvlak, met het woordbeeld in wit (op vraag van de klant)
 *
 * `data-intro-ring` markeert de ring: daar landt het beeldmerk van de intro.
 */
export function Logo({
  donker = false,
  introDoel = false,
  className,
}: {
  donker?: boolean;
  /** Landingsplek van de intro (enkel het logo in de header) */
  introDoel?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={cn("relative inline-flex shrink-0", className)}
      aria-label="Cartist — naar de homepagina"
      data-intro-doel={introDoel ? "" : undefined}
    >
      <Beeld
        src={asset(donker ? "/logo/cartist-horizontaal-wit.png" : "/logo/cartist-horizontaal.png")}
        alt="Cartist"
        // Weergavemaat (h-9 ≈ 177 × 36 px): de loader kiest dan een versie van 256/384 px breed i.p.v. het origineel
        width={178}
        height={36}
        priority={introDoel}
        className="h-7 w-auto sm:h-9"
      />
      {/* De ring is het vierkant links in het horizontale logo */}
      <span aria-hidden="true" data-intro-ring="" className="pointer-events-none absolute top-0 left-0 aspect-square h-full" />
    </Link>
  );
}
