"use client";

import { Beeld } from "@/components/ui/Beeld";
import { useCallback, useEffect, useRef, useState } from "react";
import { asset, cn } from "@/lib/utils";
import {
  IconKruis,
  IconLoep,
  IconPijl,
  IconPijlLinks,
} from "@/components/ui/Icons";

type Foto = { src: string; alt: string };

/**
 * Fotogalerij op de pagina van een wagen: één grote foto met een rij van vier kleine eronder.
 * - Klik op een kleine foto: die komt groot te staan.
 * - De vierde kleine foto is wazig met "Meer foto's bekijken" en opent alle foto's op volledig scherm.
 * - Klik op de grote foto: volledig scherm vanaf die foto (pijltjestoetsen of knoppen om te bladeren).
 */
export function FotoGalerij({
  fotos,
  titel,
  overlay,
}: {
  fotos: Foto[];
  titel: string;
  /** Iets dat over de onderkant van de grote foto ligt (bv. de USP-band op de pagina van een wagen) */
  overlay?: React.ReactNode;
}) {
  const dialoog = useRef<HTMLDialogElement>(null);
  const [actief, setActief] = useState(0);
  const [groot, setGroot] = useState(0);

  const open = (i: number) => {
    setActief(i);
    dialoog.current?.showModal();
  };
  const sluit = () => dialoog.current?.close();
  const volgende = useCallback(
    () => setActief((i) => (i + 1) % fotos.length),
    [fotos.length],
  );
  const vorige = useCallback(
    () => setActief((i) => (i - 1 + fotos.length) % fotos.length),
    [fotos.length],
  );

  useEffect(() => {
    const d = dialoog.current;
    if (!d) return;
    const toets = (e: KeyboardEvent) => {
      if (!d.open) return;
      if (e.key === "ArrowRight") volgende();
      if (e.key === "ArrowLeft") vorige();
    };
    window.addEventListener("keydown", toets);
    return () => window.removeEventListener("keydown", toets);
  }, [volgende, vorige]);

  // Drie kleine foto's om te kiezen + een vierde (wazig) voor alle foto's
  const klein = fotos.slice(0, 3);
  // Tegel "Meer foto's" enkel als er meer dan 3 foto's zijn (anders zou dezelfde foto er dubbel staan)
  const meer = fotos.length > 3 ? fotos[3] : undefined;

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={() => open(groot)}
          className="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl bg-papier"
          aria-label={`Vergroot foto: ${fotos[groot].alt}`}
        >
          <Beeld
            src={asset(fotos[groot].src)}
            alt={fotos[groot].alt}
            fill
            priority
            sizes="(min-width: 1024px) 46vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <span className="absolute top-3 right-3 inline-flex size-11 items-center justify-center rounded-full bg-white/90 text-black opacity-0 shadow transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
            <IconLoep className="size-5" />
          </span>
        </button>
        {overlay && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0">
            {overlay}
          </div>
        )}
      </div>

      {/* Bij één foto geen rij met miniaturen */}
      {fotos.length > 1 && (
      <ul className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
        {klein.map((foto, i) => (
          <li key={foto.src}>
            <button
              type="button"
              onClick={() => setGroot(i)}
              aria-label={`Toon foto ${i + 1}: ${foto.alt}`}
              aria-pressed={groot === i}
              className={cn(
                "relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-papier outline-offset-2 transition-opacity",
                groot === i
                  ? "ring-2 ring-cyaan ring-offset-2 ring-offset-black"
                  : "opacity-75 hover:opacity-100",
              )}
            >
              <Beeld
                src={asset(foto.src)}
                alt=""
                fill
                sizes="(min-width: 1024px) 15vw, 25vw"
                className="object-cover"
              />
            </button>
          </li>
        ))}
        {meer && (
          <li>
            <button
              type="button"
              onClick={() => open(Math.min(3, fotos.length - 1))}
              aria-label={`Bekijk alle foto’s (${fotos.length})`}
              className="group relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-black"
            >
              <Beeld
                src={asset(meer.src)}
                alt=""
                fill
                sizes="(min-width: 1024px) 15vw, 25vw"
                className="scale-110 object-cover opacity-70 blur-[3px]"
              />
              <span className="absolute inset-0 flex flex-col items-center justify-center bg-kobalt/55 px-1 text-center text-white">
                <span className="text-[0.6875rem] leading-4 font-[650] group-hover:underline sm:text-sm sm:leading-5">
                  Meer foto’s bekijken
                </span>
                <span className="text-[0.625rem] leading-4 text-white/80 sm:text-xs">
                  {fotos.length} foto’s
                </span>
              </span>
            </button>
          </li>
        )}
      </ul>
      )}

      {/* Volledig scherm: geen afleiding */}
      <dialog
        ref={dialoog}
        aria-label={`Foto’s van ${titel}`}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 text-white backdrop:bg-black"
        onClick={(e) => {
          if (e.target === e.currentTarget) sluit();
        }}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <p className="t-klein text-tekst-2-donker">
              {actief + 1} / {fotos.length} · {titel}
            </p>
            <button
              type="button"
              onClick={sluit}
              className="inline-flex size-12 items-center justify-center border border-veldrand-donker hover:bg-white hover:text-black"
              aria-label="Sluiten"
            >
              <IconKruis className="size-6" />
            </button>
          </div>
          <div className="relative flex-1">
            <Beeld
              src={asset(fotos[actief].src)}
              alt={fotos[actief].alt}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
          <div className="flex items-center justify-center gap-2 py-4">
            <button
              type="button"
              onClick={vorige}
              className="inline-flex size-12 items-center justify-center border border-veldrand-donker hover:bg-white hover:text-black"
              aria-label="Vorige foto"
            >
              <IconPijlLinks className="size-5" />
            </button>
            <button
              type="button"
              onClick={volgende}
              className="inline-flex size-12 items-center justify-center border border-veldrand-donker hover:bg-white hover:text-black"
              aria-label="Volgende foto"
            >
              <IconPijl className="size-5" />
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
