import type { Metadata } from "next";
import { IS_LIVE } from "@/lib/site";

/** Deelbeeld voor Facebook, WhatsApp, LinkedIn … (gedeeld door alle pagina's) */
export const DEELBEELD = { url: "/og-beeld.jpg", width: 1200, height: 630, alt: "BMW Alpina bij Cartist" };

/**
 * Metagegevens van een pagina: titel, beschrijving en (op de echte site) canonieke link en deelgegevens.
 *
 * Next.js voegt metagegevens van layout en pagina maar oppervlakkig samen: zonder eigen openGraph zou elke pagina bij
 * het delen de titel en beschrijving van de homepagina tonen. Daarom zet deze functie ze per pagina.
 *
 * - titel: zonder merknaam, die komt er via het sjabloon "%s | Cartist" achter. `volledig: true` = titel zoals hij is.
 * - beschrijving: max. 155 tekens (Google kort langere teksten af).
 * - pad: het pad van de pagina, bv. "/aanbod/" (voor de canonieke link).
 */
export function paginaMeta({
  titel,
  beschrijving,
  pad,
  volledig = false,
}: {
  titel: string;
  beschrijving: string;
  pad: string;
  volledig?: boolean;
}): Metadata {
  const deelTitel = volledig ? titel : `${titel} | Cartist`;
  return {
    title: volledig ? { absolute: titel } : titel,
    description: beschrijving,
    ...(IS_LIVE && {
      alternates: { canonical: pad },
      openGraph: {
        type: "website",
        locale: "nl_BE",
        siteName: "Cartist",
        title: deelTitel,
        description: beschrijving,
        url: pad,
        images: [DEELBEELD],
      },
    }),
  };
}

/** Knipt een tekst af op een woordgrens, zonder de maximumlengte te overschrijden */
export function kort(tekst: string, max = 155): string {
  if (tekst.length <= max) return tekst;
  const stuk = tekst.slice(0, max - 1);
  return `${stuk.slice(0, stuk.lastIndexOf(" ")).replace(/[\s,;:.-]+$/, "")}…`;
}

/** Titel van een wagenpagina, max. 50 tekens (+ " | Cartist" = max. 60): "Tweedehands BMW 330e (2016)" */
export function wagenMetaTitel(w: { merk: string; uitvoering: string; korteUitvoering?: string; bouwjaar?: number }): string {
  const jaar = w.bouwjaar ? ` (${w.bouwjaar})` : "";
  const kandidaten = [
    `Tweedehands ${w.merk} ${w.uitvoering}${jaar}`,
    `Tweedehands ${w.merk} ${w.korteUitvoering ?? w.uitvoering}${jaar}`,
    `${w.merk} ${w.korteUitvoering ?? w.uitvoering}${jaar}`,
  ];
  return kandidaten.find((t) => t.length <= 50) ?? kort(kandidaten[2], 50);
}

/**
 * Beschrijving van een wagenpagina (max. 155 tekens): de kerngegevens, prijs, garantie en een oproep. Wat niet past,
 * valt weg van achter naar voor (eerst de oproep, dan de prijs …), zodat de zin nooit midden in een gegeven stopt.
 */
export function wagenMetaBeschrijving(w: {
  merk: string;
  uitvoering: string;
  bouwjaar?: number;
  kilometerstand?: number;
  brandstof?: string;
  transmissie?: string;
  prijs?: number;
  garantie: string;
}): string {
  const getal = (n: number) => new Intl.NumberFormat("nl-BE").format(n);
  const gegevens = [
    w.kilometerstand !== undefined && `${getal(w.kilometerstand)} km`,
    w.brandstof?.toLowerCase(),
    w.transmissie?.toLowerCase(),
  ].filter(Boolean);
  const kern = `${w.merk} ${w.uitvoering}${w.bouwjaar ? ` uit ${w.bouwjaar}` : ""}${gegevens.length ? `, ${gegevens.join(", ")}` : ""}.`;
  const delen = [
    kern,
    w.prijs !== undefined && `€ ${getal(w.prijs)}.`,
    `Nagekeken, gekeurd en met ${w.garantie} garantie bij Cartist.`,
    "Plan je testrit.",
  ].filter(Boolean) as string[];
  while (delen.length > 1 && delen.join(" ").length > 155) delen.splice(delen.length === 4 ? 3 : 1, 1);
  return kort(delen.join(" "));
}

/** schema.org-gegevens van het bedrijf (garage + autohandel), voor Google en AI-zoekmachines */
export function bedrijfSchema(siteUrl: string, site: { naam: string; bedrijf: string; adres: string[]; telefoon: { tel: string }; email: string; btw: string }) {
  const [straat, gemeente] = site.adres;
  const [postcode, ...plaats] = gemeente.split(" ");
  return {
    "@context": "https://schema.org",
    "@type": ["AutoDealer", "AutoRepair"],
    "@id": `${siteUrl}/#bedrijf`,
    name: site.naam,
    legalName: site.bedrijf,
    description:
      "Garage en autohandel gespecialiseerd in BMW en Mini: tweedehandswagens met 12 maanden garantie, onderhoud, herstellingen, banden en depannage.",
    url: `${siteUrl}/`,
    logo: `${siteUrl}/logo/cartist-beeldmerk.png`,
    image: `${siteUrl}${DEELBEELD.url}`,
    telephone: site.telefoon.tel,
    email: site.email,
    vatID: site.btw.replace(/\s/g, ""),
    foundingDate: "2016",
    address: {
      "@type": "PostalAddress",
      streetAddress: straat,
      postalCode: postcode,
      addressLocality: plaats.join(" "),
      addressCountry: "BE",
    },
    areaServed: "West-Vlaanderen",
    brand: [
      { "@type": "Brand", name: "BMW" },
      { "@type": "Brand", name: "MINI" },
    ],
  };
}

/** schema.org-gegevens van een wagen te koop */
export function wagenSchema(
  siteUrl: string,
  w: {
    slug: string;
    merk: string;
    uitvoering: string;
    bouwjaar?: number;
    eersteInschrijving?: string;
    kilometerstand?: number;
    brandstof?: string;
    transmissie?: string;
    kleur?: string;
    carrosserie?: string;
    deuren?: number;
    zitplaatsen?: number;
    vermogenKw?: number;
    prijs?: number;
    fotos: { src: string }[];
  },
  beschrijving: string,
) {
  const url = `${siteUrl}/aanbod/${w.slug}/`;
  return {
    "@context": "https://schema.org",
    "@type": "Car",
    name: `${w.merk} ${w.uitvoering}`,
    description: beschrijving,
    url,
    image: w.fotos.slice(0, 5).map((f) => `${siteUrl}${f.src}`),
    brand: { "@type": "Brand", name: w.merk },
    model: w.uitvoering,
    itemCondition: "https://schema.org/UsedCondition",
    ...(w.bouwjaar && { vehicleModelDate: String(w.bouwjaar) }),
    ...(w.eersteInschrijving && {
      dateVehicleFirstRegistered: w.eersteInschrijving.replace(/^(\d{2})\/(\d{4})$/, "$2-$1"),
    }),
    ...(w.kilometerstand !== undefined && {
      mileageFromOdometer: { "@type": "QuantitativeValue", value: w.kilometerstand, unitCode: "KMT" },
    }),
    ...(w.brandstof && { fuelType: w.brandstof }),
    ...(w.transmissie && { vehicleTransmission: w.transmissie }),
    ...(w.kleur && { color: w.kleur }),
    ...(w.carrosserie && { bodyType: w.carrosserie }),
    ...(w.deuren && { numberOfDoors: w.deuren }),
    ...(w.zitplaatsen && { seatingCapacity: w.zitplaatsen }),
    ...(w.vermogenKw && {
      vehicleEngine: { "@type": "EngineSpecification", enginePower: { "@type": "QuantitativeValue", value: w.vermogenKw, unitCode: "KWT" } },
    }),
    ...(w.prijs !== undefined && {
      offers: {
        "@type": "Offer",
        url,
        price: w.prijs,
        priceCurrency: "EUR",
        availability: "https://schema.org/InStock",
        itemCondition: "https://schema.org/UsedCondition",
        seller: { "@id": `${siteUrl}/#bedrijf` },
      },
    }),
  };
}

/** JSON-LD als tekst voor een <script type="application/ld+json"> (met "<" ontsnapt, zodat de tekst het script niet kan sluiten) */
export const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
