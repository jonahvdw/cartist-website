import { googleScore, reviews, type Review } from "@/data/reviews";
import { cn } from "@/lib/utils";
import { IconSter } from "@/components/ui/Icons";
import { ReviewKaart } from "./ReviewKaart";
import { Slider } from "./Slider";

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
  if (lijst.length === 0) return null;
  return (
    <Slider label="Reviews" donker={donker}>
      {lijst.map((r, i) => (
        <ReviewKaart key={i} review={r} volgorde={i} donker={donker} />
      ))}
    </Slider>
  );
}
