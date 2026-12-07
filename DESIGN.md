# Cartist — ontwerpcontract (2BEE Webdesign)

## Besliskaart
| | | Status |
|---|---|---|
| Bezoeker | Bestuurder van een BMW of MINI in de regio, met een wagen die moet binnen óf op zoek naar een betrouwbare tweedehands | aanname (doelgroepanalyse) |
| Twee intenties | 1. een wagen kopen → `/aanbod/` · 2. onderhoud of herstelling → `/onderhoud-en-herstellingen/` | bevestigd (notities: "2 grote knoppen") |
| Hoofdactie | Contact opnemen / afspraak maken via het formulier (`/contact/#formulier`) | bevestigd |
| Grootste bezwaar | Wantrouwen tegenover garages en handelaars: hoge facturen, meerwerk zonder verwittiging, verborgen gebreken | bevestigd (copy) |
| Bewijs | Car-Pass, één jaar garantie, antwoord binnen 48 u (copy). Google-score 4,9/5 (113) | Google-score: nog te verifiëren |
| Nog nodig | Echte reviews, echte foto's (garage, Steven & Isolde), adres/telefoon/e-mail/openingsuren, formulier-endpoint | nog nodig |

## Art direction: "Confident service" met een technische ondertoon
Drie herkenbare keuzes:
1. **De drie strepen zijn het enige ornament.** Ze staan in de Cartist-knop (`Cartist-Knoppen.png`: zwart vlak op wit, wit vlak op zwart, label gecentreerd). Er komen geen extra decoratieve vormen of gradients bij. Geen sectielabels: enkel tekst uit de copy.
2. **Kleurcode per intentie.** Vermiljoen = werkplaats (onderhoud), kobalt = aanbod (wagens), cyaan = algemeen. Die code keert terug in de hero-tegels, de paginahero's en de dunne lijnen.
3. **Technische rijen in plaats van kaarten.** Argumenten, pijnpunten en USP's staan als genummerde rijen met fijne lijnen, als een werkbon. Kaarten zijn er alleen voor vergelijkbare eenheden (wagens, reviews).

## Tokens (zie `src/app/globals.css`)
- Letters: Archivo (koppen), DM Sans (tekst). Typeschaal: `t-display` … `t-klein`.
- Kleurrollen: achtergrond wit / papier `#f4f3ef` / zwart. Tekst zwart, secundair `tekst-2`. Actie = zwarte Cartist-knop (wit op donker). Lijn `lijn`. Fout `fout`.
- Container max. 1280 px, zijruimte 16 / 24 / 32 px. Sectiepadding 64 / 80 / 112 px.
- Vorm: geen afronding (rechte hoeken), randen van 1 px, geen schaduwen. Uitzonderingen: het embleem in de intro en het licht/de schaduw op het podium in de hero.

## Paginaopbouw home (bezoekersvraag → sectie)
| Sectie | Bezoekersvraag | Actie |
|---|---|---|
| Podiumhero: tekst links, BMW 2 Reeks Coupé recht van voren in het midden, 3 USP's rechts (lijn naar de wagen), twee knoppen naast elkaar, reviewband onderaan | Is dit voor mij, en waar moet ik zijn? Kan ik ze vertrouwen? | Aanbod / Onderhoud |
| Aanbodcarrousel: wagens uit het aanbod als 3D-draairender op papierwit (midden: zijaanzicht), model ("118i", "330e", "i3") groot erachter, tekst linksboven, streepjes onderaan | Wat hebben ze nu staan? | Bekijk deze wagen / Volledig aanbod |
| Verkochte wagens (enkel zichtbaar zodra er echte verkochte wagens zijn) | Verkopen ze echt wagens? | — |
| Te vaak gebeurt het… | Begrijpen ze mijn frustratie? | — |
| Cartist toont dat het anders kan + reviews | Kan ik ze vertrouwen? | — |
| Om Cartist samen te vatten (genummerd) | Wat doen ze anders? | Over ons |
| Wagens in de spotlight | Wat staat er nu te koop? | Aanbod |
| Veelgestelde vragen | Wat houdt me nog tegen? | — |
| Formulier | Hoe zet ik de stap? | Verstuur je bericht |

## Motion
| Patroon | Waar | Waarden |
|---|---|---|
| Intro-embleem | Eerste bezoek per sessie | ±5 s, overslaan met klik of Escape |
| Podiumhero (home) | Eerste bezoek per sessie, ná de intro | ±3,5 s: embleem → licht op de vloer → wagen licht op + glans → letters "BMW" → tekst → lijn + tegels. Enkel CSS (`PodiumHero.tsx`, globals.css) |
| Aanbodcarrousel (home) | Slepen, pijltjestoetsen, streepjes; vanzelf elke 5,5 s (niet bij hover, focus of beperk beweging) | Wagens draaien echt mee via de frames van de 3D-render (rechts neus, links achterkant), tekst vervaagt, model met parallax. Frames aanmaken: `node scripts/draairenders-importeren.mjs`. `AanbodCarrousel.tsx` + "AANBODCARROUSEL" in globals.css |
| Reveal (M1/M2) | Koppen en groepen bij het in beeld komen | opacity 0→1, y 16→0, 480 ms, stagger 70 ms (max. 4) |
| Reviewscroller | Hero home | oneindige lus, ±6 s per review; horizontaal van rechts naar links, volle breedte; pauze bij hover/focus/popup; stil bij "beperk beweging" |
| Knopfeedback (M3) | Cartist-knop, tegels | onderlijning + pijl 3 px, 160 ms; indrukken 1 px |
| Card lift (M4) | Wagenkaarten, taaktegels | y −4 px, 180 ms |
| Verminderde beweging | Overal | Alles direct zichtbaar, geen intro |

Inhoud staat zonder JavaScript gewoon zichtbaar. Een reveal verbergt alleen als `html[data-js]` gezet is, en een vangnet toont alles na 3 s.

## Header
Transparant over de eerste sectie als die donker is (overlay), effen zwart zodra er gescrold wordt of op pagina's die licht beginnen. Drie kolommen (1fr · auto · 1fr): logo + menu links, BMW-embleem exact in het midden, menu + Cartist-knop (witte variant) rechts. Logo zonder draagvlak met het woordbeeld in wit (`cartist-horizontaal-wit.png`, op vraag van de klant; wijkt af van Logovariaties).

## Teksten
Enkel tekst uit de copy, de notities of het aangeleverde materiaal (fiche 118i Cabrio). Functionele labels (formuliervelden, "Verstuur", "Sluiten", filters, "Pagina niet gevonden") zijn de enige uitzondering. Popuptekst bij reviews komt van de klant: "Nood aan herstellingen/onderhoud?", "Neem contact met ons op", "Bekijk ons aanbod", "Lees meer".
