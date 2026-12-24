import { Beeld } from "@/components/ui/Beeld";
import type { CSSProperties } from "react";
import { homeHero, homeHeroFoto } from "@/content/home";
import { reviews } from "@/data/reviews";
import { asset } from "@/lib/utils";
import { Container, Knop, Strepen } from "@/components/ui/basis";
import { IconKlok, IconSter, IconWeg } from "@/components/ui/Icons";
import { ReviewScroller } from "./ReviewKaart";
import { HeroAfspeler } from "./HeroAfspeler";
import { Teller } from "./Teller";

/**
 * HOMEHERO — de foto (BMW met Cartist-sticker op de bosweg) is de volledige achtergrond.
 *
 * Links, in wit: eyebrow, titel met "CARTIST" in kleur (C lichtblauw, ARTIST rood, CAR onderlijnd), intro, slogan, daaronder de drie cijfers uit de copy
 * (even grote kaarten die optellen) en de twee knoppen. Onderaan, over de volle breedte: de reviewscroller
 * (rouleert automatisch, "Lees meer" opent de volledige review).
 *
 * Leesbaarheid: een donker verloop vanaf links (achter de tekst) en vanaf onder (achter de reviews), plus een zachte
 * schaduw onder alle tekst ("fhero-schaduw" in globals.css). De foto is zo ingekaderd dat de wagen rechts staat.
 *
 * Inkomen: korte, rustige reeks (zie "HOMEHERO" in globals.css). Wacht tot de intro (BMW → Cartist) klaar is en
 * speelt één keer per bezoek. Zonder JavaScript of bij "beperk beweging" staat alles meteen goed.
 */
const vertraging = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
/** Tellers starten samen met het inkomen van hun kaart (hs-chip start 200 ms + 260 ms + i·120 ms na de intro) */
const TELLER_START = 460;
/** Staande uitsnedes: 9:16 op gsm, 4:5 op elk ander staand scherm (tablet). Liggend: de brede foto. Kadrering: "fhero-beeld" in globals.css */
const HERO_UITSNEDEN = [
  { media: "(max-width: 639px) and (orientation: portrait)", src: asset("/images/hero/bmw-alpina-cartist-9x16.webp") },
  { media: "(max-aspect-ratio: 1/1)", src: asset("/images/hero/bmw-alpina-cartist-4x5.webp") },
];
const iconen = { klok: IconKlok, weg: IconWeg, ster: IconSter };

export function HomeHero() {
  const metReviews = reviews.length > 0;
  const [titelBegin, titelAccent] = splitsTitel(homeHero.titel.replace(/\.$/, ""));

  return (
    <section className="fhero vlak-donker relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      <HeroAfspeler />

      {/* ——— Achtergrond: foto + verlopen voor de leesbaarheid ——— */}
      <div className="hs hs-foto absolute inset-0 -z-10">
        <Beeld
          src={asset("/images/hero/bmw-alpina-cartist.webp")}
          bronnen={HERO_UITSNEDEN}
          alt={homeHeroFoto.alt}
          fill
          priority
          sizes="100vw"
          // Liggend desktopscherm: licht ingezoomd vanaf linksonder, de wagen schuift naar rechts, weg van de tekst
          className="fhero-beeld object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/5 max-lg:via-black/55 max-lg:to-black/40" />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/50 to-transparent" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[45%] bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
      </div>

      {/* ——— Tekst links ——— */}
      <Container className="fhero-schaduw flex flex-1 flex-col justify-center pt-24 pb-12 lg:pt-28 lg:pb-14">
        <div className="max-w-xl">
          <p className="hs hs-tekst t-bovenlabel mb-4 flex items-center gap-3 text-link-donker" style={vertraging(0)}>
            <Strepen className="h-3.5 w-[17px] shrink-0" />
            {homeHero.label}
          </p>

          <h1 className="hs hs-tekst t-h1 text-balance" style={vertraging(80)}>
            {titelBegin} <ArtistInKleur woord={titelAccent} />
          </h1>

          <div className="hs hs-tekst t-intro mt-4 max-w-lg text-white/90" style={vertraging(160)}>
            {homeHero.intro.map((zin) => (
              <p key={zin}>{zin}</p>
            ))}
          </div>
          <p className="hs hs-tekst t-nav mt-3 max-w-md" style={vertraging(200)}>
            {homeHero.slogan}
          </p>

          {/* Cijfers uit de copy: drie even grote kaarten die optellen */}
          <ul className="fhero-cijfers mt-8 grid max-w-lg grid-cols-3 gap-2 sm:max-w-[30rem] sm:gap-3">
            {homeHeroFoto.cijfers.map((c, i) => {
              const Icoon = iconen[c.icoon];
              return (
                <li
                  key={c.label}
                  className="hs hs-chip flex flex-col items-start rounded-2xl border border-white/20 bg-white/10 p-3 backdrop-blur-md sm:px-3.5 sm:py-3"
                  style={vertraging(260 + i * 120)}
                >
                  {/* Alle iconen in het rood van de sterren bij de reviews */}
                  <Icoon className="size-4 text-vermiljoen" />
                  <Teller
                    tot={c.tot}
                    decimalen={c.decimalen}
                    achter={c.achter}
                    vertraging={TELLER_START + i * 120}
                    className="mt-2.5 block font-display text-xl leading-6 font-[650] tabular-nums sm:text-2xl sm:leading-7"
                  />
                  {/* Gsm: altijd twee regels hoog (alle kaarten identiek uitgelijnd); breder: op één regel */}
                  <span className="mt-1 block min-h-[1.75rem] text-[0.6875rem] leading-[0.875rem] text-white/80 sm:min-h-0 sm:text-xs sm:leading-4 sm:whitespace-nowrap">
                    {c.labelGetal !== undefined && (
                      <>
                        <Teller tot={c.labelGetal} vertraging={TELLER_START + i * 120} className="tabular-nums" />{" "}
                      </>
                    )}
                    {c.label}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="hs hs-tekst fhero-knoppen mt-10 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap" style={vertraging(420)}>
            {homeHero.knoppen.map((knop) => (
              <Knop key={knop.href} href={knop.href} op="zwart">
                {knop.label}
              </Knop>
            ))}
          </div>
        </div>
      </Container>

      {/* ——— Reviews: over de volle breedte onderaan ——— */}
      {metReviews ? (
        <div className="hs hs-chip fhero-reviews relative pb-6" style={vertraging(600)} data-hero-laatste="">
          <ReviewScroller reviews={reviews} compact glas sleepbaar />
        </div>
      ) : (
        <div className="pb-8" data-hero-laatste="" />
      )}

    </section>
  );
}

/** "Jouw persoonlijke CARTIST." → ["Jouw persoonlijke", "CARTIST."]: het laatste woord krijgt de accentkleur */
function splitsTitel(titel: string): [string, string] {
  const i = titel.lastIndexOf(" ");
  return i < 0 ? ["", titel] : [titel.slice(0, i), titel.slice(i + 1)];
}

/**
 * "CARTIST": "C" lichtblauw (cyaan), "ARTIST" rood (vermiljoen), en "CAR" onderlijnd in hetzelfde lichtblauw als de C
 * (het woordspel Car + Artist). Leestekens erachter blijven wit.
 * Valt terug op één kleur als het woord ooit anders zou zijn.
 */
function ArtistInKleur({ woord }: { woord: string }) {
  const m = woord.match(/^(C)(AR)(TIST)([.!?]*)$/);
  if (!m) return <span className="text-cyaan">{woord}</span>;
  return (
    <span className="whitespace-nowrap">
      <span className="underline decoration-cyaan decoration-[0.07em] underline-offset-[0.14em] [text-decoration-skip-ink:none]">
        <span className="text-cyaan">{m[1]}</span>
        <span className="text-vermiljoen">{m[2]}</span>
      </span>
      <span className="text-vermiljoen">{m[3]}</span>
      {m[4]}
    </span>
  );
}
