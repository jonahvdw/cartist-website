"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { asset, cn, formatKm, formatPrijs } from "@/lib/utils";

/**
 * BEHEER (/beheer/) — het CMS van de website: wagens toevoegen, bewerken, als verkocht markeren en verwijderen.
 *
 * Alles loopt via de Cloudflare Worker in /cms-worker (adres: NEXT_PUBLIC_CMS_API). Die controleert de login,
 * valideert alles opnieuw en maakt er een commit van in de repository; GitHub bouwt en publiceert de site daarna
 * opnieuw (± 1-2 minuten). Na elke wijziging volgt deze pagina die publicatie live (openbare GitHub-API) en meldt ze
 * wanneer de wijziging online staat. Deze pagina bewaart niets behalve het sessietoken (sessionStorage: weg bij het
 * sluiten van het tabblad, en hoe dan ook na 8 uur ongeldig).
 *
 * Eigen omgeving (zonder het menu en de voettekst van de site, zie PubliekeSite): balk bovenaan, overzicht met
 * tabbladen (te koop / verkocht), formulier in stappen met een inhoudstafel en een vaste opslaanbalk.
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
/** Antwoord van de Worker na een wijziging: de commit, om de publicatie te volgen */
type Wijziging = { sha?: string; repo?: string };
type Publicatie = { sha: string; repo: string; tekst: string; link?: string };

/* ——————————————————————————— Sessie en API ——————————————————————————— */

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

/* ——————————————————————————— Volgorde van de foto's ——————————————————————————— */

/** Wat er op een foto staat (herkend door de Worker, Workers AI) */
const SOORT_NAAM: Record<string, string> = {
  voor_schuin: "Schuin voor",
  stuur: "Stuur",
  achter_schuin: "Schuin achter",
  detail: "Detail",
  zijkant: "Zijkant",
  voorkant: "Voorkant",
  achterkant: "Achterkant",
  interieur: "Interieur",
  koffer: "Koffer",
  motor: "Motor",
  andere: "Andere",
};
/**
 * De galerij op de pagina van een wagen toont de eerste vier foto's: groot de hoofdfoto, drie kleine eronder en een
 * vierde (wazig) met "Meer foto's bekijken". Per plaats de gewenste soorten, in volgorde van voorkeur:
 * 1. schuin vooraanzicht (uitgelicht), 2. stuur, 3. schuin achteraanzicht of zijkant, 4. een detailfoto.
 * Daarna de rest: buitenkant, interieur, koffer, motor, details.
 */
const PLEKKEN = [
  ["voor_schuin", "voorkant", "zijkant", "achter_schuin"],
  ["stuur", "interieur"],
  ["achter_schuin", "zijkant", "achterkant", "voorkant"],
  ["detail", "motor", "koffer", "interieur"],
];
const RANG = ["voor_schuin", "zijkant", "achter_schuin", "voorkant", "achterkant", "stuur", "interieur", "koffer", "motor", "detail", "andere"];
function ordenFotos(fotos: Foto[], soorten: Record<string, string>) {
  const over = fotos.map((f, i) => ({ f, i, soort: soorten[f.id] ?? "andere" }));
  const uit: Foto[] = [];
  for (const voorkeur of PLEKKEN)
    for (const s of voorkeur) {
      const j = over.findIndex((x) => x.soort === s);
      if (j >= 0) {
        uit.push(over.splice(j, 1)[0].f);
        break;
      }
    }
  over.sort((a, b) => RANG.indexOf(a.soort) - RANG.indexOf(b.soort) || a.i - b.i);
  return [...uit, ...over.map((x) => x.f)];
}
/** Kleine versie (max. 448 px) als JPEG, om te laten herkennen: snel te versturen */
async function kleineVersie(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const schaal = Math.min(1, 448 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * schaal);
  c.height = Math.round(img.naturalHeight * schaal);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.75);
}

/* ——————————————————————————— Stijl ——————————————————————————— */

const veld =
  "w-full rounded-lg border border-black/15 bg-white px-3.5 py-2.5 text-[0.9375rem] text-black outline-none transition-colors placeholder:text-black/35 hover:border-black/30 focus:border-kobalt focus:ring-3 focus:ring-kobalt/15";
const labelKlasse = "mb-1.5 block text-sm font-[650] text-black";
const hulp = "mt-1.5 text-[0.8125rem] leading-snug text-black/55";
const knop =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-[650] transition-colors disabled:cursor-default disabled:opacity-50";
const knopPrimair = cn(knop, "bg-black text-white hover:bg-kobalt");
const knopSecundair = cn(knop, "border border-black/15 bg-white text-black hover:border-black/40");
const knopGevaar = cn(knop, "bg-vermiljoen text-white hover:bg-[#c92f18]");
const knopKlein = "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[0.8125rem] font-[650] transition-colors disabled:cursor-default disabled:opacity-50";

/* ——————————————————————————— Omgeving ——————————————————————————— */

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
  // Sessie verlopen (token geweigerd of tijd voorbij) maar nog niet uitgelogd: het dashboard blijft staan, met een
  // venster om opnieuw in te loggen
  const actief = sessie ?? vorige;

  if (ingelijst)
    return (
      <div className="cms px-6 py-20">
        <a href={asset("/beheer/")} target="_top" className="font-[650] underline">
          Open het beheer in een eigen venster
        </a>
      </div>
    );

  return (
    <div className="cms min-h-svh bg-[#f3f3f1] text-black">
      <Balk naam={actief?.naam} uitloggen={actief ? uitloggen : undefined} />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {!API ? (
          <Melding soort="fout">
            Het beheer is nog niet gekoppeld: stel NEXT_PUBLIC_CMS_API in (het adres van de Cloudflare Worker, zie
            cms-worker/README.md) en bouw de site opnieuw.
          </Melding>
        ) : !klaar ? null : actief ? (
          <>
            <Dashboard sessie={actief} verlopen={() => setVerlopen(true)} />
            {(verlopen || !sessie) && (
              <Venster titel="Je sessie is verlopen" sluit={uitloggen}>
                <p className="text-[0.9375rem] text-black/60">Log opnieuw in om verder te werken. Wat je al ingevuld hebt, blijft staan.</p>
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
      </div>
    </div>
  );
}

/** Balk bovenaan: logo, "Beheer", naar de website, gebruiker en uitloggen */
function Balk({ naam, uitloggen }: { naam?: string; uitloggen?: () => void }) {
  return (
    <header className="sticky top-0 z-40 bg-black text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <a href={asset("/beheer/")} className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset("/logo/cartist-beeldmerk-160.webp")} alt="" width={28} height={28} className="size-7" />
          <span className="font-display text-lg font-[700] tracking-[-0.01em]">Cartist</span>
          <span className="rounded-md bg-white/12 px-2 py-0.5 text-xs font-[650] tracking-[0.06em] text-white/80 uppercase">Beheer</span>
        </a>
        <span className="flex-1" />
        <a href={asset("/aanbod/")} target="_blank" rel="noopener noreferrer" className="hidden text-sm font-[650] text-white/75 hover:text-white sm:inline">
          Naar de website ↗
        </a>
        {naam && (
          <span className="hidden items-center gap-2 border-l border-white/15 pl-4 text-sm text-white/75 md:flex">
            <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-kobalt text-xs font-[700] text-white">
              {naam.slice(0, 1).toUpperCase()}
            </span>
            {naam}
          </span>
        )}
        {uitloggen && (
          <button type="button" onClick={uitloggen} className="cursor-pointer rounded-md px-2.5 py-1.5 text-sm font-[650] text-white/75 hover:bg-white/10 hover:text-white">
            Uitloggen
          </button>
        )}
      </div>
    </header>
  );
}

function Melding({ soort, className, children }: { soort: "fout" | "ok" | "info"; className?: string; children: ReactNode }) {
  return (
    <div
      role={soort === "fout" ? "alert" : "status"}
      className={cn(
        "flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed",
        soort === "fout" && "border-vermiljoen/30 bg-[#fdf1ee] text-black",
        soort === "ok" && "border-[#1f9d55]/25 bg-[#eef8f2] text-black",
        soort === "info" && "border-black/10 bg-white text-black/65",
        className,
      )}
    >
      <span aria-hidden="true" className={cn("font-[700]", soort === "fout" ? "text-vermiljoen" : soort === "ok" ? "text-[#1f9d55]" : "text-kobalt")}>
        {soort === "fout" ? "!" : soort === "ok" ? "✓" : "i"}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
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
    <div role="dialog" aria-modal="true" aria-label={titel} className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] sm:p-7">
        <h2 className="font-display text-xl font-[650]">{titel}</h2>
        <div className="mt-2">{children}</div>
      </div>
    </div>
  );
}

/* ——————————————————————————— Inloggen ——————————————————————————— */

function Login({ ingelogd }: { ingelogd: (s: Sessie) => void }) {
  return (
    <div className="mx-auto mt-6 max-w-sm sm:mt-14">
      <div className="rounded-2xl border border-black/8 bg-white p-7 shadow-[0_20px_50px_-30px_rgb(0_0_0/0.35)] sm:p-8">
        <h1 className="font-display text-2xl font-[650] tracking-[-0.01em]">Inloggen</h1>
        <p className="mt-1.5 text-[0.9375rem] text-black/60">Beheer het aanbod van cartist.be.</p>
        <LoginFormulier className="mt-7" ingelogd={ingelogd} />
      </div>
      <p className="mt-5 text-center text-[0.8125rem] text-black/45">Enkel voor medewerkers van Cartist.</p>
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
    <form onSubmit={verstuur} className={cn("grid gap-4", className)}>
      <div>
        <label htmlFor="cms-email" className={labelKlasse}>E-mailadres</label>
        <input id="cms-email" name="email" type="email" required autoComplete="username" className={veld} />
      </div>
      <div>
        <label htmlFor="cms-ww" className={labelKlasse}>Wachtwoord</label>
        <div className="relative">
          <input id="cms-ww" name="wachtwoord" type={toon ? "text" : "password"} required autoComplete="current-password" className={cn(veld, "pr-20")} />
          <button
            type="button"
            onClick={() => setToon((t) => !t)}
            className="absolute inset-y-0 right-2 my-auto h-8 cursor-pointer rounded-md px-2 text-[0.8125rem] font-[650] text-black/50 hover:text-kobalt"
            aria-pressed={toon}
          >
            {toon ? "Verbergen" : "Tonen"}
          </button>
        </div>
      </div>
      {fout && <Melding soort="fout">{fout}</Melding>}
      <button type="submit" disabled={bezig} className={cn(knopPrimair, "mt-1 w-full py-3")}>
        {bezig ? "Bezig…" : "Inloggen"}
      </button>
    </form>
  );
}

/* ——————————————————————————— Publicatie volgen ——————————————————————————— */

type RunStatus = "wacht" | "bezig" | "klaar" | "mislukt" | "vervangen" | "onbekend";

/**
 * Na een wijziging: volgt de publicatie (GitHub Actions) van die commit via de openbare GitHub-API en toont
 * Opgeslagen → Website bijwerken → Staat online. Elke 8 seconden, tot hoogstens 10 minuten.
 */
function PublicatieStatus({ publicatie, sluit }: { publicatie: Publicatie; sluit: () => void }) {
  const [status, setStatus] = useState<RunStatus>("wacht");
  const [seconden, setSeconden] = useState(0);
  const [link, setLink] = useState("");
  useEffect(() => {
    let stop = false;
    const start = Date.now();
    let klok = 0;
    const tik = window.setInterval(() => setSeconden(Math.round((Date.now() - start) / 1000)), 1000);
    const kijk = async () => {
      if (stop) return;
      try {
        const res = await fetch(`https://api.github.com/repos/${publicatie.repo}/actions/runs?head_sha=${publicatie.sha}&per_page=1`, {
          headers: { Accept: "application/vnd.github+json" },
        });
        const data = (await res.json()) as { workflow_runs?: { status: string; conclusion: string | null; html_url: string }[] };
        const run = data.workflow_runs?.[0];
        if (run) {
          setLink(run.html_url);
          if (run.status === "completed") {
            window.clearInterval(tik);
            setStatus(run.conclusion === "success" ? "klaar" : run.conclusion === "cancelled" ? "vervangen" : "mislukt");
            return;
          }
          setStatus("bezig");
        }
      } catch {
        /* even geen antwoord: gewoon opnieuw proberen */
      }
      if (Date.now() - start > 10 * 60 * 1000) {
        window.clearInterval(tik);
        return setStatus("onbekend");
      }
      klok = window.setTimeout(kijk, 8000);
    };
    klok = window.setTimeout(kijk, 3000);
    return () => {
      stop = true;
      window.clearTimeout(klok);
      window.clearInterval(tik);
    };
  }, [publicatie]);
  const stappen: [string, boolean, boolean][] = [
    ["Opgeslagen", true, false],
    ["Website bijwerken", status === "klaar", status === "wacht" || status === "bezig"],
    ["Staat online", status === "klaar", false],
  ];
  const afgelopen = status !== "wacht" && status !== "bezig";
  return (
    <div role="status" className="rounded-xl border border-black/10 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[0.9375rem] font-[650]">{publicatie.tekst}</p>
          <p className="mt-0.5 text-sm text-black/55">
            {status === "klaar"
              ? "De wijziging staat online."
              : status === "mislukt"
                ? "Het bijwerken van de website is mislukt. De wijziging is wel opgeslagen; probeer opnieuw of laat het nakijken."
                : status === "vervangen"
                  ? "Een nieuwere wijziging wordt intussen gepubliceerd; die neemt deze mee."
                  : status === "onbekend"
                    ? "Dit duurt langer dan verwacht. Kijk over enkele minuten op de website."
                    : `Bezig… meestal 1 à 2 minuten (${seconden} s).`}
          </p>
        </div>
        {afgelopen && (
          <button type="button" onClick={sluit} aria-label="Melding sluiten" className="cursor-pointer rounded-md px-2 py-1 text-black/40 hover:bg-black/5 hover:text-black">
            ✕
          </button>
        )}
      </div>
      <ol className="mt-4 flex flex-wrap items-center gap-2 text-[0.8125rem] font-[650]">
        {stappen.map(([naam, gedaan, bezig], i) => (
          <li key={naam} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className={cn("h-px w-6", gedaan ? "bg-[#1f9d55]" : "bg-black/15")} />}
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1",
                gedaan ? "bg-[#eef8f2] text-[#167a42]" : bezig ? "bg-kobalt/10 text-kobalt" : status === "mislukt" && i > 0 ? "bg-[#fdf1ee] text-vermiljoen" : "bg-black/5 text-black/45",
              )}
            >
              {gedaan ? "✓" : bezig ? <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-kobalt" /> : "·"}
              {naam}
            </span>
          </li>
        ))}
        {status === "klaar" && publicatie.link && (
          <li className="ml-auto">
            <a href={asset(publicatie.link)} target="_blank" rel="noopener noreferrer" className="text-kobalt underline underline-offset-4">
              Bekijk op de website ↗
            </a>
          </li>
        )}
        {status === "mislukt" && link && (
          <li className="ml-auto">
            <a href={link} target="_blank" rel="noopener noreferrer" className="text-vermiljoen underline underline-offset-4">
              Details ↗
            </a>
          </li>
        )}
      </ol>
    </div>
  );
}

/* ——————————————————————————— Overzicht ——————————————————————————— */

function Dashboard({ sessie, verlopen }: { sessie: Sessie; verlopen: () => void }) {
  const [wagens, setWagens] = useState<WagenRij[] | null>(null);
  const [fout, setFout] = useState("");
  const [publicatie, setPublicatie] = useState<Publicatie | null>(null);
  // null = overzicht; "nieuw" = nieuwe wagen; anders de wagen die bewerkt wordt
  const [scherm, setScherm] = useState<"nieuw" | WagenRij | null>(null);
  const [tab, setTab] = useState<Status>("beschikbaar");
  const [teVerwijderen, setTeVerwijderen] = useState<WagenRij | null>(null);
  const [bezig, setBezig] = useState<string | null>(null);
  // Alle opties die al bij een wagen staan (uniek, alfabetisch): om uit te kiezen in het formulier
  const alleOpties = useMemo(
    () => [...new Set((wagens ?? []).flatMap((w) => w.opties ?? []))].sort((a, b) => a.localeCompare(b, "nl", { sensitivity: "base" })),
    [wagens],
  );

  const behandel = useCallback(
    (err: unknown) => {
      if (isVerlopen(err)) return verlopen();
      setFout((err as Error).message);
    },
    [verlopen],
  );
  const laad = useCallback(() => {
    api<{ wagens: WagenRij[] }>("/wagens", sessie)
      .then((d) => setWagens(d.wagens))
      .catch(behandel);
  }, [sessie, behandel]);
  useEffect(laad, [laad]);

  const naarBoven = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const volg = (r: Wijziging, tekst: string, link?: string) => {
    if (r.sha && r.repo) setPublicatie({ sha: r.sha, repo: r.repo, tekst, link });
  };

  async function verwijder(w: WagenRij) {
    setBezig(w.slug);
    setFout("");
    try {
      const r = await api<Wijziging & { naam: string }>(`/wagens/${encodeURIComponent(w.slug)}`, sessie, { method: "DELETE" });
      volg(r, `${r.naam} is verwijderd.`, "/aanbod/");
      setTeVerwijderen(null);
      laad();
    } catch (err) {
      behandel(err);
    } finally {
      setBezig(null);
    }
  }

  /** Te koop ↔ verkocht: dezelfde gegevens en foto's opnieuw opslaan met de andere status */
  async function wisselStatus(w: WagenRij) {
    const nieuw: Status = w.status === "verkocht" ? "beschikbaar" : "verkocht";
    setBezig(w.slug);
    setFout("");
    try {
      const gegevens = Object.fromEntries(Object.entries(w).filter(([k]) => !["slug", "fotos", "draairender", "reeks"].includes(k)));
      const r = await api<Wijziging>(`/wagens/${encodeURIComponent(w.slug)}`, sessie, {
        method: "PUT",
        body: JSON.stringify({ wagen: { ...gegevens, status: nieuw }, fotos: (w.fotos ?? []).map((f) => ({ bestaand: f.src })) }),
      });
      volg(r, nieuw === "verkocht" ? `${w.merk} ${w.uitvoering} staat nu als verkocht.` : `${w.merk} ${w.uitvoering} staat terug te koop.`, "/aanbod/");
      laad();
    } catch (err) {
      behandel(err);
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
        opgeslagen={(r, naam, slug, nieuw) => {
          volg(r, nieuw ? `${naam} is toegevoegd.` : `${naam} is bijgewerkt.`, `/aanbod/${slug}/`);
          setScherm(null);
          naarBoven();
          laad();
        }}
        verlopen={verlopen}
      />
    );

  const teKoop = (wagens ?? []).filter((w) => w.status !== "verkocht");
  const verkocht = (wagens ?? []).filter((w) => w.status === "verkocht");
  const lijst = tab === "beschikbaar" ? teKoop : verkocht;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[1.75rem] leading-tight font-[650] tracking-[-0.015em] sm:text-3xl">Aanbod</h1>
          <p className="mt-1 text-[0.9375rem] text-black/55">Voeg wagens toe, werk ze bij of markeer ze als verkocht.</p>
        </div>
        <button
          type="button"
          className={knopPrimair}
          onClick={() => {
            setFout("");
            setScherm("nieuw");
            naarBoven();
          }}
        >
          <span aria-hidden="true" className="text-base leading-none">+</span> Wagen toevoegen
        </button>
      </div>

      {(publicatie || fout) && (
        <div className="mt-6 grid gap-3">
          {publicatie && <PublicatieStatus key={publicatie.sha} publicatie={publicatie} sluit={() => setPublicatie(null)} />}
          {fout && <Melding soort="fout">{fout}</Melding>}
        </div>
      )}

      <div className="mt-7 overflow-hidden rounded-2xl border border-black/8 bg-white shadow-[0_12px_40px_-30px_rgb(0_0_0/0.4)]">
        {/* Tabbladen */}
        <div role="tablist" aria-label="Wagens" className="flex gap-1 border-b border-black/8 px-3 pt-3 sm:px-4">
          {(
            [
              ["beschikbaar", "Te koop", teKoop.length],
              ["verkocht", "Verkocht", verkocht.length],
            ] as const
          ).map(([waarde, naam, aantal]) => (
            <button
              key={waarde}
              type="button"
              role="tab"
              aria-selected={tab === waarde}
              onClick={() => setTab(waarde)}
              className={cn(
                "-mb-px flex cursor-pointer items-center gap-2 border-b-2 px-3 pt-1.5 pb-3 text-sm font-[650] transition-colors",
                tab === waarde ? "border-black text-black" : "border-transparent text-black/45 hover:text-black",
              )}
            >
              {naam}
              <span className={cn("rounded-full px-2 py-0.5 text-xs", tab === waarde ? "bg-black text-white" : "bg-black/6 text-black/55")}>{wagens ? aantal : "–"}</span>
            </button>
          ))}
        </div>

        {!wagens ? (
          <div className="grid gap-3 p-4 sm:p-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex animate-pulse items-center gap-4">
                <div className="h-[72px] w-24 rounded-lg bg-black/6" />
                <div className="grid flex-1 gap-2">
                  <div className="h-4 w-48 rounded bg-black/8" />
                  <div className="h-3 w-32 rounded bg-black/6" />
                </div>
              </div>
            ))}
          </div>
        ) : lijst.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-[650]">{tab === "beschikbaar" ? "Er staan geen wagens te koop." : "Nog geen verkochte wagens."}</p>
            <p className="mt-1 text-sm text-black/55">
              {tab === "beschikbaar" ? "Voeg een wagen toe met de knop rechtsboven." : "Markeer een wagen als verkocht: hij verschijnt dan hier en bij de verkochte wagens op de website."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-black/6">
            {lijst.map((w) => (
              <li key={w.slug} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
                <Duim src={w.fotos?.[0]?.src} />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate font-[650]">
                    {w.merk} {w.uitvoering}
                  </p>
                  <p className="mt-0.5 text-sm text-black/55">
                    {[w.bouwjaar, w.kilometerstand !== undefined && `${formatKm(w.kilometerstand)} km`].filter(Boolean).join(" · ") || "—"}
                  </p>
                  <p className="mt-0.5 text-[0.8125rem] text-black/40">
                    {(w.fotos ?? []).length} foto&apos;s · {(w.opties ?? []).length} opties
                  </p>
                </div>
                <p className="w-24 text-right font-display text-lg font-[650] tabular-nums max-sm:order-first max-sm:hidden">
                  {w.prijs !== undefined ? formatPrijs(w.prijs) : "—"}
                </p>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    className={cn(knopKlein, "bg-black text-white hover:bg-kobalt")}
                    onClick={() => {
                      setFout("");
                      setScherm(w);
                      naarBoven();
                    }}
                  >
                    Bewerken
                  </button>
                  <button type="button" className={cn(knopKlein, "text-black/70 hover:bg-black/5 hover:text-black")} disabled={bezig === w.slug} onClick={() => wisselStatus(w)}>
                    {bezig === w.slug ? "Bezig…" : w.status === "verkocht" ? "Terug te koop" : "Verkocht"}
                  </button>
                  <a href={asset(`/aanbod/${w.slug}/`)} target="_blank" rel="noopener noreferrer" className={cn(knopKlein, "text-black/70 hover:bg-black/5 hover:text-black")}>
                    Bekijken ↗
                  </a>
                  <button type="button" onClick={() => setTeVerwijderen(w)} className={cn(knopKlein, "text-black/45 hover:bg-[#fdf1ee] hover:text-vermiljoen")}>
                    Verwijderen
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-5 text-[0.8125rem] leading-relaxed text-black/45">
        Een verkochte wagen hoef je niet te verwijderen: markeer hem als verkocht en hij verschijnt bij de verkochte wagens
        op de aanbodpagina. Enkel de naam en de hoofdfoto blijven dan op de website, de rest gaat eraf zodat de site snel
        blijft. Met “Terug te koop” komen alle gegevens en foto&apos;s vanzelf terug. In de draaiende slider op de homepagina komen enkel wagens met een 3D-draaianimatie (die wordt
        apart gemaakt).
      </p>

      {teVerwijderen && (
        <Venster titel={`${teVerwijderen.merk} ${teVerwijderen.uitvoering} verwijderen?`} sluit={() => setTeVerwijderen(null)}>
          <p className="text-[0.9375rem] text-black/60">
            De wagen en al zijn foto&apos;s verdwijnen van de website. Is hij verkocht? Markeer hem dan liever als verkocht.
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" className={knopSecundair} onClick={() => setTeVerwijderen(null)}>
              Annuleren
            </button>
            <button type="button" className={knopGevaar} disabled={bezig === teVerwijderen.slug} onClick={() => verwijder(teVerwijderen)}>
              {bezig === teVerwijderen.slug ? "Bezig…" : "Definitief verwijderen"}
            </button>
          </div>
        </Venster>
      )}
    </div>
  );
}

/** Kleine foto in de lijst (een net toegevoegde wagen staat nog niet op de site: dan een vervangvak) */
function Duim({ src }: { src?: string }) {
  const [mis, setMis] = useState(false);
  if (!src || mis)
    return <span className="grid h-[72px] w-24 shrink-0 place-items-center rounded-lg bg-black/5 text-center text-[0.6875rem] leading-tight text-black/40">{src ? "Wordt gepubliceerd" : "Geen foto"}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={asset(src)} alt="" width={96} height={72} onError={() => setMis(true)} className="h-[72px] w-24 shrink-0 rounded-lg bg-black/5 object-cover" />
  );
}

/* ——————————————————————————— Formulier ——————————————————————————— */

type Veld = { k: string; l: string; p?: string; eenheid?: string; getal?: boolean };
const BASIS: Veld[] = [
  { k: "prijs", l: "Prijs", eenheid: "€", getal: true, p: "15900" },
  { k: "kilometerstand", l: "Kilometerstand", eenheid: "km", getal: true, p: "113574" },
  { k: "bouwjaar", l: "Bouwjaar", getal: true, p: "2016" },
  { k: "eersteInschrijving", l: "Eerste inschrijving", p: "03/2016" },
];
const TECHNISCH: Veld[] = [
  { k: "vermogenPk", l: "Vermogen", eenheid: "pk", getal: true },
  { k: "vermogenKw", l: "Vermogen", eenheid: "kW", getal: true },
  { k: "cilinderinhoudCc", l: "Cilinderinhoud", eenheid: "cc", getal: true },
  { k: "cilinders", l: "Cilinders", getal: true },
  { k: "versnellingen", l: "Versnellingen", getal: true },
  { k: "aandrijving", l: "Aandrijving", p: "Achterwielaandrijving" },
  { k: "carrosserie", l: "Carrosserie", p: "Berline" },
  { k: "verbruik", l: "Verbruik", p: "4,1 l/100 km (gem.)" },
  { k: "co2", l: "CO₂", eenheid: "g/km", getal: true },
  { k: "euronorm", l: "Euronorm", p: "Euro 6b" },
  { k: "batterij", l: "Batterij", p: "28,2 kWh (elektrisch/hybride)" },
];
const STAAT: Veld[] = [
  { k: "kleur", l: "Kleur", p: "Estorilblauw metallic" },
  { k: "interieur", l: "Interieur", p: "Zwart leder" },
  { k: "deuren", l: "Deuren", getal: true },
  { k: "zitplaatsen", l: "Zitplaatsen", getal: true },
  { k: "vorigeEigenaars", l: "Vorige eigenaars", getal: true },
  { k: "laatsteOnderhoud", l: "Laatste onderhoud", p: "MM/JJJJ" },
  { k: "garantie", l: "Garantie", p: "Leeg = 12 maanden" },
];
const getalVelden = [...BASIS, ...TECHNISCH, ...STAAT].filter((v) => v.getal).map((v) => v.k);
const tekstVelden = [...BASIS, ...TECHNISCH, ...STAAT].filter((v) => !v.getal).map((v) => v.k);
const STANDAARD_SLOT = "Door ons nagekeken, gekeurd en klaar voor vertrek, met 12 maanden garantie.";
const STAPPEN = [
  ["fotos", "Foto's"],
  ["basis", "Basisgegevens"],
  ["beschrijving", "Beschrijving"],
  ["opties", "Opties"],
  ["technisch", "Technisch"],
  ["staat", "Staat en historiek"],
] as const;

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
  opgeslagen: (r: Wijziging, naam: string, slug: string, nieuw: boolean) => void;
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
  const [teller, setTeller] = useState({ inleiding: String(bestaand?.inleiding ?? "").length });
  // Herkende soort per foto (id → soort), de volgorde van vóór het automatisch ordenen (om ongedaan te maken)
  const [soorten, setSoorten] = useState<Record<string, string>>({});
  const [ordenen, setOrdenen] = useState<{ bezig: boolean; vorige: Foto[] | null; melding: string }>({ bezig: false, vorige: null, melding: "" });

  // Voorbeeldbeelden van nieuwe foto's vrijgeven bij het sluiten van het formulier
  const fotosRef = useRef(fotos);
  useEffect(() => {
    fotosRef.current = fotos;
  }, [fotos]);
  useEffect(() => () => fotosRef.current.forEach((f) => !f.bestaand && URL.revokeObjectURL(f.url)), []);

  // Niet per ongeluk wegklikken met niet-opgeslagen wijzigingen (tabblad sluiten of herladen)
  useEffect(() => {
    if (!gewijzigd) return;
    const waarschuw = (e: BeforeUnloadEvent) => e.preventDefault();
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
      const samen = [...fotos, ...nieuw];
      if (samen.length > MAX_FOTOS) setProbleem(`Maximaal ${MAX_FOTOS} foto's: de laatste ${samen.length - MAX_FOTOS} zijn niet toegevoegd.`);
      const lijst = samen.slice(0, MAX_FOTOS);
      setFotos(lijst);
      setGewijzigd(true);
      // Meteen de juiste volgorde voor de galerij (de gebruiker kan daarna nog slepen)
      setBezig("");
      await bepaalVolgorde(lijst);
    } catch (e) {
      setProbleem((e as Error).message);
    } finally {
      setBezig("");
    }
  }
  /** Laat de Worker herkennen wat er op elke foto staat en zet ze in de volgorde voor de galerij */
  async function bepaalVolgorde(lijst: Foto[]) {
    if (lijst.length < 2) return;
    setOrdenen({ bezig: true, vorige: null, melding: "" });
    try {
      const teHerkennen = lijst.filter((f) => !soorten[f.id]);
      let nieuw = soorten;
      if (teHerkennen.length) {
        const klein = await Promise.all(teHerkennen.map((f) => kleineVersie(f.url)));
        const r = await api<{ soorten: string[] }>("/fotos/herken", sessie, { method: "POST", body: JSON.stringify({ fotos: klein }) });
        nieuw = { ...soorten, ...Object.fromEntries(teHerkennen.map((f, i) => [f.id, r.soorten[i] ?? "andere"])) };
        setSoorten(nieuw);
      }
      const geordend = ordenFotos(lijst, nieuw);
      const veranderd = geordend.some((f, i) => f.id !== lijst[i].id);
      setFotos(geordend);
      if (veranderd) setGewijzigd(true);
      setOrdenen({
        bezig: false,
        vorige: veranderd ? lijst : null,
        melding: veranderd ? "Volgorde automatisch bepaald: hoofdfoto schuin van voren, dan het stuur, de achterkant en een detail." : "De volgorde was al goed.",
      });
    } catch (e) {
      if (isVerlopen(e)) verlopen();
      setOrdenen({ bezig: false, vorige: null, melding: "De volgorde kon niet automatisch bepaald worden. Sleep de foto's zelf in de juiste volgorde." });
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
  function toonProbleem(tekst: string, id: string) {
    setProbleem(tekst);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    (el as HTMLInputElement | null)?.focus?.({ preventScroll: true });
  }

  async function verstuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProbleem("");
    const f = new FormData(e.currentTarget);
    const t = (k: string) => String(f.get(k) ?? "").trim();
    // Eerst de duidelijke fouten hier, zonder te versturen
    if (fotos.length === 0) return toonProbleem("Voeg minstens één foto toe.", "stap-fotos");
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
    setBezig("Opslaan…");
    try {
      const r = await api<Wijziging & { slug: string }>(bestaand ? `/wagens/${encodeURIComponent(bestaand.slug)}` : "/wagens", sessie, {
        method: bestaand ? "PUT" : "POST",
        body: JSON.stringify({ wagen, fotos: fotos.map((x) => (x.bestaand ? { bestaand: x.bestaand } : x.data)) }),
      });
      setGewijzigd(false);
      opgeslagen(r, `${wagen.merk} ${wagen.uitvoering}`, r.slug ?? bestaand?.slug ?? "", !bestaand);
    } catch (err) {
      if (isVerlopen(err)) {
        verlopen();
        setProbleem("Je sessie was verlopen. Log opnieuw in en klik daarna nog eens op opslaan.");
      } else setProbleem((err as Error).message);
    } finally {
      setBezig("");
    }
  }

  // kW invullen op basis van pk (enkel als kW nog leeg is)
  const pkNaarKw = (pk: string) => {
    const kw = formRef.current?.elements.namedItem("vermogenKw") as HTMLInputElement | null;
    const n = Number(pk.replace(/[^\d]/g, ""));
    if (kw && !kw.value && n > 0) kw.value = String(Math.round(n * 0.7355));
  };

  const invoer = (v: Veld) => (
    <div key={v.k}>
      <label htmlFor={`w-${v.k}`} className={labelKlasse}>
        {v.l}
        {v.eenheid && <span className="font-normal text-black/45"> ({v.eenheid})</span>}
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

  const naam = bestaand ? `${bestaand.merk} ${bestaand.uitvoering}` : "";
  return (
    <form ref={formRef} onSubmit={verstuur} onChange={() => setGewijzigd(true)} className="pb-32">
      <button type="button" onClick={probeerSluiten} className="cursor-pointer text-sm font-[650] text-black/55 hover:text-black">
        ← Aanbod
      </button>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[1.75rem] leading-tight font-[650] tracking-[-0.015em] sm:text-3xl">{bestaand ? naam : "Nieuwe wagen"}</h1>
          <p className="mt-1 text-[0.9375rem] text-black/55">
            {bestaand ? (
              <>
                Link:{" "}
                <a href={asset(`/aanbod/${bestaand.slug}/`)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-kobalt">
                  /aanbod/{bestaand.slug}/
                </a>{" "}
                (blijft dezelfde, ook als je merk of uitvoering wijzigt)
              </>
            ) : (
              "Vul minstens de foto's, het merk en de uitvoering in. De rest kan ook later."
            )}
          </p>
        </div>
        {bestaand && (
          <span className={cn("rounded-full px-3 py-1 text-[0.8125rem] font-[650]", status === "verkocht" ? "bg-black/8 text-black/65" : "bg-[#eef8f2] text-[#167a42]")}>
            {status === "verkocht" ? "Verkocht" : "Te koop"}
          </span>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[13rem_1fr]">
        {/* Inhoudstafel (computer) */}
        <nav aria-label="Stappen" className="hidden lg:block">
          <ol className="sticky top-24 grid gap-0.5">
            {STAPPEN.map(([id, titel], i) => (
              <li key={id}>
                <a href={`#stap-${id}`} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-[650] text-black/60 hover:bg-white hover:text-black">
                  <span className="grid size-6 place-items-center rounded-full bg-black/8 text-xs text-black/60">{i + 1}</span>
                  {titel}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="grid min-w-0 gap-5">
          <Stap id="fotos" nr={1} titel="Foto's" uitleg="De eerste foto is de hoofdfoto (bij voorkeur schuin van voren). Sleep om de volgorde te wijzigen.">
            <FotoVak
              fotos={fotos}
              soorten={soorten}
              bezig={bezig.startsWith("Foto") ? bezig : ordenen.bezig ? "Volgorde bepalen…" : ""}
              voegToe={voegFotosToe}
              verplaats={verplaats}
              verwijder={verwijderFoto}
            />
            {fotos.length > 1 && (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-black/[0.03] px-4 py-3 text-sm">
                <span className="mr-auto text-black/60">
                  {ordenen.bezig ? "De foto's worden herkend…" : ordenen.melding || "De volgorde kan automatisch bepaald worden: schuin vooraanzicht, stuur, achterkant, detail."}
                </span>
                {ordenen.vorige && !ordenen.bezig && (
                  <button
                    type="button"
                    className="cursor-pointer font-[650] underline underline-offset-4 hover:text-kobalt"
                    onClick={() => {
                      setFotos(ordenen.vorige!);
                      setOrdenen({ bezig: false, vorige: null, melding: "De vorige volgorde staat terug." });
                    }}
                  >
                    Ongedaan maken
                  </button>
                )}
                <button type="button" disabled={ordenen.bezig} className={cn(knopSecundair, "py-2")} onClick={() => bepaalVolgorde(fotos)}>
                  {ordenen.bezig ? "Bezig…" : "Volgorde automatisch bepalen"}
                </button>
              </div>
            )}
          </Stap>

          <Stap id="basis" nr={2} titel="Basisgegevens" uitleg="Merk en uitvoering vormen samen de naam en de link van de wagen.">
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <div>
                <label htmlFor="w-merk" className={labelKlasse}>Merk <span className="text-vermiljoen">*</span></label>
                <input id="w-merk" name="merk" required maxLength={40} defaultValue={w("merk")} placeholder="BMW" className={veld} />
              </div>
              <div>
                <label htmlFor="w-uitv" className={labelKlasse}>Uitvoering <span className="text-vermiljoen">*</span></label>
                <input id="w-uitv" name="uitvoering" required maxLength={80} defaultValue={w("uitvoering")} placeholder="320d Touring" className={veld} />
              </div>
              <div>
                <label htmlFor="w-kort" className={labelKlasse}>
                  Korte naam <span className="font-normal text-black/45">(optioneel)</span>
                </label>
                <input id="w-kort" name="korteUitvoering" maxLength={30} defaultValue={w("korteUitvoering")} placeholder="320d" className={veld} />
                <p className={hulp}>Het begin van de uitvoering, voor kleine kaartjes.</p>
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

          <Stap id="beschrijving" nr={3} titel="Beschrijving" uitleg="Kort en bondig, ongeveer even lang als bij de andere wagens.">
            <div className="grid gap-4">
              <div>
                <label htmlFor="w-inl" className={labelKlasse}>Openingszin</label>
                <textarea
                  id="w-inl"
                  name="inleiding"
                  rows={2}
                  maxLength={400}
                  defaultValue={w("inleiding")}
                  onInput={(e) => setTeller({ inleiding: e.currentTarget.value.length })}
                  className={veld}
                  placeholder="Sportieve en zuinige plug-in hybride met volledige onderhoudshistoriek."
                />
                <Teller aantal={teller.inleiding} doel={150} />
              </div>
              <div>
                <label htmlFor="w-slot" className={labelKlasse}>Alinea&apos;s</label>
                <textarea id="w-slot" name="slot" rows={5} maxLength={1800} className={veld} defaultValue={bestaand ? (bestaand.slot ?? []).join("\n\n") : `\n\n${STANDAARD_SLOT}`} />
                <p className={hulp}>Laat een lege regel tussen twee alinea&apos;s (max. 3, elk ± 175 tekens).</p>
              </div>
            </div>
          </Stap>

          <Stap id="opties" nr={4} titel="Opties" uitleg="Vink aan wat de wagen heeft, of voeg een nieuwe optie toe.">
            <OptieKiezer
              alle={alleOpties}
              gekozen={opties}
              zetGekozen={(o) => {
                setOpties(o);
                setGewijzigd(true);
              }}
            />
          </Stap>

          <Stap id="technisch" nr={5} titel="Technische gegevens" uitleg="Alles optioneel: wat leeg blijft, verschijnt niet op de website. kW wordt ingevuld op basis van pk.">
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-3">{TECHNISCH.map(invoer)}</div>
          </Stap>

          <Stap id="staat" nr={6} titel="Staat en historiek">
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-3">
              {STAAT.map(invoer)}
              <div className="sm:col-span-3">
                <label htmlFor="w-cp" className={labelKlasse}>Car-Pass-link</label>
                <input id="w-cp" name="carPassUrl" type="url" maxLength={300} defaultValue={w("carPassUrl")} placeholder="https://public.car-pass.be/vhr/…" className={veld} />
              </div>
              <div className="grid gap-2 sm:col-span-3 sm:grid-cols-2">
                {(
                  [
                    ["onderhoudshistoriek", "Volledige onderhoudshistoriek"],
                    ["nietRoker", "Niet-rokerswagen"],
                  ] as const
                ).map(([k, l]) => (
                  <label key={k} className="flex cursor-pointer items-center gap-3 rounded-lg border border-black/10 px-3.5 py-3 text-[0.9375rem] font-[650] hover:border-black/25">
                    <input type="checkbox" name={k} defaultChecked={bestaand?.[k] === true} className="size-[1.125rem] accent-kobalt" />
                    {l}
                  </label>
                ))}
              </div>
            </div>
          </Stap>
        </div>
      </div>

      {/* Vaste balk onderaan: opslaan is altijd binnen handbereik */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 shadow-[0_-12px_30px_-24px_rgb(0_0_0/0.35)] backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
          {probleem && (
            <Melding soort="fout" className="mb-3">
              {probleem}
            </Melding>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <p className="mr-auto text-sm text-black/55" aria-live="polite">
              {gewijzigd ? (
                <span className="inline-flex items-center gap-2 font-[650] text-black">
                  <span aria-hidden="true" className="size-2 rounded-full bg-[#e8a417]" />
                  Niet-opgeslagen wijzigingen
                </span>
              ) : bestaand ? (
                "Geen wijzigingen"
              ) : (
                "Nieuwe wagen"
              )}
              <span className="hidden sm:inline"> · {fotos.length} foto&apos;s · {opties.length} opties</span>
            </p>
            <button type="button" onClick={probeerSluiten} className={knopSecundair}>
              Annuleren
            </button>
            <button type="submit" disabled={Boolean(bezig)} className={knopPrimair}>
              {bezig === "Opslaan…" ? "Opslaan…" : bestaand ? "Opslaan en publiceren" : "Toevoegen en publiceren"}
            </button>
          </div>
        </div>
      </div>

      {vraagSluiten && (
        <Venster titel="Wijzigingen niet opslaan?" sluit={() => setVraagSluiten(false)}>
          <p className="text-[0.9375rem] text-black/60">Je hebt wijzigingen die nog niet opgeslagen zijn. Als je teruggaat, gaan ze verloren.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={sluit} className={knopSecundair}>
              Niet opslaan
            </button>
            <button type="button" onClick={() => setVraagSluiten(false)} className={knopPrimair}>
              Verder bewerken
            </button>
          </div>
        </Venster>
      )}
    </form>
  );
}

function Stap({ id, nr, titel, uitleg, children }: { id: string; nr: number; titel: string; uitleg?: string; children: ReactNode }) {
  return (
    <section id={`stap-${id}`} className="scroll-mt-24 rounded-2xl border border-black/8 bg-white p-5 shadow-[0_12px_40px_-34px_rgb(0_0_0/0.45)] sm:p-7" aria-labelledby={`stap-${id}-titel`}>
      <div className="mb-5">
        <p className="text-xs font-[650] tracking-[0.08em] text-black/40 uppercase">Stap {nr}</p>
        <h2 id={`stap-${id}-titel`} className="mt-0.5 font-display text-xl font-[650] tracking-[-0.01em]">
          {titel}
        </h2>
        {uitleg && <p className="mt-1 text-sm text-black/55">{uitleg}</p>}
      </div>
      {children}
    </section>
  );
}

function Teller({ aantal, doel }: { aantal: number; doel: number }) {
  const te = aantal > doel * 1.4;
  return (
    <p className={cn(hulp, te && "text-vermiljoen")}>
      {aantal} / ± {doel} tekens{te ? " — wat lang" : ""}
    </p>
  );
}

/** Foto's: slepen of kiezen om toe te voegen; slepen of pijltjes om te ordenen; hoofdfoto met één klik */
function FotoVak({
  fotos,
  soorten,
  bezig,
  voegToe,
  verplaats,
  verwijder,
}: {
  fotos: Foto[];
  soorten: Record<string, string>;
  bezig: string;
  voegToe: (l: FileList | File[] | null) => void;
  verplaats: (van: number, naar: number) => void;
  verwijder: (f: Foto) => void;
}) {
  const [erboven, setErboven] = useState(false);
  const sleepVan = useRef<number | null>(null);
  const [doel, setDoel] = useState<number | null>(null);
  const bestandenSlepen = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes("Files");
  const fotoKnop = "grid size-7 cursor-pointer place-items-center rounded-md bg-white/90 text-[0.8125rem] font-[700] text-black shadow-sm hover:bg-white disabled:opacity-30";

  return (
    <div>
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
          "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-6 py-7 text-center transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-kobalt",
          erboven ? "border-kobalt bg-kobalt/5" : "border-black/15 hover:border-black/35 hover:bg-black/[0.02]",
        )}
      >
        <span aria-hidden="true" className="mb-1 grid size-10 place-items-center rounded-full bg-black/5 text-xl text-black/60">
          ↑
        </span>
        <span className="text-[0.9375rem] font-[650]">{bezig || "Sleep foto's hierheen of klik om te kiezen"}</span>
        <span className="text-[0.8125rem] text-black/50">
          JPEG, PNG of WebP · automatisch verkleind · {fotos.length} / {MAX_FOTOS}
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
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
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
                "group relative cursor-grab overflow-hidden rounded-xl bg-black/5 active:cursor-grabbing",
                i === 0 && "ring-2 ring-kobalt ring-offset-2",
                doel === i && "ring-2 ring-vermiljoen ring-offset-2",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={`Foto ${i + 1}`} draggable={false} className="aspect-[4/3] w-full object-cover" />
              <span className={cn("absolute top-2 left-2 rounded-md px-2 py-0.5 text-xs font-[700]", i === 0 ? "bg-kobalt text-white" : "bg-black/60 text-white")}>
                {i === 0 ? "Hoofdfoto" : i + 1}
              </span>
              {soorten[f.id] && (
                <span className="absolute top-2 right-2 rounded-md bg-white/90 px-2 py-0.5 text-[0.6875rem] font-[650] text-black/70">{SOORT_NAAM[soorten[f.id]] ?? soorten[f.id]}</span>
              )}
              {i === 3 && fotos.length > 4 && (
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-2 pt-6 pb-1.5 text-[0.6875rem] font-[650] text-white">
                  Tegel &quot;Meer foto&apos;s bekijken&quot;
                </span>
              )}
              {/* Acties: altijd zichtbaar op aanraakschermen, anders bij aanwijzen */}
              <div className="absolute right-2 bottom-2 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                {i > 0 && (
                  <button type="button" title="Maak hoofdfoto" aria-label={`Foto ${i + 1} als hoofdfoto`} onClick={() => verplaats(i, 0)} className={fotoKnop}>
                    ★
                  </button>
                )}
                <button type="button" title="Naar voren" aria-label={`Foto ${i + 1} naar voren`} disabled={i === 0} onClick={() => verplaats(i, i - 1)} className={fotoKnop}>
                  ←
                </button>
                <button type="button" title="Naar achteren" aria-label={`Foto ${i + 1} naar achteren`} disabled={i === fotos.length - 1} onClick={() => verplaats(i, i + 1)} className={fotoKnop}>
                  →
                </button>
                <button type="button" title="Verwijderen" aria-label={`Foto ${i + 1} verwijderen`} onClick={() => verwijder(f)} className={cn(fotoKnop, "text-vermiljoen")}>
                  ✕
                </button>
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
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-kobalt/10 px-2.5 py-1 text-[0.8125rem] font-[650] text-kobalt hover:bg-[#fdf1ee] hover:text-vermiljoen"
              >
                {o} <span aria-hidden="true">✕</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="overflow-hidden rounded-xl border border-black/12">
        <input
          type="search"
          value={zoek}
          onChange={(e) => setZoek(e.target.value)}
          placeholder="Zoek in de bestaande opties…"
          aria-label="Zoek in de bestaande opties"
          className="w-full border-b border-black/10 bg-black/[0.02] px-3.5 py-2.5 text-[0.9375rem] outline-none focus:bg-white"
        />
        <ul className="grid max-h-72 overflow-y-auto p-1.5 sm:grid-cols-2" aria-label="Bestaande opties">
          {zichtbaar.map((o) => (
            <li key={o}>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-black/[0.035]">
                <input type="checkbox" checked={isGekozen(o)} onChange={() => wissel(o)} className="size-4 shrink-0 accent-kobalt" />
                {o}
              </label>
            </li>
          ))}
          {zichtbaar.length === 0 && <li className="px-2 py-1.5 text-sm text-black/50">Geen bestaande optie gevonden: voeg ze hieronder toe.</li>}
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
        <button type="button" onClick={voegToe} className={cn(knopSecundair, "shrink-0")}>
          Toevoegen
        </button>
      </div>
    </div>
  );
}
