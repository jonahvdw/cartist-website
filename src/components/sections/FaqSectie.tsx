import type { ReactNode } from "react";
import type { FaqItem } from "@/content/types";
import { site } from "@/content/site";
import { cn } from "@/lib/utils";
import { Container, Strepen } from "@/components/ui/basis";
import { IconTelefoon } from "@/components/ui/Icons";
import { Faq } from "./Faq";

/**
 * Sectie "Veelgestelde vragen" (zoals op de homepagina): links label, titel "Veelgestelde vragen", korte tekst en
 * de telefoonnummers; rechts het accordeon (één antwoord tegelijk open). `na` komt onder het accordeon.
 */
export function FaqSectie({ items, na, className }: { items: FaqItem[]; na?: ReactNode; className?: string }) {
  return (
    <section className={cn("faq-sectie relative py-16 sm:py-20 lg:py-28", className)}>
      <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div data-reveal="" className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <p className="t-bovenlabel flex items-center gap-3 text-tekst-2">
              <Strepen className="h-3.5 w-[17px] shrink-0" />
              Goed om te weten
            </p>
            <h2 className="t-h2 mt-5 text-balance">Veelgestelde vragen</h2>
            <p className="t-intro mt-5 text-tekst-2">Staat je vraag er niet tussen? Bel ons gerust, we helpen je graag verder.</p>
            <ul className="mt-8 space-y-2">
              <li>
                <a href={`tel:${site.telefoon.tel}`} className="group inline-flex items-center gap-3 font-[650]">
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-black text-white transition-colors group-hover:bg-kobalt">
                    <IconTelefoon className="size-4" />
                  </span>
                  <span className="underline-offset-4 group-hover:underline">{site.telefoon.nummer}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div data-reveal="" className="min-w-0 lg:col-span-8">
          <Faq items={items} />
          {na}
        </div>
      </Container>
    </section>
  );
}
