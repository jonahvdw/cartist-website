"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { garantieVan, modelTeken, type Wagen } from "@/data/wagens";
import draaiTempo from "@/data/draai-tempo.json";
import { asset, cn, formatKm, formatPrijs } from "@/lib/utils";
import { Container, Knop, Strepen } from "@/components/ui/basis";

/**
 * AANBODCARROUSEL — de wagens uit ons aanbod onder de hero (naar de tweede screenrecording in /inspiratie).
 *
 * - Elke dia: tekst linksboven, het model ("118i", "330e", "i3") groot achter de wagen, de wagen op een papierwit vlak.
 * - In het midden staat de wagen in zijaanzicht (neus naar links). Tijdens het schuiven draait hij echt mee via de
 *   3D-draairender: de inkomende wagen (rechts) toont schuin zijn neus, de vertrekkende (links) zijn achterkant.
 * - Slepen (muis of vinger), pijltjestoetsen of de streepjes onderaan. Draait ook vanzelf door zolang niemand hem gebruikt.
 * - Oneindige lus vanaf 3 wagens.
 *
 * Frames: 121 per wagen, stappen van 1,5° (000 = vooraanzicht, 060 = zijaanzicht, 120 = achteraanzicht). Meteen laden:
 * het startbeeld en de rustposities (scherp) én een snelle laag (elk 2e frame, 480 px), zodat slepen vanaf het begin
 * vloeiend is; de overige scherpe frames volgen meteen daarna (zie "Frames laden").
 * Ontbreekt een frame nog, dan tekent de carrousel het dichtstbijzijnde frame dat al binnen is.
 *
 * De positie is één getal (`pos`, in dia's). Per dia zet JavaScript `--o` (afstand tot het midden) en `--a` (absolute
 * waarde); alle beweging rekent CSS daaruit (zie "AANBODCARROUSEL" in globals.css). Zo hertekent React niet per frame.
 */
const AUTO_MS = 5000;

const FRAMES = 121;
const ZIJ = 60; // zijaanzicht
const FRAMES_PER_DIA = 60; // één dia = 60 frames = een kwartdraai (90°): rechts recht van voren, links recht van achteren
/** Duur van één dia verder (automatisch, pijltjes, streepjes): traag genoeg om de draai echt te zien */
const OVERGANG_MS = 950; // ms per dia (vlot, maar de draai blijft zichtbaar)
/**
 * Overgang: zacht in en uit volgens een sinus. Piek in het midden ± 1,6× de gemiddelde snelheid (bij de vroegere
 * kubische curve 3×: daar sloeg de draai per schermbeeld meerdere standen over en oogde ze minder vloeiend).
 */
const zacht = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
/** Na het loslaten (al in beweging): meteen vertrekken en zacht uitlopen */
const uitlopen = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Versie van de draaibeelden. Verhogen telkens beelden vervangen worden met dezelfde bestandsnamen (bv. een nieuwe
 * draai van een wagen): anders toont een browser (of de service worker) die de oude al bewaard had, een mengeling van
 * oude en nieuwe standen.
 */
const DRAAI_VERSIE = 12;
const frameUrl = (slug: string, breedte: number, f: number) =>
  asset(`/images/wagens/${slug}/draai/${breedte}/${String(f).padStart(3, "0")}.webp?v=${DRAAI_VERSIE}`);

/**
 * Welk frame hoort bij afstand o tot het midden: rechts (o > 0) de neus, links (o < 0) de achterkant.
 * Altijd één volledig frame (nooit twee door elkaar: dat gaf spookbeelden en geflikker).
 */
/**
 * Frame voor een afstand o tot het midden. Met de tempotabel (src/data/draai-tempo.json, zie scripts/draai-tempo.mjs)
 * volgens de werkelijke draai: sommige reeksen draaien tussen twee standen niet even ver, en elke stand even lang
 * tonen gaf dan haperinkjes. De rustposities (000, 060, 120) blijven exact.
 */
const frameVoor = (o: number, slug?: string) => {
  const t = Math.max(0, Math.min(FRAMES - 1, ZIJ - o * FRAMES_PER_DIA));
  const tabel = slug ? (draaiTempo as Record<string, number[]>)[slug] : undefined;
  if (!tabel || tabel.length !== FRAMES) return Math.round(t);
  // Dichtstbijzijnde stand bij de gevraagde draai (0 → 2)
  const a = t / ZIJ;
  let lo = 0;
  let hi = FRAMES - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (tabel[m] <= a) lo = m;
    else hi = m;
  }
  return a - tabel[lo] <= tabel[hi] - a ? lo : hi;
};

type Beeld = ImageBitmap | HTMLImageElement;
type Render = {
  canvas: HTMLCanvasElement | null;
  /** Scherpe frames (1200 of 720 px): enkel de rustposities en die rond de huidige stand (zie "Frames laden") */
  frames: (Beeld | null)[];
  /** Snelle laag (480 px), elk 2e frame: meteen geladen, zodat slepen vanaf het begin vloeiend is */
  snel: (Beeld | null)[];
  doel: number;
  /** Wat er nu op het canvas staat, bv. "m60" (scherp frame 60) of "s63" (snel frame 63) */
  getekend: string;
};

const SNELLE_STAP = 2; // snelle laag: elk 2e frame (kleinere stapjes zolang de scherpe beelden laden)

export function AanbodCarrousel({ wagens, eyebrow = "Ons aanbod" }: { wagens: Wagen[]; eyebrow?: string }) {
  const n = wagens.length;
  const lus = n >= 3;

  const buhneRef = useRef<HTMLDivElement>(null);
  const sectieRef = useRef<HTMLElement>(null);
  const diaRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sleepRef = useRef<HTMLDivElement>(null);
  const renders = useRef<Render[]>(wagens.map(() => ({ canvas: null, frames: [], snel: [], doel: ZIJ, getekend: "" })));
  /** Vraagt scherpe frames rond stand f van wagen i aan (gezet door het laad-effect) */
  const vraagRef = useRef<((i: number, f: number) => void) | null>(null);
  /** Laadt in rust de scherpe frames voor de volgende overgang (dia k → k + 1) */
  const voorbereidRef = useRef<((k: number) => void) | null>(null);
  /** Stand van elke wagen bij de vorige tekening: enkel scherpe frames aanvragen als een wagen even stilstaat */
  const vorigDoel = useRef<number[]>([]);
  /** Het startbeeld per wagen (zonder JavaScript, en tot het canvas getekend is) */
  const terugvallen = useRef<(HTMLImageElement | null)[]>([]);

  const pos = useRef(0);
  const doel = useRef(0);
  const frame = useRef(0);
  const vorige = useRef(0);
  const sleep = useRef<{ id: number; x: number; start: number; stap: number; v: number; t: number; lx: number; bewogen: boolean } | null>(null);
  /** Waar de vinger/muis de carrousel wil hebben; de weergave volgt dit per schermframe (licht gedempt) */
  const sleepDoel = useRef(0);
  const zojuistGesleept = useRef(false);
  /** Lopende overgang (niet bij slepen): van → naar over duur ms */
  const overgang = useRef<{ van: number; naar: number; start: number; duur: number; uit?: boolean } | null>(null);
  const rustig = useRef(false);
  const pauze = useRef({ hover: false, focus: false, zichtbaar: false });
  /** Tijdstip van de laatste wissel (automatisch of handmatig): het doordraaien telt vanaf daar */
  const laatsteWissel = useRef(0);

  const [actief, setActief] = useState(0);
  const [bezig, setBezig] = useState(false);

  /** Afstand van dia i tot het midden, in dia's (met lus: tussen −n/2 en n/2) */
  const afstand = useCallback(
    (i: number, p: number) => {
      const d = i - p;
      return lus ? ((((d + n / 2) % n) + n) % n) - n / 2 : d;
    },
    [lus, n],
  );

  /**
   * Tekent voor dia i het gevraagde frame. Voorkeur: het scherpe frame; is dat er nog niet, dan het frame (scherp of
   * uit de snelle laag) dat het dichtst bij de gevraagde stand ligt. Zo draait de wagen vanaf het begin vloeiend.
   */
  const tekenFrame = useCallback((i: number) => {
    const r = renders.current[i];
    const ctx = r?.canvas?.getContext("2d");
    if (!r || !r.canvas || !ctx) return;
    const dichtste = (lijst: (Beeld | null)[]) => {
      for (let d = 0; d < FRAMES; d++) {
        if (lijst[r.doel - d]) return r.doel - d;
        if (lijst[r.doel + d]) return r.doel + d;
      }
      return -1;
    };
    // Scherp frame van deze stand nog niet in het geheugen en de wagen staat even stil (bv. vasthouden tijdens het
    // slepen): aanvragen, met de buren erbij. Tijdens de beweging niet: dan vult de snelle laag de gaten (anders werden
    // bij elke overgang honderden beelden geladen en meteen weer weggegooid).
    if (!r.frames[r.doel] && vorigDoel.current[i] === r.doel) vraagRef.current?.(i, r.doel);
    vorigDoel.current[i] = r.doel;
    const m = dichtste(r.frames);
    const sn = dichtste(r.snel);
    let sleutel = "";
    let beeld: Beeld | null = null;
    if (m >= 0 && (sn < 0 || Math.abs(m - r.doel) <= Math.abs(sn - r.doel))) {
      sleutel = `m${m}`;
      beeld = r.frames[m];
    } else if (sn >= 0) {
      sleutel = `s${sn}`;
      beeld = r.snel[sn];
    }
    if (!beeld || sleutel === r.getekend) return;
    const { width: w, height: h } = r.canvas;
    ctx.clearRect(0, 0, w, h);
    // Scherpe frames zijn al op de maat van het tekenvlak uitgepakt: één kopie zonder schalen. Enkel de snelle laag
    // (480 px) wordt nog geschaald, met een zachte filter.
    if (beeld.width === w && beeld.height === h) ctx.drawImage(beeld, 0, 0);
    else {
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(beeld, 0, 0, w, h);
    }
    r.getekend = sleutel;
    r.canvas.dataset.klaar = "";
  }, []);

  const tekenen = useCallback(() => {
    diaRefs.current.forEach((el, i) => {
      if (!el) return;
      const o = afstand(i, pos.current);
      // Enkel op de onderdelen die --o/--a gebruiken (zie "AANBODCARROUSEL" in globals.css), niet op de hele dia: zo
      // hoeft de browser bij elk beeld niet alles in de dia (o.a. de tekst van de infokaart) opnieuw na te kijken
      const sleutel = el as HTMLElement & { _delen?: HTMLElement[] };
      sleutel._delen ??= Array.from(el.querySelectorAll<HTMLElement>(".ac-info, .ac-podium, .ac-teken, .ac-wagen, .ac-schaduw"));
      const os = o.toFixed(4), as = Math.abs(o).toFixed(4);
      for (const d of sleutel._delen) {
        d.style.setProperty("--o", os);
        d.style.setProperty("--a", as);
      }
      // Ver buiten beeld (o.a. de sprong in de lus): verbergen
      el.style.visibility = Math.abs(o) > 1.45 ? "hidden" : "";
      renders.current[i].doel = frameVoor(o, wagens[i]?.slug);
      tekenFrame(i);
    });
    const nu = (((Math.round(pos.current) % n) + n) % n) || 0;
    setActief((a) => (a === nu ? a : nu));
  }, [afstand, n, tekenFrame, wagens]);

  const lopen = useCallback(() => {
    cancelAnimationFrame(frame.current);
    vorige.current = performance.now();
    const tik = (t: number) => {
      const dt = Math.min(64, t - vorige.current);
      vorige.current = t;
      const og = overgang.current;
      if (sleep.current) {
        overgang.current = null;
        // Per schermframe naar de vinger toe: gelijkmatig, ook als muisgebeurtenissen onregelmatig binnenkomen
        const verschil = sleepDoel.current - pos.current;
        pos.current = Math.abs(verschil) < 0.0005 ? sleepDoel.current : pos.current + verschil * (1 - Math.exp(-dt / 40));
      } else if (og && !rustig.current) {
        const k = Math.min(1, (t - og.start) / og.duur);
        pos.current = k >= 1 ? og.naar : og.van + (og.naar - og.van) * (og.uit ? uitlopen(k) : zacht(k));
        if (k >= 1) overgang.current = null;
      } else {
        // Na het loslaten: uitbollen naar de dichtste dia
        const verschil = doel.current - pos.current;
        if (rustig.current || Math.abs(verschil) < 0.0008) pos.current = doel.current;
        else pos.current += verschil * (1 - Math.exp(-dt / 220));
      }
      tekenen();
      if (sleep.current || pos.current !== doel.current) frame.current = requestAnimationFrame(tik);
      // In rust: alvast de scherpe frames voor de volgende overgang klaarzetten
      else voorbereidRef.current?.(Math.round(pos.current));
    };
    frame.current = requestAnimationFrame(tik);
  }, [tekenen]);

  /** Naar dia `nieuw`. Standaard met een vaste, zachte overgang; na slepen (`uitbollen`) volgt hij de vinger verder. */
  const gaNaar = useCallback(
    (nieuw: number, uitbollen = false) => {
      // Altijd op een hele dia eindigen: de wagen staat na elke overgang of veeg precies in het midden
      const geheel = Math.round(nieuw);
      doel.current = lus ? geheel : Math.max(0, Math.min(n - 1, geheel));
      laatsteWissel.current = performance.now();
      const afstandDias = Math.abs(doel.current - pos.current);
      overgang.current =
        afstandDias < 0.001
          ? null
          : uitbollen
            ? // Na een veeg: vlot en beslist naar het midden (vroeger een trage naloop die soms leek te blokkeren)
              { van: pos.current, naar: doel.current, start: performance.now(), duur: Math.max(280, Math.min(750, 750 * afstandDias)), uit: true }
            : { van: pos.current, naar: doel.current, start: performance.now(), duur: Math.min(2200, OVERGANG_MS * Math.max(0.5, afstandDias)) };
      lopen();
    },
    [lopen, lus, n],
  );

  /** Naar dia i via de kortste weg (ook door de lus) */
  const toon = (i: number) => gaNaar(doel.current + afstand(i, doel.current));

  // Beperk beweging + eerste tekening
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const bij = () => (rustig.current = mq.matches);
    bij();
    mq.addEventListener("change", bij);
    tekenen();
    return () => {
      mq.removeEventListener("change", bij);
      cancelAnimationFrame(frame.current);
    };
  }, [tekenen]);

  /*
   * Frames laden, zodat elke wagen meteen klopt:
   * 1. Zodra de pagina geladen is (ook vóór de carrousel in beeld is): per wagen het frame van zijn startpositie, en
   *    daarna voor alle wagens de drie rustposities — recht van voren (000, rechts), zijaanzicht (060, midden), recht van
   *    achteren (120, links). Zo staat elke wagen bij het laden én na elke overgang meteen juist.
   *    Daarna de snelle laag: elk 2e frame op 480 px, zodat slepen meteen vloeiend is.
   * 2. Zodra de carrousel in de buurt komt: scherpe frames op aanvraag rond de stand die je ziet, met een vaste
   *    geheugenlimiet (48 op gsm, 120 op desktop, plus de rustposities).
   * De breedte (1200 of 720) volgt het startbeeld dat de browser al koos, zodat die beelden uit de cache komen.
   */
  useEffect(() => {
    const sectie = sectieRef.current;
    if (!sectie || n === 0) return;
    let gestopt = false;
    const canvas0 = renders.current[0].canvas;
    /*
     * Tekenvlak op precies de maat waarop de wagen getoond wordt (max. 2× de schermpunten, max. 1200 px), en de
     * kleinste beeldreeks die minstens zo breed is (720, 960 of 1200). De beelden worden op die maat uitgepakt
     * (buiten de hoofdtaak), zodat tekenen per stand één kopie is zonder schalen. Voorheen kreeg een gsm de 720-reeks
     * op een tekenvlak van 720 px terwijl de wagen ± 780–1170 schermpixels breed staat: zacht uitgerekt.
     */
    const getoond = canvas0?.clientWidth || sectie.clientWidth;
    const vlak = Math.round(Math.max(480, Math.min(1200, getoond * Math.min(2, window.devicePixelRatio || 1))));
    const breedte = [720, 960, 1200].find((b) => b >= vlak) ?? 1200;
    const vlakHoog = Math.round((vlak * 600) / 1600);
    // Canvasformaat instellen. Let op: een canvas van formaat veranderen maakt het leeg; daarom meteen opnieuw tekenen
    // met wat al geladen is (anders bleef de wagen onzichtbaar tot je de carrousel aanraakte, bv. wanneer deze code
    // een tweede keer draait).
    renders.current.forEach((r, i) => {
      if (!r.canvas) return;
      if (r.canvas.width !== vlak || r.canvas.height !== vlakHoog) {
        r.canvas.width = vlak;
        r.canvas.height = vlakHoog;
        r.getekend = "";
        delete r.canvas.dataset.klaar;
      }
      tekenFrame(i);
    });

    const laad = (i: number, f: number, snel = false) =>
      new Promise<void>((klaar) => {
        const lijst = snel ? renders.current[i].snel : renders.current[i].frames;
        if (gestopt) return klaar();
        if (lijst[f]) {
          tekenFrame(i);
          return klaar();
        }
        const url = frameUrl(wagens[i].slug, snel ? 480 : breedte, f);
        // Uitpakken buiten de hoofdtaak (zoals de onderhoud-hero): het bestand ophalen en als ImageBitmap uitpakken,
        // scherpe frames meteen op de maat van het tekenvlak. Zonder ondersteuning: de oude weg via een <img>.
        const viaImg = () =>
          new Promise<Beeld>((ok, mis) => {
            const img = new Image();
            img.decoding = "async";
            img.src = url;
            img
              .decode()
              .then(() => ("createImageBitmap" in window ? createImageBitmap(img).catch(() => img) : img))
              .then(ok, mis);
          });
        const uitpakken = (): Promise<Beeld> =>
          "createImageBitmap" in window
            ? fetch(url)
                .then((res) => {
                  if (!res.ok) throw new Error(String(res.status));
                  return res.blob();
                })
                .then((blob) =>
                  snel
                    ? createImageBitmap(blob)
                    : createImageBitmap(blob, { resizeWidth: vlak, resizeHeight: vlakHoog, resizeQuality: "high" }).catch(() =>
                        createImageBitmap(blob),
                      ),
                )
                .catch(viaImg)
            : viaImg();
        uitpakken()
          .then((beeld) => {
            if (gestopt) return;
            lijst[f] = beeld;
            tekenFrame(i);
          })
          .catch(() => {})
          .finally(klaar);
      });

    const werkers = (rij: [number, number][], aantal: number, snel = false) =>
      Promise.all(
        Array.from({ length: aantal }, async () => {
          while (!gestopt && rij.length) {
            const [i, f] = rij.shift()!;
            await laad(i, f, snel);
          }
        }),
      );

    // Snelle laag: elk 2e frame van elke wagen (480 px), meteen en tegelijk met de startframes
    const snelleRij: [number, number][] = [];
    for (let f = 0; f < FRAMES; f += SNELLE_STAP) wagens.forEach((_, i) => snelleRij.push([i, f]));

    // 1. Startframes en rustposities
    const eerst: [number, number][] = [];
    const gepland = new Set<string>();
    const plan = (i: number, f: number) => {
      const k = `${i}|${f}`;
      if (gepland.has(k)) return;
      gepland.add(k);
      eerst.push([i, f]);
    };
    wagens.forEach((_, i) => plan(i, renders.current[i].doel));
    for (const f of [ZIJ, 0, FRAMES - 1]) wagens.forEach((_, i) => plan(i, f));

    // 2. Scherpe frames op aanvraag, met een vaste geheugenlimiet.
    //    Voorheen werden alle 121 scherpe frames van elke wagen geladen en gedecodeerd bijgehouden (± 640 beelden:
    //    ± 430 MB op gsm, ± 1 GB op desktop). Safari op iPhone sluit en herlaadt een pagina met zoveel geheugen; dat
    //    gebeurde tijdens het scrollen. Nu: de rustposities (hierboven) blijven altijd, en verder enkel de frames rond
    //    de stand die je ziet. Wat het verst van de huidige stand ligt, wordt vrijgegeven zodra de limiet bereikt is.
    //    Tijdens het draaien vult de snelle laag (elk 2e frame) de gaten, zodat de wagen vloeiend blijft draaien.
    // Ruimte voor de rustposities + één volledige overgang (2 wagens × 61 frames) + wat marge
    const BUDGET = breedte <= 720 ? 150 : 170;
    /** Frames voor de volgende overgang: niet opruimen tot de carrousel weer ergens anders in rust staat */
    let voorkeur = new Set<string>();
    const alleRenders = renders.current;
    const beschermd = new Set(gepland);
    const gevraagd = new Set<string>();
    const wachtrij: [number, number][] = [];
    let lopend = 0;
    let mag = false;
    const geladen = () => {
      let tal = 0;
      renders.current.forEach((r) => r.frames.forEach((b) => b && tal++));
      return tal;
    };
    const ruimOp = () => {
      let teVeel = geladen() - BUDGET;
      if (teVeel <= 0) return;
      const kandidaten: [number, number, number][] = [];
      renders.current.forEach((r, i) =>
        r.frames.forEach((b, f) => {
          const k = `${i}|${f}`;
          if (b && !beschermd.has(k) && !voorkeur.has(k)) kandidaten.push([Math.abs(f - r.doel), i, f]);
        }),
      );
      kandidaten.sort((a, b) => b[0] - a[0]);
      for (const [, i, f] of kandidaten) {
        if (teVeel-- <= 0) break;
        const b = renders.current[i].frames[f];
        if (b && "close" in b) b.close();
        renders.current[i].frames[f] = null;
        gevraagd.delete(`${i}|${f}`);
      }
    };
    const pomp = () => {
      while (mag && !gestopt && lopend < 4 && wachtrij.length) {
        // Laatst aangevraagd eerst: dat is de stand die nu in beeld is
        const [i, f] = wachtrij.pop()!;
        if (renders.current[i].frames[f]) continue;
        lopend++;
        laad(i, f).finally(() => {
          lopend--;
          ruimOp();
          pomp();
        });
      }
    };
    vraagRef.current = (i, f) => {
      if (!mag) return;
      for (const d of [5, -5, 4, -4, 3, -3, 2, -2, 1, -1, 0]) {
        const g = Math.max(0, Math.min(FRAMES - 1, f + d));
        const k = `${i}|${g}`;
        if (gevraagd.has(k) || renders.current[i].frames[g]) continue;
        gevraagd.add(k);
        wachtrij.push([i, g]);
      }
      // Oude aanvragen die niet meer nodig zijn, niet eindeloos laten aangroeien
      if (wachtrij.length > 200) wachtrij.splice(0, wachtrij.length - 200).forEach(([a, b]) => gevraagd.delete(`${a}|${b}`));
      pomp();
    };
    // Volgende overgang (dia k → k + 1): de huidige wagen draait van zijaanzicht (060) naar achteraanzicht (120), de
    // volgende van vooraanzicht (000) naar zijaanzicht (060). Die frames in de volgorde waarin ze nodig zijn.
    let voorbereid = NaN;
    voorbereidRef.current = (k) => {
      if (k === voorbereid) return;
      const nu = ((k % n) + n) % n;
      const volgende = (nu + 1) % n;
      // Snelle laag: eerst wat de overgangen vanaf deze stand nodig hebben, in de volgorde waarin ze getoond worden
      // (vooruit: deze wagen 060 → 120 en de volgende 000 → 060; achteruit: deze 060 → 000 en de vorige 120 → 060).
      // Anders bleef de draai bij een vroege veeg even hangen tot de frames van die wagen aan de beurt waren.
      const vorige = (nu - 1 + n) % n;
      const volgorde = new Map<string, number>();
      for (let t = 0; t <= FRAMES_PER_DIA; t++) {
        for (const [i, f] of [
          [nu, ZIJ + t],
          [volgende, ZIJ - FRAMES_PER_DIA + t],
          [nu, ZIJ - t],
          [vorige, ZIJ + FRAMES_PER_DIA - t],
        ] as const) {
          const k2 = `${i}|${f}`;
          if (!volgorde.has(k2)) volgorde.set(k2, volgorde.size);
        }
      }
      const rang = ([i, f]: [number, number]) => volgorde.get(`${i}|${f}`) ?? Infinity;
      snelleRij.sort((a, b) => rang(a) - rang(b));
      if (!mag) return;
      voorbereid = k;
      voorkeur = new Set();
      const rij: [number, number][] = [];
      for (let t = 1; t <= FRAMES_PER_DIA; t++) {
        rij.push([nu, Math.min(FRAMES - 1, ZIJ + t)], [volgende, Math.max(0, ZIJ - FRAMES_PER_DIA + t)]);
      }
      for (const [i, f] of rij) voorkeur.add(`${i}|${f}`);
      // Achterstevoren in de wachtrij: pop() neemt dan eerst de frames van het begin van de overgang
      for (const [i, f] of rij.reverse()) {
        const key = `${i}|${f}`;
        if (gevraagd.has(key) || renders.current[i].frames[f]) continue;
        gevraagd.add(key);
        wachtrij.push([i, f]);
      }
      ruimOp();
      pomp();
    };

    // Volgorde (de hero bovenaan gaat altijd voor):
    // a. pas wanneer de pagina zelf geladen is: de startframes en rustposities, daarna de snelle laag;
    // b. scherpe frames op aanvraag pas wanneer de carrousel in de buurt komt (een half scherm vooraf).
    const naLaden = new Promise<void>((klaar) => {
      if (document.readyState === "complete") return klaar();
      window.addEventListener("load", () => klaar(), { once: true });
    });
    let waarnemer: IntersectionObserver | null = null;
    const inDeBuurt = new Promise<void>((klaar) => {
      waarnemer = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          waarnemer?.disconnect();
          klaar();
        },
        { rootMargin: "50% 0px" },
      );
      waarnemer.observe(sectie);
    });
    naLaden
      .then(() => werkers(eerst, 4))
      .then(() => werkers(snelleRij, 6, true));
    Promise.all([naLaden, inDeBuurt]).then(() => {
      mag = true;
      voorbereidRef.current?.(Math.round(pos.current));
    });

    return () => {
      gestopt = true;
      vraagRef.current = null;
      voorbereidRef.current = null;
      // Geheugen meteen vrijgeven (niet wachten op de opruimer van de browser)
      alleRenders.forEach((r) => {
        for (const lijst of [r.frames, r.snel])
          lijst.forEach((b, f) => {
            if (b && "close" in b) b.close();
            lijst[f] = null;
          });
        r.getekend = "";
      });
      (waarnemer as IntersectionObserver | null)?.disconnect();
    };
  }, [n, tekenFrame, wagens]);

  // Vanzelf doordraaien: altijd (ook met de muis erboven), AUTO_MS na de laatste wissel. Enkel niet tijdens het slepen,
  // als de sectie niet in beeld is, het tabblad verborgen is of bij "beperk beweging".
  useEffect(() => {
    if (n < 2) return;
    const sectie = sectieRef.current;
    if (!sectie) return;
    const waarnemer = new IntersectionObserver(([e]) => (pauze.current.zichtbaar = e.isIntersecting), { threshold: 0.25 });
    waarnemer.observe(sectie);
    laatsteWissel.current = performance.now();
    const klok = window.setInterval(() => {
      const p = pauze.current;
      if (sleep.current) laatsteWissel.current = performance.now();
      if (!p.zichtbaar || sleep.current || rustig.current || document.hidden) return;
      if (performance.now() - laatsteWissel.current < AUTO_MS) return;
      if (!lus && Math.round(doel.current) >= n - 1) gaNaar(0);
      else gaNaar(Math.round(doel.current) + 1);
    }, 250);
    return () => {
      waarnemer.disconnect();
      window.clearInterval(klok);
    };
  }, [gaNaar, lus, n]);

  // ——— Slepen ———
  const interactief = (doelEl: EventTarget | null) => !!(doelEl as HTMLElement | null)?.closest("a, button, .ac-infokaart");

  const neer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (n < 2 || e.button !== 0 || interactief(e.target)) return;
    const buhne = buhneRef.current!;
    const stap = parseFloat(getComputedStyle(buhne).getPropertyValue("--stap")) * buhne.clientWidth || buhne.clientWidth;
    sleep.current = { id: e.pointerId, x: e.clientX, start: pos.current, stap, v: 0, t: performance.now(), lx: e.clientX, bewogen: false };
    sleepDoel.current = pos.current;
    try {
      buhne.setPointerCapture(e.pointerId);
    } catch {
      // Pointer al weg (bv. heel korte tik): slepen werkt ook zonder capture
    }
    setBezig(true);
    lopen();
  };

  const beweeg = (e: React.PointerEvent<HTMLDivElement>) => {
    // Sleep-bolletje volgt de muis
    const bol = sleepRef.current;
    if (bol && e.pointerType === "mouse") {
      const r = buhneRef.current!.getBoundingClientRect();
      bol.style.translate = `${e.clientX - r.left}px ${e.clientY - r.top}px`;
      bol.dataset.zichtbaar = interactief(e.target) ? "nee" : "ja";
    }
    const s = sleep.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 6) s.bewogen = true;
    let p = s.start - dx / s.stap;
    if (!lus) {
      // Elastisch voorbij het begin of einde
      if (p < 0) p = p / 3;
      if (p > n - 1) p = n - 1 + (p - (n - 1)) / 3;
    }
    sleepDoel.current = p;
    const t = performance.now();
    const dt = t - s.t;
    if (dt > 0) s.v = 0.8 * (-(e.clientX - s.lx) / s.stap / dt) + 0.2 * s.v;
    s.t = t;
    s.lx = e.clientX;
  };

  const los = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = sleep.current;
    if (!s || s.id !== e.pointerId) return;
    sleep.current = null;
    setBezig(false);
    zojuistGesleept.current = s.bewogen;
    // Een vlugge veeg gaat één dia verder, ook als je niet over de helft sleepte
    const geworpen = sleepDoel.current + Math.max(-0.6, Math.min(0.6, s.v * 220));
    // Hoogstens één dia verder dan waar je begon (vanaf de dichtste hele dia: begon je te vegen tijdens een overgang,
    // dan bleef de wagen vroeger soms tussen twee plaatsen hangen)
    const vanaf = Math.round(s.start);
    gaNaar(Math.max(vanaf - 1, Math.min(vanaf + 1, Math.round(geworpen))), true);
  };

  if (n === 0) return null;

  return (
    <section
      ref={sectieRef}
      aria-roledescription="carrousel"
      aria-label="Ons aanbod"
      className="aanbod-carrousel relative isolate overflow-hidden bg-papier text-black"
      onKeyDown={(e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        gaNaar(Math.round(doel.current) + (e.key === "ArrowRight" ? 1 : -1));
      }}
      onFocus={() => (pauze.current.focus = true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) pauze.current.focus = false;
      }}
    >
      <div
        ref={buhneRef}
        className={cn("ac-buhne relative", n > 1 && "ac-sleepbaar", bezig && "ac-bezig")}
        onPointerDown={neer}
        onPointerMove={beweeg}
        onPointerUp={los}
        onPointerCancel={los}
        // Vangt de browser de aanraking over (bv. om verticaal te scrollen): toch netjes naar het midden
        onLostPointerCapture={los}
        onPointerEnter={() => (pauze.current.hover = true)}
        onPointerLeave={() => {
          pauze.current.hover = false;
          if (sleepRef.current) sleepRef.current.dataset.zichtbaar = "nee";
        }}
        onClickCapture={(e) => {
          // Een sleepbeweging die op een link eindigt, opent die link niet
          if (zojuistGesleept.current) {
            e.preventDefault();
            e.stopPropagation();
            zojuistGesleept.current = false;
          }
        }}
      >
        {wagens.map((w, i) => {
          const o0 = afstand(i, 0);
          const naam = `${w.merk} ${w.uitvoering}`;
          return (
            <div
              key={w.slug}
              ref={(el) => {
                diaRefs.current[i] = el;
              }}
              role="group"
              aria-roledescription="dia"
              aria-label={`${i + 1} van ${n}: ${naam}`}
              aria-hidden={i !== actief || undefined}
              {...(i !== actief ? { inert: true } : {})}
              className="ac-dia"
              style={{ "--o": o0, "--a": Math.abs(o0), visibility: Math.abs(o0) > 1.45 ? "hidden" : undefined } as CSSProperties}
            >
              {/* Infokaart links van de wagen (desktop): vervaagt en schuift licht mee tijdens het doorschuiven */}
              <Container className="ac-info pointer-events-none absolute inset-x-0 bottom-[15%] hidden lg:block">
                <InfoKaart wagen={w} className="pointer-events-auto w-[19rem]" />
              </Container>

              {/* Podium: model + wagen, schuiven samen */}
              <div className="ac-podium" aria-hidden="true">
                <p className="ac-teken">{modelTeken(w)}</p>
                <div className="ac-wagen">
                  <div className="ac-schaduw" />
                  {/* Startbeeld in de juiste stand (zonder JavaScript, of tot het canvas getekend is): meteen laden */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    ref={(el) => {
                      terugvallen.current[i] = el;
                    }}
                    src={frameUrl(w.slug, 1200, frameVoor(o0, w.slug))}
                    srcSet={`${frameUrl(w.slug, 720, frameVoor(o0, w.slug))} 720w, ${frameUrl(w.slug, 960, frameVoor(o0, w.slug))} 960w, ${frameUrl(w.slug, 1200, frameVoor(o0, w.slug))} 1200w`}
                    sizes="(min-width: 1024px) min(54vw, 58rem), 100vw"
                    alt=""
                    width={1200}
                    height={450}
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    className="ac-terugval"
                  />
                  <canvas
                    ref={(el) => {
                      renders.current[i].canvas = el;
                    }}
                    className="ac-canvas"
                  />
                </div>
              </div>
            </div>
          );
        })}

        {/* Kop van de sectie (blijft staan) + bediening */}
        <Container className="pointer-events-none absolute inset-x-0 top-0 z-10 pt-10 text-center lg:pt-14">
          <p className="t-bovenlabel flex items-center justify-center gap-3 text-link">
            <Strepen className="h-3.5 w-[17px] shrink-0" />
            {eyebrow}
          </p>
          <h2 className="t-h2 mt-3 text-balance hyphens-auto">Tweedehandswagens in de spotlight</h2>
        </Container>

        {n > 1 && (
          <Container className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-6 pb-6 lg:pb-10">
            <div className="flex items-center gap-1">
              {wagens.map((w, i) => (
                <button
                  key={w.slug}
                  type="button"
                  onClick={() => toon(i)}
                  aria-label={`Toon ${w.merk} ${w.uitvoering}`}
                  aria-current={i === actief || undefined}
                  className="group/streep flex h-11 w-10 cursor-pointer items-center"
                >
                  <span
                    className={cn(
                      "block h-0.5 w-full transition-colors duration-300",
                      i === actief ? "bg-vermiljoen" : "bg-black/20 group-hover/streep:bg-black/50",
                    )}
                  />
                </button>
              ))}
            </div>
            <Link
              href="/aanbod/"
              className="group/sec t-klein inline-flex min-h-11 items-center gap-1.5 font-[650]"
            >
              <span className="underline decoration-1 underline-offset-4 group-hover/sec:decoration-2">Volledig aanbod</span>
              <span aria-hidden="true" className="inline-block no-underline transition-transform duration-150 group-hover/sec:translate-x-[3px]">
                →
              </span>
            </Link>
          </Container>
        )}

        {/* "Sleep"-bolletje dat de muis volgt (enkel bij een muis) */}
        {n > 1 && (
          <div ref={sleepRef} aria-hidden="true" className="ac-sleep" data-zichtbaar="nee">
            <span>Sleep</span>
          </div>
        )}
      </div>

      {/* Gsm en tablet: de infokaart van de getoonde wagen onder de wagen */}
      <Container className="pb-10 lg:hidden">
        <InfoKaart wagen={wagens[actief]} />
      </Container>
    </section>
  );
}

/**
 * INFOKAART — de belangrijkste gegevens van de wagen, in lichtblauw (cyaan) met een premium, doorschijnend vlak.
 * Vaste rijen, zodat elke kaart er hetzelfde uitziet. Wat nog niet gekend is in src/data/wagens.ts staat er als
 * "Op aanvraag". Garantie: enkel de duur, standaard 12 maanden (zie garantieVan in src/data/wagens.ts).
 * Elke kaart heeft dezelfde rijen en elke waarde staat op één regel, zodat alle kaarten even groot zijn.
 */
function InfoKaart({ wagen, className }: { wagen: Wagen; className?: string }) {
  const onbekend = "Op aanvraag";
  const rijen = [
    { label: "Kilometerstand", waarde: wagen.kilometerstand !== undefined ? `${formatKm(wagen.kilometerstand)} km` : onbekend },
    { label: "Eerste inschrijving", waarde: wagen.eersteInschrijving ?? (wagen.bouwjaar ? String(wagen.bouwjaar) : onbekend) },
    // Batterij (elektrisch) bij de brandstof, zodat elke kaart dezelfde rijen heeft en even groot is
    {
      label: "Brandstof",
      waarde: wagen.brandstof
        ? [wagen.brandstof, wagen.batterij?.replace(/\s*\(.*\)$/, "")].filter(Boolean).join(" · ")
        : onbekend,
    },
    { label: "Transmissie", waarde: wagen.transmissie ?? onbekend },
    { label: "Opties", waarde: wagen.opties.length > 0 ? `${wagen.opties.length} ${wagen.opties.length === 1 ? "optie" : "opties"}` : onbekend },
    { label: "Garantie", waarde: garantieVan(wagen) },
  ];
  const embleem = merkEmbleem(wagen.merk);
  return (
    <div className={cn("ac-infokaart rounded-2xl p-5 text-black", className)}>
      {/* Titel: embleem + merk en model */}
      <div className="flex items-center gap-3">
        {embleem?.soort === "svg" && (
          // Draaiend embleem (zelfde SVG-animatie als in de hero van onderhoud & herstellingen);
          // bij "beperk beweging" het stilstaande vooraanzicht
          <picture className="size-9 shrink-0">
            <source media="(prefers-reduced-motion: reduce)" srcSet={embleem.stil} />
            {/* Gsm/tablet: het stilstaande embleem (de draaiende animatie kost op gsm te veel) */}
            <source media="(hover: none), (pointer: coarse)" srcSet={embleem.stil} />
            <img src={embleem.draai} alt="" width={36} height={36} loading="lazy" decoding="async" draggable={false} className="block size-full" />
          </picture>
        )}
        <h3
          title={`${wagen.merk} ${wagen.uitvoering}`}
          className="min-w-0 truncate font-display text-[1.375rem] leading-tight font-[650] tracking-[-0.015em]"
        >
          {wagen.merk} {wagen.korteUitvoering ?? wagen.uitvoering}
        </h3>
      </div>
      {wagen.prijs !== undefined && <p className="t-prijs mt-2">{formatPrijs(wagen.prijs)}</p>}

      <dl className="mt-3 grid sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-1">
        {rijen.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-4 border-b border-white/70 py-1.5">
            <dt className="t-klein shrink-0 text-tekst-2">{r.label}</dt>
            {/* Altijd één regel: elke kaart even groot */}
            <dd className={cn("t-klein truncate text-right font-[650]", r.waarde === onbekend && "font-normal text-tekst-2 italic")}>{r.waarde}</dd>
          </div>
        ))}
      </dl>

      <Knop href={`/aanbod/${wagen.slug}/`} className="mt-4" klein>
        Bekijk deze wagen
      </Knop>
    </div>
  );
}

/** Embleem van het merk naast de titel van de wagen (enkel waar we een logo van hebben) */
function merkEmbleem(merk: string): { soort: "svg"; draai: string; stil: string } | undefined {
  const m = merk.toUpperCase();
  if (m === "BMW")
    return {
      soort: "svg",
      draai: asset("/logo/emblemen/BMW-360.svg"),
      stil: asset("/logo/emblemen/BMW.svg"),
    };
  return undefined;
}
