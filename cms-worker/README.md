# Cartist CMS — Cloudflare Worker

De beheerpagina `/beheer/` van de website (wagens toevoegen, bewerken en verwijderen) praat met deze Worker. Enkel de Worker mag iets wijzigen in de repository;
de website zelf blijft volledig statisch (GitHub Pages).

```
/beheer/ (browser)  →  Worker (login, controle, validatie)  →  GitHub (commit)  →  GitHub Actions bouwt en publiceert
```

## Eenmalig instellen (± 15 minuten)

1. **GitHub-sleutel voor de Worker** — github.com → Settings → Developer settings → Personal access tokens →
   *Fine-grained tokens* → Generate:
   - Repository access: *Only select repositories* → enkel de repository van de website
   - Permissions: *Contents: Read and write* (verder niets)
   - Vervaldatum: bv. 1 jaar (zet een herinnering om te vernieuwen)
2. **Cloudflare** (gratis account volstaat) — in deze map:
   ```bash
   npm install
   npx wrangler login
   npx wrangler kv namespace create POGINGEN     # het id invullen in wrangler.toml
   ```
   Vul in `wrangler.toml` ook `REPO` (bv. `2bee/cartist-website`) en `ALLOWED_ORIGINS` (het adres van de site) in.
3. **Geheimen** (worden versleuteld bij Cloudflare bewaard, nooit in de code):
   ```bash
   npx wrangler secret put GITHUB_TOKEN     # de sleutel uit stap 1
   npx wrangler secret put JWT_SECRET       # lange willekeurige tekst, bv. uitvoer van: openssl rand -hex 32
   npx wrangler secret put GEBRUIKERS       # zie "Gebruikers" hieronder
   ```
4. **Publiceren**: `npx wrangler deploy` → je krijgt een adres zoals `https://cartist-cms.<naam>.workers.dev`.
5. **Website koppelen**: op GitHub → Settings → Secrets and variables → Actions → Variables:
   `NEXT_PUBLIC_CMS_API` = het adres uit stap 4. Daarna opnieuw publiceren (push of "Run workflow").

## Gebruikers

Eenvoudigst: `node gebruikers-instellen.mjs` (in de app Terminal, in deze map). Het vraagt per persoon e-mailadres,
naam en wachtwoord (onzichtbaar) en zet de volledige lijst meteen bij Cloudflare. Elke keer vervangt het de hele
lijst: iemand toevoegen of verwijderen = het script opnieuw uitvoeren met de juiste personen.

Met de hand kan ook. Wachtwoorden worden nooit leesbaar bewaard, enkel als hash. Per gebruiker:

```bash
node wachtwoord-hash.mjs        # vraagt het wachtwoord (min. 12 tekens) en toont de hash
```

`GEBRUIKERS` is een lijst in JSON, bv.:

```json
[{"email":"steven@cartist.be","naam":"Steven","hash":"pbkdf2$100000$..."},
 {"email":"isolde@cartist.be","naam":"Isolde","hash":"pbkdf2$100000$..."}]
```

Iemand toegang ontnemen: uit de lijst halen en `npx wrangler secret put GEBRUIKERS` opnieuw uitvoeren (werkt meteen,
ook voor wie nog ingelogd is). Iedereen tegelijk uitloggen: `JWT_SECRET` vervangen.

## Beveiliging in het kort

- Inloggen: wachtwoord-hash met PBKDF2-SHA256 (100.000 rondes); na 5 mislukte pogingen per e-mailadres (of 20 per
  internetverbinding) 15 minuten geblokkeerd. Sessie van 8 uur, enkel in het tabblad (sessionStorage).
- Enkel aanvragen vanaf het adres van de site (CORS); alle invoer wordt in de Worker opnieuw gecontroleerd.
- Foto's: enkel echte JPEG/WebP/PNG-bestanden (gecontroleerd op de inhoud), max. 8 MB per foto, max. 40.
- De GitHub-sleutel kan enkel bestanden van deze ene repository lezen en schrijven, en staat enkel in de Worker.
- Elke wijziging is een gewone commit ("CMS: wagen toegevoegd — … (door …)"): alles is terug te zien en terug te draaien.

## Lokaal testen

`.dev.vars` (niet in git) met dezelfde namen als hierboven, en `npx wrangler dev --local`. Zet in de website
`.env.local`: `NEXT_PUBLIC_CMS_API=http://127.0.0.1:8787`, en `ALLOWED_ORIGINS=http://localhost:3000` in `.dev.vars`.
Met `GITHUB_API=…` in `.dev.vars` kan de Worker naar een nep-GitHub schrijven (online nooit invullen).
