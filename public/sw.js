/*
 * Service worker van Cartist — browsercaching voor terugkerende bezoekers.
 *
 * GitHub Pages laat browsers alles maar 10 minuten bewaren (Cache-Control: max-age=600) en dat valt daar niet aan te
 * passen. Deze service worker houdt daarom zelf bij wat al eens gedownload is:
 *  - scripts, stijlen en lettertypes (/_next/static/…): hebben een unieke naam per versie → uit de cache, altijd;
 *  - foto's, 3D-beelden, logo's (/images, /geoptimaliseerd, /logo): meteen uit de cache, op de achtergrond nagekeken
 *    (stale-while-revalidate), zodat een aangepaste foto bij het volgende bezoek klopt;
 *  - pagina's en paginagegevens: altijd eerst vers van het net (nieuwe versie meteen zichtbaar); zonder net de laatst
 *    bewaarde versie.
 * Nooit: /beheer/ (CMS), andere websites, en alles wat geen gewone GET-aanvraag is.
 *
 * Noodstop: vervang dit bestand door een versie die enkel `self.registration.unregister()` doet.
 * Logica gewijzigd? Verhoog VERSIE: oude caches worden dan opgeruimd.
 */
const VERSIE = "v4"; // v4: lichter gecomprimeerde beelden (zelfde bestandsnamen)
const STATISCH = `cartist-statisch-${VERSIE}`;
const BEELDEN = `cartist-beelden-${VERSIE}`;
const PAGINAS = `cartist-paginas-${VERSIE}`;
const MAX_BEELDEN = 1200;
const MAX_PAGINAS = 60;
const MAX_STATISCH = 400; // oude scripts van vorige versies van de site niet eeuwig bewaren
const NAKIJKEN = 6 * 60 * 60 * 1000; // beelden hoogstens om de 6 uur opnieuw nakijken
const basis = new URL(self.registration.scope).pathname; // bv. "/" of "/cartist-website/"

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const geldig = [STATISCH, BEELDEN, PAGINAS];
      for (const naam of await caches.keys()) if (naam.startsWith("cartist-") && !geldig.includes(naam)) await caches.delete(naam);
      await self.clients.claim();
    })(),
  );
});

/** Cache niet eindeloos laten groeien: de oudste items eruit (één keer per zoveel toevoegingen) */
const tellers = {};
async function snoei(naam, max) {
  tellers[naam] = (tellers[naam] || 0) + 1;
  if (tellers[naam] % 25) return;
  const cache = await caches.open(naam);
  const sleutels = await cache.keys();
  for (let i = 0; i < sleutels.length - max; i++) await cache.delete(sleutels[i]);
}

const bewaarbaar = (res) => res && res.ok && res.type === "basic";

self.addEventListener("fetch", (e) => {
  const v = e.request;
  if (v.method !== "GET" || v.headers.has("range")) return;
  const url = new URL(v.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(basis)) return;
  const pad = "/" + url.pathname.slice(basis.length);
  if (pad.startsWith("/beheer") || pad === "/sw.js") return;

  // 1. Scripts, stijlen, lettertypes met een versie in de naam: cache eerst
  if (pad.startsWith("/_next/static/")) {
    e.respondWith(
      caches.open(STATISCH).then(async (cache) => {
        const bewaard = await cache.match(v);
        if (bewaard) return bewaard;
        const res = await fetch(v);
        if (bewaarbaar(res)) cache.put(v, res.clone()).then(() => snoei(STATISCH, MAX_STATISCH));
        return res;
      }),
    );
    return;
  }

  // 2. Beelden: meteen uit de cache, op de achtergrond bijwerken
  if (/^\/(images|geoptimaliseerd|logo)\//.test(pad) || /\.(webp|avif|jpe?g|png|svg|glb|woff2?)$/i.test(pad)) {
    e.respondWith(
      caches.open(BEELDEN).then(async (cache) => {
        const bewaard = await cache.match(v);
        const vers = () => fetch(v)
          .then((res) => {
            if (bewaarbaar(res)) cache.put(v, res.clone()).then(() => snoei(BEELDEN, MAX_BEELDEN));
            return res;
          })
          .catch(() => bewaard);
        if (bewaard) {
          // Pas opnieuw nakijken als de bewaarde versie ouder is dan 6 uur (niet bij elk bezoek honderden aanvragen)
          const datum = Date.parse(bewaard.headers.get("date") || "");
          if (!(Date.now() - datum < NAKIJKEN)) e.waitUntil(vers());
          return bewaard;
        }
        return vers();
      }),
    );
    return;
  }

  // 3. Pagina's en paginagegevens: eerst het net, anders de laatst bewaarde versie
  if (v.mode === "navigate" || url.searchParams.has("_rsc") || pad.endsWith(".txt")) {
    e.respondWith(
      fetch(v)
        .then((res) => {
          if (bewaarbaar(res)) {
            const kopie = res.clone();
            caches.open(PAGINAS).then((cache) => cache.put(v, kopie).then(() => snoei(PAGINAS, MAX_PAGINAS)));
          }
          return res;
        })
        .catch(async () => (await caches.match(v)) || Response.error()),
    );
  }
});
