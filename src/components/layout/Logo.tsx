import Image from "next/image";
import Link from "next/link";
import { asset, cn } from "@/lib/utils";

/**
 * Horizontaal logo.
 * - licht oppervlak: ring rechtstreeks op het vlak (transparante versie)
 * - donker oppervlak / fotografie: op een papierwit draagvlak (papierwit-versie)
 */
export function Logo({ donker = false, className }: { donker?: boolean; className?: string }) {
  return (
    <Link
      href="/"
      className={cn("inline-flex shrink-0", className)}
      aria-label="Cartist — naar de homepagina"
      // Landingsplek van het beeldmerk in de intro
      data-intro-doel={donker ? undefined : ""}
    >
      {donker ? (
        <Image
          src={asset("/logo/cartist-horizontaal-papierwit.png")}
          alt="Cartist"
          width={1970}
          height={540}
          className="h-14 w-auto"
        />
      ) : (
        <Image
          src={asset("/logo/cartist-horizontaal.png")}
          alt="Cartist"
          width={1794}
          height={364}
          priority
          className="h-8 w-auto sm:h-9"
        />
      )}
    </Link>
  );
}
