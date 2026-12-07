# Cartist — website

Next.js (App Router) + TypeScript + Tailwind CSS. Wordt gebouwd als vaste pagina's voor GitHub Pages.

## Starten

```bash
npm install
npm run dev     # lokaal bekijken op http://localhost:3000
npm run build   # bouwt de volledige site in de map /out
```

## Waar staat wat?

| Map | Waarvoor |
|---|---|
| `src/app/` | De pagina's. Elke map is een pagina (`aanbod`, `contact`, …). |
| `src/content/` | Alle teksten per pagina, letterlijk uit de copy. **Teksten aanpassen? Hier.** |
| `src/data/wagens.ts` | De wagens in het aanbod (uit de map "Auto's"). Foto's in `public/images/wagens/<slug>/`. |
| `src/data/reviews.json` | De echte reviews van Google en AutoScout24 (zie hieronder). Leeg = reviewsecties verborgen. |
| `src/components/` | Bouwstenen: header, footer, Cartist-knop, sliders, formulieren. |
| `src/app/globals.css` | Huisstijl: kleuren en typeschaal (uit Cartist-Huisstijl). |
| `src/fonts/` | Archivo en DM Sans (eigen fontbestanden uit de huisstijl). |
| `public/images/` | Foto's — zie `FOTO-BRONNEN.md`. |
| `public/logo/` | Logo's uit de huisstijl. |

## Instellingen (bestand `.env.local`, zie `.env.example`)

```
NEXT_PUBLIC_SITE_URL=https://www.cartist.be                 # echte site: vindbaar in Google + sitemap.xml
NEXT_PUBLIC_FORM_ENDPOINT=https://formspree.io/f/xxxxxxx   # formulieren -> e-mail
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX                              # Google Analytics 4 (na toestemming)
NEXT_PUBLIC_META_PIXEL_ID=000000000000000                   # Meta Pixel (na toestemming)
NEXT_PUBLIC_BASE_PATH=/naam-van-repository                  # enkel op github.io zonder eigen domein
```

- Zonder `NEXT_PUBLIC_SITE_URL` is de build een testsite: `noindex` op elke pagina en robots.txt blokkeert alles.
- Zonder `NEXT_PUBLIC_FORM_ENDPOINT` staan de formulieren in testmodus (er wordt niets verstuurd).
- Zonder GA- of Pixel-ID wordt dat script nooit geladen (ook niet na toestemming).

## Beheer (CMS)

Op `/beheer/` kunnen Steven en Isolde inloggen (e-mail + wachtwoord) en wagens toevoegen, bewerken of verwijderen. Achter de
schermen doet de Cloudflare Worker in `cms-worker/` de login en schrijft de wijziging als commit naar
`src/data/wagens.json` en `public/images/wagens/<slug>/`; GitHub Actions publiceert de site daarna opnieuw (± 3-5 min).
Instellen en gebruikers toevoegen: zie `cms-worker/README.md`.

## Beelden

- `npm run build` maakt eerst van elke foto kleinere WebP- en AVIF-versies (`scripts/beelden-optimaliseren.mjs`,
  uitvoer in `public/geoptimaliseerd/`). Nieuwe foto? Gewoon in `public/images/` zetten en opnieuw bouwen.
- 3D-draairenders van een nieuwe wagen: regel toevoegen in `scripts/draairenders-importeren.mjs` en
  `node scripts/draairenders-importeren.mjs <slug>` uitvoeren.

## Reviews toevoegen of verversen

De reviews komen uit de Word-bestanden in de map `Reviews` (naast deze projectmap):
`Google.docx` (gekopieerd van Google Maps) en `Autoscout.docx` (naam op één regel, review op de volgende).
Een regel als `5 sterren:` of `4,5 sterren` zet de score voor de reviews eronder. Vul de bestanden aan en voer uit:

```bash
node scripts/reviews-importeren.mjs
```

Het script zet alle reviews in `src/data/reviews.json` (Google en AutoScout24 door elkaar), met de namen ingekort
tot voornaam + initiaal. In de popup ("Lees meer") staat bij elke review "Ook een tevreden klant worden?" met de knop
"Neem contact met ons op". Daarna `npm run build`.

## Voor de site online gaat

- [ ] Prijs, bouwjaar en overige gegevens van de wagens aanvullen (`src/data/wagens.ts`)
- [ ] Eigen foto's voor de brandboard-sfeerbeelden (`public/images/`), ook van Steven & Isolde (Over ons)
- [ ] E-mail en openingsuren (`src/content/site.ts`), en alle `[TEKST ONTBREEKT]` (jaartal, cijfers op Over ons)
- [ ] Formulier koppelen (`NEXT_PUBLIC_FORM_ENDPOINT`)
