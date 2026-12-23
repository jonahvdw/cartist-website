/**
 * AANVRAGEN VAN DE WEBSITE → E-MAIL (POST /aanvraag, zonder login).
 *
 * Elk contactformulier van de site stuurt hierheen. De Worker controleert de invoer en stuurt één opgemaakte e-mail
 * van een no-reply-adres (AANVRAAG_VAN) naar Cartist (AANVRAAG_NAAR, standaard info@cartist.be), via Resend.
 *
 * De e-mail toont meteen waarvoor iemand contact opneemt:
 *  - onderwerp in de inbox: "{reden} — {naam}" (bv. "Interesse in de BMW 330e — Jan Peeters");
 *  - bovenaan de mail groot de reden (en het budget bij "Mijn droomwagen vinden");
 *  - daaronder twee knoppen: "Bel" (primair, opent de telefoon) en "Mail" (secundair, opent de mailapp met een
 *    antwoord klaar); daarna alle gegevens.
 * "Beantwoorden" in de mailapp gaat ook rechtstreeks naar de klant (Reply-To).
 *
 * Tegen misbruik: enkel vanaf de eigen site (CORS, zie index.ts), lokveld "_gotcha" (bots), max. 5 aanvragen per
 * 10 minuten per internetverbinding (KV), alles op lengte gecontroleerd en in de mail ge-escaped (geen HTML-injectie).
 */

export interface AanvraagEnv {
  POGINGEN: KVNamespace;
  /** Geheim: API-sleutel van Resend (resend.com), met het domein van AANVRAAG_VAN geverifieerd */
  RESEND_API_KEY?: string;
  /** Afzender, bv. "Website Cartist <no-reply@cartist.be>" */
  AANVRAAG_VAN?: string;
  /** Ontvanger(s), komma-gescheiden. Standaard info@cartist.be */
  AANVRAAG_NAAR?: string;
  /** Enkel voor lokale tests: ander adres voor de Resend-API (nep-server); online altijd leeg */
  RESEND_API?: string;
}

export class AanvraagFout extends Error {
  constructor(public status: number, bericht: string) {
    super(bericht);
  }
}

const MAX_PER_IP = 5;
const VENSTER = 10 * 60; // seconden
const MAX_GROOTTE = 64 * 1024; // bytes

// Huisstijl (zelfde kleuren als de site)
const KOBALT = "#324f9b";
const VERMILJOEN = "#e73d23";
const CYAAN = "#119bd9";
const NACHT = "#0b1530";

function veld(form: FormData, naam: string, label: string, max: number, verplicht = false) {
  const v = form.get(naam);
  const t = typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim() : "";
  if (t.length > max) throw new AanvraagFout(400, `${label} is te lang.`);
  if (verplicht && !t) throw new AanvraagFout(400, `${label} is verplicht.`);
  return t;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** tel:-link: enkel cijfers en een + vooraan; een Belgisch nummer (0470…) wordt +32470…, 0032… wordt +32… */
function telLink(nummer: string) {
  const schoon = nummer
    .replace(/[^\d+]/g, "")
    .replace(/(?!^)\+/g, "")
    .replace(/^00/, "+")
    .replace(/^0(?=\d)/, "+32");
  return schoon.length >= 6 ? `tel:${schoon}` : "";
}

export async function verwerkAanvraag(env: AanvraagEnv, verzoek: Request) {
  if (Number(verzoek.headers.get("Content-Length") || 0) > MAX_GROOTTE) throw new AanvraagFout(413, "Je bericht is te lang.");
  let form: FormData;
  try {
    form = await verzoek.formData();
  } catch {
    throw new AanvraagFout(400, "Ongeldige aanvraag.");
  }

  // Lokveld ingevuld = bot: doen alsof het gelukt is, niets versturen
  if (veld(form, "_gotcha", "", 1000)) return { ok: true };

  const reden = veld(form, "reden", "Reden", 200, true);
  const naam = veld(form, "naam", "Naam", 100, true);
  const email = veld(form, "email", "E-mail", 200, true);
  const telefoon = veld(form, "telefoon", "Telefoon", 40, true);
  const adres = veld(form, "adres", "Adres", 200);
  const bericht = veld(form, "bericht", "Meer informatie", 4000);
  const budget = veld(form, "budget", "Budget", 100);
  const pagina = veld(form, "onderwerp", "Pagina", 200);
  if (!/^[^\s@<>()"',;]+@[^\s@<>()"',;]+\.[^\s@<>()"',;]{2,}$/.test(email)) throw new AanvraagFout(400, "Dat e-mailadres klopt niet.");

  // Max. 5 aanvragen per 10 minuten per internetverbinding
  const ip = verzoek.headers.get("CF-Connecting-IP") || "onbekend";
  const sleutel = `aanvraag:${ip}`;
  const aantal = Number((await env.POGINGEN.get(sleutel)) || 0);
  if (aantal >= MAX_PER_IP) throw new AanvraagFout(429, "Te veel aanvragen na elkaar. Probeer het later opnieuw of bel ons.");
  await env.POGINGEN.put(sleutel, String(aantal + 1), { expirationTtl: VENSTER });

  if (!env.RESEND_API_KEY || !env.AANVRAAG_VAN) {
    console.error("Aanvraag niet verstuurd: RESEND_API_KEY of AANVRAAG_VAN ontbreekt");
    throw new AanvraagFout(503, "Het formulier is tijdelijk niet beschikbaar. Bel ons of stuur een mail.");
  }

  const mail = maakMail({ reden, naam, email, telefoon, adres, bericht, budget, pagina });
  const naar = (env.AANVRAAG_NAAR || "info@cartist.be").split(",").map((a) => a.trim()).filter(Boolean);
  const res = await fetch(env.RESEND_API || "https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.AANVRAAG_VAN, to: naar, reply_to: `${naam.replace(/[<>",]/g, "")} <${email}>`, ...mail }),
  });
  if (!res.ok) {
    console.error("Resend:", res.status, await res.text().catch(() => ""));
    throw new AanvraagFout(502, "Er ging iets mis bij het versturen. Probeer het opnieuw of bel ons.");
  }
  return { ok: true };
}

type Gegevens = { reden: string; naam: string; email: string; telefoon: string; adres: string; bericht: string; budget: string; pagina: string };

export function maakMail(g: Gegevens) {
  const voornaam = g.naam.split(/\s+/)[0] || g.naam;
  const tel = telLink(g.telefoon);
  const mailto =
    `mailto:${encodeURIComponent(g.email).replace(/%40/g, "@")}` +
    `?subject=${encodeURIComponent(`Je aanvraag bij Cartist: ${g.reden}`)}` +
    `&body=${encodeURIComponent(`Dag ${voornaam},\n\nBedankt voor je aanvraag via onze website.\n\n\n\nMet vriendelijke groeten,\nCartist\n051 24 24 17`)}`;
  const ontvangen = new Intl.DateTimeFormat("nl-BE", { timeZone: "Europe/Brussels", dateStyle: "full", timeStyle: "short" }).format(new Date());

  const subject = `${g.reden} — ${g.naam}`.replace(/[\r\n]+/g, " ");

  const rij = (label: string, waarde: string, link = "") =>
    waarde
      ? `<tr><td style="padding:12px 0;border-top:1px solid #e6e8ee;width:120px;vertical-align:top;font-size:13px;color:#5b6274">${label}</td>` +
        `<td style="padding:12px 0;border-top:1px solid #e6e8ee;vertical-align:top;font-size:15px;color:${NACHT};font-weight:600">` +
        (link ? `<a href="${esc(link)}" style="color:${KOBALT};text-decoration:underline">${esc(waarde)}</a>` : esc(waarde)) +
        `</td></tr>`
      : "";

  const knop = (href: string, label: string, primair: boolean) =>
    `<td style="padding:0 12px 12px 0">` +
    `<a href="${esc(href)}" style="display:inline-block;min-width:150px;text-align:center;padding:15px 24px;font-size:16px;font-weight:700;` +
    `text-decoration:none;border-radius:6px;border:2px solid ${primair ? VERMILJOEN : KOBALT};` +
    `background:${primair ? VERMILJOEN : "#ffffff"};color:${primair ? "#ffffff" : KOBALT}">${label}</a></td>`;

  const html = `<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f2f3f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(g.naam)} · ${esc(g.telefoon)}${g.budget ? ` · budget ${esc(g.budget)}` : ""}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f3f6"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:8px;overflow:hidden">
  <tr><td style="background:${NACHT};padding:28px 28px 26px;border-bottom:4px solid ${CYAAN}">
    <p style="margin:0 0 10px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#aeb8d6;font-weight:700">Nieuwe aanvraag via de website</p>
    <h1 style="margin:0;font-size:26px;line-height:1.25;color:#ffffff;font-weight:800">${esc(g.reden)}</h1>
    ${g.budget ? `<p style="margin:10px 0 0;font-size:17px;color:#ffffff">Budget: <strong>${esc(g.budget)}</strong></p>` : ""}
    <p style="margin:14px 0 0;font-size:15px;color:#d5dbea">van <strong style="color:#ffffff">${esc(g.naam)}</strong></p>
  </td></tr>
  <tr><td style="padding:24px 28px 12px">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      ${tel ? knop(tel, `Bel ${esc(voornaam)}`, true) : ""}
      ${knop(mailto, `Mail ${esc(voornaam)}`, false)}
    </tr></table>
  </td></tr>
  ${g.bericht ? `<tr><td style="padding:4px 28px 8px"><p style="margin:0 0 6px;font-size:13px;color:#5b6274">Bericht</p><div style="padding:14px 16px;background:#f6f7fa;border-left:3px solid ${KOBALT};font-size:15px;line-height:1.55;color:${NACHT};white-space:pre-wrap">${esc(g.bericht)}</div></td></tr>` : ""}
  <tr><td style="padding:8px 28px 24px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${rij("Naam", g.naam)}
      ${rij("Telefoon", g.telefoon, tel)}
      ${rij("E-mail", g.email, `mailto:${g.email}`)}
      ${rij("Adres", g.adres)}
      ${rij("Pagina", g.pagina)}
      ${rij("Ontvangen", ontvangen)}
    </table>
  </td></tr>
  <tr><td style="padding:16px 28px;background:#f6f7fa;font-size:12px;line-height:1.5;color:#5b6274">
    Automatisch verstuurd door het contactformulier op de website van Cartist. Op deze mail antwoorden gaat rechtstreeks naar ${esc(g.naam)}.
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [
    `NIEUWE AANVRAAG: ${g.reden}`,
    (g.budget ? `Budget: ${g.budget}` : null),
    "",
    `Naam: ${g.naam}`,
    `Telefoon: ${g.telefoon}`,
    `E-mail: ${g.email}`,
    g.adres ? `Adres: ${g.adres}` : null,
    g.bericht ? `\nBericht:\n${g.bericht}` : null,
    "",
    g.pagina ? `Pagina: ${g.pagina}` : null,
    `Ontvangen: ${ontvangen}`,
  ]
    .filter((r): r is string => typeof r === "string" && (r === "" || r.trim() !== ""))
    .join("\n");

  return { subject, html, text };
}
