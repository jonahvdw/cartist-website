/**
 * JURIDISCHE PAGINA'S — privacybeleid, cookiebeleid en algemene voorwaarden.
 *
 * Opgesteld volgens het Belgische recht (GDPR, Wet van 30 juli 2018, art. 10/2 Wet van 13 juni 2005 elektronische
 * communicatie, Burgerlijk Wetboek / Wetboek van economisch recht). Laat ze nalezen door een jurist vóór de site
 * live gaat. De bedrijfsgegevens komen uit content/site.ts.
 *
 * Opmaak in de tekst: **vet** en [link](/pad/).
 */
import { site } from "./site";

export type Blok =
  | { type: "p"; tekst: string }
  | { type: "lijst"; items: string[] }
  | { type: "tabel"; kop: string[]; rijen: string[][] }
  | { type: "cookieknop" };

export type Hoofdstuk = { id: string; titel: string; blokken: Blok[] };

export type JuridischeTekst = {
  titel: string;
  intro: string;
  bijgewerkt: string;
  hoofdstukken: Hoofdstuk[];
};

const p = (tekst: string): Blok => ({ type: "p", tekst });
const lijst = (...items: string[]): Blok => ({ type: "lijst", items });

const BIJGEWERKT = "7 december 2026";
const ONDERNEMINGSNUMMER = site.btw;
const EMAIL = site.email;
const ADRES = site.adres.join(", ");
const TELEFOON = site.telefoon.nummer;

/** Blok met de bedrijfsgegevens (terug te vinden in alle drie de teksten) */
const gegevens = lijst(
  `**${site.bedrijf}**`,
  `Maatschappelijke zetel en werkplaats: ${ADRES}`,
  `Ondernemingsnummer en btw-nummer: ${ONDERNEMINGSNUMMER}`,
  `Telefoon: ${TELEFOON}`,
  `E-mail: ${EMAIL}`,
);

/* ============================================================
   PRIVACYBELEID
   ============================================================ */
export const privacybeleid: JuridischeTekst = {
  titel: "Privacybeleid",
  intro:
    "Transparantie is één van onze kernwaarden, ook als het over jouw gegevens gaat. Hier lees je welke persoonsgegevens we verzamelen, waarom, hoe lang we ze bewaren en welke rechten je hebt.",
  bijgewerkt: BIJGEWERKT,
  hoofdstukken: [
    {
      id: "wie",
      titel: "Wie is verantwoordelijk voor je gegevens?",
      blokken: [
        p(
          "Verwerkingsverantwoordelijke voor de persoonsgegevens die via deze website, telefonisch, per e-mail of in onze garage worden verzameld, is:",
        ),
        gegevens,
        p(
          "Heb je een vraag over dit privacybeleid of over je gegevens? Neem dan contact met ons op via bovenstaande gegevens. We antwoorden zo snel mogelijk en uiterlijk binnen één maand.",
        ),
      ],
    },
    {
      id: "welke",
      titel: "Welke gegevens verwerken we?",
      blokken: [
        p("We verwerken enkel de gegevens die we echt nodig hebben:"),
        lijst(
          "**Contactgegevens:** je naam, e-mailadres, telefoonnummer en (als je het opgeeft) je adres.",
          "**Je vraag:** de reden van je contact (bv. onderhoud, herstelling, interesse in een wagen) en wat je ons zelf meedeelt.",
          "**Gegevens over je wagen:** merk, model, nummerplaat, chassisnummer (VIN), kilometerstand, onderhouds- en herstellingshistoriek en, bij een verkoop of inruil, de Car-Pass en de inschrijvingsdocumenten.",
          "**Facturatie- en betaalgegevens:** facturatieadres, eventueel ondernemings- of btw-nummer en de gegevens van je betaling.",
          "**Technische gegevens van je bezoek:** je IP-adres en technische gegevens die je browser doorgeeft aan de server van onze website. Met jouw toestemming ook gegevens over je surfgedrag via cookies (zie het [cookiebeleid](/cookiebeleid/)).",
        ),
        p("We vragen nooit bijzondere gegevens (zoals gezondheidsgegevens) en verzamelen bewust geen gegevens van kinderen jonger dan 16 jaar."),
      ],
    },
    {
      id: "waarom",
      titel: "Waarom gebruiken we je gegevens?",
      blokken: [
        p("We gebruiken je gegevens enkel voor deze doelen, telkens op basis van een wettelijke grond:"),
        {
          type: "tabel",
          kop: ["Doel", "Rechtsgrond"],
          rijen: [
            ["Je vraag via het contactformulier, telefoon of e-mail beantwoorden en een afspraak of testrit inplannen", "Op jouw verzoek maatregelen nemen vóór een overeenkomst (art. 6.1.b AVG)"],
            ["Onderhoud en herstellingen uitvoeren, een wagen verkopen of overnemen, levering en garantie opvolgen", "Uitvoering van de overeenkomst (art. 6.1.b AVG)"],
            ["Facturen opmaken en onze boekhouding voeren, de Car-Pass en verkoopdocumenten correct afhandelen", "Wettelijke verplichting (art. 6.1.c AVG)"],
            ["Je contacteren over je wagen (bv. een herinnering voor het volgende onderhoud) en onze dienstverlening verbeteren", "Ons gerechtvaardigd belang (art. 6.1.f AVG); je kan je hier altijd tegen verzetten"],
            ["De website meten en onze advertenties op sociale media opvolgen via cookies", "Jouw toestemming (art. 6.1.a AVG), die je altijd kan intrekken"],
          ],
        },
        p("We gebruiken je gegevens nooit voor geautomatiseerde besluitvorming of profilering met rechtsgevolgen, en we verkopen ze nooit door."),
      ],
    },
    {
      id: "bewaren",
      titel: "Hoe lang bewaren we je gegevens?",
      blokken: [
        p("Niet langer dan nodig:"),
        lijst(
          "**Vragen via het formulier, telefoon of e-mail** zonder vervolg: tot maximaal 1 jaar na ons laatste contact.",
          "**Klantgegevens en de historiek van je wagen:** zolang je klant bent bij ons en tot 5 jaar na het laatste onderhoud, de laatste herstelling of de verkoop (zo kunnen we garantie en vragen nadien correct opvolgen).",
          "**Facturen en boekhoudkundige stukken:** 10 jaar, zoals de wet voorschrijft.",
          "**Cookies:** zie de termijnen in het [cookiebeleid](/cookiebeleid/).",
        ),
      ],
    },
    {
      id: "delen",
      titel: "Met wie delen we je gegevens?",
      blokken: [
        p("Enkel met partijen die ons helpen om onze diensten te leveren, en enkel wat zij nodig hebben:"),
        lijst(
          "**Formulierdienst:** berichten via het contactformulier worden verwerkt door Formspree (Formspree Inc., Verenigde Staten), die ze naar ons doorstuurt.",
          "**Hosting van de website:** GitHub (GitHub Inc., Verenigde Staten), dat technische gegevens zoals je IP-adres kort bijhoudt om de website veilig te laten werken.",
          "**Onze boekhouder** en de nodige **overheidsdiensten** (bv. de Dienst Inschrijvingen Voertuigen, de FOD Financiën) wanneer de wet dat vraagt.",
          "**Car-Pass vzw**, de **keuringsinstelling** en **leveranciers van onderdelen**, wanneer dat nodig is voor de verkoop of herstelling van je wagen.",
          "**Google** (Google Analytics en Google Tag Manager) en **Meta** (Meta Pixel), enkel als je daarvoor toestemming gaf via de cookie-instellingen.",
        ),
        p(
          "Met onze verwerkers sluiten we de nodige afspraken, zodat ook zij je gegevens veilig en vertrouwelijk behandelen. We geven je gegevens nooit door voor hun eigen marketing.",
        ),
      ],
    },
    {
      id: "buiten-eu",
      titel: "Doorgifte buiten de Europese Unie",
      blokken: [
        p(
          "Sommige van bovenstaande diensten (Formspree, GitHub, Google en Meta) zijn gevestigd in de Verenigde Staten. Die doorgifte gebeurt enkel met de wettelijke waarborgen: het EU-VS-gegevensprivacykader (Data Privacy Framework) en/of de standaardcontractbepalingen van de Europese Commissie.",
        ),
      ],
    },
    {
      id: "beveiliging",
      titel: "Hoe beveiligen we je gegevens?",
      blokken: [
        p(
          "We nemen passende technische en organisatorische maatregelen om je gegevens te beschermen tegen verlies, misbruik of ongeoorloofde toegang: de website werkt via een beveiligde verbinding (https), enkel wie het nodig heeft voor zijn werk heeft toegang tot klantgegevens, en we bewaren papieren documenten veilig in de garage.",
        ),
      ],
    },
    {
      id: "rechten",
      titel: "Je rechten",
      blokken: [
        p("Je hebt het recht om:"),
        lijst(
          "je gegevens in te kijken en er een kopie van te krijgen;",
          "onjuiste gegevens te laten verbeteren;",
          "je gegevens te laten wissen, tenzij we ze wettelijk moeten bewaren (bv. facturen);",
          "de verwerking te laten beperken;",
          "je gegevens in een gangbaar formaat te ontvangen of te laten doorgeven (overdraagbaarheid);",
          "je te verzetten tegen een verwerking op basis van ons gerechtvaardigd belang, en altijd tegen direct marketing;",
          "je toestemming in te trekken, op elk moment (voor cookies via de cookie-instellingen onderaan elke pagina).",
        ),
        p(
          "Stuur je vraag naar de contactgegevens hierboven. Om misbruik te voorkomen, kunnen we je vragen om je identiteit te bevestigen. We antwoorden binnen één maand.",
        ),
      ],
    },
    {
      id: "klacht",
      titel: "Een klacht indienen",
      blokken: [
        p(
          "Ben je niet tevreden over hoe we met je gegevens omgaan? Laat het ons eerst weten, dan zoeken we samen een oplossing. Je kan ook altijd een klacht indienen bij de Gegevensbeschermingsautoriteit, Drukpersstraat 35, 1000 Brussel, contact@apd-gba.be, [www.gegevensbeschermingsautoriteit.be](https://www.gegevensbeschermingsautoriteit.be).",
        ),
      ],
    },
    {
      id: "wijzigingen",
      titel: "Wijzigingen",
      blokken: [
        p(
          "We kunnen dit privacybeleid aanpassen, bijvoorbeeld als we een nieuwe dienst gaan gebruiken. De meest recente versie staat altijd op deze pagina, met de datum van de laatste wijziging bovenaan.",
        ),
      ],
    },
  ],
};

/* ============================================================
   COOKIEBELEID
   ============================================================ */
export const cookiebeleid: JuridischeTekst = {
  titel: "Cookiebeleid",
  intro:
    "Geen kleine lettertjes: hier lees je welke cookies onze website gebruikt, waarvoor en hoe lang. Je kiest zelf welke cookies je toelaat.",
  bijgewerkt: BIJGEWERKT,
  hoofdstukken: [
    {
      id: "wat",
      titel: "Wat zijn cookies?",
      blokken: [
        p(
          "Cookies zijn kleine tekstbestandjes die een website op je computer, tablet of smartphone plaatst. Ze zorgen ervoor dat de website goed werkt, onthouden je voorkeuren of helpen ons begrijpen hoe de website gebruikt wordt.",
        ),
      ],
    },
    {
      id: "keuze",
      titel: "Je keuze",
      blokken: [
        p(
          "Bij je eerste bezoek vragen we welke cookies je toelaat. Noodzakelijke cookies staan altijd aan; statistische en marketingcookies plaatsen we enkel met jouw toestemming. Weigeren is even makkelijk als accepteren, en je kan je keuze op elk moment wijzigen of intrekken: via de knop hieronder of via “Cookie-instellingen” onderaan elke pagina. Je keuze blijft 6 maanden geldig; daarna vragen we het opnieuw.",
        ),
        { type: "cookieknop" },
      ],
    },
    {
      id: "noodzakelijk",
      titel: "Noodzakelijke cookies",
      blokken: [
        p("Deze cookies zijn nodig om de website te laten werken en vragen geen toestemming."),
        {
          type: "tabel",
          kop: ["Cookie", "Van", "Waarvoor", "Bewaartermijn"],
          rijen: [["cartist_toestemming", "Cartist", "Onthoudt je cookiekeuze, zodat we die niet bij elk bezoek opnieuw vragen", "6 maanden"]],
        },
      ],
    },
    {
      id: "statistieken",
      titel: "Statistische cookies",
      blokken: [
        p(
          "Met jouw toestemming meten we hoe bezoekers de website gebruiken (bv. welke pagina's het meest bekeken worden), zodat we ze kunnen verbeteren. Daarvoor gebruiken we Google Analytics, dat we laden via Google Tag Manager, beide van Google Ireland Ltd. We gebruiken deze gegevens niet om je persoonlijk te identificeren.",
        ),
        {
          type: "tabel",
          kop: ["Cookie", "Van", "Waarvoor", "Bewaartermijn"],
          rijen: [
            ["_ga", "Google Analytics", "Onderscheidt unieke bezoekers", "13 maanden"],
            ["_ga_*", "Google Analytics", "Houdt het bezoek (de sessie) bij", "13 maanden"],
          ],
        },
      ],
    },
    {
      id: "marketing",
      titel: "Marketingcookies",
      blokken: [
        p(
          "Met jouw toestemming meten we het resultaat van onze advertenties op Facebook en Instagram en tonen we relevantere advertenties. Daarvoor gebruiken we de Meta Pixel van Meta Platforms Ireland Ltd. Meta kan deze gegevens ook voor eigen doeleinden gebruiken; lees daarvoor het privacybeleid van Meta.",
        ),
        {
          type: "tabel",
          kop: ["Cookie", "Van", "Waarvoor", "Bewaartermijn"],
          rijen: [
            ["_fbp", "Meta", "Herkent je browser om advertenties te meten en te tonen", "3 maanden"],
            ["_fbc", "Meta", "Onthoudt dat je via een advertentie op onze website kwam", "3 maanden"],
          ],
        },
      ],
    },
    {
      id: "browser",
      titel: "Cookies verwijderen via je browser",
      blokken: [
        p(
          "Je kan cookies ook altijd zelf verwijderen of blokkeren via de instellingen van je browser (Chrome, Safari, Firefox, Edge, …). Blokkeer je alle cookies, dan werkt de website mogelijk minder goed.",
        ),
      ],
    },
    {
      id: "meer",
      titel: "Meer informatie",
      blokken: [
        p(
          "Lees in ons [privacybeleid](/privacybeleid/) hoe we met je persoonsgegevens omgaan en welke rechten je hebt. Vragen? Neem contact met ons op:",
        ),
        gegevens,
      ],
    },
  ],
};

/* ============================================================
   ALGEMENE VOORWAARDEN
   ============================================================ */
export const algemeneVoorwaarden: JuridischeTekst = {
  titel: "Algemene voorwaarden",
  intro:
    "Duidelijke afspraken, zonder verrassingen achteraf. Deze voorwaarden gelden voor alles wat je bij Cartist koopt of laat doen: de aankoop van een tweedehandswagen, onderhoud, herstellingen, banden en depannage.",
  bijgewerkt: BIJGEWERKT,
  hoofdstukken: [
    {
      id: "toepassing",
      titel: "1. Wie zijn we en wanneer gelden deze voorwaarden?",
      blokken: [
        gegevens,
        p(
          "Deze algemene voorwaarden gelden voor alle offertes, bestelbonnen, overeenkomsten en facturen van Cartist BV. Afwijkingen gelden enkel als we ze schriftelijk overeenkomen. Algemene voorwaarden van de klant gelden niet, tenzij we ze uitdrukkelijk en schriftelijk aanvaarden.",
        ),
        p(
          "Ben je een **consument** (je koopt niet voor je beroep of onderneming), dan doen deze voorwaarden nooit afbreuk aan de rechten die de wet je dwingend toekent. Sommige bepalingen gelden enkel voor consumenten of enkel voor ondernemingen; dat staat er dan uitdrukkelijk bij.",
        ),
      ],
    },
    {
      id: "prijzen",
      titel: "2. Offertes en prijzen",
      blokken: [
        lijst(
          "Prijzen voor consumenten zijn inclusief btw, tenzij anders vermeld. Bij een wagen vermelden we of het om een **margewagen** (btw niet aftrekbaar) of een **wagen met aftrekbare btw** gaat.",
          "Een offerte of schatting voor werken blijft 30 dagen geldig, tenzij er een andere termijn op staat. Een schatting is een raming; wijkt de prijs meer dan 10% af, dan vragen we eerst je akkoord.",
          "Prijzen op de website en in advertenties zijn met de grootste zorg opgesteld. Een kennelijke vergissing (bv. een tikfout in een prijs) bindt ons niet.",
          "Bijkomende kosten zoals inschrijving, nummerplaat, verzekering, belasting op de inverkeerstelling (BIV) en verkeersbelasting zijn niet in de prijs van een wagen inbegrepen, tenzij uitdrukkelijk vermeld.",
        ),
      ],
    },
    {
      id: "verkoop",
      titel: "3. Aankoop van een tweedehandswagen",
      blokken: [
        lijst(
          "De koop is definitief zodra de bestelbon of koopovereenkomst door beide partijen ondertekend is. Daarin staan de wagen, de prijs, het eventuele voorschot, de leveringsdatum en wat er in de prijs inbegrepen is.",
          "Bij de verkoop ontvang je een geldige **Car-Pass**, het gelijkvormigheidsattest, het inschrijvingsbewijs en het **keuringsbewijs voor verkoop**, zoals de wet voorschrijft.",
          "De beschrijving, foto's en uitrusting op de website en in advertenties geven de wagen zo correct mogelijk weer. Bij twijfel geldt wat in de bestelbon staat. Je bent altijd welkom om de wagen te bekijken en een testrit te maken vóór je beslist.",
          "**Eigendomsvoorbehoud:** de wagen blijft eigendom van Cartist tot de volledige prijs betaald is. Het risico gaat over op het moment van levering of afhaling.",
          "De leveringstermijn is indicatief. Wordt hij aanzienlijk overschreden door onze fout, dan kan je de koop kosteloos ontbinden na een schriftelijke ingebrekestelling die zonder gevolg blijft. Een betaald voorschot betalen we dan volledig terug.",
          "Annuleer je de koop na ondertekening zonder geldige reden, dan mogen we een forfaitaire schadevergoeding van 15% van de prijs vragen (met een maximum van het werkelijk geleden verlies). Annuleren wij zonder geldige reden, dan heb jij recht op dezelfde vergoeding.",
        ),
      ],
    },
    {
      id: "garantie",
      titel: "4. Garantie op tweedehandswagens",
      blokken: [
        p(
          "Elke wagen wordt door ons technisch nagekeken, gekeurd en verkocht **met één jaar garantie**, zonder kleine lettertjes.",
        ),
        lijst(
          "**Consumenten:** je geniet de wettelijke garantie op conformiteit (art. 1649bis e.v. van het oud Burgerlijk Wetboek). Voor tweedehandse goederen spreken we die garantie af op **één jaar** vanaf de levering, het wettelijke minimum. Meld een gebrek zo snel mogelijk en uiterlijk binnen twee maanden nadat je het vaststelde.",
          "**Ondernemingen:** we staan in voor verborgen gebreken volgens het gemeen recht, binnen de garantietermijn van één jaar zoals vermeld op de bestelbon.",
          "De garantie dekt geen normale slijtage (bv. banden, remblokken en -schijven, wisserbladen, lampen, koppeling), schade door een ongeval, verkeerd gebruik of gebrekkig onderhoud, en geen herstellingen die zonder ons akkoord door derden werden uitgevoerd.",
          "Een gebrek onder garantie herstellen we in onze werkplaats. Is herstelling onmogelijk of onevenredig, dan zoeken we samen een oplossing volgens de wet (vervanging, prijsvermindering of ontbinding).",
        ),
      ],
    },
    {
      id: "inruil",
      titel: "5. Inruil en overname van je wagen",
      blokken: [
        lijst(
          "De overnameprijs geldt voor de wagen in de staat waarin we hem schatten. Is de staat bij levering anders (bv. nieuwe schade, hogere kilometerstand, ontbrekende documenten of sleutels), dan mogen we de prijs aanpassen.",
          "Je verklaart dat je eigenaar bent van de wagen, dat hij vrij is van lasten (bv. lening of leasing) en dat je ons alle gekende gebreken meldt. Je bezorgt ons de Car-Pass, het inschrijvingsbewijs, het gelijkvormigheidsattest, het onderhoudsboekje en alle sleutels.",
        ),
      ],
    },
    {
      id: "werken",
      titel: "6. Onderhoud, herstellingen, banden en depannage",
      blokken: [
        lijst(
          "Elk onderhoud start met een technische diagnose met professionele uitleesapparatuur. We voeren enkel de werken uit waarvoor je opdracht gaf. Blijken bijkomende werken nodig, dan contacteren we je eerst en voeren we ze pas uit na jouw akkoord, tenzij het om veiligheid gaat en we je niet kunnen bereiken.",
          "We werken met originele onderdelen of onderdelen van gelijkwaardige kwaliteit. Een onderhoud volgens de voorschriften van de constructeur gebeurt met behoud van de fabrieksgarantie.",
          "Vervangen onderdelen houden we op je vraag voor je ter beschikking bij de afhaling, tenzij ze onder garantie vallen of om milieuredenen verwerkt moeten worden.",
          "Termijnen voor werken zijn indicatief. We houden je op de hoogte als een onderdeel vertraging heeft.",
          "Haal je wagen op binnen 14 dagen nadat we je meldden dat hij klaar is. Daarna kunnen we een redelijke stallingsvergoeding aanrekenen. Zolang de factuur niet betaald is, mogen we de wagen bij ons houden (retentierecht).",
          "Op onze werken geven we de wettelijke garantie; op onderdelen geldt bovendien de garantie van de fabrikant.",
          "Onze depannagedienst is voorbehouden voor vaste klanten en hangt af van onze beschikbaarheid. De kosten volgen ons geldende tarief, dat we je vooraf meedelen.",
          "Laat geen waardevolle voorwerpen achter in je wagen. Voor verlies of diefstal van persoonlijke voorwerpen zijn we niet aansprakelijk, behalve bij onze eigen fout.",
        ),
      ],
    },
    {
      id: "betaling",
      titel: "7. Betaling",
      blokken: [
        lijst(
          "Een wagen betaal je volledig vóór of bij de levering, via overschrijving of elektronische betaling. Voor contante betalingen gelden de wettelijke grenzen (maximaal 3.000 euro).",
          "Werken betaal je bij de afhaling van je wagen, tenzij we schriftelijk iets anders afspraken. Facturen zijn betaalbaar binnen 14 dagen na factuurdatum.",
          "**Consumenten:** bij laattijdige betaling sturen we eerst een kosteloze herinnering met een termijn van 14 dagen. Pas daarna kunnen intresten en een schadevergoeding verschuldigd zijn, binnen de grenzen van Boek XIX van het Wetboek van economisch recht.",
          "**Ondernemingen:** bij laattijdige betaling is van rechtswege en zonder ingebrekestelling een intrest verschuldigd volgens de wet van 2 augustus 2002 betreffende de bestrijding van de betalingsachterstand bij handelstransacties, en een forfaitaire vergoeding van 40 euro voor invorderingskosten.",
        ),
      ],
    },
    {
      id: "herroeping",
      titel: "8. Herroepingsrecht",
      blokken: [
        p(
          "Sluit je als consument een overeenkomst volledig op afstand (bv. je koopt een wagen zonder hem in onze garage te bekijken of af te halen, enkel via telefoon, e-mail of de website), dan heb je 14 dagen om de koop zonder opgave van reden te herroepen. Die termijn start op de dag van levering. Je meldt de herroeping ondubbelzinnig (bv. per e-mail) en brengt de wagen in dezelfde staat terug; de kosten van het terugbrengen zijn voor jou. We betalen het volledige bedrag binnen 14 dagen terug.",
        ),
        p(
          "Voor overeenkomsten die je in onze garage sluit, geldt geen herroepingsrecht. Voor diensten (zoals een herstelling) vervalt het herroepingsrecht zodra we, met jouw uitdrukkelijk akkoord, de dienst volledig hebben uitgevoerd.",
        ),
      ],
    },
    {
      id: "aansprakelijkheid",
      titel: "9. Aansprakelijkheid",
      blokken: [
        p(
          "We zijn aansprakelijk voor schade die we door onze fout veroorzaken. Tegenover ondernemingen is onze aansprakelijkheid beperkt tot rechtstreekse schade en tot het bedrag van de betrokken factuur, behalve bij opzet of zware fout. Tegenover consumenten beperken we onze aansprakelijkheid niet verder dan de wet toelaat.",
        ),
      ],
    },
    {
      id: "klachten",
      titel: "10. Klachten",
      blokken: [
        p(
          "Zichtbare gebreken of schade meld je best meteen bij de levering of afhaling. Andere klachten bezorg je ons zo snel mogelijk, liefst schriftelijk, met een duidelijke omschrijving. We zoeken altijd eerst samen naar een oplossing.",
        ),
        p(
          "Raken we er als consument samen niet uit, dan kan je terecht bij de Consumentenombudsdienst, North Gate, Koning Albert II-laan 8 bus 1, 1000 Brussel, [www.consumentenombudsdienst.be](https://www.consumentenombudsdienst.be).",
        ),
      ],
    },
    {
      id: "privacy",
      titel: "11. Privacy",
      blokken: [p("Hoe we met je persoonsgegevens omgaan, lees je in ons [privacybeleid](/privacybeleid/).")],
    },
    {
      id: "recht",
      titel: "12. Toepasselijk recht en bevoegde rechtbank",
      blokken: [
        p(
          "Op al onze overeenkomsten is het Belgisch recht van toepassing. Bij een geschil zijn de rechtbanken van het gerechtelijk arrondissement West-Vlaanderen bevoegd. Ben je consument, dan mag je ook de rechtbank van je eigen woonplaats kiezen, zoals de wet je toestaat.",
        ),
        p(
          "Is een bepaling van deze voorwaarden ongeldig, dan blijven de andere bepalingen gewoon gelden. De ongeldige bepaling vervangen we door een geldige die er zo dicht mogelijk bij aansluit.",
        ),
      ],
    },
  ],
};
