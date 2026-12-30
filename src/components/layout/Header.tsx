"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { headerKnop, navigatie } from "@/content/site";
import { cn } from "@/lib/utils";
import { IconKruis, IconMenu } from "@/components/ui/Icons";
import { Knop } from "@/components/ui/basis";
import { LogoAnimatie } from "./LogoAnimatie";

export function Header() {
  const pad = usePathname();
  const [open, setOpen] = useState(false);
  // Transparant (overlay) zolang de pagina met een donkere sectie begint en er niet gescrold is
  const [overlay, setOverlay] = useState(true);

  useEffect(() => {
    const eerste = document.querySelector("main > :first-child");
    const donkereTop = !!eerste?.classList.contains("vlak-donker");
    // Een onzichtbaar merkteken in de bovenste 8 px van de pagina: de browser meldt zelf wanneer het uit beeld gaat.
    // (window.scrollY opvragen bij elke scrollgebeurtenis dwong de browser telkens de stijlen extra te berekenen.)
    const merk = document.createElement("div");
    merk.setAttribute("aria-hidden", "true");
    merk.style.cssText = "position:absolute;top:0;left:0;width:1px;height:8px;pointer-events:none;visibility:hidden";
    document.body.appendChild(merk);
    const waarnemer = new IntersectionObserver((items) => setOverlay(donkereTop && items[items.length - 1].isIntersecting));
    waarnemer.observe(merk);
    return () => {
      waarnemer.disconnect();
      merk.remove();
    };
  }, [pad]);

  // Niet scrollen achter het open gsm-menu
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // "Home" enkel op de homepagina zelf actief (anders zou "/" overal passen)
  const actief = (href: string) => (href === "/" ? pad === "/" : pad === href || pad.startsWith(href));
  const menuLink = (item: (typeof navigatie)[number]) => (
    <Link
      href={item.href}
      aria-current={actief(item.href) ? "page" : undefined}
      className={cn(
        "t-nav py-2 whitespace-nowrap underline-offset-[6px] hover:underline",
        actief(item.href) && "underline decoration-2 decoration-cyaan",
      )}
    >
      {item.label}
    </Link>
  );

  return (
    <header
      // Elke klik op een link in de header (ook het logo) sluit het gsm-menu
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest("a")) setOpen(false);
      }}
      className={cn(
        "fixed inset-x-0 top-0 z-40 border-b text-white transition-[background-color,border-color] duration-300",
        // Geen backdrop-blur bij een open menu: die maakt van de header het kader voor "fixed",
        // waardoor het gsm-menu binnen de 80 px van de header zou vallen in plaats van over het scherm.
        open
          ? "border-lijn-donker bg-black"
          : overlay
            ? "border-transparent bg-transparent"
            : "border-lijn-donker bg-black/90 backdrop-blur-md",
      )}
    >
      {/* Drie kolommen (1fr · auto · 1fr): logo links, menu exact in het midden, knop rechts */}
      <div className="mx-auto grid h-20 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-x-3 px-4 sm:gap-x-6 sm:px-6 lg:gap-x-8 lg:px-8">
        <div className="col-start-1 row-start-1 justify-self-start">
          <LogoAnimatie />
        </div>

        <nav aria-label="Hoofdmenu" className="col-start-2 row-start-1 hidden lg:block">
          <ul className="flex items-center gap-7">
            {navigatie.map((item) => (
              <li key={item.href}>{menuLink(item)}</li>
            ))}
          </ul>
        </nav>

        <div className="col-start-3 row-start-1 flex items-center gap-2 justify-self-end">
          {/* Omhullend element: de knop zelf is altijd inline-flex, dus verbergen gebeurt hier */}
          <div className="hidden xl:block">
            <Knop href={headerKnop.href} op="zwart">
              {headerKnop.label}
            </Knop>
          </div>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="inline-flex size-12 items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="gsm-menu"
            aria-label={open ? "Menu sluiten" : "Menu openen"}
          >
            {open ? <IconKruis className="size-6" /> : <IconMenu />}
          </button>
        </div>
      </div>

      {/* Gsm- en tabletmenu */}
      <div
        id="gsm-menu"
        className={cn(
          "fixed inset-x-0 top-20 bottom-0 z-40 bg-black transition-[opacity,visibility] duration-200 lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <nav aria-label="Menu" className="flex h-full flex-col overflow-y-auto px-4 pt-4 pb-8 sm:px-6">
          <ul className="flex flex-col">
            {navigatie.map((item) => (
              <li key={item.href} className="border-b border-lijn-donker">
                <Link
                  href={item.href}
                  aria-current={actief(item.href) ? "page" : undefined}
                  className={cn("t-h3 block py-5", actief(item.href) && "text-link-donker")}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-8">
            <Knop href={headerKnop.href} op="zwart" breed>
              {headerKnop.label}
            </Knop>
          </div>
        </nav>
      </div>
    </header>
  );
}
