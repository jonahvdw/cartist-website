"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { IconPijl, IconPijlLinks } from "@/components/ui/Icons";

/**
 * Eenvoudige horizontale slider: swipen op gsm, pijltjes op computer.
 * Geen extra pakket nodig: gebruikt CSS scroll-snap.
 */
export function Slider({
  children,
  label,
  donker = false,
  itemKlasse = "w-[85%] sm:w-[48%] lg:w-[32%]",
}: {
  children: ReactNode;
  label: string;
  donker?: boolean;
  itemKlasse?: string;
}) {
  const spoor = useRef<HTMLUListElement>(null);
  const [kanTerug, setKanTerug] = useState(false);
  const [kanVerder, setKanVerder] = useState(true);

  const update = useCallback(() => {
    const el = spoor.current;
    if (!el) return;
    setKanTerug(el.scrollLeft > 4);
    setKanVerder(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const el = spoor.current;
    el?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const schuif = (richting: 1 | -1) => {
    const el = spoor.current;
    if (!el) return;
    const item = el.querySelector("li");
    const stap = item ? item.getBoundingClientRect().width + 20 : el.clientWidth * 0.8;
    el.scrollBy({ left: stap * richting, behavior: "smooth" });
  };

  const knop = cn(
    "inline-flex size-12 items-center justify-center border transition-colors disabled:cursor-not-allowed disabled:opacity-30",
    donker
      ? "border-veldrand-donker text-white hover:enabled:bg-white hover:enabled:text-black"
      : "border-veldrand text-black hover:enabled:bg-black hover:enabled:text-white",
  );

  return (
    <div role="region" aria-roledescription="slider" aria-label={label}>
      <ul ref={spoor} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0">
        {Children.map(children, (kind) => (
          <li className={cn("shrink-0 snap-start", itemKlasse)}>{kind}</li>
        ))}
      </ul>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className={knop} onClick={() => schuif(-1)} disabled={!kanTerug} aria-label="Vorige">
          <IconPijlLinks className="size-5" />
        </button>
        <button type="button" className={knop} onClick={() => schuif(1)} disabled={!kanVerder} aria-label="Volgende">
          <IconPijl className="size-5" />
        </button>
      </div>
    </div>
  );
}
