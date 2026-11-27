import type { FaqBlok, FaqItem } from "@/content/types";
import { IconPlus } from "@/components/ui/Icons";

function Blok({ blok }: { blok: FaqBlok }) {
  if (blok.type === "kop") return <p className="mt-5 font-[650] text-black">{blok.tekst}</p>;
  if (blok.type === "lijst")
    return (
      <ul className="mt-2 space-y-1.5 pl-5 [list-style:square] marker:text-kobalt">
        {blok.punten.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    );
  if (blok.type === "noot") return <p className="t-klein mt-4 text-tekst-2">{blok.tekst}</p>;
  return <p className="mt-2">{blok.tekst}</p>;
}

/** Veelgestelde vragen in accordeonformaat (werkt zonder JavaScript). */
export function Faq({ items }: { items: FaqItem[] }) {
  return (
    <div className="border-t border-lijn">
      {items.map((item, i) => (
        <details key={item.vraag} className="group border-b border-lijn" open={i === 0}>
          <summary className="t-h3 flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5 text-left [&::-webkit-details-marker]:hidden">
            <span>{item.vraag}</span>
            <span className="inline-flex size-11 shrink-0 items-center justify-center border border-veldrand transition-colors group-open:border-black group-open:bg-black group-open:text-white">
              <IconPlus className="size-5 transition-transform duration-300 group-open:rotate-45" />
            </span>
          </summary>
          <div className="t-body max-w-3xl pb-8 text-tekst-2">
            {item.antwoord.map((blok, j) => (
              <Blok key={j} blok={blok} />
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
