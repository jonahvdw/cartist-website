/**
 * "CARTIST": "C" lichtblauw (cyaan), "ARTIST" rood (vermiljoen), en "CAR" onderlijnd in hetzelfde lichtblauw als de C
 * (het woordspel Car + Artist). Leestekens erachter houden de tekstkleur.
 * Gebruikt in de hero van de homepagina en bij "Wie zijn wij" op Over ons.
 * Valt terug op één kleur als het woord ooit anders zou zijn.
 */
export function ArtistInKleur({ woord }: { woord: string }) {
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
