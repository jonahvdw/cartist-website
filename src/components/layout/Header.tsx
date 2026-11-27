"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { headerKnop, navigatie } from "@/content/site";
import { cn } from "@/lib/utils";
import { IconKruis, IconMenu } from "@/components/ui/Icons";
import { Knop } from "@/components/ui/basis";
import { Logo } from "./Logo";

export function Header() {
  const pad = usePathname();
  const [open, setOpen] = useState(false);

  // Niet scrollen achter het open gsm-menu
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const actief = (href: string) => pad === href || pad.startsWith(href);

  return (
    <header
      // Elke klik op een link in de header (ook het logo) sluit het gsm-menu
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest("a")) setOpen(false);
      }}
      className="sticky top-0 z-40 border-b border-lijn bg-white text-black"
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Logo />

        <nav aria-label="Hoofdmenu" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {navigatie.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={actief(item.href) ? "page" : undefined}
                  className={cn(
                    "t-nav py-2 underline-offset-[6px] hover:underline",
                    actief(item.href) && "underline decoration-2 decoration-kobalt",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Knop href={headerKnop.href} className="hidden xl:inline-flex">
            {headerKnop.label}
          </Knop>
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
          "fixed inset-x-0 top-20 bottom-0 z-40 bg-white transition-[opacity,visibility] duration-200 lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <nav aria-label="Menu" className="flex h-full flex-col overflow-y-auto px-4 pt-4 pb-8 sm:px-6">
          <ul className="flex flex-col">
            {navigatie.map((item) => (
              <li key={item.href} className="border-b border-lijn">
                <Link
                  href={item.href}
                  aria-current={actief(item.href) ? "page" : undefined}
                  className={cn("t-h3 block py-5", actief(item.href) && "text-kobalt")}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-8">
            <Knop href={headerKnop.href} breed>
              {headerKnop.label}
            </Knop>
          </div>
        </nav>
      </div>
    </header>
  );
}
