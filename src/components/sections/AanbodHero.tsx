"use client";

import { useEffect, useRef, type CSSProperties, type ComponentType } from "react";
import { asset } from "@/lib/utils";
import { aanbodBandPatch, aanbodOpdruk, aanbodStanden } from "@/data/aanbod-04";
import { ScrollWijzer } from "@/components/ui/ScrollWijzer";
import { IconAttest, IconGlans, IconSchild, IconSleutel, IconWeg } from "@/components/ui/Icons";

/**
 * Hero van de aanbodpagina:
 *
 * EÉN VEEG / ÉÉN SCROLL: de hero is één scherm hoog. De eerste veeg, scrollbeweging of pijltoets naar beneden (met de
 * hero bovenaan) start de hele reeks hieronder; die speelt vanzelf af (± 2,8 s, met de finale ± 4,5 s) en het
 * scrollen staat zolang stil.
 *
 * 1. Beginbeeld + zoom ("Cartist 04" uit de map Hero Aanbod): de zwarte BMW Alpina met de CARTIST-opdruk op de
 *    voorruit tussen twee groene MINI Cabrio's. Eén scherpe foto (5440×3060) waarop de camera
 *    vloeiend inzoomt (192 standen, geïnterpoleerd) tot enkel de vectoropdruk overblijft, die uitdooft naar zwart.
 *    Ranke titel bovenaan, klein zinnetje onderaan; die vervagen zodra de zoom begint.
 * 2. Daarna: een statement in het midden. Eén voor één komen de USP's (kwaliteitslabel) tevoorschijn als glazen
 *    blauwe kaarten met een passend icoon, in een ronde rond de tekst die langzaam meedraait.
 *    Op gsm komen de kaarten onder elkaar onder het statement.
 * 3. Finale (automatisch zodra de vijfde kaart staat): het statement verdwijnt, de USP-kaarten vallen als blokken naar
 *    onderen, elk op hun plaats in een rij; daarna zoomt het beeld terug uit naar de BMW en de MINI's en komt de
 *    titel terug. De rij loopt vanzelf van rechts naar links. Tijdens de finale kan je niet verder scrollen.
 *    De hero krimpt bij de start tot één scherm (de
 *    scrollpositie schuift mee, er verspringt niets) en de animatie speelt niet opnieuw af, tot de pagina herladen wordt.
 *
 * Beelden: public/images/aanbod-hero/{poster,klein,groot}.webp. Wie minder beweging wil (toestelinstelling),
 * krijgt het beginbeeld en de kaarten gewoon eronder.
 */
const MAP = "/images/aanbod-hero";
/** Deel van de scroll waarin de zoom afspeelt */
const ZOOM_EINDE = 0.45;
/**
 * Waar de reeks stopt: net nadat de vijfde USP-kaart volledig staat (start 0.51 + 4 × 0.066 + 0.07 ≈ 0.844).
 * Daar start de finale (automatisch, op tijd).
 */
const SCROLL_EINDE = 0.85;
/** Duur van de reeks (zoom, statement, kaarten) na de eerste veeg of scroll, vóór de finale */
const AFSPEEL_DUUR = 2800;

/**
 * Is de animatie al eens helemaal afgespeeld? Bewust in het geheugen (niet in sessionStorage): wie terugkomt via een
 * link of de terugknop krijgt meteen de eindstand; na herladen speelt alles opnieuw.
 */
let aanbodKlaar = false;
const LAATSTE = aanbodStanden.length - 1;

/** Icoon per USP, in de volgorde van het kwaliteitslabel */
const ICONEN: ComponentType<{ className?: string }>[] = [IconSleutel, IconAttest, IconGlans, IconSchild, IconWeg];

const klem = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 0 → 1 tussen a en b */
const fase = (p: number, a: number, b: number) => klem((p - a) / (b - a));
const zacht = (t: number) => t * t * (3 - 2 * t);

/** Camerastand voor zoomvoortgang t op een doek van w×h: [x, y, schaal, achtergrond, opdruk] */
/** Zoom van de eerste en laatste stand (zie aanbodStanden) en de beginzoom op een staand scherm */
const Z_MAX = aanbodStanden[aanbodStanden.length - 1][0];
const MOBIEL_START = 1.5;

function stand(t: number, w: number, h: number) {
  const i = t * LAATSTE;
  const j = Math.floor(i);
  const k = Math.min(j + 1, LAATSTE);
  const [z0, v, bg, fg] = aanbodStanden[j].map((a, n) => a + (aanbodStanden[k][n] - a) * (i - j));
  const basis = Math.min(w, h * 2.48);
  // Op smalle (staande) schermen komen de wagens eerder dichterbij
  const mob = zacht(klem((1.62 - w / h) / 0.98));
  // Staand scherm: de camera start (en eindigt, want de eindstand is het beginbeeld) dichter bij de wagen. De zoom
  // wordt herschaald van [1, max] naar [MOBIEL_START, max]: zelfde eindpunt, nergens achteruit.
  const zStart = 1 + (MOBIEL_START - 1) * mob;
  const z = zStart + ((z0 - 1) * (Z_MAX - zStart)) / (Z_MAX - 1);
  const r = (625 * z) / 5440;
  const sc = (basis / 625) * (r + mob * 0.96 * Math.max(0, r - 625 / 5440) * Math.max(0, 0.91 - r));
  return [w / 2 - 2720 * sc, h / 2 - ((419 * basis) / 5440) * v - 1111 * sc, sc, bg, fg] as const;
}

export function AanbodHero({
  titel,
  intro,
  usps,
  statement,
}: {
  titel: string;
  intro: string[];
  /** Kaarten die rond het statement tevoorschijn komen */
  usps: string[];
  /** Tekst in het midden (één string per regel) */
  statement: string[];
}) {
  const sectie = useRef<HTMLElement>(null);
  const plak = useRef<HTMLDivElement>(null);
  const doek = useRef<HTMLCanvasElement>(null);

  // Eerste woord op de eerste regel, de rest eronder (twee rustige regels)
  const [eerste, ...rest] = titel.split(" ");
  const regels = [[eerste], rest];
  let woordIndex = 0;

  useEffect(() => {
    const s = sectie.current;
    const pl = plak.current;
    const cv = doek.current;
    if (!s || !pl || !cv) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const sec: HTMLElement = s;
    const plakEl: HTMLDivElement = pl;
    const canvas: HTMLCanvasElement = cv;
    // Ondoorzichtig tekenvlak (alles wordt telkens volledig overschilderd): goedkoper om samen te stellen
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const c2d: CanvasRenderingContext2D = ctx;

    const q = (sel: string) => pl.querySelector<HTMLElement>(sel)!;
    const kop = q(".aanbod-kop");
    const onder = q(".aanbod-onder");
    const gloed = q(".aanbod-gloed");
    const stmt = q(".aanbod-statement");
    const kaarten = Array.from(pl.querySelectorAll<HTMLElement>(".aanbod-usps .aanbod-usp"));
    const n = kaarten.length;
    const band = q(".aanbod-band");
    let afgerond = false;

    /* ——— Beelden: poster meteen, daarna de scherpe foto (klein of groot volgens schermgrootte) ——— */
    const zuinig = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const aanraak = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    /*
     * Een beeld telt pas als "klaar" wanneer de browser het volledig uitgepakt heeft (decode(), buiten de hoofdtaak).
     * Anders gebeurde het uitpakken van een foto van 2720 of 5440 px pas bij de eerste drawImage, midden in de zoom.
     * De scherpe foto's (klein/groot) zijn pas "gereed" als ook hun verkleinde versies (computer) of fotolagen (gsm)
     * klaar zijn; die worden in een aparte achtergrondtaak gemaakt (zie verkleindInWerker). Tot dan blijft de vorige
     * foto staan.
     */
    const gedecodeerd = new WeakSet<HTMLImageElement>();
    const gereed = new WeakSet<HTMLImageElement>();
    const laadBeeld = (naam: string) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        (img.decode ? img.decode() : Promise.resolve())
          .catch(() => {})
          .then(() => {
            gedecodeerd.add(img);
            if (naam === "klein" || naam === "groot") voorbereid(img);
            else gereed.add(img);
            hertekenen();
          });
      };
      img.src = naam.startsWith("data:") ? naam : asset(`${MAP}/${naam}.webp`);
      return img;
    };
    const hertekenen = () => (aanbodKlaar && sec.classList.contains("is-klaar") ? tekenZoom(0) : plan(true));
    const klaar = (img: HTMLImageElement | null) => !!img && gedecodeerd.has(img) && img.naturalWidth > 0;
    const poster = laadBeeld("poster");
    const patch = laadBeeld(aanbodBandPatch);
    const fotos: Partial<Record<"klein" | "groot", HTMLImageElement>> = {};
    let soort: "klein" | "groot" = "klein";
    const paden = aanbodOpdruk.map(([kleur, d]) => [kleur, new Path2D(d)] as const);

    /*
     * De vectoropdruk op de voorruit één keer als beeld klaarzetten (op de scherpte van de sterkste zoom) in plaats van
     * de paden bij elk scrollbeeld opnieuw te vullen: op gsm was dat bij elk beeld veel rekenwerk.
     */
    const tekenOpdruk = (l: CanvasRenderingContext2D) => {
      const wit = l.createLinearGradient(-153, 0, 317, 0);
      wit.addColorStop(0, "#f8f8f8");
      wit.addColorStop(0.7, "#f0f0f0");
      wit.addColorStop(1, "#f1f1f1");
      for (const [inkt, pad] of paden) {
        l.fillStyle = inkt.startsWith("#") ? inkt : wit;
        l.fill(pad, "evenodd");
      }
    };
    // Afmetingen van de opdruk (één keer gemeten op een kladvlak op halve schaal: 4× minder pixels te overlopen,
    // dat liep anders tegelijk met de laadanimatie; de marge vangt de halve-pixel-onnauwkeurigheid op)
    const opdrukVak = (() => {
      const B = 1600, H = 900, S = 0.5;
      const kb = B * S, kh = H * S;
      const k = document.createElement("canvas");
      k.width = kb;
      k.height = kh;
      const l = k.getContext("2d", { willReadFrequently: true })!;
      l.scale(S, S);
      l.translate(B / 2, H / 2);
      tekenOpdruk(l);
      const data = l.getImageData(0, 0, kb, kh).data;
      let x0 = kb, y0 = kh, x1 = 0, y1 = 0;
      for (let y = 0; y < kh; y++)
        for (let x = 0; x < kb; x++)
          if (data[(y * kb + x) * 4 + 3]) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
      if (x1 < x0) return { x: -B / 2, y: -H / 2, b: B, h: H };
      return { x: x0 / S - B / 2 - 6, y: y0 / S - H / 2 - 6, b: (x1 - x0) / S + 14, h: (y1 - y0) / S + 14 };
    })();
    let opdrukCache: { r: number; canvas: HTMLCanvasElement } | null = null;
    const opdrukBeeld = () => {
      // Scherpte: de schaal van de sterkste zoom op dit scherm (max. 4×)
      const r = Math.min(4, Math.max(1, Math.ceil(stand(1, cw, ch)[2] * 4) / 4));
      if (opdrukCache?.r === r) return opdrukCache.canvas;
      const c = document.createElement("canvas");
      c.width = Math.ceil(opdrukVak.b * r);
      c.height = Math.ceil(opdrukVak.h * r);
      const l = c.getContext("2d")!;
      l.scale(r, r);
      l.translate(-opdrukVak.x, -opdrukVak.y);
      tekenOpdruk(l);
      opdrukCache = { r, canvas: c };
      return c;
    };

    /*
     * Verkleinde versies (1/2, 1/4, 1/8) van de foto, één keer gemaakt (buiten de hoofdtaak). Bij elk scrollbeeld
     * wordt de versie getekend die het dichtst bij de getekende grootte ligt, en enkel het stuk dat in beeld is.
     * Voorheen werd bij elk beeld de volledige foto (2720 of 5440 px breed) met de hoogste kwaliteit verkleind.
     */
    const niveaus = new Map<HTMLImageElement, (ImageBitmap | HTMLImageElement)[]>();

    /*
     * Verkleinen in een web worker: createImageBitmap vanaf een <img> gebeurt in Chrome op de hoofdtaak (gemeten:
     * ± 240 ms blokkering voor de foto van 5440 px, tijdens de laadanimatie of midden in de zoom). In de worker:
     * bestand ophalen (uit de cache), uitpakken en verkleinen, en de beelden doorgeven zonder kopie. Geen worker
     * beschikbaar → null (dan de foto zelf).
     */
    let werker: Worker | null = null;
    let werkerAdres = "";
    const wachtend = new Map<number, (lagen: ImageBitmap[] | null) => void>();
    let volgnummer = 0;
    function verkleindInWerker(url: string, maten: [number, number][]): Promise<ImageBitmap[] | null> {
      if (typeof Worker === "undefined" || !("createImageBitmap" in window)) return Promise.resolve(null);
      try {
        if (!werker) {
          const code =
            "onmessage=async(e)=>{const{id,url,maten}=e.data;try{const b=await(await fetch(url)).blob();const l=[];" +
            "for(const[w,h]of maten)l.push(await createImageBitmap(b,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'}));" +
            "postMessage({id,lagen:l},l)}catch(_){postMessage({id,lagen:null})}}";
          werkerAdres = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
          werker = new Worker(werkerAdres);
          werker.onmessage = (e: MessageEvent<{ id: number; lagen: ImageBitmap[] | null }>) => {
            wachtend.get(e.data.id)?.(e.data.lagen);
            wachtend.delete(e.data.id);
          };
          werker.onerror = () => {
            wachtend.forEach((klaar) => klaar(null));
            wachtend.clear();
          };
        }
        const id = ++volgnummer;
        return new Promise((klaar) => {
          wachtend.set(id, klaar);
          werker!.postMessage({ id, url, maten });
        });
      } catch {
        return Promise.resolve(null);
      }
    }
    /** Wachten op een rustig moment van de browser (of hoogstens 250 ms) */
    const rustig = () =>
      new Promise<void>((klaar) => {
        const w = window as Window;
        if (w.requestIdleCallback) w.requestIdleCallback(() => klaar(), { timeout: 250 });
        else setTimeout(klaar, 16);
      });
    /** Gsm: de foto op halve en volle grootte (voor de twee fotolagen), uit de worker */
    const fotoBitmaps = new Map<HTMLImageElement, ImageBitmap[]>();

    /**
     * Klaarzetten zodra een scherpe foto uitgepakt is: op de computer de verkleinde versies (1/8, 1/4, 1/2), op gsm de
     * fotolagen voor de grafische chip (anders werden die pas bij de eerste veeg gebouwd). Daarna "gereed".
     */
    function voorbereid(img: HTMLImageElement) {
      const W = img.naturalWidth, H = img.naturalHeight;
      // Computer: ook de volle grootte (1) uit de worker: een <img> van 5440 px tekenen liet Chrome ze op de hoofdtaak
      // opnieuw uitpakken (± 100 ms), ook na decode()
      const delen = gpu ? [2, 1] : [8, 4, 2, 1];
      verkleindInWerker(img.src, delen.map((d) => [Math.round(W / d), Math.round(H / d)])).then(async (lagen) => {
        if (lagen && gpu) fotoBitmaps.set(img, lagen);
        else if (lagen) {
          niveaus.set(img, lagen);
          // Computer: elke versie één keer (1 pixel) tekenen, telkens in een rustig moment. De eerste keer dat een
          // beeld op het canvas komt, gaat het volledig naar de grafische kaart (de foto van 5440 px: ± 66 MB); dat
          // gebeurt zo vooraf, verspreid, en niet bij het eerste beeld van de zoom.
          for (const l of lagen) {
            await rustig();
            c2d.drawImage(l, 0, 0, 1, 1, 0, 0, 1, 1);
          }
        }
        gereed.add(img);
        if (gpu && achtergrond() === img) {
          // Lagen bouwen in een rustig moment (tekenen uit de bitmaps is licht: geen verkleinen meer)
          const w = window as Window;
          const doe = () => {
            if (achtergrond() === img) bouwFoto(img, cw / ch < 1.766);
            hertekenen();
          };
          if (w.requestIdleCallback) w.requestIdleCallback(doe, { timeout: 200 });
          else setTimeout(doe, 0);
        } else hertekenen();
      });
    }
    /** Kleinste versie die minstens zo breed is als wat getekend wordt */
    const niveauVoor = (img: HTMLImageElement, breedte: number) => {
      const lijst = niveaus.get(img);
      // Geen versie breed genoeg: de grootste (de foto op volle grootte uit de worker), nooit de <img> zelf
      return lijst?.find((l) => l.width >= breedte * 0.95) ?? lijst?.[lijst.length - 1] ?? img;
    };

    /**
     * Scherpste beeld dat gereed is (uitgepakt, en verkleind/als lagen klaar). Pas als ook de patch klaar is: anders
     * werden de fotolagen eerst zonder en meteen daarna met patch gebouwd, en versprong de opdruk op de voorruit.
     * Tot dan blijft de vaste posterfoto in de HTML zichtbaar.
     */
    function achtergrond() {
      if (!klaar(patch)) return null;
      const f = fotos[soort];
      if (f && gereed.has(f)) return f;
      if (soort === "groot" && fotos.klein && gereed.has(fotos.klein)) return fotos.klein;
      return gereed.has(poster) ? poster : null;
    }

    /* ——— Canvas op schermgrootte (max. ±8,4 megapixel) ——— */
    let cw = 0;
    let ch = 0;
    function maat() {
      const r = plakEl.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      // Max. 2× de schermpunten (zie AlpinaHero): bij elk beeld van de zoom wordt het hele vlak hertekend
      const ratio = Math.min(window.devicePixelRatio || 1, 2, 4096 / w, 4096 / h, Math.sqrt(8_400_000 / (w * h)));
      cw = Math.round(w * ratio);
      ch = Math.round(h * ratio);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      soort = zuinig || cw < 1500 ? "klein" : "groot";
      if (!fotos[soort]) fotos[soort] = laadBeeld(soort);
    }

    let raf = 0;
    let vorige = -1;
    let bandKlaar = false;
    /** Voortgang van de reeks (0 → 1), loopt vanzelf na de eerste veeg of scroll */
    let afspeel = 0;
    let afspelen = 0;
    const bandBaan = band.querySelector<HTMLElement>(".aanbod-band-baan")!;

    /*
     * GSM/TABLET: de zoom door de grafische chip. De foto (met de wegvloeiende randen en de patch erin) staat één keer
     * klaar als laag, op volle en op halve grootte; bij elk scrollbeeld veranderen enkel de verschuiving en de schaal
     * (transform) en de dekking van het zwart en de opdruk. Niets wordt per beeld opnieuw getekend. Het canvas haalde
     * op gsm niet altijd 60 beelden per seconde (bij elk beeld de hele foto opnieuw tekenen). Desktop: het canvas.
     */
    const gpu = aanraak ? document.createElement("div") : null;
    const gpuLaag = (el: HTMLElement) => {
      // Verbergen met opacity (niet visibility): de laag blijft zo klaarstaan in de grafische chip en hoeft bij het
      // wisselen tussen de halve en de volle foto niet opnieuw opgeladen te worden (dat gaf een schokje)
      Object.assign(el.style, { position: "absolute", left: "0px", top: "0px", transformOrigin: "0 0", willChange: "transform, opacity", opacity: "0" });
      gpu!.appendChild(el);
      return el;
    };
    let fotoLagen: { bron: HTMLImageElement; patch: boolean; vervaag: boolean; lagen: HTMLCanvasElement[] } | null = null;
    let zwart: HTMLDivElement | null = null;
    let opdrukLagen: HTMLCanvasElement[] = [];
    if (gpu) {
      gpu.setAttribute("aria-hidden", "true");
      Object.assign(gpu.style, { position: "absolute", inset: "0", zIndex: "1", overflow: "hidden", pointerEvents: "none", background: "#000", opacity: "0" });
      canvas.after(gpu);
      canvas.style.visibility = "hidden";
    }
    /** Foto als laag (volle en halve grootte), met de patch en de wegvloeiende randen erin */
    function bouwFoto(bron: HTMLImageElement, vervaag: boolean) {
      const gepatcht = klaar(patch);
      if (fotoLagen && fotoLagen.bron === bron && fotoLagen.patch === gepatcht && fotoLagen.vervaag === vervaag) return fotoLagen.lagen;
      fotoLagen?.lagen.forEach((l) => l.remove());
      const lagen = [0.5, 1].map((d) => {
        const l = document.createElement("canvas");
        l.width = Math.round(bron.naturalWidth * d);
        l.height = Math.round(bron.naturalHeight * d);
        const c = l.getContext("2d")!;
        const f = l.width / 5440;
        c.imageSmoothingQuality = "high";
        // Uit de worker-bitmap van precies deze grootte (geen verkleinen op de hoofdtaak); anders de foto zelf
        const bm = fotoBitmaps.get(bron)?.find((b) => b.width === l.width);
        c.drawImage(bm ?? bron, 0, 0, l.width, l.height);
        c.scale(f, f);
        if (gepatcht) c.drawImage(patch, 2370, 1031, 700, 170);
        if (vervaag) {
          const g = c.createLinearGradient(0, 0, 0, 3060);
          for (const [v, kl] of [[0, "#000"], [0.14, "rgba(0,0,0,0)"], [0.87, "rgba(0,0,0,0)"], [1, "#000"]] as const) g.addColorStop(v, kl);
          c.fillStyle = g;
          c.fillRect(0, 0, 5440, 3060);
        }
        return gpuLaag(l) as HTMLCanvasElement;
      });
      // Zwart en opdruk boven de foto houden
      if (zwart) gpu!.appendChild(zwart);
      opdrukLagen.forEach((o) => gpu!.appendChild(o));
      fotoLagen = { bron, patch: gepatcht, vervaag, lagen };
      // De bitmaps staan nu in de lagen: geheugen vrijgeven (bij een nieuwe opbouw, bv. draaien van het scherm,
      // dient de foto zelf)
      fotoBitmaps.get(bron)?.forEach((b) => b.close());
      fotoBitmaps.delete(bron);
      return lagen;
    }
    function tekenGpu(t: number) {
      const bron = achtergrond();
      if (!bron || !gpu) return;
      const [x, y, sc, bg, fg] = stand(t, cw, ch);
      const ratio = cw / Math.max(1, plakEl.clientWidth);
      gpu.style.opacity = "1";
      if (!zwart) {
        zwart = gpuLaag(document.createElement("div")) as HTMLDivElement;
        Object.assign(zwart.style, { width: "100%", height: "100%", background: "#000", willChange: "opacity" });
      }
      if (!opdrukLagen.length) {
        // Opdruk op twee scherptes: klein (ver weg) en scherp (dichtbij), zodat de chip nooit sterk hoeft te verkleinen
        const klein = document.createElement("canvas");
        klein.width = Math.ceil(opdrukVak.b * 0.5);
        klein.height = Math.ceil(opdrukVak.h * 0.5);
        const l = klein.getContext("2d")!;
        l.scale(0.5, 0.5);
        l.translate(-opdrukVak.x, -opdrukVak.y);
        tekenOpdruk(l);
        const scherp = document.createElement("canvas");
        const bron2 = opdrukBeeld();
        scherp.width = bron2.width;
        scherp.height = bron2.height;
        scherp.getContext("2d")!.drawImage(bron2, 0, 0);
        opdrukLagen = [gpuLaag(klein) as HTMLCanvasElement, gpuLaag(scherp) as HTMLCanvasElement];
      }
      const lagen = bouwFoto(bron, cw / ch < 1.766);
      const nodig = 5440 * sc; // getekende breedte van de foto, in schermpixels
      const toon = (lijst: HTMLElement[], gekozen: HTMLElement | null) => lijst.forEach((l) => (l.style.opacity = l === gekozen ? "1" : "0"));
      if (!fg) {
        toon(lagen, null);
        toon(opdrukLagen, null);
        zwart!.style.opacity = "0";
        return;
      }
      // Foto: de kleinste laag die minstens zo breed is als wat getekend wordt
      const foto = bg ? (lagen.find((l) => l.width >= nodig * 0.95) ?? lagen[lagen.length - 1]) : null;
      toon(lagen, foto);
      if (foto) foto.style.transform = `translate3d(${(x / ratio).toFixed(2)}px, ${(y / ratio).toFixed(2)}px, 0) scale(${((sc * 5440) / foto.width / ratio).toFixed(5)})`;
      zwart!.style.opacity = bg && bg < 1 ? (1 - bg).toFixed(4) : "0";
      // Opdruk (bron: het vak rond (2720, 1111) in de coördinaten van de foto)
      const gepatcht = klaar(patch);
      const dekking = gepatcht || !bg || bg < 1 ? 0.895 * fg * (gepatcht ? 1 : 1 - bg) : 0;
      const nodigOpdruk = opdrukVak.b * sc;
      const opdruk = dekking > 0 ? (opdrukLagen.find((l) => l.width >= nodigOpdruk * 0.95) ?? opdrukLagen[1]) : null;
      toon(opdrukLagen, opdruk);
      if (opdruk) {
        const ox = x + sc * (2720 + opdrukVak.x);
        const oy = y + sc * (1111 + opdrukVak.y);
        opdruk.style.transform = `translate3d(${(ox / ratio).toFixed(2)}px, ${(oy / ratio).toFixed(2)}px, 0) scale(${((sc * opdrukVak.b) / opdruk.width / ratio).toFixed(5)}, ${((sc * opdrukVak.h) / opdruk.height / ratio).toFixed(5)})`;
        opdruk.style.opacity = dekking.toFixed(4);
      }
    }

    function tekenZoom(t: number) {
      if (aanraak) return tekenGpu(t);
      const bron = achtergrond();
      if (!bron) return;
      const c = c2d;
      const [x, y, sc, bg, fg] = stand(t, cw, ch);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.fillStyle = "#000";
      c.fillRect(0, 0, cw, ch);
      canvas.style.opacity = "1";
      if (!fg) return;
      c.save();
      c.setTransform(sc, 0, 0, sc, x, y);
      c.imageSmoothingEnabled = true;
      // Gsm: de verkleinde versie ligt al dicht bij de getekende grootte, gewoon vloeiend schalen volstaat (geen zware
      // hoge-kwaliteitsfilter bij elk beeld)
      c.imageSmoothingQuality = aanraak ? "low" : "high";
      const gepatcht = klaar(patch);
      if (bg) {
        // Enkel het stuk van de foto dat in beeld is, uit de passende verkleinde versie
        const bronBeeld = niveauVoor(bron, 5440 * sc);
        const f = bronBeeld.width / 5440;
        const px0 = Math.max(0, -x / sc), py0 = Math.max(0, -y / sc);
        const px1 = Math.min(5440, (cw - x) / sc), py1 = Math.min(3060, (ch - y) / sc);
        if (px1 > px0 && py1 > py0)
          c.drawImage(bronBeeld, px0 * f, py0 * f, (px1 - px0) * f, (py1 - py0) * f, px0, py0, px1 - px0, py1 - py0);
        if (gepatcht) c.drawImage(patch, 2370, 1031, 700, 170);
        // Smallere schermen: boven- en onderrand van de foto zacht laten overlopen in het zwart
        if (cw / ch < 1.766) {
          const g = c.createLinearGradient(0, 0, 0, 3060);
          for (const [v, kl] of [[0, "#000"], [0.14, "rgba(0,0,0,0)"], [0.87, "rgba(0,0,0,0)"], [1, "#000"]] as const)
            g.addColorStop(v, kl);
          c.fillStyle = g;
          c.fillRect(0, 0, 5440, 3060);
        }
        c.globalAlpha = 1 - bg;
        c.fillStyle = "#000";
        c.fillRect(-1, -1, 5442, 3062);
      }
      // Scherpe vectoropdruk op de voorruit (blijft over wanneer de wagen in het zwart verdwijnt)
      if (gepatcht || !bg || bg < 1) {
        c.translate(2720, 1111);
        c.globalAlpha = 0.895 * fg * (gepatcht ? 1 : 1 - bg);
        c.drawImage(opdrukBeeld(), opdrukVak.x, opdrukVak.y, opdrukVak.b, opdrukVak.h);
      }
      c.restore();
    }

    function teken(forceer = false) {
      raf = 0;
      if (afgerond) return;
      const r = sec.getBoundingClientRect();
      const vh = window.innerHeight;
      const w = window.innerWidth;
      // Voortgang van de reeks: loopt vanzelf (zie speelAf), niet meer met het scrollen
      const ruw = afspeel;

      // Einde van de reeks (de vijfde kaart staat): de finale speelt vanzelf af
      if (ruw >= 0.995) {
        startFinale();
        return;
      }
      const p = ruw * SCROLL_EINDE;
      const zelfde = Math.abs(p - vorige) < 0.0002;
      vorige = p;

      /* — 1. Zoom — */
      const z = fase(p, 0, ZOOM_EINDE);
      if (forceer || !zelfde) tekenZoom(z);
      if (zelfde && !forceer) {
        // Terug in beeld na voorbij te scrollen: het vanzelf draaien weer opstarten
        if (!lus) zetKaarten(p, w, vh, r.bottom > 0);
        return;
      }

      const t = fase(z, 0, 0.18); // titel en zinnetje verdwijnen in het begin van de zoom
      kop.style.opacity = String(1 - t);
      kop.style.filter = t > 0 && !aanraak ? `blur(${(t * 16).toFixed(2)}px)` : "";
      kop.style.transform = `translate3d(0, ${(-t * 5).toFixed(2)}svh, 0) scale(${(1 + t * 0.1).toFixed(4)})`;
      onder.style.opacity = String(1 - fase(z, 0, 0.1));
      onder.style.transform = `translate3d(0, ${(fase(z, 0, 0.1) * 2).toFixed(2)}rem, 0)`;

      /* — 2. Statement met een zachte blauwe gloed erachter — */
      const st = zacht(fase(p, ZOOM_EINDE - 0.02, ZOOM_EINDE + 0.06));
      stmt.style.opacity = String(st);
      stmt.style.filter = st < 1 && !aanraak ? `blur(${((1 - st) * 12).toFixed(2)}px)` : "";
      gloed.style.opacity = String(zacht(fase(p, ZOOM_EINDE - 0.04, ZOOM_EINDE + 0.08)));

      /* — 3. USP-kaarten — */
      zetKaarten(p, w, vh, r.bottom > 0);

      // De band (20 kaarten) al onzichtbaar klaarzetten terwijl de kaarten verschijnen: zo hoeft de gsm ze niet pas
      // op te bouwen op het moment dat ze in de finale tevoorschijn komen (dat gaf een hapering)
      const klaarzetten = p > ZOOM_EINDE;
      if (klaarzetten !== bandKlaar) {
        bandKlaar = klaarzetten;
        band.style.opacity = klaarzetten ? "0.001" : "";
        bandBaan.style.animation = klaarzetten ? "none" : "";
      }
    }

    /** De hero krimpt tot één scherm; de scrollpositie schuift evenveel mee, zodat er niets verspringt */
    function krimp(klasse: string) {
      const voor = sec.offsetHeight;
      const y = window.scrollY;
      sec.classList.add(klasse);
      const verschil = voor - sec.offsetHeight;
      if (verschil > 0) window.scrollTo({ top: Math.max(0, y - verschil), behavior: "instant" });
    }

    const wacht = (ms: number) => new Promise<void>((klaar) => window.setTimeout(klaar, ms));

    /* Tijdens de finale kan je niet verder scrollen: wiel, vegen en scrolltoetsen doen niets, en wat toch nog
       schuift (bv. het naschuiven op een gsm) zetten we meteen terug. */
    let vastY: number | null = null;
    const SCROLLTOETSEN = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
    const blokkeer = (e: Event) => {
      if (vastY !== null && e.cancelable) e.preventDefault();
    };
    const blokkeerToets = (e: KeyboardEvent) => {
      if (vastY === null || !SCROLLTOETSEN.has(e.key)) return;
      const doel = e.target as HTMLElement | null;
      if (doel?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
    };
    const houdVast = () => {
      if (vastY !== null && Math.abs(window.scrollY - vastY) > 1) window.scrollTo({ top: vastY, behavior: "instant" });
    };
    function zetVast() {
      if (vastY !== null) return;
      vastY = window.scrollY;
      // Aanraakscherm: het scrollen rechtstreeks uitzetten. Enkel terugzetten bij elke verschuiving (zoals op
      // computers) botst op een iPhone met het natrillen na een veeg: de pagina trok dan heen en weer en de vallende
      // kaarten schokten mee.
      if (aanraak) {
        document.documentElement.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
      }
      window.addEventListener("wheel", blokkeer, { passive: false });
      window.addEventListener("touchmove", blokkeer, { passive: false });
      window.addEventListener("keydown", blokkeerToets);
      window.addEventListener("scroll", houdVast, { passive: true });
    }
    function laatLos() {
      vastY = null;
      if (aanraak) {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
      }
      window.removeEventListener("wheel", blokkeer);
      window.removeEventListener("touchmove", blokkeer);
      window.removeEventListener("keydown", blokkeerToets);
      window.removeEventListener("scroll", houdVast);
    }

    /**
     * Finale, automatisch (niet volgens de scroll):
     * 1. statement en gloed verdwijnen;
     * 2. de USP-kaarten vallen één voor één als blokken naar onderen, elk op hun plaats in de rij (met een kleine stuit);
     * 3. pas als ze allemaal liggen, zoomt het beeld terug uit naar de BMW en de MINI's en komt de titel terug
     *    (het zinnetje niet);
     * 4. de rij gaat vanzelf van rechts naar links lopen.
     */
    async function startFinale() {
      if (afgerond) return;
      afgerond = true;
      aanbodKlaar = true;
      cancelAnimationFrame(lus);
      lus = 0;
      // Het beeld tijdens de hele finale vast op het scherm (position: fixed): het inkrimpen van de hero en het
      // terugzetten van de scroll gaven op een iPhone één wit beeld (flits) en het natrillen deed het beeld schokken
      Object.assign(plakEl.style, { position: "fixed", top: "0px", left: "0px", right: "0px", zIndex: "1" });
      krimp("is-finale");
      // Wie in één ruk voorbij de hero scrolde, komt terug op de hero: de finale moet in beeld spelen
      const heroBoven = Math.round(sec.getBoundingClientRect().top + window.scrollY);
      if (Math.abs(window.scrollY - heroBoven) > 1) window.scrollTo({ top: heroBoven, behavior: "instant" });
      zetVast();

      // Eerst de eindstand van de scrollreeks neerzetten (wie in één ruk voorbij scrolde, heeft die nooit gezien):
      // ingezoomd, statement en gloed zichtbaar, de vijf kaarten op hun plaats, titel en zinnetje weg
      tekenZoom(1);
      kop.style.opacity = "0";
      onder.style.opacity = "0";
      stmt.style.opacity = "1";
      stmt.style.filter = "";
      gloed.style.opacity = "1";
      zetKaarten(SCROLL_EINDE, window.innerWidth, window.innerHeight, true);

      const baan = band.querySelector<HTMLElement>(".aanbod-band-baan")!;
      const plekken = Array.from(band.querySelectorAll<HTMLElement>(".aanbod-band-lijst:first-child .aanbod-usp"));
      // De band stilzetten op zijn beginstand (de eerste lijst links), zodat de kaarten precies daar kunnen landen
      baan.style.animation = "none";
      void baan.offsetWidth;

      /* 1. Statement en gloed weg */
      for (const el of [stmt, gloed]) {
        el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 350, easing: "ease", fill: "forwards" });
      }
      await wacht(80);

      /* 2. Blokken vallen */
      const oorsprong = (plakEl.querySelector(".aanbod-usps") as HTMLElement).getBoundingClientRect();
      const vallen = kaarten.map((kaart, i) => {
        const plek = plekken[i]?.getBoundingClientRect();
        if (!plek) return Promise.resolve();
        const nu = kaart.getBoundingClientRect();
        const schaal = nu.width > 0 ? plek.width / nu.width : 1;
        const x = plek.left + plek.width / 2 - oorsprong.left;
        const y = plek.top + plek.height / 2 - oorsprong.top;
        const naar = (dy: number, graden: number) =>
          `translate3d(${x.toFixed(1)}px, ${(y + dy).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${graden}deg) scale(${schaal.toFixed(4)})`;
        const kant = i % 2 === 0 ? -1 : 1;
        kaart.style.filter = "";
        kaart.style.opacity = "1";
        return kaart
          .animate(
            [
              { transform: kaart.style.transform, offset: 0, easing: "cubic-bezier(0.55, 0, 0.9, 0.45)" },
              // Vallen (versnellend), lichtjes kantelend
              { transform: naar(0, kant * 3), offset: 0.7, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
              // Kleine stuit
              { transform: naar(-16, kant * -1.5), offset: 0.85, easing: "cubic-bezier(0.6, 0, 0.9, 0.5)" },
              { transform: naar(0, 0), offset: 1 },
            ],
            { duration: 500, delay: i * 50, fill: "forwards" },
          )
          .finished.then(() => {
            kaart.style.transform = naar(0, 0);
          });
      });
      await Promise.all(vallen);
      await wacht(60);

      // De band neemt over (de kaarten liggen exact op de plaatsen van de eerste lijst)
      band.style.opacity = "1";
      band.style.transform = "";
      for (const kaart of kaarten) {
        kaart.getAnimations().forEach((a) => a.cancel());
        kaart.style.visibility = "hidden";
      }

      /* 3. Beeld zoomt terug uit, de titel komt terug */
      const duur = 800;
      const start = performance.now();
      kop.style.filter = "";
      kop.style.transform = "";
      // Titel komt zacht terug (vervagen en licht zakken), gelijk met het uitzoomen
      kop.animate([{ opacity: 0, transform: "translate3d(0, -0.75rem, 0)" }, { opacity: 1, transform: "none" }], {
        duration: 1000,
        delay: 80,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)", // zacht in én zacht uit: geen plotse start
        fill: "forwards",
      });
      await new Promise<void>((klaar) => {
        const stap = (nu: number) => {
          const t = klem((nu - start) / duur);
          // Meteen vertrekken en zacht uitlopen (zacht in liet het beeld een halve seconde zwart)
          const e = 1 - Math.pow(1 - t, 3);
          tekenZoom(1 - e);
          if (t < 1) requestAnimationFrame(stap);
          else klaar();
        };
        requestAnimationFrame(stap);
      });

      /* 4. Eindstand: de rij gaat lopen */
      zetEindstand();
    }

    /** Eindstand: beginbeeld met de titel en de lopende band met de USP's; de animatie speelt niet opnieuw */
    function zetEindstand() {
      laatLos();
      Object.assign(plakEl.style, { position: "", top: "", left: "", right: "", zIndex: "" });
      afgerond = true;
      aanbodKlaar = true;
      sec.classList.add("is-klaar");
      tekenZoom(0);
      for (const el of [kop, onder, stmt, gloed, band, ...kaarten]) {
        // De titel nog rustig laten uitlopen (niet afbreken: dan sprong hij in één keer in beeld)
        const lopend = el.getAnimations().filter((a) => a.playState === "running");
        if (el === kop && lopend.length) {
          Promise.all(lopend.map((a) => a.finished.catch(() => undefined))).then(() => el.getAnimations().forEach((a) => a.cancel()));
        } else el.getAnimations().forEach((a) => a.cancel());
        el.style.opacity = "";
        el.style.filter = "";
        el.style.transform = "";
        el.style.visibility = "";
      }
      const baan = band.querySelector<HTMLElement>(".aanbod-band-baan");
      if (baan) baan.style.animation = "";
    }

    /* USP-kaarten: één voor één tevoorschijn in een ronde die meedraait met het scrollen. Zodra ze er op desktop
       allemaal staan, draait de ronde ook vanzelf verder (zonder scrollen) op een rustig, constant tempo. */
    const AUTO_SNELHEID = 0.1; // radialen per seconde (± 1 toer per minuut)
    let autoHoek = 0;
    let lus = 0;
    let vorigeTijd = 0;
    let laatste = { p: 0, w: 0, vh: 0 };

    function zetKaarten(p: number, w: number, vh: number, inBeeld: boolean) {
      laatste = { p, w, vh };
      const smal = w < 640 || w / vh <= 1;
      const draai = fase(p, ZOOM_EINDE + 0.02, 0.98) * 0.55 + autoHoek; // radialen
      const rx = Math.min(w * 0.33, 560);
      const ry = Math.min(vh * 0.32, 290);
      const start = ZOOM_EINDE + 0.06;
      const stap = (0.84 - start) / n;
      let allemaal = n > 0;
      for (let i = 0; i < n; i++) {
        const el = kaarten[i];
        const k = zacht(fase(p, start + i * stap, start + i * stap + 0.07));
        if (k < 1) allemaal = false;
        let x: number;
        let y: number;
        if (smal) {
          // Onder elkaar, onder het statement
          x = 0;
          y = -vh * 0.06 + i * 72 + (1 - k) * 24;
        } else {
          // Gelijk verdeeld over een ellips, beginnend linksboven, met de klok mee
          const hoek = -Math.PI * 0.7 + (i / n) * Math.PI * 2 + draai;
          const uit = 0.72 + 0.28 * k; // komt van iets dichter bij het midden naar zijn plek
          x = Math.cos(hoek) * rx * uit;
          y = Math.sin(hoek) * ry * uit;
        }
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(0.86 + k * 0.14).toFixed(4)})`;
        el.style.opacity = String(k);
        // Vervagen tijdens het verschijnen enkel op computers (op gsm te zwaar: vijf kaarten bij elk scrollbeeld)
        el.style.filter = k < 1 && !aanraak ? `blur(${((1 - k) * 10).toFixed(2)}px)` : "";
        el.style.visibility = k <= 0 ? "hidden" : "visible";
      }

      // Vanzelf draaien: enkel op desktop, als alle kaarten er staan en de hero in beeld is
      const draaien = allemaal && !smal && inBeeld && !afgerond;
      if (draaien && !lus) {
        vorigeTijd = 0;
        lus = requestAnimationFrame(draaiLus);
      } else if (!draaien && lus) {
        cancelAnimationFrame(lus);
        lus = 0;
      }
    }

    function draaiLus(nu: number) {
      const dt = vorigeTijd ? Math.min(0.1, (nu - vorigeTijd) / 1000) : 0;
      vorigeTijd = nu;
      autoHoek += dt * AUTO_SNELHEID;
      lus = requestAnimationFrame(draaiLus);
      zetKaarten(laatste.p, laatste.w, laatste.vh, sec.getBoundingClientRect().bottom > 0);
    }

    function plan(forceer = false) {
      if (forceer) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => teken(true));
      } else if (!raf) raf = requestAnimationFrame(() => teken());
    }
    const opScroll = () => plan();
    const opMaat = () => {
      maat();
      if (sec.classList.contains("is-klaar")) tekenZoom(0);
      else if (!afgerond) plan(true);
    };

    maat();
    // Al eens afgespeeld (terug via een link of de terugknop): meteen de eindstand
    /* ——— Eén veeg / één scroll: de hele reeks speelt vanzelf af ——— */
    sec.classList.add("een-veeg");
    const zachtInUit = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    function speelAf() {
      if (afspelen || afgerond) return;
      sec.classList.add("speelt");
      zetVast();
      const start = performance.now();
      const stap = (nu: number) => {
        const t = klem((nu - start) / AFSPEEL_DUUR);
        afspeel = zachtInUit(t);
        teken();
        afspelen = t < 1 && !afgerond ? requestAnimationFrame(stap) : 0;
      };
      afspelen = requestAnimationFrame(stap);
    }
    // Enkel als de hero bovenaan het scherm staat (de bezoeker staat bovenaan de pagina)
    const bovenaan = () => !afgerond && Math.abs(sec.getBoundingClientRect().top) < 4;
    const wiel = (e: WheelEvent) => {
      if (e.deltaY <= 0 || !bovenaan()) return;
      e.preventDefault();
      speelAf();
    };
    let veegY: number | null = null;
    const veegStart = (e: TouchEvent) => {
      veegY = e.touches.length === 1 ? e.touches[0].clientY : null;
    };
    const veeg = (e: TouchEvent) => {
      if (veegY === null || afspelen || !bovenaan()) return;
      // Vinger naar boven = naar beneden scrollen
      if (veegY - e.touches[0].clientY > 6) {
        if (e.cancelable) e.preventDefault();
        veegY = null;
        speelAf();
      }
    };
    const toets = (e: KeyboardEvent) => {
      if (!["ArrowDown", "PageDown", " ", "End"].includes(e.key) || !bovenaan()) return;
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select, button, a, [contenteditable]")) return;
      e.preventDefault();
      speelAf();
    };
    window.addEventListener("wheel", wiel, { passive: false });
    window.addEventListener("touchstart", veegStart, { passive: true });
    window.addEventListener("touchmove", veeg, { passive: false });
    window.addEventListener("keydown", toets);

    if (aanbodKlaar) zetEindstand();
    // Pas één beeld later meten: na een paginawissel zet de site de scrollpositie eerst nog recht (zie NaarBoven)
    else plan(true);
    window.addEventListener("scroll", opScroll, { passive: true });
    window.addEventListener("resize", opMaat);
    return () => {
      window.removeEventListener("scroll", opScroll);
      window.removeEventListener("resize", opMaat);
      window.removeEventListener("wheel", wiel);
      window.removeEventListener("touchstart", veegStart);
      window.removeEventListener("touchmove", veeg);
      window.removeEventListener("keydown", toets);
      cancelAnimationFrame(afspelen);
      sec.classList.remove("een-veeg", "speelt");
      cancelAnimationFrame(raf);
      cancelAnimationFrame(lus);
      laatLos();
      gpu?.remove();
      werker?.terminate();
      if (werkerAdres) URL.revokeObjectURL(werkerAdres);
      niveaus.forEach((l) => l.forEach((b) => b instanceof ImageBitmap && b.close()));
      fotoBitmaps.forEach((l) => l.forEach((b) => b.close()));
      canvas.style.visibility = "";
      Object.assign(plakEl.style, { position: "", top: "", left: "", right: "", zIndex: "" });
    };
  }, []);

  return (
    <section ref={sectie} className="aanbod-hero vlak-donker" aria-labelledby="aanbod-titel">
      <div ref={plak} className="aanbod-plak">
        {/* Beginbeeld: meteen zichtbaar; het canvas neemt over zodra het geladen is */}
        <picture className="aanbod-beeld">
          <source media="(min-width: 1200px)" srcSet={asset(`${MAP}/klein.webp`)} />
          <img
            src={asset(`${MAP}/poster.webp`)}
            alt="Een BMW Alpina Touring met de Cartist-opdruk op de voorruit, tussen twee groene MINI Cabrio’s"
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        <canvas ref={doek} aria-hidden="true" className="aanbod-canvas" style={{ opacity: 0 }} />
        <div aria-hidden="true" className="aanbod-waas" />

        <div className="aanbod-kop">
          <h1 id="aanbod-titel" className="aanbod-titel">
            {regels.map((woorden, r) => (
              <span key={r} className="aanbod-regel">
                {woorden.map((woord) => {
                  const i = woordIndex++;
                  return (
                    <span key={`${woord}-${i}`} className="aanbod-woord" style={{ "--i": i } as CSSProperties}>
                      {woord}
                    </span>
                  );
                })}
              </span>
            ))}
          </h1>
          {/* Na de finale (gsm/tablet): tussen de titel en de wagen; blijft daarna altijd staan */}
          <ScrollWijzer
            className="aanbod-verder aanbod-verder-boven"
            blijft
            muisTekst="Scroll nu verder en ontdek ons aanbod"
            veegTekst="Swipe nu verder en ontdek ons aanbod"
          />
        </div>

        <div className="aanbod-onder">
          <div className="aanbod-voet">
            {intro.map((zin) => (
              <p key={zin}>{zin}</p>
            ))}
          </div>
        </div>
        <ScrollWijzer />
        {/* Na de finale (computer): net boven de band met de USP's; blijft daarna altijd staan */}
        <ScrollWijzer
          className="aanbod-verder aanbod-verder-onder"
          blijft
          muisTekst="Scroll nu verder en ontdek ons aanbod"
          veegTekst="Swipe nu verder en ontdek ons aanbod"
        />

        {/* ——— Na de zoom: statement en de USP-kaarten ——— */}
        <div aria-hidden="true" className="aanbod-gloed" />
        <p className="aanbod-statement">
          {statement.map((regel) => (
            <span key={regel}>{regel}</span>
          ))}
        </p>
        <ul className="aanbod-usps">
          {usps.map((usp, i) => {
            const Icoon = ICONEN[i % ICONEN.length];
            return (
              <li key={usp} className="aanbod-usp review-glas">
                <span className="aanbod-usp-icoon">
                  <Icoon className="size-5" />
                </span>
                {usp.replace(/\.$/, "")}
              </li>
            );
          })}
        </ul>

        {/* ——— Finale: de USP's als band onderaan, vanzelf van rechts naar links (lijst 4×: vult ook brede schermen) ——— */}
        <div className="aanbod-band" aria-hidden="true">
          <div className="aanbod-band-baan">
            {[0, 1, 2, 3].map((reeks) => (
              <ul key={reeks} className="aanbod-band-lijst">
                {usps.map((usp, i) => {
                  const Icoon = ICONEN[i % ICONEN.length];
                  return (
                    <li key={usp} className="aanbod-usp review-glas wr-usp">
                      <span className="aanbod-usp-icoon">
                        <Icoon className="size-5" />
                      </span>
                      {usp.replace(/\.$/, "")}
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
