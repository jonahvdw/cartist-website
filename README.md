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
| `src/data/wagens.ts` | De wagens (nu voorbeeldwagens). Later te vervangen door AutoScout24. |
| `src/data/reviews.ts` | Reviews (nu VOORBEELDREVIEWS, niet online zetten). |
| `src/components/` | Bouwstenen: header, footer, Cartist-knop, sliders, formulieren. |
| `src/app/globals.css` | Huisstijl: kleuren en typeschaal (uit Cartist-Huisstijl). |
| `src/fonts/` | Archivo en DM Sans (eigen fontbestanden uit de huisstijl). |
| `public/images/` | Foto's — zie `FOTO-BRONNEN.md` (allemaal tijdelijk). |
| `public/logo/` | Logo's uit de huisstijl. |

## Instellingen (bestand `.env.local`)

```
NEXT_PUBLIC_FORM_ENDPOINT=https://formspree.io/f/xxxxxxx   # formulieren -> e-mail
NEXT_PUBLIC_BASE_PATH=/naam-van-repository                  # enkel op github.io zonder eigen domein
```

Zonder `NEXT_PUBLIC_FORM_ENDPOINT` staan de formulieren in testmodus (er wordt niets verstuurd).

## Voor de site online gaat

- [ ] Voorbeeldreviews vervangen door echte Google-reviews (`src/data/reviews.ts`)
- [ ] Voorbeeldwagens vervangen / AutoScout24 koppelen (`src/data/wagens.ts`)
- [ ] Eigen foto's (`public/images/`), ook van Steven & Isolde (Over ons)
- [ ] Alle `[TEKST ONTBREEKT]` invullen (adres, telefoon, e-mail, openingsuren, jaartal, cijfers)
- [ ] Formulier koppelen (`NEXT_PUBLIC_FORM_ENDPOINT`)
