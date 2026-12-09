"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { asset, cn, formatKm, formatPrijs } from "@/lib/utils";
import { Container, KnopButton, Strepen } from "@/components/ui/basis";

/**
 * BEHEER (/beheer/) — het CMS van de website: wagens toevoegen, bewerken, als verkocht markeren en verwijderen.
 *
 * Alles loopt via de Cloudflare Worker in /cms-worker (adres: NEXT_PUBLIC_CMS_API). Die controleert de login,
 * valideert alles opnieuw en maakt er een commit van in de repository; GitHub bouwt en publiceert de site daarna
 * opnieuw (± 3-5 minuten). Deze pagina bewaart niets behalve het sessietoken (sessionStorage: weg bij het sluiten
 * van het tabblad, en hoe dan ook na 8 uur ongeldig).
 *
 * Gebruiksgemak:
 * - overzicht in twee groepen (te koop / verkocht), met één klik een wagen als verkocht of terug te koop markeren;
 * - formulier als eigen scherm in stappen (foto's eerst), met een vaste opslaanbalk onderaan;
 * - foto's slepen om toe te voegen en te ordenen, hoofdfoto met één klik;
 * - waarschuwing bij niet-opgeslagen wijzigingen; een verlopen sessie vraagt opnieuw in te loggen zonder dat het
 *   ingevulde formulier verloren gaat.
 */
const API = (process.env.NEXT_PUBLIC_CMS_API || "").replace(/\/+$/, "");
const SESSIE = "cartist-cms-sessie";
const MAX_BREEDTE = 1600;
const MAX_FOTOS = 40;

type Sessie = { token: string; naam: string; geldigTot: number };
type Status = "beschikbaar" | "verkocht";
type WagenRij = {
  slug: string;
  merk: string;
  uitvoering: string;
  status?: Status;
  prijs?: number;
  kilometerstand?: number;
  bouwjaar?: number;
  fotos?: { src: string; alt?: string }[];
  opties?: string[];
  slot?: string[];
  [veld: string]: unknown;
};
/** Foto in het formulier: nieuw (data = verkleinde foto als base64) of al op de site (bestaand = pad) */
type Foto = { id: string; naam: string; url: string; data?: string; bestaand?: string };

/** Sessie in sessionStorage, als "externe winkel" (geen setState in een effect, geen verschil tussen server en browser) */
const SESSIE_EVENT = "cartist-cms-sessie";
const sessieAbonnee = (cb: () => void) => {
  window.addEventListener(SESSIE_EVENT, cb);
  return () => window.removeEventListener(SESSIE_EVENT, cb);
};
const leesRuw = () => {
  try {
    return sessionStorage.getItem(SESSIE);
  } catch {
    return null;
  }
};
function zetSessie(s: Sessie | null) {
  try {
    if (s) sessionStorage.setItem(SESSIE, JSON.stringify(s));
    else sessionStorage.removeItem(SESSIE);
  } catch {
    /* privévenster zonder opslag: dan enkel voor deze weergave */
  }
  window.dispatchEvent(new Event(SESSIE_EVENT));
}
function parseSessie(ruw: string | null): Sessie | null {
  try {
    const s = JSON.parse(ruw || "null") as Sessie | null;
    return s && s.geldigTot > Date.now() ? s : null;
  } catch {
    return null;
  }
}

type ApiFout = Error & { status?: number };
async function api<T>(pad: string, sessie: Sessie | null, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${pad}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(sessie ? { Authorization: `Bearer ${sessie.token}` } : {}),
      },
    });
  } catch {
    throw new Error("Geen verbinding met het beheer. Controleer je internetverbinding en probeer opnieuw.");
  }
  const data = (await res.json().catch(() => ({}))) as T & { fout?: string };
  if (!res.ok) throw Object.assign(new Error(data.fout || "Er ging iets mis."), { status: res.status }) as ApiFout;
  return data;
}
const isVerlopen = (e: unknown) => (e as ApiFout).status === 401;

/** Foto verkleinen tot max. 1600 px breed (WebP, anders JPEG): snellere upload, de site maakt er zelf nog versies van */
async function verwerkFoto(bestand: File): Promise<Foto> {
  const beeld = await createImageBitmap(bestand);
  const schaal = Math.min(1, MAX_BREEDTE / beeld.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(beeld.width * schaal);
  canvas.height = Math.round(beeld.height * schaal);
  canvas.getContext("2d")!.drawImage(beeld, 0, 0, canvas.width, canvas.height);
  beeld.close();
  let blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.86));
  if (!blob || blob.type !== "image/webp") blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
  if (!blob) throw new Error(`${bestand.name} kon niet verwerkt worden.`);
  const data = await new Promise<string>((r) => {
    const lezer = new FileReader();
    lezer.onload = () => r(String(lezer.result));
    lezer.readAsDataURL(blob!);
  });
  return { id: crypto.randomUUID(), naam: bestand.name, url: URL.createObjectURL(blob), data };
}
const isFoto = (f: File) => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);

export function Beheer() {
  // undefined = nog op de server (of vóór de eerste weergave in de browser)
  const ruw = useSyncExternalStore(sessieAbonnee, leesRuw, () => undefined);
  const klaar = ruw !== undefined;
  const sessie = useMemo(() => (ruw === undefined ? null : parseSessie(ruw)), [ruw]);
  // Laatst gekende sessie: tijdens het opnieuw inloggen (sessie verlopen) blijft het dashboard met het formulier staan
  const [vorige, setVorige] = useState<Sessie | null>(null);
  const [verlopen, setVerlopen] = useState(false);
  if (sessie && sessie !== vorige) setVorige(sessie);
  const uitloggen = useCallback(() => {
    setVorige(null);
    setVerlopen(false);
    zetSessie(null);
  }, []);
  // Nooit binnen een frame van een andere site tonen (bescherming tegen "clickjacking" op het inlogscherm)
  const ingelijst = useSyncExternalStore(
    () => () => {},
    () => window.top !== window.self,
    () => false,
  );
  if (ingelijst)
    return (
      <section className="bg-papier px-6 pt-32 pb-20">
        <a href={asset("/beheer/")} target="_top" className="t-body font-[650] underline">
          Open het beheer in een eigen venster
        </a>
      </section>
    );

  // Sessie verlopen (token geweigerd of tijd voorbij) maar nog niet uitgelogd: het dashboard blijft staan, met een
  // venster om opnieuw in te loggen
  const actief = sessie ?? vorige;
  return (
    <section className="min-h-[80svh] bg-papier pt-28 pb-20 sm:pt-32">
      <Container className="max-w-5xl">
        <p className="t-bovenlabel flex items-center gap-3 text-tekst-2">
          <Strepen className="h-3.5 w-[17px] shrink-0" />
          Beheer
        </p>
        {!API ? (
          <Melding soort="fout" className="mt-6">
            Het beheer is nog niet gekoppeld: stel NEXT_PUBLIC_CMS_API in (het adres van de Cloudflare Worker, zie
            cms-worker/README.md) en bouw de site opnieuw.
          </Melding>
        ) : !klaar ? null : actief ? (
          <>
            <Dashboard sessie={actief} uitloggen={uitloggen} verlopen={() => setVerlopen(true)} />
            {(verlopen || !sessie) && (
              <Venster titel="Je sessie is verlopen" sluit={uitloggen}>
                <p className="t-body text-tekst-2">Log opnieuw in om verder te werken. Wat je al ingevuld hebt, blijft staan.</p>
                <LoginFormulier
                  className="mt-6"
                  ingelogd={(s) => {
                    zetSessie(s);
                    setVerlopen(false);
                  }}
                />
              </Venster>
            )}
          </>
        ) : (
          <Login ingelogd={zetSessie} />
        )}
      </Container>
    </section>
  );
}

function Melding({ soort, className, children }: { soort: "fout" | "ok" | "info"; className?: string; children: ReactNode }) {
  return (
    <div
      role={soort === "fout" ? "alert" : "status"}
      className={cn(
        "t-klein rounded-xl border px-4 py-3",
        soort === "fout" && "border-vermiljoen/40 bg-vermiljoen/10 text-black",
        soort === "ok" && "border-kobalt/30 bg-kobalt/10 text-black",
        soort === "info" && "border-lijn bg-white text-tekst-2",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Eenvoudig dialoogvenster (overlay), sluit met Escape */
function Venster({ titel, sluit, children }: { titel: string; sluit: () => void; children: ReactNode }) {
  useEffect(() => {
    const toets = (e: KeyboardEvent) => e.key === "Escape" && sluit();
    window.addEventListener("keydown", toets);
    return () => window.removeEventListener("keydown", toets);
  }, [sluit]);
  return (
    <div role="dialog" aria-modal="true" aria-label={titel} className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <h2 className="t-h3">{titel}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

const veld =
  "w-full rounded-xl border border-lijn bg-white px-4 py-3 text-base text-black outline-none placeholder:text-tekst-2/60 focus:border-kobalt focus:ring-2 focus:ring-kobalt/20";
const labelKlasse = "t-klein mb-1.5 block font-[650] text-black";
const knopKlein =
  "t-klein inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-lijn bg-white px-4 py-2 font-[650] hover:border-kobalt hover:text-kobalt disabled:cursor-default disabled:opacity-50";

function Login({ ingelogd }: { ingelogd: (s: Sessie) => void }) {
  return (
    <div className="mt-4 max-w-md">
      <h1 className="t-h2">Inloggen</h1>
      <p className="t-body mt-3 text-tekst-2">Log in om wagens toe te voegen, te bewerken, als verkocht te markeren of te verwijderen.</p>
      <LoginFormulier className="mt-8 rounded-2xl border border-lijn bg-white p-6 sm:p-8" ingelogd={ingelogd} />
    </div>
  );
}

function LoginFormulier({ ingelogd, className }: { ingelogd: (s: Sessie) => void; className?: string }) {
  const [fout, setFout] = useState("");
  const [bezig, setBezig] = useState(false);
  const [toon, setToon] = useState(false);
  async function verstuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBezig(true);
    setFout("");
    try {
      ingelogd(await api<Sessie>("/login", null, { method: "POST", body: JSON.stringify({ email: f.get("email"), wachtwoord: f.get("wachtwoord") }) }));
    } catch (err) {
      setFout((err as Error).message);
    } finally {
      setBezig(false);
    }
  }
  return (
    <form onSubmit={verstuur} className={cn("grid gap-5", className)}>
      <div>
        <label htmlFor="cms-email" className={labelKlasse}>E-mailadres</label>
        <input id="cms-email" name="email" type="email" required autoComplete="username" className={veld} />
      </div>
      <div>
        <label htmlFor="cms-ww" className={labelKlasse}>Wachtwoord</label>
        <div className="relative">
          <input id="cms-ww" name="wachtwoord" type={toon ? "text" : "password"} required autoComplete="current-password" className={cn(veld, "pr-24")} />
          <button
            type="button"
            onClick={() => setToon((t) => !t)}
            className="t-klein absolute inset-y-0 right-3 my-auto h-8 cursor-pointer rounded-lg px-2 font-[650] text-tekst-2 hover:text-kobalt"
            aria-pressed={toon}
          >
            {toon ? "Verbergen" : "Tonen"}
          </button>
        </div>
      </div>
      {fout && <Melding soort="fout">{fout}</Melding>}
      <KnopButton type="submit" disabled={bezig}>
        {bezig ? "Bezig…" : "Inloggen"}
      </KnopButton>
    </form>
  );
}

/* ——————————————————————————— Overzicht ——————————————————————————— */

function Dashboard({ sessie, uitloggen, verlopen }: { sessie: Sessie; uitloggen: () => void; verlopen: () => void }) {
  const [wagens, setWagens] = useState<WagenRij[] | null>(null);
  const [melding, setMelding] = useState<{ soort: "fout" | "ok"; tekst: string } | null>(null);
  // null = overzicht; "nieuw" = nieuwe wagen; anders de wagen die bewerkt wordt
  const [scherm, setScherm] = useState<"nieuw" | WagenRij | null>(null);
  const [teVerwijderen, setTeVerwijderen] = useState<string | null>(null);
  const [bezig, setBezig] = useState<string | null>(null);
  // Alle opties die al bij een wagen staan (uniek, alfabetisch): om uit te kiezen in het formulier
  const alleOpties = useMemo(
    () => [...new Set((wagens ?? []).flatMap((w) => w.opties ?? []))].sort((a, b) => a.localeCompare(b, "nl", { sensitivity: "base" })),
    [wagens],
  );

  const fout = useCallback(
    (err: unknown) => {
      if (isVerlopen(err)) return verlopen();
      setMelding({ soort: "fout", tekst: (err as Error).message });
    },
    [verlopen],
  );

  const laad = useCallback(() => {
    api<{ wagens: WagenRij[] }>("/wagens", sessie)
      .then((d) => setWagens(d.wagens))
      .catch(fout);
  }, [sessie, fout]);
  useEffect(laad, [laad]);

  const naarBoven = () => window.scrollTo({ top: 0, behavior: "smooth" });

  async function verwijder(w: WagenRij) {
    setBezig(w.slug);
    setMelding(null);
    try {
      const r = await api<{ naam: string }>(`/wagens/${encodeURIComponent(w.slug)}`, sessie, { method: "DELETE" });
      setMelding({ soort: "ok", tekst: `${r.naam} is verwijderd. Binnen ± 5 minuten is de wagen van de website.` });
      setTeVerwijderen(null);
      laad();
    } catch (err) {
      fout(err);
    } finally {
      setBezig(null);
    }
  }

  /** Te koop ↔ verkocht: dezelfde gegevens en foto's opnieuw opslaan met de andere status */
  async function wisselStatus(w: WagenRij) {
    const nieuw: Status = w.status === "verkocht" ? "beschikbaar" : "verkocht";
    setBezig(w.slug);
    setMelding(null);
    try {
      const gegevens = Object.fromEntries(Object.entries(w).filter(([k]) => !["slug", "fotos", "draairender", "reeks"].includes(k)));
      await api(`/wagens/${encodeURIComponent(w.slug)}`, sessie, {
        method: "PUT",
        body: JSON.stringify({ wagen: { ...gegevens, status: nieuw }, fotos: (w.fotos ?? []).map((f) => ({ bestaand: f.src })) }),
      });
      setMelding({
        soort: "ok",
        tekst:
          nieuw === "verkocht"
            ? `${w.merk} ${w.uitvoering} staat als verkocht. Binnen ± 5 minuten verschijnt hij bij de verkochte wagens.`
            : `${w.merk} ${w.uitvoering} staat terug te koop. Binnen ± 5 minuten staat hij terug in het aanbod.`,
      });
      laad();
    } catch (err) {
      fout(err);
    } finally {
      setBezig(null);
    }
  }

  if (scherm)
    return (
      <WagenFormulier
        key={scherm === "nieuw" ? "nieuw" : scherm.slug}
        sessie={sessie}
        bestaand={scherm === "nieuw" ? null : scherm}
        alleOpties={alleOpties}
        sluit={() => {
          setScherm(null);
          naarBoven();
        }}
        opgeslagen={(naam, nieuw) => {
          setMelding({
            soort: "ok",
            tekst: nieuw
              ? `${naam} is toegevoegd. Binnen ± 5 minuten staat de wagen op de website.`
              : `${naam} is bijgewerkt. Binnen ± 5 minuten staan de wijzigingen op de website.`,
          });
          setScherm(null);
          naarBoven();
          laad();
        }}
        verlopen={verlopen}
      />
    );

  const groepen: [string, WagenRij[]][] = wagens
    ? [
        ["Te koop", wagens.filter((w) => w.status !== "verkocht")],
        ["Verkocht", wagens.filter((w) => w.status === "verkocht")],
      ]
    : [];

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="t-h2">Ons aanbod beheren</h1>
          <p className="t-body mt-2 text-tekst-2">Ingelogd als {sessie.naam}.</p>
        </div>
        <div className="flex items-center gap-5">
          <button type="button" onClick={uitloggen} className="t-klein cursor-pointer font-[650] underline underline-offset-4 hover:text-kobalt">
            Uitloggen
          </button>
          <KnopButton
            type="button"
            onClick={() => {
              setMelding(null);
              setScherm("nieuw");
              naarBoven();
            }}
          >
            + Wagen toevoegen
          </KnopButton>
        </div>
      </div>

      {melding && (
        <Melding soort={melding.soort} className="mt-6">
          {melding.tekst}
        </Melding>
      )}

      {!wagens ? (
        <p className="t-body mt-10 text-tekst-2">Wagens laden…</p>
      ) : (
        groepen.map(([titel, lijst]) => (
          <div key={titel} className="mt-10">
            <h2 className="t-h3">
              {titel} <span className="text-tekst-2">({lijst.length})</span>
            </h2>
            {lijst.length === 0 ? (
              <p className="t-body mt-3 text-tekst-2">{titel === "Te koop" ? "Er staan geen wagens te koop." : "Nog geen verkochte wagens."}</p>
            ) : (
              <ul className="mt-4 grid gap-3">
                {lijst.map((w) => (
                  <li key={w.slug} className="flex flex-wrap items-center gap-4 rounded-2xl border border-lijn bg-white p-4">
                    {w.fotos?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={asset(w.fotos[0].src)} alt="" width={112} height={84} className="h-[84px] w-28 rounded-lg bg-papier object-cover" />
                    ) : (
                      <span className="grid h-[84px] w-28 place-items-center rounded-lg bg-papier t-klein text-tekst-2">Geen foto</span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-[650]">
                        {w.merk} {w.uitvoering}
                      </p>
                      <p className="t-klein mt-0.5 text-tekst-2">
                        {[w.bouwjaar, w.kilometerstand !== undefined && `${formatKm(w.kilometerstand)} km`, w.prijs !== undefined && formatPrijs(w.prijs)]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <p className="t-klein mt-1 text-tekst-2">
                        {(w.fotos ?? []).length} foto&apos;s · {(w.opties ?? []).length} opties
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a href={asset(`/aanbod/${w.slug}/`)} target="_blank" rel="noopener noreferrer" className={knopKlein}>
                        Bekijken ↗
                      </a>
                      <button
                        type="button"
                        className={knopKlein}
                        onClick={() => {
                          setMelding(null);
                          setScherm(w);
                          naarBoven();
                        }}
                      >
                        Bewerken
                      </button>
                      <button type="button" className={knopKlein} disabled={bezig === w.slug} onClick={() => wisselStatus(w)}>
                        {bezig === w.slug ? "Bezig…" : w.status === "verkocht" ? "Terug te koop" : "Markeer als verkocht"}
                      </button>
                      {teVerwijderen === w.slug ? (
                        <span className="flex items-center gap-2 rounded-full bg-vermiljoen/10 py-1 pr-1 pl-3">
                          <span className="t-klein font-[650]">Definitief verwijderen?</span>
                          <button
                            type="button"
                            disabled={bezig === w.slug}
                            onClick={() => verwijder(w)}
                            className="t-klein cursor-pointer rounded-full bg-vermiljoen px-4 py-2 font-[650] text-white disabled:opacity-60"
                          >
                            {bezig === w.slug ? "Bezig…" : "Ja"}
                          </button>
                          <button type="button" onClick={() => setTeVerwijderen(null)} className="t-klein cursor-pointer px-2 py-2 font-[650] underline">
                            Nee
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setTeVerwijderen(w.slug)}
                          className={cn(knopKlein, "hover:border-vermiljoen hover:text-vermiljoen")}
                        >
                          Verwijderen
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))
      )}

      <Melding soort="info" className="mt-10">
        Tip: een verkochte wagen hoef je niet te verwijderen. Markeer hem als verkocht: dan verschijnt hij bij de verkochte
        wagens op de aanbodpagina. In de draaiende slider op de homepagina komen enkel wagens met een 3D-draaianimatie
        (die wordt apart gemaakt).
      </Melding>
    </div>
  );
}

/* ——————————————————————————— Formulier ——————————————————————————— */

type Veld = { k: string; l: string; p?: string; eenheid?: string; getal?: boolean; breed?: boolean };
const BASIS: Veld[] = [
  { k: "prijs", l: "Prijs", eenheid: "€", getal: true, p: "bv. 15900" },
  { k: "kilometerstand", l: "Kilometerstand", eenheid: "km", getal: true, p: "bv. 113574" },
  { k: "bouwjaar", l: "Bouwjaar", getal: true, p: "bv. 2016" },
  { k: "eersteInschrijving", l: "Eerste inschrijving", p: "MM/JJJJ, bv. 03/2016" },
];
const TECHNISCH: Veld[] = [
  { k: "vermogenPk", l: "Vermogen", eenheid: "pk", getal: true },
  { k: "vermogenKw", l: "Vermogen", eenheid: "kW", getal: true },
  { k: "cilinderinhoudCc", l: "Cilinderinhoud", eenheid: "cc", getal: true },
  { k: "cilinders", l: "Cilinders", getal: true },
  { k: "versnellingen", l: "Versnellingen", getal: true },
  { k: "aandrijving", l: "Aandrijving", p: "bv. Achterwielaandrijving" },
  { k: "carrosserie", l: "Carrosserie", p: "bv. Berline" },
  { k: "verbruik", l: "Verbruik", p: "bv. 4,1 l/100 km (gem.)" },
  { k: "co2", l: "CO₂", eenheid: "g/km", getal: true },
  { k: "euronorm", l: "Euronorm", p: "bv. Euro 6b" },
  { k: "batterij", l: "Batterij (elektrisch / hybride)", p: "bv. 28,2 kWh" },
];
const STAAT: Veld[] = [
  { k: "kleur", l: "Kleur", p: "bv. Estorilblauw metallic" },
  { k: "interieur", l: "Interieur", p: "bv. Zwart leder" },
  { k: "deuren", l: "Deuren", getal: true },
  { k: "zitplaatsen", l: "Zitplaatsen", getal: true },
  { k: "vorigeEigenaars", l: "Vorige eigenaars", getal: true },
  { k: "laatsteOnderhoud", l: "Laatste onderhoud", p: "MM/JJJJ" },
  { k: "garantie", l: "Garantie", p: "leeg = 12 maanden" },
];
const getalVelden = [...BASIS, ...TECHNISCH, ...STAAT].filter((v) => v.getal).map((v) => v.k);
const tekstVelden = [...BASIS, ...TECHNISCH, ...STAAT].filter((v) => !v.getal).map((v) => v.k);
const STANDAARD_SLOT = "Door ons nagekeken, gekeurd en klaar voor vertrek, met 12 maanden garantie.";

function WagenFormulier({
  sessie,
  bestaand,
  alleOpties,
  sluit,
  opgeslagen,
  verlopen,
}: {
  sessie: Sessie;
  /** Leeg = nieuwe wagen; anders deze wagen bewerken */
  bestaand: WagenRij | null;
  alleOpties: string[];
  sluit: () => void;
  opgeslagen: (naam: string, nieuw: boolean) => void;
  verlopen: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [fotos, setFotos] = useState<Foto[]>(() =>
    (bestaand?.fotos ?? []).map((f, i) => ({ id: `bestaand-${i}`, naam: f.alt ?? f.src, url: asset(f.src), bestaand: f.src })),
  );
  const [opties, setOpties] = useState<string[]>(() => bestaand?.opties ?? []);
  const [status, setStatus] = useState<Status>(bestaand?.status ?? "beschikbaar");
  const [bezig, setBezig] = useState("");
  const [probleem, setProbleem] = useState("");
  const [gewijzigd, setGewijzigd] = useState(false);
  const [vraagSluiten, setVraagSluiten] = useState(false);
  const [teller, setTeller] = useState({
    inleiding: String(bestaand?.inleiding ?? "").length,
    slot: (bestaand ? (bestaand.slot ?? []).join("\n\n") : `\n\n${STANDAARD_SLOT}`).length,
  });

  // Voorbeeldbeelden van nieuwe foto's vrijgeven bij het sluiten van het formulier
  const fotosRef = useRef(fotos);
  useEffect(() => {
    fotosRef.current = fotos;
  }, [fotos]);
  useEffect(() => () => fotosRef.current.forEach((f) => !f.bestaand && URL.revokeObjectURL(f.url)), []);

  // Niet per ongeluk wegklikken met niet-opgeslagen wijzigingen (tabblad sluiten of herladen)
  useEffect(() => {
    if (!gewijzigd) return;
    const waarschuw = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", waarschuw);
    return () => window.removeEventListener("beforeunload", waarschuw);
  }, [gewijzigd]);

  const w = (k: string) => (bestaand?.[k] === undefined || bestaand?.[k] === null ? undefined : String(bestaand[k]));
  const probeerSluiten = () => (gewijzigd ? setVraagSluiten(true) : sluit());

  async function voegFotosToe(lijst: FileList | File[] | null) {
    const bestanden = Array.from(lijst ?? []).filter(isFoto);
    if (!bestanden.length) return;
    setBezig(`Foto's verwerken (${bestanden.length})…`);
    setProbleem("");
    try {
      const nieuw: Foto[] = [];
      for (const f of bestanden) nieuw.push(await verwerkFoto(f));
      setFotos((oud) => {
        const samen = [...oud, ...nieuw];
        if (samen.length > MAX_FOTOS) setProbleem(`Maximaal ${MAX_FOTOS} foto's: de laatste ${samen.length - MAX_FOTOS} zijn niet toegevoegd.`);
        return samen.slice(0, MAX_FOTOS);
      });
      setGewijzigd(true);
    } catch (e) {
      setProbleem((e as Error).message);
    } finally {
      setBezig("");
    }
  }
  const verplaats = (van: number, naar: number) => {
    setFotos((l) => {
      if (naar < 0 || naar >= l.length || van === naar) return l;
      const k = [...l];
      const [f] = k.splice(van, 1);
      k.splice(naar, 0, f);
      return k;
    });
    setGewijzigd(true);
  };
  const verwijderFoto = (f: Foto) => {
    if (!f.bestaand) URL.revokeObjectURL(f.url);
    setFotos((l) => l.filter((x) => x.id !== f.id));
    setGewijzigd(true);
  };

  async function verstuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProbleem("");
    const f = new FormData(e.currentTarget);
    const t = (k: string) => String(f.get(k) ?? "").trim();
    // Eerst de duidelijke fouten hier, zonder te versturen
    if (fotos.length === 0) return toonProbleem("Voeg minstens één foto toe.", "fotos");
    const kort = t("korteUitvoering");
    if (kort && !t("uitvoering").startsWith(kort))
      return toonProbleem(`De korte naam moet het begin van de uitvoering zijn (bv. "C1" bij "C1 1.0 VTi Feel").`, "w-kort");
    for (const k of ["eersteInschrijving", "laatsteOnderhoud"])
      if (t(k) && !/^(0[1-9]|1[0-2])\/(19|20)\d\d$/.test(t(k))) return toonProbleem("Gebruik voor datums MM/JJJJ, bv. 03/2016.", `w-${k}`);

    const wagen: Record<string, unknown> = {
      merk: t("merk"),
      uitvoering: t("uitvoering"),
      korteUitvoering: kort,
      brandstof: t("brandstof"),
      transmissie: t("transmissie"),
      carPassUrl: t("carPassUrl"),
      inleiding: t("inleiding"),
      slot: t("slot")
        .split(/\n\s*\n/)
        .map((x) => x.trim())
        .filter(Boolean),
      opties,
      status,
      onderhoudshistoriek: f.get("onderhoudshistoriek") === "on",
      nietRoker: f.get("nietRoker") === "on",
    };
    for (const k of getalVelden) wagen[k] = t(k) === "" ? undefined : Number(t(k).replace(/[^\d,]/g, "").replace(",", "."));
    for (const k of tekstVelden) wagen[k] = t(k);
    setBezig("Opslaan en publiceren…");
    try {
      await api(bestaand ? `/wagens/${encodeURIComponent(bestaand.slug)}` : "/wagens", sessie, {
        method: bestaand ? "PUT" : "POST",
        body: JSON.stringify({ wagen, fotos: fotos.map((x) => (x.bestaand ? { bestaand: x.bestaand } : x.data)) }),
      });
      setGewijzigd(false);
      opgeslagen(`${wagen.merk} ${wagen.uitvoering}`, !bestaand);
    } catch (err) {
      if (isVerlopen(err)) {
        verlopen();
        setProbleem("Je sessie was verlopen. Log opnieuw in en klik daarna nog eens op opslaan.");
      } else setProbleem((err as Error).message);
    } finally {
      setBezig("");
    }
  }
  function toonProbleem(tekst: string, id: string) {
    setProbleem(tekst);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
    (document.getElementById(id) as HTMLInputElement | null)?.focus?.({ preventScroll: true });
  }

  // kW invullen op basis van pk (enkel als kW nog leeg is)
  const pkNaarKw = (pk: string) => {
    const kw = formRef.current?.elements.namedItem("vermogenKw") as HTMLInputElement | null;
    const n = Number(pk.replace(/[^\d]/g, ""));
    if (kw && !kw.value && n > 0) kw.value = String(Math.round(n * 0.7355));
  };

  const invoer = (v: Veld) => (
    <div key={v.k} className={cn(v.breed && "sm:col-span-2")}>
      <label htmlFor={`w-${v.k}`} className={labelKlasse}>
        {v.l}
        {v.eenheid && <span className="font-normal text-tekst-2"> ({v.eenheid})</span>}
      </label>
      <input
        id={`w-${v.k}`}
        name={v.k}
        inputMode={v.getal ? "numeric" : undefined}
        maxLength={v.getal ? 12 : 60}
        defaultValue={w(v.k)}
        placeholder={v.p}
        onBlur={v.k === "vermogenPk" ? (e) => pkNaarKw(e.target.value) : undefined}
        className={veld}
      />
    </div>
  );

  const naam = bestaand ? `${bestaand.merk} ${bestaand.uitvoering}` : "Nieuwe wagen";
  return (
    <form
      ref={formRef}
      onSubmit={verstuur}
      onChange={() => setGewijzigd(true)}
      onInput={(e) => {
        const el = e.target as HTMLTextAreaElement;
        if (el.name === "inleiding" || el.name === "slot") setTeller((t) => ({ ...t, [el.name]: el.value.length }));
      }}
      className="mt-4 pb-28"
    >
      <button type="button" onClick={probeerSluiten} className="t-klein cursor-pointer font-[650] underline underline-offset-4 hover:text-kobalt">
        ← Terug naar het overzicht
      </button>
      <h1 className="t-h2 mt-4">{bestaand ? `${naam} bewerken` : "Nieuwe wagen toevoegen"}</h1>
      {bestaand && (
        <p className="t-body mt-2 text-tekst-2">
          De link blijft{" "}
          <a href={asset(`/aanbod/${bestaand.slug}/`)} target="_blank" rel="noopener noreferrer" className="underline">
            /aanbod/{bestaand.slug}/
          </a>
          , ook als je merk of uitvoering wijzigt.
        </p>
      )}

      {/* 1. Foto's */}
      <Stap nr={1} titel="Foto's" uitleg="De eerste foto is de hoofdfoto (bij voorkeur een schuinaanzicht van voren). Sleep om de volgorde te wijzigen.">
        <FotoVak fotos={fotos} bezig={bezig} voegToe={voegFotosToe} verplaats={verplaats} verwijder={verwijderFoto} />
      </Stap>

      {/* 2. Basis */}
      <Stap nr={2} titel="Basisgegevens" uitleg="Velden met * zijn verplicht. Merk en uitvoering vormen samen de naam en de link van de wagen.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="w-merk" className={labelKlasse}>Merk *</label>
            <input id="w-merk" name="merk" required maxLength={40} defaultValue={w("merk")} placeholder="bv. BMW" className={veld} />
          </div>
          <div>
            <label htmlFor="w-uitv" className={labelKlasse}>Uitvoering *</label>
            <input id="w-uitv" name="uitvoering" required maxLength={80} defaultValue={w("uitvoering")} placeholder="bv. 320d Touring" className={veld} />
          </div>
          <div>
            <label htmlFor="w-kort" className={labelKlasse}>
              Korte naam <span className="font-normal text-tekst-2">(optioneel)</span>
            </label>
            <input id="w-kort" name="korteUitvoering" maxLength={30} defaultValue={w("korteUitvoering")} placeholder="bv. 320d" className={veld} />
            <p className="t-klein mt-1.5 text-tekst-2">Het begin van de uitvoering, voor op kleine kaartjes.</p>
          </div>
          <div>
            <label htmlFor="w-status" className={labelKlasse}>Status</label>
            <select id="w-status" value={status} onChange={(e) => setStatus(e.target.value as Status)} className={veld}>
              <option value="beschikbaar">Te koop</option>
              <option value="verkocht">Verkocht</option>
            </select>
          </div>
          {BASIS.map(invoer)}
          <div>
            <label htmlFor="w-br" className={labelKlasse}>Brandstof</label>
            <select id="w-br" name="brandstof" className={veld} defaultValue={w("brandstof") ?? ""}>
              <option value="">Kies…</option>
              <option>Benzine</option>
              <option>Diesel</option>
              <option>Plug-in hybride</option>
              <option>Elektrisch</option>
            </select>
          </div>
          <div>
            <label htmlFor="w-tr" className={labelKlasse}>Transmissie</label>
            <select id="w-tr" name="transmissie" className={veld} defaultValue={w("transmissie") ?? ""}>
              <option value="">Kies…</option>
              <option>Manueel</option>
              <option>Automaat</option>
            </select>
          </div>
        </div>
      </Stap>

      {/* 3. Beschrijving */}
      <Stap nr={3} titel="Beschrijving" uitleg="Kort en bondig, ongeveer even lang als bij de andere wagens.">
        <div className="grid gap-5">
          <div>
            <label htmlFor="w-inl" className={labelKlasse}>Openingszin</label>
            <textarea id="w-inl" name="inleiding" rows={2} maxLength={400} defaultValue={w("inleiding")} className={veld} placeholder="bv. Sportieve en zuinige plug-in hybride met volledige onderhoudshistoriek." />
            <Teller aantal={teller.inleiding} doel={150} max={400} />
          </div>
          <div>
            <label htmlFor="w-slot" className={labelKlasse}>Alinea&apos;s</label>
            <textarea
              id="w-slot"
              name="slot"
              rows={5}
              maxLength={1800}
              className={veld}
              defaultValue={bestaand ? (bestaand.slot ?? []).join("\n\n") : `\n\n${STANDAARD_SLOT}`}
            />
            <p className="t-klein mt-1.5 text-tekst-2">Laat een lege regel tussen twee alinea&apos;s (max. 3, elk ± 175 tekens).</p>
          </div>
        </div>
      </Stap>

      {/* 4. Opties */}
      <Stap nr={4} titel="Opties" uitleg="Vink aan wat de wagen heeft, of voeg een nieuwe optie toe.">
        <OptieKiezer
          alle={alleOpties}
          gekozen={opties}
          zetGekozen={(o) => {
            setOpties(o);
            setGewijzigd(true);
          }}
        />
      </Stap>

      {/* 5. Technisch */}
      <Stap nr={5} titel="Technische gegevens" uitleg="Alles optioneel: wat je leeg laat, verschijnt niet op de website. kW wordt ingevuld op basis van pk.">
        <div className="grid gap-5 sm:grid-cols-3">{TECHNISCH.map(invoer)}</div>
      </Stap>

      {/* 6. Staat en historiek */}
      <Stap nr={6} titel="Staat en historiek">
        <div className="grid gap-5 sm:grid-cols-3">
          {STAAT.map(invoer)}
          <div className="sm:col-span-3">
            <label htmlFor="w-cp" className={labelKlasse}>Car-Pass-link</label>
            <input id="w-cp" name="carPassUrl" type="url" maxLength={300} defaultValue={w("carPassUrl")} placeholder="https://public.car-pass.be/vhr/…" className={veld} />
          </div>
          <label className="t-body flex cursor-pointer items-center gap-3 font-[650]">
            <input type="checkbox" name="onderhoudshistoriek" defaultChecked={bestaand?.onderhoudshistoriek === true} className="size-5 accent-kobalt" />
            Volledige onderhoudshistoriek
          </label>
          <label className="t-body flex cursor-pointer items-center gap-3 font-[650]">
            <input type="checkbox" name="nietRoker" defaultChecked={bestaand?.nietRoker === true} className="size-5 accent-kobalt" />
            Niet-rokerswagen
          </label>
        </div>
      </Stap>

      {/* Vaste balk onderaan: opslaan is altijd binnen handbereik */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-lijn bg-white/95 backdrop-blur">
        <Container className="flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 py-3">
          <KnopButton type="submit" disabled={Boolean(bezig)}>
            {bezig || (bestaand ? "Wijzigingen opslaan en publiceren" : "Wagen opslaan en publiceren")}
          </KnopButton>
          <button type="button" onClick={probeerSluiten} className="t-klein cursor-pointer font-[650] underline underline-offset-4 hover:text-kobalt">
            Annuleren
          </button>
          <p className="t-klein text-tekst-2" aria-live="polite">
            {gewijzigd ? "Niet-opgeslagen wijzigingen" : bestaand ? "Geen wijzigingen" : ""}
            {" · "}
            {fotos.length} foto&apos;s · {opties.length} opties
          </p>
          {probleem && (
            <Melding soort="fout" className="w-full">
              {probleem}
            </Melding>
          )}
        </Container>
      </div>

      {vraagSluiten && (
        <Venster titel="Wijzigingen niet opslaan?" sluit={() => setVraagSluiten(false)}>
          <p className="t-body text-tekst-2">Je hebt wijzigingen die nog niet opgeslagen zijn. Als je teruggaat, gaan ze verloren.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={() => setVraagSluiten(false)} className={cn(knopKlein, "border-black bg-black text-white hover:bg-kobalt hover:text-white")}>
              Verder bewerken
            </button>
            <button type="button" onClick={sluit} className={cn(knopKlein, "hover:border-vermiljoen hover:text-vermiljoen")}>
              Niet opslaan
            </button>
          </div>
        </Venster>
      )}
    </form>
  );
}

function Stap({ nr, titel, uitleg, children }: { nr: number; titel: string; uitleg?: string; children: ReactNode }) {
  return (
    <section className="mt-8 rounded-2xl border border-lijn bg-white p-6 sm:p-8" aria-labelledby={`stap-${nr}`}>
      <div className="mb-6 flex items-start gap-4">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-kobalt font-display text-base font-[650] text-white">
          {nr}
        </span>
        <div>
          <h2 id={`stap-${nr}`} className="t-h3">
            {titel}
          </h2>
          {uitleg && <p className="t-klein mt-1 text-tekst-2">{uitleg}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Teller({ aantal, doel, max }: { aantal: number; doel: number; max: number }) {
  const te = aantal > doel * 1.4;
  return (
    <p className={cn("t-klein mt-1.5", te ? "text-vermiljoen" : "text-tekst-2")}>
      {aantal} / ± {doel} tekens{te ? " — wat lang" : ""} <span className="sr-only">(maximum {max})</span>
    </p>
  );
}

/** Foto's: slepen of kiezen om toe te voegen; slepen of pijltjes om te ordenen; hoofdfoto met één klik */
function FotoVak({
  fotos,
  bezig,
  voegToe,
  verplaats,
  verwijder,
}: {
  fotos: Foto[];
  bezig: string;
  voegToe: (l: FileList | File[] | null) => void;
  verplaats: (van: number, naar: number) => void;
  verwijder: (f: Foto) => void;
}) {
  const [erboven, setErboven] = useState(false);
  const sleepVan = useRef<number | null>(null);
  const [doel, setDoel] = useState<number | null>(null);
  const bestandenSlepen = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes("Files");

  return (
    <div id="fotos">
      <label
        onDragOver={(e) => {
          if (!bestandenSlepen(e)) return;
          e.preventDefault();
          setErboven(true);
        }}
        onDragLeave={() => setErboven(false)}
        onDrop={(e) => {
          if (!bestandenSlepen(e)) return;
          e.preventDefault();
          setErboven(false);
          voegToe(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-kobalt",
          erboven ? "border-kobalt bg-kobalt/5" : "border-lijn hover:border-kobalt hover:bg-papier",
        )}
      >
        <span className="t-body font-[650]">{bezig || "Sleep foto's hierheen of klik om te kiezen"}</span>
        <span className="t-klein text-tekst-2">
          JPEG, PNG of WebP · worden automatisch verkleind · {fotos.length} / {MAX_FOTOS}
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => {
            voegToe(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
        />
      </label>

      {fotos.length > 0 && (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {fotos.map((f, i) => (
            <li
              key={f.id}
              draggable
              onDragStart={(e) => {
                sleepVan.current = i;
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (sleepVan.current === null) return;
                e.preventDefault();
                setDoel(i);
              }}
              onDrop={(e) => {
                if (sleepVan.current === null) return;
                e.preventDefault();
                verplaats(sleepVan.current, i);
                sleepVan.current = null;
                setDoel(null);
              }}
              onDragEnd={() => {
                sleepVan.current = null;
                setDoel(null);
              }}
              className={cn(
                "group relative cursor-grab overflow-hidden rounded-xl border bg-white active:cursor-grabbing",
                i === 0 ? "border-kobalt ring-2 ring-kobalt/30" : "border-lijn",
                doel === i && "ring-2 ring-vermiljoen",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={`Foto ${i + 1}`} draggable={false} className="aspect-[4/3] w-full bg-papier object-cover" />
              {i === 0 && (
                <span className="t-klein absolute top-2 left-2 rounded-full bg-kobalt px-2.5 py-0.5 font-[650] text-white">Hoofdfoto</span>
              )}
              <div className="flex items-center justify-between gap-1 p-2">
                <span className="t-klein font-[650] text-tekst-2">{i + 1}</span>
                <span className="flex gap-0.5">
                  {i > 0 && (
                    <button type="button" title="Maak hoofdfoto" aria-label={`Foto ${i + 1} als hoofdfoto`} onClick={() => verplaats(i, 0)} className="t-klein cursor-pointer rounded px-2 py-1 font-[650] hover:bg-papier hover:text-kobalt">
                      ★
                    </button>
                  )}
                  <button type="button" aria-label={`Foto ${i + 1} naar voren`} disabled={i === 0} onClick={() => verplaats(i, i - 1)} className="cursor-pointer rounded px-2 py-1 hover:bg-papier disabled:opacity-30">
                    ←
                  </button>
                  <button type="button" aria-label={`Foto ${i + 1} naar achteren`} disabled={i === fotos.length - 1} onClick={() => verplaats(i, i + 1)} className="cursor-pointer rounded px-2 py-1 hover:bg-papier disabled:opacity-30">
                    →
                  </button>
                  <button type="button" aria-label={`Foto ${i + 1} verwijderen`} onClick={() => verwijder(f)} className="cursor-pointer rounded px-2 py-1 text-vermiljoen hover:bg-papier">
                    ✕
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Kiezen uit alle opties die al bij een wagen staan (alfabetisch, met zoeken), of een nieuwe optie toevoegen */
function OptieKiezer({ alle, gekozen, zetGekozen }: { alle: string[]; gekozen: string[]; zetGekozen: (o: string[]) => void }) {
  const [zoek, setZoek] = useState("");
  const [nieuw, setNieuw] = useState("");
  const sorteer = (l: string[]) => [...l].sort((a, b) => a.localeCompare(b, "nl", { sensitivity: "base" }));
  const lijst = useMemo(() => sorteer([...new Set([...alle, ...gekozen])]), [alle, gekozen]);
  const zichtbaar = zoek.trim() ? lijst.filter((o) => o.toLowerCase().includes(zoek.trim().toLowerCase())) : lijst;
  const isGekozen = (o: string) => gekozen.some((g) => g.toLowerCase() === o.toLowerCase());
  const wissel = (o: string) => zetGekozen(isGekozen(o) ? gekozen.filter((g) => g.toLowerCase() !== o.toLowerCase()) : sorteer([...gekozen, o]));
  const voegToe = () => {
    const o = nieuw.trim().replace(/\s+/g, " ").slice(0, 120);
    if (!o) return;
    // Bestaat de optie al (andere hoofdletters)? Dan die gebruiken, geen dubbele
    const bestaand = lijst.find((x) => x.toLowerCase() === o.toLowerCase()) ?? o;
    if (!isGekozen(bestaand)) zetGekozen(sorteer([...gekozen, bestaand]));
    setNieuw("");
  };

  return (
    <div>
      {gekozen.length > 0 && (
        <ul className="mb-4 flex flex-wrap gap-1.5" aria-label="Gekozen opties">
          {gekozen.map((o) => (
            <li key={o}>
              <button
                type="button"
                onClick={() => wissel(o)}
                aria-label={`${o} weghalen`}
                className="t-klein inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-kobalt px-2.5 py-1 font-[650] text-white hover:bg-vermiljoen"
              >
                {o} <span aria-hidden="true">✕</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="rounded-xl border border-lijn">
        <input
          type="search"
          value={zoek}
          onChange={(e) => setZoek(e.target.value)}
          placeholder="Zoek in de bestaande opties…"
          aria-label="Zoek in de bestaande opties"
          className="w-full rounded-t-xl border-b border-lijn px-4 py-3 text-base outline-none focus:bg-papier"
        />
        <ul className="grid max-h-72 overflow-y-auto p-2 sm:grid-cols-2" aria-label="Bestaande opties">
          {zichtbaar.map((o) => (
            <li key={o}>
              <label className="t-klein flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-papier">
                <input type="checkbox" checked={isGekozen(o)} onChange={() => wissel(o)} className="size-4 shrink-0 accent-kobalt" />
                {o}
              </label>
            </li>
          ))}
          {zichtbaar.length === 0 && <li className="t-klein px-2 py-1.5 text-tekst-2">Geen bestaande optie gevonden: voeg ze hieronder toe.</li>}
        </ul>
      </div>
      <div className="mt-3 flex gap-2">
        <input
          value={nieuw}
          onChange={(e) => setNieuw(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              voegToe();
            }
          }}
          maxLength={120}
          placeholder="Nieuwe optie, bv. Trekhaak"
          aria-label="Nieuwe optie"
          className={veld}
        />
        <button type="button" onClick={voegToe} className="t-klein shrink-0 cursor-pointer rounded-xl bg-black px-4 font-[650] text-white hover:bg-kobalt">
          Toevoegen
        </button>
      </div>
    </div>
  );
}
