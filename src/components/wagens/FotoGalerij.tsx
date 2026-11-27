"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { asset, cn } from "@/lib/utils";
import { IconKruis, IconLoep, IconPijl, IconPijlLinks } from "@/components/ui/Icons";

type Foto = { src: string; alt: string };

/**
 * 4 foto's uitgelicht: schuinaanzicht groot, achter het stuur, detail, en een 4de die
 * wazig is met "Bekijk alle foto's". Hoveren = vergrootglas, klikken = volledig scherm.
 */
export function FotoGalerij({ fotos, titel }: { fotos: Foto[]; titel: string }) {
  const dialoog = useRef<HTMLDialogElement>(null);
  const [actief, setActief] = useState(0);

  const open = (i: number) => {
    setActief(i);
    dialoog.current?.showModal();
  };
  const sluit = () => dialoog.current?.close();
  const volgende = useCallback(() => setActief((i) => (i + 1) % fotos.length), [fotos.length]);
  const vorige = useCallback(() => setActief((i) => (i - 1 + fotos.length) % fotos.length), [fotos.length]);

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

  const getoond = fotos.slice(0, 4);

  return (
    <>
      <div className="grid gap-2 sm:grid-cols-4 sm:grid-rows-2">
        {getoond.map((foto, i) => {
          const laatste = i === 3;
          return (
            <button
              key={i}
              type="button"
              onClick={() => open(i)}
              className={cn(
                "group relative overflow-hidden bg-papier",
                i === 0 ? "aspect-[4/3] sm:col-span-2 sm:row-span-2 sm:aspect-auto" : "hidden aspect-[4/3] sm:block",
                i === 1 && "sm:col-span-2 sm:aspect-[2/1]",
              )}
              aria-label={laatste ? `Bekijk alle foto’s (${fotos.length})` : `Vergroot foto: ${foto.alt}`}
            >
              <Image
                src={asset(foto.src)}
                alt={foto.alt}
                fill
                priority={i === 0}
                sizes={i === 0 ? "(min-width: 640px) 50vw, 100vw" : "(min-width: 640px) 25vw, 50vw"}
                className={cn("object-cover transition-transform duration-500 group-hover:scale-[1.04]", laatste && "scale-110 blur-md")}
              />
              {laatste ? (
                <span className="absolute inset-0 flex items-center justify-center bg-black/40">
                  <span className="t-knop bg-white px-4 py-3 text-black group-hover:underline">Bekijk alle foto’s</span>
                </span>
              ) : (
                <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/25 group-hover:opacity-100">
                  <span className="inline-flex size-14 items-center justify-center bg-white text-black">
                    <IconLoep />
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      {/* Op gsm: knop om alle foto's te zien */}
      <button type="button" onClick={() => open(0)} className="tekstlink t-knop mt-3 sm:hidden">
        Bekijk alle foto’s ({fotos.length})
      </button>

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
            <Image src={asset(fotos[actief].src)} alt={fotos[actief].alt} fill sizes="100vw" className="object-contain" />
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
