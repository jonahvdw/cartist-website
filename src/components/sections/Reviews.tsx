import { googleScore, reviews, type Review } from "@/data/reviews";
import { cn } from "@/lib/utils";
import { IconSter } from "@/components/ui/Icons";
import { VoorbeeldLabel } from "@/components/ui/basis";
import { Slider } from "./Slider";

function Sterren({ aantal = 5 }: { aantal?: number }) {
  return (
    <span className="flex gap-0.5 text-black" aria-label={`${aantal} op 5 sterren`}>
      {Array.from({ length: aantal }).map((_, i) => (
        <IconSter key={i} />
      ))}
    </span>
  );
}

function ReviewKaart({ review, donker }: { review: Review; donker: boolean }) {
  return (
    <figure
      className={cn(
        "flex h-full flex-col justify-between gap-8 border p-5 sm:p-6",
        donker ? "border-lijn-donker bg-black text-white" : "border-lijn bg-white text-black",
      )}
    >
      <div>
        <div className={cn("mb-5 flex items-center justify-between gap-3", donker && "[&_span]:text-white")}>
          <Sterren aantal={review.sterren} />
          {review.voorbeeld && <VoorbeeldLabel>Voorbeeldreview</VoorbeeldLabel>}
        </div>
        <blockquote className="t-body">“{review.tekst}”</blockquote>
      </div>
      <figcaption className="t-klein font-[650] text-[var(--kleur-tekst-2)]">{review.naam}</figcaption>
    </figure>
  );
}

/** Google-score, zoals in de copy van Over ons. */
export function GoogleScore({ className }: { className?: string }) {
  return (
    <p className={cn("t-klein flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--kleur-tekst-2)]", className)}>
      <span className="flex gap-0.5 text-vermiljoen" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <IconSter key={i} />
        ))}
      </span>
      <span>
        <strong className="font-[650] text-current">{googleScore.score}</strong>: {googleScore.aantal} Google Reviews - en{" "}
        {googleScore.tevreden} tevreden
      </span>
    </p>
  );
}

export function ReviewSlider({ donker = false, filter }: { donker?: boolean; filter?: Review["onderwerp"] }) {
  const lijst = filter
    ? [
        ...reviews.filter((r) => r.onderwerp === filter || r.onderwerp === "algemeen"),
        ...reviews.filter((r) => r.onderwerp !== filter && r.onderwerp !== "algemeen"),
      ]
    : reviews;
  return (
    <Slider label="Reviews van klanten" donker={donker}>
      {lijst.map((r, i) => (
        <ReviewKaart key={i} review={r} donker={donker} />
      ))}
    </Slider>
  );
}
