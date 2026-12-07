"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { asset, cn, formatKm, formatPrijs } from "@/lib/utils";
import { Container, KnopButton, Strepen } from "@/components/ui/basis";

/**
 * BEHEER (/beheer/) — het CMS van de website: wagens toevoegen en verwijderen.
 *
 * Alles loopt via de Cloudflare Worker in /cms-worker (adres: NEXT_PUBLIC_CMS_API). Die controleert de login,
 * valideert alles opnieuw en maakt er een commit van in de repository; GitHub bouwt en publiceert de site daarna
 * opnieuw (± 3-5 minuten). Deze pagina bewaart niets behalve het sessietoken (sessionStorage: weg bij het sluiten
 * van het tabblad, en hoe dan ook na 8 uur ongeldig).
 */
const API = (process.env.NEXT_PUBLIC_CMS_API || "").replace(/\/+$/, "");
const SESSIE = "cartist-cms-sessie";
const MAX_BREEDTE = 1600;

type Sessie = { token: string; naam: string; geldigTot: number };
type WagenRij = {
  slug: string;
  merk: string;
  uitvoering: string;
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

async function api<T>(pad: string, sessie: Sessie | null, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}${pad}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(sessie ? { Authorization: `Bearer ${sessie.token}` } : {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & { fout?: string };
  if (!res.ok) throw Object.assign(new Error(data.fout || "Er ging iets mis."), { status: res.status });
  return data;
}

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

export function Beheer() {
  // undefined = nog op de server (of vóór de eerste weergave in de browser)
  const ruw = useSyncExternalStore(sessieAbonnee, leesRuw, () => undefined);
  const klaar = ruw !== undefined;
  const sessie = useMemo(() => (ruw === undefined ? null : parseSessie(ruw)), [ruw]);
  const uitloggen = useCallback(() => zetSessie(null), []);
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

  return (
    <section className="min-h-[80svh] bg-papier pt-28 pb-20 sm:pt-32">
      <Container className="max-w-5xl">
        <p className="t-bovenlabel flex items-center gap-3 text-tekst-2">
          <Strepen className="h-3.5 w-[17px] shrink-0" />
          Beheer
        </p>
        {!API ? (
          <Melding soort="fout" className="mt-6">
            Het CMS is nog niet gekoppeld: stel NEXT_PUBLIC_CMS_API in (het adres van de Cloudflare Worker, zie
            cms-worker/README.md) en bouw de site opnieuw.
          </Melding>
        ) : !klaar ? null : sessie ? (
          <Dashboard sessie={sessie} uitloggen={uitloggen} />
        ) : (
          <Login
            ingelogd={zetSessie}
          />
        )}
      </Container>
    </section>
  );
}

function Melding({ soort, className, children }: { soort: "fout" | "ok" | "info"; className?: string; children: React.ReactNode }) {
  return (
    <p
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
    </p>
  );
}

const veld = "w-full rounded-xl border border-lijn bg-white px-4 py-3 text-base text-black outline-none focus:border-kobalt focus:ring-2 focus:ring-kobalt/20";
const label = "t-klein mb-1.5 block font-[650] text-black";

function Login({ ingelogd }: { ingelogd: (s: Sessie) => void }) {
  const [fout, setFout] = useState("");
  const [bezig, setBezig] = useState(false);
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
    <div className="mt-4 max-w-md">
      <h1 className="t-h2">Inloggen</h1>
      <p className="t-body mt-3 text-tekst-2">Log in om wagens toe te voegen, te bewerken of te verwijderen.</p>
      <form onSubmit={verstuur} className="mt-8 grid gap-5 rounded-2xl border border-lijn bg-white p-6 sm:p-8">
        <div>
          <label htmlFor="cms-email" className={label}>E-mailadres</label>
          <input id="cms-email" name="email" type="email" required autoComplete="username" className={veld} />
        </div>
        <div>
          <label htmlFor="cms-ww" className={label}>Wachtwoord</label>
          <input id="cms-ww" name="wachtwoord" type="password" required autoComplete="current-password" className={veld} />
        </div>
        {fout && <Melding soort="fout">{fout}</Melding>}
        <KnopButton type="submit" disabled={bezig}>
          {bezig ? "Bezig…" : "Inloggen"}
        </KnopButton>
      </form>
    </div>
  );
}

function Dashboard({ sessie, uitloggen }: { sessie: Sessie; uitloggen: () => void }) {
  const [wagens, setWagens] = useState<WagenRij[] | null>(null);
  const [melding, setMelding] = useState<{ soort: "fout" | "ok"; tekst: string } | null>(null);
  const [toevoegen, setToevoegen] = useState(false);
  const [bewerken, setBewerken] = useState<WagenRij | null>(null);
  // Alle opties die al bij een wagen staan (uniek, alfabetisch): om uit te kiezen in het formulier
  const alleOpties = useMemo(
    () => [...new Set((wagens ?? []).flatMap((w) => w.opties ?? []))].sort((a, b) => a.localeCompare(b, "nl", { sensitivity: "base" })),
    [wagens],
  );
  const [teVerwijderen, setTeVerwijderen] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  const fout = useCallback(
    (err: unknown) => {
      if ((err as { status?: number }).status === 401) return uitloggen();
      setMelding({ soort: "fout", tekst: (err as Error).message });
    },
    [uitloggen],
  );

  const laad = useCallback(() => {
    api<{ wagens: WagenRij[] }>("/wagens", sessie)
      .then((d) => setWagens(d.wagens))
      .catch(fout);
  }, [sessie, fout]);
  useEffect(laad, [laad]);

  async function verwijder(slug: string) {
    setBezig(true);
    setMelding(null);
    try {
      const r = await api<{ naam: string }>(`/wagens/${encodeURIComponent(slug)}`, sessie, { method: "DELETE" });
      setMelding({ soort: "ok", tekst: `${r.naam} is verwijderd. De website wordt bijgewerkt: binnen ± 5 minuten is de wagen offline.` });
      setTeVerwijderen(null);
      laad();
    } catch (err) {
      fout(err);
    } finally {
      setBezig(false);
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="t-h2">Ons aanbod beheren</h1>
          <p className="t-body mt-2 text-tekst-2">Ingelogd als {sessie.naam}.</p>
        </div>
        <button type="button" onClick={uitloggen} className="t-klein cursor-pointer font-[650] underline underline-offset-4 hover:text-kobalt">
          Uitloggen
        </button>
      </div>

      {melding && (
        <Melding soort={melding.soort} className="mt-6">
          {melding.tekst}
        </Melding>
      )}

      {toevoegen || bewerken ? (
        <WagenFormulier
          key={bewerken?.slug ?? "nieuw"}
          sessie={sessie}
          bestaand={bewerken}
          alleOpties={alleOpties}
          annuleer={() => (setToevoegen(false), setBewerken(null))}
          opgeslagen={(naam) => {
            setMelding({
              soort: "ok",
              tekst: bewerken
                ? `${naam} is bijgewerkt. De website wordt bijgewerkt: binnen ± 5 minuten staan de wijzigingen online.`
                : `${naam} is toegevoegd. De website wordt bijgewerkt: binnen ± 5 minuten staat de wagen online.`,
            });
            setToevoegen(false);
            setBewerken(null);
            laad();
          }}
          fout={fout}
        />
      ) : (
        <KnopButton type="button" className="mt-8" onClick={() => (setMelding(null), setToevoegen(true))}>
          Wagen toevoegen
        </KnopButton>
      )}

      <h2 className="t-h3 mt-12">Wagens op de website</h2>
      {!wagens ? (
        <p className="t-body mt-4 text-tekst-2">Laden…</p>
      ) : wagens.length === 0 ? (
        <p className="t-body mt-4 text-tekst-2">Er staan geen wagens in het aanbod.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {wagens.map((w) => (
            <li key={w.slug} className="flex flex-wrap items-center gap-4 rounded-2xl border border-lijn bg-white p-4">
              {w.fotos?.[0] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={asset(w.fotos[0].src)} alt="" width={96} height={72} className="h-[72px] w-24 rounded-lg bg-papier object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-[650]">{w.merk} {w.uitvoering}</p>
                <p className="t-klein text-tekst-2">
                  {[w.bouwjaar, w.kilometerstand !== undefined && `${formatKm(w.kilometerstand)} km`, w.prijs !== undefined && formatPrijs(w.prijs)].filter(Boolean).join(" · ")}
                </p>
              </div>
              <a href={asset(`/aanbod/${w.slug}/`)} target="_blank" rel="noopener noreferrer" className="t-klein font-[650] underline underline-offset-4 hover:text-kobalt">
                Bekijken
              </a>
              <button
                type="button"
                onClick={() => {
                  setMelding(null);
                  setToevoegen(false);
                  setBewerken(w);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="t-klein cursor-pointer rounded-full border border-lijn px-4 py-2 font-[650] hover:border-kobalt hover:text-kobalt"
              >
                Bewerken
              </button>
              {teVerwijderen === w.slug ? (
                <span className="flex items-center gap-2">
                  <span className="t-klein">Zeker?</span>
                  <button type="button" disabled={bezig} onClick={() => verwijder(w.slug)} className="t-klein cursor-pointer rounded-full bg-vermiljoen px-4 py-2 font-[650] text-white disabled:opacity-60">
                    {bezig ? "Bezig…" : "Ja, verwijder"}
                  </button>
                  <button type="button" onClick={() => setTeVerwijderen(null)} className="t-klein cursor-pointer px-2 py-2 font-[650] underline">
                    Nee
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setTeVerwijderen(w.slug)} className="t-klein cursor-pointer rounded-full border border-lijn px-4 py-2 font-[650] hover:border-vermiljoen hover:text-vermiljoen">
                  Verwijderen
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="t-klein mt-6 text-tekst-2">
        Nieuwe wagens verschijnen in het aanbod en op een eigen pagina. In de 3D-carrousel op de homepagina komen enkel
        wagens met een 3D-draairender (die worden apart aangemaakt).
      </p>
    </div>
  );
}

const getallen = [
  ["prijs", "Prijs (€)"],
  ["kilometerstand", "Kilometerstand"],
  ["bouwjaar", "Bouwjaar"],
  ["vermogenPk", "Vermogen (pk)"],
  ["vermogenKw", "Vermogen (kW)"],
  ["cilinderinhoudCc", "Cilinderinhoud (cc)"],
  ["cilinders", "Cilinders"],
  ["versnellingen", "Versnellingen"],
  ["zitplaatsen", "Zitplaatsen"],
  ["deuren", "Deuren"],
  ["co2", "CO₂ (g/km)"],
  ["vorigeEigenaars", "Vorige eigenaars"],
] as const;
const teksten = [
  ["eersteInschrijving", "Eerste inschrijving", "MM/JJJJ, bv. 03/2016"],
  ["laatsteOnderhoud", "Laatste onderhoud", "MM/JJJJ"],
  ["carrosserie", "Carrosserie", "bv. Berline"],
  ["aandrijving", "Aandrijving", "bv. Voorwielaandrijving"],
  ["verbruik", "Verbruik", "bv. 4,1 l/100 km (gem.)"],
  ["euronorm", "Euronorm", "bv. Euro 6b"],
  ["kleur", "Kleur", "bv. Wit"],
  ["interieur", "Interieur", "bv. Grijs, stof"],
  ["garantie", "Garantie", "leeg = 12 maanden"],
  ["batterij", "Batterij (elektrisch)", "bv. 28,2 kWh"],
] as const;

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
      <p className={label}>Opties ({gekozen.length} gekozen)</p>
      {gekozen.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Gekozen opties">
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
          {zichtbaar.length === 0 && <li className="t-klein px-2 py-1.5 text-tekst-2">Geen bestaande optie gevonden.</li>}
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
          placeholder="Voeg een optie toe, bv. Trekhaak"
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

function WagenFormulier({
  sessie,
  bestaand,
  alleOpties,
  annuleer,
  opgeslagen,
  fout,
}: {
  sessie: Sessie;
  /** Leeg = nieuwe wagen; anders deze wagen bewerken */
  bestaand: WagenRij | null;
  alleOpties: string[];
  annuleer: () => void;
  opgeslagen: (naam: string) => void;
  fout: (e: unknown) => void;
}) {
  const [fotos, setFotos] = useState<Foto[]>(() =>
    (bestaand?.fotos ?? []).map((f, i) => ({ id: `bestaand-${i}`, naam: f.alt ?? f.src, url: asset(f.src), bestaand: f.src })),
  );
  const [opties, setOpties] = useState<string[]>(() => bestaand?.opties ?? []);
  const [bezig, setBezig] = useState("");
  const [probleem, setProbleem] = useState("");
  // Voorbeeldbeelden van nieuwe foto's pas vrijgeven bij het verwijderen van die foto of het sluiten van het formulier
  const fotosRef = useRef(fotos);
  useEffect(() => {
    fotosRef.current = fotos;
  }, [fotos]);
  useEffect(() => () => fotosRef.current.forEach((f) => !f.bestaand && URL.revokeObjectURL(f.url)), []);
  const w = (k: string) => (bestaand?.[k] === undefined || bestaand?.[k] === null ? undefined : String(bestaand[k]));

  async function kiesFotos(lijst: FileList | null) {
    if (!lijst?.length) return;
    setBezig("Foto's verwerken…");
    try {
      const nieuw: Foto[] = [];
      for (const f of Array.from(lijst)) if (/^image\/(jpeg|png|webp|heic|heif)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name)) nieuw.push(await verwerkFoto(f));
      setFotos((oud) => [...oud, ...nieuw].slice(0, 40));
    } catch (e) {
      setProbleem((e as Error).message);
    } finally {
      setBezig("");
    }
  }
  const verplaats = (i: number, r: number) =>
    setFotos((l) => {
      const j = i + r;
      if (j < 0 || j >= l.length) return l;
      const k = [...l];
      [k[i], k[j]] = [k[j], k[i]];
      return k;
    });

  async function verstuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProbleem("");
    if (fotos.length === 0) return setProbleem("Voeg minstens één foto toe.");
    const f = new FormData(e.currentTarget);
    const t = (k: string) => String(f.get(k) ?? "").trim();
    const wagen: Record<string, unknown> = {
      merk: t("merk"),
      uitvoering: t("uitvoering"),
      korteUitvoering: t("korteUitvoering"),
      brandstof: t("brandstof"),
      transmissie: t("transmissie"),
      carPassUrl: t("carPassUrl"),
      inleiding: t("inleiding"),
      slot: t("slot").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean),
      opties,
      onderhoudshistoriek: f.get("onderhoudshistoriek") === "on",
      nietRoker: f.get("nietRoker") === "on",
    };
    for (const [k] of getallen) wagen[k] = t(k) === "" ? undefined : Number(t(k).replace(/\./g, "").replace(",", "."));
    for (const [k] of teksten) wagen[k] = t(k);
    setBezig("Opslaan…");
    try {
      await api(bestaand ? `/wagens/${encodeURIComponent(bestaand.slug)}` : "/wagens", sessie, {
        method: bestaand ? "PUT" : "POST",
        body: JSON.stringify({ wagen, fotos: fotos.map((x) => (x.bestaand ? { bestaand: x.bestaand } : x.data)) }),
      });
      opgeslagen(`${wagen.merk} ${wagen.uitvoering}`);
    } catch (err) {
      if ((err as { status?: number }).status === 401) fout(err);
      else setProbleem((err as Error).message);
    } finally {
      setBezig("");
    }
  }

  return (
    <form onSubmit={verstuur} className="mt-8 grid gap-8 rounded-2xl border border-lijn bg-white p-6 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="t-h3">{bestaand ? `${bestaand.merk} ${bestaand.uitvoering} bewerken` : "Nieuwe wagen"}</h2>
        <button type="button" onClick={annuleer} className="t-klein cursor-pointer font-[650] underline underline-offset-4">
          Annuleren
        </button>
      </div>

      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="t-bovenlabel mb-4 text-tekst-2">Basis</legend>
        <div>
          <label htmlFor="w-merk" className={label}>Merk *</label>
          <input id="w-merk" name="merk" required maxLength={40} defaultValue={w("merk")} placeholder="bv. BMW" className={veld} />
        </div>
        <div>
          <label htmlFor="w-uitv" className={label}>Uitvoering *</label>
          <input id="w-uitv" name="uitvoering" required maxLength={80} defaultValue={w("uitvoering")} placeholder="bv. 320d Touring" className={veld} />
        </div>
        <div>
          <label htmlFor="w-kort" className={label}>Korte naam (optioneel)</label>
          <input id="w-kort" name="korteUitvoering" maxLength={30} defaultValue={w("korteUitvoering")} placeholder="bv. 320d (begin van de uitvoering)" className={veld} />
        </div>
        <div>
          <label htmlFor="w-cp" className={label}>Car-Pass-link</label>
          <input id="w-cp" name="carPassUrl" type="url" maxLength={300} defaultValue={w("carPassUrl")} placeholder="https://public.car-pass.be/vhr/…" className={veld} />
        </div>
        <div>
          <label htmlFor="w-br" className={label}>Brandstof</label>
          <select id="w-br" name="brandstof" className={veld} defaultValue={w("brandstof") ?? ""}>
            <option value="">—</option>
            <option>Benzine</option>
            <option>Diesel</option>
            <option>Plug-in hybride</option>
            <option>Elektrisch</option>
          </select>
        </div>
        <div>
          <label htmlFor="w-tr" className={label}>Transmissie</label>
          <select id="w-tr" name="transmissie" className={veld} defaultValue={w("transmissie") ?? ""}>
            <option value="">—</option>
            <option>Manueel</option>
            <option>Automaat</option>
          </select>
        </div>
        {bestaand && (
          <p className="t-klein text-tekst-2 sm:col-span-2">
            De link blijft /aanbod/{bestaand.slug}/, ook als je merk of uitvoering wijzigt.
          </p>
        )}
      </fieldset>

      <fieldset className="grid gap-5 sm:grid-cols-3">
        <legend className="t-bovenlabel mb-4 text-tekst-2">Gegevens</legend>
        {getallen.map(([k, l]) => (
          <div key={k}>
            <label htmlFor={`w-${k}`} className={label}>{l}</label>
            <input id={`w-${k}`} name={k} inputMode="numeric" maxLength={9} defaultValue={w(k)} className={veld} />
          </div>
        ))}
        {teksten.map(([k, l, p]) => (
          <div key={k}>
            <label htmlFor={`w-${k}`} className={label}>{l}</label>
            <input id={`w-${k}`} name={k} maxLength={60} defaultValue={w(k)} placeholder={p} className={veld} />
          </div>
        ))}
        <label className="t-klein flex items-center gap-2 font-[650]">
          <input type="checkbox" name="onderhoudshistoriek" defaultChecked={bestaand?.onderhoudshistoriek === true} className="size-4 accent-kobalt" /> Onderhoudshistoriek
        </label>
        <label className="t-klein flex items-center gap-2 font-[650]">
          <input type="checkbox" name="nietRoker" defaultChecked={bestaand?.nietRoker === true} className="size-4 accent-kobalt" /> Niet-rokerswagen
        </label>
      </fieldset>

      <fieldset className="grid gap-5">
        <legend className="t-bovenlabel mb-4 text-tekst-2">Beschrijving (kort en bondig, ± even lang als de andere wagens)</legend>
        <div>
          <label htmlFor="w-inl" className={label}>Openingszin (± 150 tekens)</label>
          <textarea id="w-inl" name="inleiding" rows={2} maxLength={400} defaultValue={w("inleiding")} className={veld} />
        </div>
        <div>
          <label htmlFor="w-slot" className={label}>Alinea&apos;s (± 175 tekens; lege regel tussen twee alinea&apos;s)</label>
          <textarea
            id="w-slot"
            name="slot"
            rows={4}
            maxLength={1800}
            className={veld}
            defaultValue={bestaand ? (bestaand.slot ?? []).join("\n\n") : "\n\nDoor ons nagekeken, gekeurd en klaar voor vertrek, met 12 maanden garantie."}
          />
        </div>
        <OptieKiezer alle={alleOpties} gekozen={opties} zetGekozen={setOpties} />
      </fieldset>

      <fieldset>
        <legend className="t-bovenlabel mb-4 text-tekst-2">Foto&apos;s * (eerste foto = hoofdfoto, schuinaanzicht)</legend>
        <label className="t-klein inline-flex cursor-pointer items-center gap-2 rounded-full bg-black px-5 py-2.5 font-[650] text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-kobalt hover:bg-kobalt">
          Foto&apos;s kiezen
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => (kiesFotos(e.target.files), (e.target.value = ""))}
            className="sr-only"
          />
        </label>
        <span className="t-klein ml-3 text-tekst-2">{fotos.length} foto&apos;s · max. 40</span>
        {fotos.length > 0 && (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {fotos.map((f, i) => (
              <li key={f.id} className="overflow-hidden rounded-xl border border-lijn">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={f.naam} className="aspect-[4/3] w-full bg-papier object-cover" />
                <div className="flex items-center justify-between gap-1 p-2">
                  <span className="t-klein font-[650]">{i + 1}{i === 0 && " · hoofdfoto"}</span>
                  <span className="flex gap-1">
                    <button type="button" aria-label="Naar voren" onClick={() => verplaats(i, -1)} className="cursor-pointer rounded px-2 py-1 hover:bg-papier">←</button>
                    <button type="button" aria-label="Naar achteren" onClick={() => verplaats(i, 1)} className="cursor-pointer rounded px-2 py-1 hover:bg-papier">→</button>
                    <button
                      type="button"
                      aria-label="Foto verwijderen"
                      onClick={() => (!f.bestaand && URL.revokeObjectURL(f.url), setFotos((l) => l.filter((x) => x.id !== f.id)))}
                      className="cursor-pointer rounded px-2 py-1 text-vermiljoen hover:bg-papier"
                    >
                      ✕
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      {probleem && <Melding soort="fout">{probleem}</Melding>}
      <div className="flex flex-wrap items-center gap-4">
        <KnopButton type="submit" disabled={Boolean(bezig)}>
          {bezig || (bestaand ? "Wijzigingen opslaan en publiceren" : "Wagen opslaan en publiceren")}
        </KnopButton>
        <p className="t-klein text-tekst-2">Na het opslaan staat {bestaand ? "het" : "de wagen"} binnen ± 5 minuten online.</p>
      </div>
    </form>
  );
}
