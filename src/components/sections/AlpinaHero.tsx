"use client";

import { ScrollWijzer } from "@/components/ui/ScrollWijzer";
import { useEffect, useRef } from "react";
import { asset, cn } from "@/lib/utils";
import { Knop, Strepen } from "@/components/ui/basis";
import { alpinaCrops } from "@/data/alpina-crops";

/**
 * HERO "ONDERHOUD & HERSTELLINGEN" — naar de inspiratie (screenrecording 3 december):
 * - de hero blijft staan terwijl je scrolt; de Alpina B3 Touring (motorkap open) draait enkel mee met de scroll:
 *   van 0° tot 360°, met een gradenteller en een balk (zoals "360°" in de inspiratie);
 * - de reusachtige, smalle titel ("Jouw persoonlijke pitstop …") schuift mee met de scroll van rechts naar links (niet
 *   vanzelf); de eyebrow "Onderhoud en herstellingen" staat er klein boven en schuift mee;
 * - bij het binnenkomen verdwijnen donkere blokken van het midden naar buiten en onthullen de wagen
 *   (getekend op hetzelfde canvas: geen naden of rasterlijnen);
 * - rechts een donkere glazen kaart met de ondertitel, de tekst en de knop (op gsm/tablet compact rechtsboven, net boven de wagen).
 *
 * BEELD (volgens het pakket "360 Cartist Alpina wagen/Cartist-Hero-Web"):
 * - de vaste showroom (room.webp, op gsm back.webp) wordt getekend en naar de breedte van het scherm uitgerekt
 *   (de muren en lichtstrepen opzij schuiven mee, de achterwand blijft achter de wagen);
 * - daarop de wagen met schaduw als los, transparant beeld: 192 hoeken (000–191), elk bijgesneden; positie en
 *   formaat per hoek staan in src/data/alpina-crops.ts (referentievlak 1920 × 1080);
 * - gsm/tablet staand: de staande reeks "mobiel-864" (864 × 1536) of "mobiel" (1080 × 1920) (192 volledige beelden uit "Cartist-Mobiel-SVG", omgezet
 *   naar WebP met scripts/alpina-mobiel.mjs) — showroom en wagen in één beeld;
 * - reeksen: tot 1023 px breed liggend "touch" (192 beelden, licht); daarboven large (4K) of medium,
 *   en small (enkel de even hoeken) bij databesparing — volgens "Cartist-Hero-Responsive";
 * - horizontaal slepen of vegen over de wagen draait hem ook (de pagina scrolt mee); verticaal vegen scrolt gewoon;
 * - alle hoeken worden als (klein, gecomprimeerd) bestand op de achtergrond binnengehaald zodra de hero in beeld is;
 *   enkel de hoeken rond de huidige stand worden uitgepakt (zie "BEELDEN VAN DE DRAAI"). Tot een hoek klaarstaat,
 *   blijft het vorige beeld staan (de wagen draait altijd mee in de scrollrichting).
 * Bestanden: public/images/wagens/alpina-b3/hero/{large,medium,small,touch}/000.webp …, room.webp, back.webp.
 */
const FRAMES = 192;
const KOLOMMEN = 8;
const RIJEN = 5;
const INTRO_DUUR = 1700;
const BLOK_DUUR = 550;
const ACHTERGROND = "#0d0d11";
const MAP = "/images/wagens/alpina-b3/hero";

/** Vertraging per blok: van het midden naar buiten, met wat willekeur */
const blokVertraging = Array.from({ length: KOLOMMEN * RIJEN }, (_, i) => {
  const k = i % KOLOMMEN;
  const r = Math.floor(i / KOLOMMEN);
  const afstand = Math.hypot((k - (KOLOMMEN - 1) / 2) / KOLOMMEN, (r - (RIJEN - 1) / 2) / RIJEN);
  return 80 + afstand * 850 + (((i * 7919) % 13) / 13) * 220;
});

const pad = (n: number) => String(n).padStart(3, "0");
const zacht = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rond = (n: number) => ((n % FRAMES) + FRAMES) % FRAMES;
const afstand = (a: number, b: number) => Math.min(Math.abs(a - b), FRAMES - Math.abs(a - b));
type Reeks = "large" | "medium" | "small" | "touch" | "mobiel" | "mobiel-864";
/** Staande gsm-reeks (volledige beelden met showroom), in welke resolutie ook */
const isMobiel = (r: string) => r.startsWith("mobiel");

/**
 * Achtergrondtaak (web worker) die een stand uitpakt, op tekenmaat zet en (desktop) de randen zacht laat wegvloeien.
 * Zo gebeurt al dat werk naast het scrollen; de hoofdtaak plaatst enkel nog het kant-en-klare beeld.
 * Kan de browser niet meteen verkleind uitpakken (sommige Safari-versies), dan verkleint de achtergrondtaak zelf.
 */
const WERKER = `self.onmessage=async(e)=>{const d=e.data;try{let b;try{b=await createImageBitmap(d.blob,{resizeWidth:d.dw,resizeHeight:d.dh,resizeQuality:"high"})}catch(x){b=await createImageBitmap(d.blob)}if(!d.vervaag&&b.width===d.dw&&b.height===d.dh){self.postMessage({id:d.id,beeld:b},[b]);return}const c=new OffscreenCanvas(d.dw,d.dh);const l=c.getContext("2d");l.imageSmoothingQuality="high";l.drawImage(b,0,0,d.dw,d.dh);b.close();if(d.vervaag){l.globalCompositeOperation="destination-in";let g=l.createLinearGradient(0,0,d.dw,0);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(0.06,"#000");g.addColorStop(0.94,"#000");g.addColorStop(1,"rgba(0,0,0,0)");l.fillStyle=g;l.fillRect(0,0,d.dw,d.dh);g=l.createLinearGradient(0,0,0,d.dh);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(0.05,"#000");g.addColorStop(0.9,"#000");g.addColorStop(1,"rgba(0,0,0,0)");l.fillStyle=g;l.fillRect(0,0,d.dw,d.dh)}const u=c.transferToImageBitmap();self.postMessage({id:d.id,beeld:u},[u])}catch(x){self.postMessage({id:d.id,fout:true})}};`;

/** Merknamen in de titel die als draaiend embleem getoond worden (de h1 voor Google behoudt de tekst) */
const MERKLOGO: Record<string, { draai: string; stil: string; gsm: string; klasse: string }> = {
  bmw: { draai: "/logo/emblemen/BMW-360.svg", stil: "/logo/emblemen/BMW.svg", gsm: "/logo/emblemen/BMW-360-gsm.webp", klasse: "alpina-merklogo-bmw" },
  mini: { draai: "/logo/emblemen/MINI-360.svg", stil: "/logo/emblemen/MINI.svg", gsm: "/logo/emblemen/MINI-360-gsm.webp", klasse: "alpina-merklogo-mini" },
};

export function AlpinaHero({
  eyebrow,
  titel,
  label,
  ondertitel,
  tekst,
  knop,
}: {
  /** Klein label boven de titel; schuift mee met de titel */
  eyebrow: string;
  titel: string;
  label: string;
  ondertitel: string;
  tekst: string[];
  knop: { label: string; href: string };
}) {
  const sectieRef = useRef<HTMLElement>(null);
  const doekRef = useRef<HTMLCanvasElement>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  const gradenRef = useRef<HTMLSpanElement>(null);
  const balkRef = useRef<HTMLSpanElement>(null);

  // Titel zonder slotpunt in de grote band, woord per woord; "BMW" en "Mini" worden hun logo
  const bandWoorden = titel.replace(/\.$/, "").split(/\s+/);

  useEffect(() => {
    const sectieEl = sectieRef.current;
    const doekEl = doekRef.current;
    const bandEl = bandRef.current;
    const ctxEl = doekEl?.getContext("2d");
    if (!sectieEl || !doekEl || !bandEl || !ctxEl) return;
    const sectie: HTMLElement = sectieEl;
    const doek: HTMLCanvasElement = doekEl;
    const band: HTMLDivElement = bandEl;
    const ctx: CanvasRenderingContext2D = ctxEl;
    const rustig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /*
     * GSM/TABLET STAAND: de draai als video (public/…/hero/mobiel-draai.mp4, gemaakt met scripts/swift/alpina-video.swift
     * uit de reeks mobiel-864). De wagen draait vanzelf rond; de videochip speelt dat vloeiend af. Het tekenen van een
     * schermvullend beeld per scrollstap haalde op gsm maar ± 30 beelden per seconde. De titelband schuift nog steeds
     * mee met het scrollen; de gradenteller volgt de video. Desktop: ongewijzigd (canvas, zie hieronder).
     */
    const doekVak = doek.getBoundingClientRect();
    const alsVideo =
      !rustig &&
      window.matchMedia("(hover: none), (pointer: coarse)").matches &&
      doekVak.width <= 1023 &&
      doekVak.width / Math.max(1, doekVak.height) <= 1.2;
    if (alsVideo) {
      const video = document.createElement("video");
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.loop = true;
      video.autoplay = true;
      video.preload = "auto";
      for (const a of ["muted", "playsinline", "autoplay", "loop"]) video.setAttribute(a, "");
      video.setAttribute("aria-hidden", "true");
      video.poster = asset(`${MAP}/mobiel-draai-affiche.webp`);
      video.src = asset(`${MAP}/mobiel-draai.mp4`);
      Object.assign(video.style, { position: "absolute", left: "0px", top: "0px", objectFit: "fill", pointerEvents: "none" });
      doek.after(video);
      doek.style.cursor = "default";

      let bandBreedte = -1;
      // Achtergrond en plaats van de video: zoals het canvas de staande reeks tekende (schermbreed, de wagen tussen de
      // kaart en de titel)
      const schik = () => {
        const p = doek.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        doek.width = Math.max(2, Math.round(p.width * dpr));
        doek.height = Math.max(2, Math.round(p.height * dpr));
        ctx.fillStyle = ACHTERGROND;
        ctx.fillRect(0, 0, doek.width, doek.height);
        const sc = Math.max(p.width / 1080, (p.height * 0.9) / 1920);
        const bw = 1080 * sc;
        const bh = 1920 * sc;
        const kaartEl = sectie.querySelector(".alpina-kaart-plaats");
        const kaartOnder = kaartEl ? kaartEl.getBoundingClientRect().bottom - p.top : p.height * 0.3;
        const titelBoven = band.getBoundingClientRect().top - p.top;
        const overlap = bh * 0.04;
        const y = kaartOnder - overlap + (titelBoven - (kaartOnder - overlap)) / 2 - bh * 0.5;
        Object.assign(video.style, {
          width: `${bw.toFixed(1)}px`,
          height: `${bh.toFixed(1)}px`,
          transform: `translate3d(${((p.width - bw) / 2).toFixed(1)}px, ${y.toFixed(1)}px, 0)`,
        });
        bandBreedte = -1;
      };

      // Titelband: schuift mee met het scrollen (zoals op desktop)
      let rafBand = 0;
      const band_ = () => {
        rafBand = 0;
        const r = sectie.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
        if (bandBreedte < 0) bandBreedte = Math.max(0, band.scrollWidth - band.clientWidth);
        band.style.setProperty("--x", `${-p * bandBreedte}px`);
      };
      const planBand = () => {
        if (!rafBand) rafBand = requestAnimationFrame(band_);
      };

      // Gradenteller en balk: volgen de video
      let rafTel = 0;
      let zichtbaar = false;
      let vorigeGraden = "";
      const tel = () => {
        rafTel = 0;
        const d = video.duration;
        if (d > 0) {
          const p = (video.currentTime % d) / d;
          const graden = `${Math.round(p * 360)}°`;
          if (graden !== vorigeGraden && gradenRef.current) gradenRef.current.textContent = vorigeGraden = graden;
          if (balkRef.current) balkRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
        }
        if (zichtbaar) rafTel = requestAnimationFrame(tel);
      };

      // Enkel afspelen terwijl de hero in beeld is
      const waarnemer = new IntersectionObserver(([e]) => {
        zichtbaar = e.isIntersecting;
        if (zichtbaar) {
          video.play().catch(() => {
            /* geen automatisch afspelen (bv. energiebesparing): de affiche blijft staan */
          });
          if (!rafTel) rafTel = requestAnimationFrame(tel);
        } else video.pause();
      });
      waarnemer.observe(sectie);
      const ro = new ResizeObserver(() => {
        schik();
        planBand();
      });
      ro.observe(doek);
      const bandRo = new ResizeObserver(() => {
        schik();
        planBand();
      });
      if (band.firstElementChild) bandRo.observe(band.firstElementChild);
      window.addEventListener("scroll", planBand, { passive: true });
      schik();
      band_();
      return () => {
        waarnemer.disconnect();
        ro.disconnect();
        bandRo.disconnect();
        window.removeEventListener("scroll", planBand);
        cancelAnimationFrame(rafBand);
        cancelAnimationFrame(rafTel);
        video.pause();
        video.removeAttribute("src");
        video.load();
        video.remove();
        doek.style.cursor = "";
      };
    }

    // Showroom: wordt één keer per maat uitgerekt op een apart canvas
    const muur = document.createElement("canvas");
    const mctx = muur.getContext("2d", { alpha: false })!;
    let kamer: HTMLImageElement | null = null;
    let muurKlaar = false;

    // Maat en compositie (in canvaspixels): S = breedte van het referentievlak (1920) op het scherm, (cx, cy) = midden
    let S = 0;
    let cx = 0;
    let cy = 0;
    let reeks: Reeks | "" = "";
    let portret = false;
    let stap = 1;
    let serie = 0;
    let doel = 0;
    let richting = 1;
    let getekend = -1;
    let actief = true;
    let rafTeken = 0;
    let snelheid = 0;
    let bandBreedte = -1; // hoe ver de titelband kan schuiven (gemeten bij de eerste keer en na elke herschaling)
    /**
     * BEELDEN VAN DE DRAAI, in twee lagen:
     * - pakket: alle standen als gecomprimeerd bestand (Blob). Zodra de hero in (de buurt van het) beeld is, worden ze
     *   allemaal op de achtergrond binnengehaald, eerst rond de huidige stand. Klein (gsm ± 8 MB) en het zijn dezelfde
     *   bestanden die anders tijdens het scrollen opgehaald werden; tijdens het draaien is er zo geen netwerk meer nodig.
     * - klaar: enkel de standen rond de huidige stand, uitgepakt op precies de maat waarop ze getekend worden
     *   (createImageBitmap: buiten de hoofdtaak). Desktop: met de zacht wegvloeiende randen erin gebakken.
     * Voorheen werden de standen pas tijdens het scrollen opgehaald (± 9 vooruit): bij vlot scrollen bleef de wagen
     * dan hangen tot ze binnen waren.
     */
    const pakket = new Map<number, Blob>();
    const ophalen = new Set<number>();
    const mislukt = new Set<number>();
    const klaar = new Map<number, ImageBitmap | HTMLCanvasElement>();
    const uitpakken = new Set<number>();
    const vergeet = (i: number) => {
      const b = klaar.get(i);
      if (b && "close" in b) b.close();
      klaar.delete(i);
    };
    // Achtergrondtaak (zie WERKER); zonder ondersteuning (OffscreenCanvas) gebeurt het in de hoofdtaak zoals voorheen
    // Meerdere achtergrondtaken (zoveel als er processorkernen vrij zijn, max. 4): de standen worden zo naast elkaar
    // voorbereid, zoals de browser ook meerdere beelden tegelijk uitpakt
    const werkers: Worker[] = [];
    let werkerUrl = "";
    const wachtend = new Map<number, (b: ImageBitmap | null) => void>();
    let volgnummer = 0;
    if (typeof OffscreenCanvas !== "undefined" && "createImageBitmap" in window) {
      try {
        werkerUrl = URL.createObjectURL(new Blob([WERKER], { type: "text/javascript" }));
        const aantal = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
        for (let i = 0; i < aantal; i++) {
          const w = new Worker(werkerUrl);
          w.onmessage = (e: MessageEvent<{ id: number; beeld?: ImageBitmap; fout?: boolean }>) => {
            const klaarMet = wachtend.get(e.data.id);
            wachtend.delete(e.data.id);
            klaarMet?.(e.data.beeld ?? null);
          };
          werkers.push(w);
        }
      } catch {
        werkers.length = 0;
      }
    }
    const werker = werkers.length > 0;
    const viaWerker = (blob: Blob, dw: number, dh: number, vervaag: boolean) =>
      new Promise<ImageBitmap | null>((klaarMet) => {
        const id = ++volgnummer;
        wachtend.set(id, klaarMet);
        werkers[id % werkers.length].postMessage({ id, blob, dw, dh, vervaag });
      });

    /** Positie van de kaart en de titel (gsm): één keer meten, niet bij elk getekend beeld */
    let plaats: { kaartOnder: number; titelBoven: number } | null = null;

    const maat = () => {
      const r = doek.getBoundingClientRect();
      // Max. 2× de schermpunten: een iPhone heeft 3×, maar voor deze foto's is dat verschil niet te zien, terwijl het
      // tekenvlak dan 2,25× zo groot was (bij elk beeld van de draai hertekend)
      // Gsm/tablet: 1,5× (± de helft minder te tekenen per beeld, de draai haalde op gsm maar ± 30 beelden/s)
      const plafond = window.matchMedia("(hover: none), (pointer: coarse)").matches ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, plafond, 4096 / r.width, 4096 / r.height);
      const w = Math.max(2, Math.round(r.width * dpr));
      const h = Math.max(2, Math.round(r.height * dpr));
      doek.width = muur.width = w;
      doek.height = muur.height = h;
      const staand = r.width / r.height <= 1.2;
      const handheld = r.width <= 1023;
      const desktop = !handheld && !staand;
      // Gsm/tablet staand: de staande reeks (volledige beelden 1080 × 1920: showroom + wagen), zie tekenMobiel.
      portret = handheld && staand;
      // Desktop: de wagen links van het midden (de kaart staat rechts). Gsm/tablet liggend: midden, begrensd op de hoogte.
      if (desktop) {
        S = Math.min(w * 0.68, h * 1.3);
        cx = w * 0.37;
        cy = h * 0.47;
      } else {
        const laag = r.height <= 520;
        S = Math.min(w * 1.024, h * (laag ? 1.05 : 1.38));
        cx = w * 0.5;
        cy = h * (laag ? 0.5 : 0.47);
      }
      const spaarstand = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      // Gsm staand: de lichtere reeks (864 × 1536, sneller uit te pakken) zolang die minstens zo breed is als wat
      // getekend wordt; anders de volle reeks (1080 × 1920)
      const mobielNodig = Math.round(1080 * Math.max(w / 1080, (h * 0.9) / 1920));
      const volgende: Reeks = portret
        ? mobielNodig <= 864
          ? "mobiel-864"
          : "mobiel"
        : handheld
          ? "touch"
          : spaarstand
            ? "small"
            : S <= 2450
              ? "medium"
              : "large";
      if (volgende !== reeks) {
        reeks = volgende;
        serie++;
        stap = reeks === "small" ? 2 : 1;
        pakket.clear();
        ophalen.clear();
        mislukt.clear();
        kamer = null;
        if (!isMobiel(reeks)) {
          const k = new Image();
          k.onload = () => {
            kamer = k;
            muurKlaar = false;
            plan();
          };
          k.src = asset(`${MAP}/${reeks === "small" || reeks === "touch" ? "back" : "room"}.webp`);
        }
      }
      muurKlaar = false;
      getekend = -1;
      plaats = null;
      // Nieuwe schermmaat: de standen opnieuw uitpakken op de nieuwe maat (de bestanden zelf blijven)
      [...klaar.keys()].forEach(vergeet);
      maatTeller++;
    };
    let maatTeller = 0;

    /** Gsm: maat waarop een volledig staand beeld (1080 × 1920) getekend wordt */
    const mobielMaat = () => {
      const sc = Math.max(doek.width / 1080, (doek.height * 0.9) / 1920);
      return [Math.round(1080 * sc), Math.round(1920 * sc)] as const;
    };

    /** Bestand → beeld op tekenmaat (buiten de hoofdtaak waar de browser dat kan) */
    async function decodeer(blob: Blob, bw: number, bh: number): Promise<ImageBitmap | HTMLImageElement> {
      if ("createImageBitmap" in window) {
        try {
          return await createImageBitmap(blob, { resizeWidth: bw, resizeHeight: bh, resizeQuality: "high" });
        } catch {
          try {
            return await createImageBitmap(blob);
          } catch {
            /* hieronder via een gewoon beeld */
          }
        }
      }
      const url = URL.createObjectURL(blob);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        return img;
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    /** Stand n uitpakken op tekenmaat; desktop: met de zacht wegvloeiende randen erin */
    async function pakUit(n: number) {
      const blob = pakket.get(n);
      if (!blob) return;
      const s0 = serie;
      const m0 = maatTeller;
      let dw: number;
      let dh: number;
      if (isMobiel(reeks)) [dw, dh] = mobielMaat();
      else {
        const [, , bw, bh] = alpinaCrops[n];
        const r = S / 1920;
        dw = Math.max(1, Math.round(r * bw));
        dh = Math.max(1, Math.round(r * bh));
      }
      if (werker) {
        const beeld = await viaWerker(blob, dw, dh, !isMobiel(reeks));
        if (beeld && (s0 !== serie || m0 !== maatTeller || !actief)) {
          beeld.close();
          return;
        }
        if (beeld) {
          klaar.set(n, beeld);
          plan();
          return;
        }
        // Mislukt in de achtergrondtaak: hieronder in de hoofdtaak
      }
      const bron = await decodeer(blob, dw, dh);
      if (s0 !== serie || m0 !== maatTeller || !actief) {
        if ("close" in bron) bron.close();
        return;
      }
      if (isMobiel(reeks) && "close" in bron && bron.width === dw) {
        klaar.set(n, bron);
        plan();
        return;
      }
      const c = document.createElement("canvas");
      c.width = dw;
      c.height = dh;
      const l = c.getContext("2d")!;
      l.imageSmoothingQuality = "high";
      l.drawImage(bron, 0, 0, dw, dh);
      if ("close" in bron) bron.close();
      if (!isMobiel(reeks)) {
        l.globalCompositeOperation = "destination-in";
        let g = l.createLinearGradient(0, 0, dw, 0);
        g.addColorStop(0, "rgb(0 0 0 / 0)");
        g.addColorStop(0.06, "#000");
        g.addColorStop(0.94, "#000");
        g.addColorStop(1, "rgb(0 0 0 / 0)");
        l.fillStyle = g;
        l.fillRect(0, 0, dw, dh);
        g = l.createLinearGradient(0, 0, 0, dh);
        g.addColorStop(0, "rgb(0 0 0 / 0)");
        g.addColorStop(0.05, "#000");
        g.addColorStop(0.9, "#000");
        g.addColorStop(1, "rgb(0 0 0 / 0)");
        l.fillStyle = g;
        l.fillRect(0, 0, dw, dh);
      }
      klaar.set(n, c);
      plan();
    }

    /** Showroom uitrekken: buitenkant, lichtstreep, zijmuur, achterwand (achter de wagen), en gespiegeld rechts */
    const tekenMuur = () => {
      if (!kamer) return;
      const w = muur.width;
      const h = muur.height;
      const a = kamer.naturalWidth;
      const b = kamer.naturalHeight;
      const k = (S * 9) / 16;
      const links = cx - 0.43 * S;
      const rechts = cx + 0.43 * S;
      const rest = w - rechts;
      const dikte = Math.min(0.011 * S, Math.max(1, Math.min(links, rest) * 0.3));
      const x = [0, links * 0.52 - dikte, links * 0.52 + dikte, links, rechts, w - rest * 0.52 - dikte, w - rest * 0.52 + dikte, w].map(Math.round);
      const y = [0, cy - 0.44 * k, cy + 0.42 * k, h].map(Math.round);
      const u = [0, 0.038, 0.058, 0.07, 0.93, 0.942, 0.962, 1];
      const v = [0, 0.06, 0.92, 1];
      mctx.fillStyle = ACHTERGROND;
      mctx.fillRect(0, 0, w, h);
      mctx.imageSmoothingQuality = "high";
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 3; j++) {
          const dw = x[i + 1] - x[i];
          const dh = y[j + 1] - y[j];
          if (dw <= 0 || dh <= 0) continue;
          mctx.drawImage(kamer, a * u[i], b * v[j], a * (u[i + 1] - u[i]), b * (v[j + 1] - v[j]), x[i], y[j], dw, dh);
        }
      muurKlaar = true;
    };

    // Intro (donkere blokken)
    let introStart = rustig ? -Infinity : performance.now();

    function teken(n: number) {
      const w = doek.width;
      const h = doek.height;
      if (!muurKlaar) tekenMuur();
      if (kamer) ctx.drawImage(muur, 0, 0);
      else {
        ctx.fillStyle = ACHTERGROND;
        ctx.fillRect(0, 0, w, h);
      }
      const beeld = klaar.get(n);
      if (beeld && isMobiel(reeks)) {
        // Volledig staand beeld (al op tekenmaat uitgepakt): schermbreed, de wagen tussen de kaart en de titel; boven-
        // en onderrand vloeien over in het donker
        const bw = beeld.width;
        const bh = beeld.height;
        const x = Math.round((w - bw) / 2);
        if (!plaats) {
          // De wagen (motorkap ± 33 %, wielen ± 66 % van de beeldhoogte) tussen de kaart en de titel; de kaart mag de
          // motorkap een klein beetje overlappen. Eén keer gemeten (opnieuw na herschalen).
          const plak = doek.getBoundingClientRect();
          const dpr = w / Math.max(1, plak.width);
          const kaartEl = sectie.querySelector(".alpina-kaart-plaats");
          plaats = {
            kaartOnder: kaartEl ? (kaartEl.getBoundingClientRect().bottom - plak.top) * dpr : h * 0.3,
            titelBoven: (band.getBoundingClientRect().top - plak.top) * dpr,
          };
        }
        const overlap = bh * 0.04;
        const ruimte = plaats.titelBoven - (plaats.kaartOnder - overlap);
        const y = Math.round(plaats.kaartOnder - overlap + ruimte / 2 - bh * 0.5);
        ctx.drawImage(beeld, x, y);
        const vloei = (y0: number, y1: number) => {
          const g = ctx.createLinearGradient(0, y0, 0, y1);
          g.addColorStop(0, ACHTERGROND);
          g.addColorStop(1, "rgb(13 13 17 / 0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, Math.min(y0, y1) - 1, w, Math.abs(y1 - y0) + 2);
        };
        if (y > 0) vloei(y, y + bh * 0.08);
        if (y + bh < h) vloei(y + bh, y + bh * 0.9);
        getekend = n;
      } else if (beeld) {
        const [x, y] = alpinaCrops[n];
        const r = S / 1920;
        ctx.drawImage(beeld, Math.round(cx + r * (x - 960)), Math.round(cy + r * (y - 540)));
        getekend = n;
      }
      // Intro: donkere blokken die het beeld onthullen (overlappend getekend: geen naden)
      const verstreken = performance.now() - introStart;
      if (verstreken < INTRO_DUUR + 50) {
        const bwk = w / KOLOMMEN;
        const bhk = h / RIJEN;
        for (let i = 0; i < KOLOMMEN * RIJEN; i++) {
          const t = Math.min(1, Math.max(0, (verstreken - blokVertraging[i]) / BLOK_DUUR));
          const a = 1 - zacht(t);
          if (a <= 0) continue;
          ctx.fillStyle = `rgb(13 13 17 / ${a})`;
          ctx.fillRect(Math.floor((i % KOLOMMEN) * bwk), Math.floor(Math.floor(i / KOLOMMEN) * bhk), Math.ceil(bwk) + 1, Math.ceil(bhk) + 1);
        }
      }
    }

    /** Eén stand als bestand binnenhalen (één keer opnieuw proberen bij een fout) */
    const haal = (n: number, opnieuw = false) => {
      const s0 = serie;
      ophalen.add(n);
      fetch(asset(`${MAP}/${reeks}/${pad(n)}.webp`), { priority: afstand(n, doel) <= 3 ? "high" : "low" } as RequestInit)
        .then((res) => {
          if (!res.ok) throw new Error(String(res.status));
          return res.blob();
        })
        .then((blob) => {
          if (s0 !== serie) return;
          pakket.set(n, blob);
          ophalen.delete(n);
          plan();
        })
        .catch(() => {
          if (s0 !== serie) return;
          ophalen.delete(n);
          if (!opnieuw) return haal(n, true);
          mislukt.add(n);
          plan();
        });
    };

    /** Alle standen binnenhalen, eerst die rond de huidige stand (in de draairichting); max. 6 tegelijk */
    const haalVolgende = () => {
      for (let k = 0; k <= FRAMES / 2 && ophalen.size < 6; k++)
        for (const i of [rond(doel + k * stap * richting), rond(doel - k * stap * richting)]) {
          if (ophalen.size >= 6) break;
          if (i % stap || pakket.has(i) || ophalen.has(i) || mislukt.has(i)) continue;
          haal(i);
        }
    };

    // ——— Scroll → hoek, teller en band; beelden laden en tekenen ———
    const bijwerken = () => {
      rafTeken = 0;
      if (!actief) return;
      const r = sectie.getBoundingClientRect();
      const bereik = Math.max(1, r.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / bereik));
      // Volledige omwenteling; bij 100 % terug op beeld 000
      const n = rond(stap * Math.round((p * FRAMES) / stap));
      if (n !== doel) richting = afstand(n, rond(doel + 1)) < afstand(n, rond(doel - 1)) ? 1 : -1;
      // Snelheid (standen per beeld, uitgevlakt): hoe sneller je scrolt, hoe verder vooruit er uitgepakt wordt
      snelheid = snelheid * 0.7 + afstand(n, doel) * 0.3;
      doel = n;

      // Uitgepakt houden: de gekozen stand en de buren, ruimer in de draairichting. De bestanden zijn al binnen, dus
      // dit is enkel nog uitpakken (snel, buiten de hoofdtaak).
      const mobiel = isMobiel(reeks);
      const vooruit = Math.min(mobiel ? 28 : 20, (mobiel ? 12 : reeks === "large" ? 6 : 9) + Math.round(snelheid * 4));
      const terug = mobiel ? 4 : 3;
      const rij = [doel];
      for (let k = 1; k <= vooruit; k++) {
        rij.push(rond(doel + k * stap * richting));
        if (k <= terug) rij.push(rond(doel - k * stap * richting));
      }

      // Welk beeld tekenen? Het doel zelf als het klaarstaat. Anders het klaarstaande beeld dat het dichtst bij het
      // doel ligt, maar enkel op de weg van het getekende beeld naar het doel: de wagen draait zo altijd mee in de
      // richting van het scrollen en springt nooit naar een stand ver ernaast (om daarna terug te springen).
      const bruikbaar = (i: number) => klaar.has(i);
      let beste: number | undefined = bruikbaar(doel) ? doel : undefined;
      if (beste === undefined && getekend >= 0 && bruikbaar(getekend)) {
        beste = getekend;
        const weg = afstand(getekend, doel);
        const zin = afstand(rond(getekend + 1), doel) < weg ? 1 : -1;
        for (let k = 1; k < weg; k++) {
          const i = rond(getekend + k * zin);
          if (bruikbaar(i)) beste = i;
        }
      }
      // Nog niets getekend (begin): het dichtstbijzijnde klaarstaande beeld
      if (beste === undefined)
        for (const i of klaar.keys()) if (beste === undefined || afstand(doel, i) < afstand(doel, beste)) beste = i;
      const introLoopt = performance.now() - introStart < INTRO_DUUR + 50;
      if (beste !== undefined && (beste !== getekend || (!muurKlaar && !isMobiel(reeks)) || introLoopt)) teken(beste);
      else if (beste === undefined) teken(-1);
      // Geheugen: enkel het venster en het getekende beeld uitgepakt houden
      for (const i of [...klaar.keys()]) if (i !== beste && i !== getekend && !rij.includes(i)) vergeet(i);
      for (const i of rij) {
        if (uitpakken.size >= 6) break;
        if (klaar.has(i) || uitpakken.has(i) || !pakket.has(i)) continue;
        uitpakken.add(i);
        pakUit(i).finally(() => uitpakken.delete(i));
      }
      haalVolgende();

      // Teller, balk en titelband pas nu bijwerken: eerst schrijven en dan (bij het tekenen) meten zou de browser
      // dwingen de opmaak midden in het beeld opnieuw te berekenen
      const graden = `${Math.round(p * 360)}°`;
      if (gradenRef.current && gradenRef.current.textContent !== graden) gradenRef.current.textContent = graden;
      if (balkRef.current) balkRef.current.style.transform = `scaleX(${p})`;
      if (bandBreedte < 0) bandBreedte = Math.max(0, band.scrollWidth - band.clientWidth);
      band.style.setProperty("--x", `${-p * bandBreedte}px`);
    };
    function plan() {
      if (!rafTeken) rafTeken = requestAnimationFrame(bijwerken);
    }

    // Intro afspelen (wacht tot de laadintro van de site weg is)
    let introRaf = 0;
    const speelIntro = () => {
      if (rustig) return;
      cancelAnimationFrame(introRaf);
      const html = document.documentElement;
      introStart = Infinity;
      // De blokken mogen pas wegvallen wanneer er iets te onthullen valt: de eerste hoek van de wagen (en op desktop de
      // showroom) moet geladen zijn. Bij het herladen gebeurt dat onder het laadscherm van de site, maar bij het klikken
      // vanaf een andere pagina start de hero meteen; zonder deze wacht liep de intro dan af op een leeg (donker)
      // canvas en verscheen de wagen pas daarna in één keer. Vangnet: na 4 s toch starten.
      let wachtSinds = -1;
      const eersteKlaar = () => klaar.size > 0 && (isMobiel(reeks) || kamer !== null);
      const lus = (nu: number) => {
        if (wachtSinds < 0) wachtSinds = nu;
        if (introStart === Infinity && html.dataset.intro !== "actief" && (eersteKlaar() || nu - wachtSinds > 4000)) introStart = nu;
        getekend = -1;
        plan();
        if (introStart === Infinity || nu - introStart < INTRO_DUUR + 50) introRaf = requestAnimationFrame(lus);
      };
      introRaf = requestAnimationFrame(lus);
    };

    const herschaal = () => {
      bandBreedte = -1;
      maat();
      plan();
    };
    const ro = new ResizeObserver(herschaal);
    ro.observe(doek);
    // De titelband wordt breder zodra het lettertype en de merklogo's binnen zijn: dan opnieuw meten
    const bandRo = new ResizeObserver(() => {
      bandBreedte = -1;
      plaats = null; // de titel kan verschoven zijn: de wagen opnieuw tussen kaart en titel zetten
      plan();
    });
    if (band.firstElementChild) bandRo.observe(band.firstElementChild);

    // Uit beeld: geheugen vrijmaken; terug in beeld: intro opnieuw
    let inBeeld = true;
    const waarnemer = new IntersectionObserver(
      ([e]) => {
        actief = e.isIntersecting;
        if (actief) {
          if (!inBeeld) speelIntro();
          getekend = -1;
          plan();
        } else [...klaar.keys()].forEach(vergeet);
        inBeeld = actief;
      },
      { rootMargin: "200px" },
    );
    waarnemer.observe(sectie);

    // ——— Slepen / vegen: horizontaal over de wagen draait hem (de pagina scrolt mee), verticaal scrolt gewoon ———
    let sleep: { id: number; x: number; y: number; p: number; bezig: boolean } | null = null;
    const voortgang = () => {
      const r = sectie.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
    };
    const neer = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      sleep = { id: e.pointerId, x: e.clientX, y: e.clientY, p: voortgang(), bezig: false };
    };
    const beweeg = (e: PointerEvent) => {
      if (!sleep || e.pointerId !== sleep.id) return;
      const dx = sleep.x - e.clientX;
      const dy = sleep.y - e.clientY;
      if (!sleep.bezig) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          sleep = null; // verticaal: gewoon scrollen
          return;
        }
        sleep.bezig = true;
        doek.setPointerCapture(e.pointerId);
        doek.classList.add("sleept");
      }
      const r = sectie.getBoundingClientRect();
      const bereik = Math.max(1, r.height - window.innerHeight);
      const p = Math.min(1, Math.max(0, sleep.p + dx / doek.clientWidth));
      window.scrollTo({ top: window.scrollY + r.top + bereik * p, behavior: "instant" });
    };
    const los = () => {
      sleep = null;
      doek.classList.remove("sleept");
    };
    doek.addEventListener("pointerdown", neer);
    doek.addEventListener("pointermove", beweeg);
    doek.addEventListener("pointerup", los);
    doek.addEventListener("pointercancel", los);
    doek.addEventListener("lostpointercapture", los);

    window.addEventListener("scroll", plan, { passive: true });
    herschaal();
    speelIntro();
    return () => {
      serie++;
      actief = false;
      ro.disconnect();
      bandRo.disconnect();
      waarnemer.disconnect();
      window.removeEventListener("scroll", plan);
      doek.removeEventListener("pointerdown", neer);
      doek.removeEventListener("pointermove", beweeg);
      doek.removeEventListener("pointerup", los);
      doek.removeEventListener("pointercancel", los);
      doek.removeEventListener("lostpointercapture", los);
      cancelAnimationFrame(rafTeken);
      cancelAnimationFrame(introRaf);
      [...klaar.keys()].forEach(vergeet);
      werkers.forEach((w) => w.terminate());
      if (werkerUrl) URL.revokeObjectURL(werkerUrl);
    };
  }, []);

  const kaart = (
    <div className="alpina-kaart">
      <p className="alpina-chip">
        <Strepen className="h-2.5 w-3 shrink-0" />
        {label}
      </p>
      <p className="alpina-kaart-titel mt-5 text-balance">{ondertitel}</p>
      <div className="t-intro mt-4 space-y-1 text-white/90">
        {tekst.map((zin) => (
          <p key={zin}>{zin}</p>
        ))}
      </div>
      <div className="alpina-kaart-knop mt-7">
        <Knop href={knop.href} op="zwart">
          {knop.label}
        </Knop>
      </div>
    </div>
  );

  return (
    <>
      <section ref={sectieRef} className="alpina-hero vlak-donker relative">
        <h1 className="sr-only">
          {eyebrow}: {titel}
        </h1>
        <div className="alpina-plak">
          <canvas ref={doekRef} aria-label="BMW Alpina B3 Touring met open motorkap, draait mee terwijl je scrolt" role="img" className="alpina-doek" />
          <div aria-hidden="true" className="alpina-waas" />

          {/* Gradenteller */}
          <div aria-hidden="true" className="alpina-graden">
            <span ref={gradenRef} className="alpina-graden-getal">
              0°
            </span>
            <span className="alpina-graden-baan">
              <span ref={balkRef} className="alpina-graden-balk" />
            </span>
            <span className="alpina-graden-eind">360°</span>
          </div>

          {/* Reusachtige titel (strepen ervoor) met de eyebrow erboven, uitgelijnd op de J: schuiven samen mee */}
          <div ref={bandRef} aria-hidden="true" className="alpina-band">
            <span className="alpina-band-tekst">
              <span className="alpina-eyebrow">{eyebrow}</span>
              <Strepen className="alpina-titel-strepen" />
              <span className="alpina-titel">
                {bandWoorden.map((woord, i) => {
                  const merk = MERKLOGO[woord.toLowerCase()];
                  return merk ? (
                    // Draaiend embleem (SVG-animatie); bij "beperk beweging" het stilstaande vooraanzicht
                    <picture key={i} className={cn("alpina-merklogo", merk.klasse)}>
                      <source media="(prefers-reduced-motion: reduce)" srcSet={asset(merk.stil)} />
                      {/* Gsm/tablet: dezelfde draai als geanimeerde WebP (de SVG-animatie wordt bij elk beeld herberekend) */}
                      <source media="(hover: none), (pointer: coarse)" srcSet={asset(merk.gsm)} type="image/webp" />
                      <img src={asset(merk.draai)} alt="" draggable={false} />
                    </picture>
                  ) : (
                    <span key={i}>{woord}</span>
                  );
                })}
              </span>
            </span>
          </div>

          {/* Kaart: desktop rechts naast de wagen; gsm/tablet compact rechtsboven */}
          <div className="alpina-kaart-plaats">{kaart}</div>

          <ScrollWijzer />
        </div>
      </section>
    </>
  );
}
