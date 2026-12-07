import { garageReviews, googleScore } from "@/data/reviews";
import { Container, Strepen } from "@/components/ui/basis";
import { BronLogo, ReviewScroller, Sterren } from "./ReviewKaart";

/**
 * REVIEWS OP DE ONDERHOUDPAGINA — enkel Google-reviews over de garage (onderhoud en herstellingen), geen AutoScout24.
 * Een automatische banner zoals in de hero van de homepagina (rechts naar links, pauzeert bij hover, versleepbaar met muis of vinger), maar met
 * kaarten in blauw glas op een donkerblauwe achtergrond. Bovenaan loopt het zwart van de hero als een schaduw
 * zacht over in het blauw; de sectie eronder (DDT) begint in dat blauw en loopt over naar zwart (vloeiende overgangen).
 */
export function GarageReviews({ titel = "Wat onze klanten zeggen" }: { titel?: string }) {
  if (garageReviews.length === 0) return null;
  return (
    <section aria-label="Reviews over onze garage" className="garage-reviews relative isolate overflow-hidden pt-28 pb-16 text-white sm:pt-32 sm:pb-20">
      <Container className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="t-bovenlabel flex items-center gap-3 text-white/70">
            <Strepen className="h-3.5 w-[17px] shrink-0" />
            Reviews
          </p>
          <h2 className="t-h2 mt-4 text-balance">{titel}</h2>
        </div>
        <p className="review-glas inline-flex items-center gap-3 rounded-full py-2 pr-4 pl-2.5 text-sm">
          <span className="inline-flex size-7 items-center justify-center rounded-full bg-white">
            <BronLogo bron="google" className="size-4" />
          </span>
          <span className="font-[650]">{googleScore.score.replace(".", ",")}</span>
          <Sterren aantal={5} className="[&_svg]:size-3.5" />
          <span className="text-white/70">· {googleScore.aantal} Google Reviews</span>
        </p>
      </Container>
      <ReviewScroller reviews={garageReviews} glas sleepbaar className="mt-10 sm:mt-12" />
    </section>
  );
}
