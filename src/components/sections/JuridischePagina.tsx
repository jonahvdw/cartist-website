import Link from "next/link";
import type { ReactNode } from "react";
import type { Blok, JuridischeTekst } from "@/content/juridisch";
import { TEKST_ONTBREEKT } from "@/lib/utils";
import { Container, Strepen } from "@/components/ui/basis";
import { CookieInstellingenKnop } from "@/components/layout/CookieInstellingenKnop";

/** **vet**, [link](/pad/) en [TEKST ONTBREEKT] (gemarkeerd) in een stuk tekst */
function Opmaak({ tekst }: { tekst: string }) {
  const delen: ReactNode[] = [];
  const patroon = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)]+)\)|(\[TEKST ONTBREEKT\])/g;
  let vorige = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = patroon.exec(tekst))) {
    if (m.index > vorige) delen.push(tekst.slice(vorige, m.index));
    if (m[1]) delen.push(<strong key={i++} className="font-[650] text-black">{m[1]}</strong>);
    else if (m[4] || m[0] === TEKST_ONTBREEKT) delen.push(<mark key={i++} className="juridisch-ontbreekt">{TEKST_ONTBREEKT}</mark>);
    else if (m[2] && m[3]) {
      const extern = m[3].startsWith("http");
      delen.push(
        extern ? (
          <a key={i++} href={m[3]} target="_blank" rel="noopener noreferrer" className="juridisch-link">
            {m[2]}
          </a>
        ) : (
          <Link key={i++} href={m[3]} className="juridisch-link">
            {m[2]}
          </Link>
        ),
      );
    }
    vorige = patroon.lastIndex;
  }
  if (vorige < tekst.length) delen.push(tekst.slice(vorige));
  return <>{delen}</>;
}

function BlokWeergave({ blok }: { blok: Blok }) {
  if (blok.type === "p")
    return (
      <p>
        <Opmaak tekst={blok.tekst} />
      </p>
    );
  if (blok.type === "lijst")
    return (
      <ul className="juridisch-lijst">
        {blok.items.map((item) => (
          <li key={item}>
            <Opmaak tekst={item} />
          </li>
        ))}
      </ul>
    );
  if (blok.type === "tabel")
    return (
      <div className="juridisch-tabel">
        <table>
          <thead>
            <tr>
              {blok.kop.map((k) => (
                <th key={k} scope="col">
                  {k}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {blok.rijen.map((rij) => (
              <tr key={rij.join("|")}>
                {rij.map((cel, i) => (
                  <td key={i} data-kop={blok.kop[i]}>
                    <Opmaak tekst={cel} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  return (
    <div>
      <CookieInstellingenKnop />
    </div>
  );
}

/**
 * Juridische pagina (privacybeleid, cookiebeleid, algemene voorwaarden) in de stijl van Cartist:
 * donkere kop met strepen en titel, daaronder de tekst met een inhoudstafel die op desktop meeloopt.
 */
export function JuridischePagina({ tekst }: { tekst: JuridischeTekst }) {
  return (
    <>
      <section className="juridisch-kop vlak-donker relative isolate overflow-hidden">
        <Container className="pt-32 pb-14 sm:pt-36 sm:pb-16 lg:pt-40 lg:pb-20">
          <p className="t-bovenlabel flex items-center gap-3 text-white/70">
            <Strepen className="h-3.5 w-[17px] shrink-0" />
            Juridisch
          </p>
          <h1 className="t-h1 mt-5 text-balance text-white">{tekst.titel}</h1>
          <p className="t-intro mt-5 max-w-2xl text-white/75">{tekst.intro}</p>
          <p className="t-klein mt-6 text-white/55">Laatst bijgewerkt op {tekst.bijgewerkt}</p>
        </Container>
      </section>

      <section className="bg-white py-14 sm:py-20">
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          {/* Inhoudstafel */}
          <nav aria-label="Inhoud" className="lg:col-span-4">
            <div className="rounded-3xl border border-lijn bg-papier p-5 sm:p-6 lg:sticky lg:top-28">
              <p className="t-bovenlabel flex items-center gap-3 text-tekst-2">
                <Strepen className="h-3 w-[15px] shrink-0" />
                Inhoud
              </p>
              <ol className="mt-4 space-y-1">
                {tekst.hoofdstukken.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="juridisch-inhoud-link">
                      {h.titel}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>

          {/* Tekst */}
          <article className="juridisch-tekst lg:col-span-8">
            {tekst.hoofdstukken.map((h) => (
              <section key={h.id} id={h.id} aria-labelledby={`${h.id}-titel`} className="juridisch-hoofdstuk">
                <h2 id={`${h.id}-titel`} className="t-h3">
                  {h.titel}
                </h2>
                {h.blokken.map((b, i) => (
                  <BlokWeergave key={i} blok={b} />
                ))}
              </section>
            ))}
          </article>
        </Container>
      </section>
    </>
  );
}
