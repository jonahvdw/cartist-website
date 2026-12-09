/**
 * GEBRUIKERS INSTELLEN — wie mag inloggen op /beheer/ (online, bij Cloudflare).
 *   node gebruikers-instellen.mjs
 *
 * Vraagt per persoon e-mailadres, naam en wachtwoord (onzichtbaar, min. 12 tekens), maakt van elk wachtwoord een
 * veilige hash (PBKDF2, zoals wachtwoord-hash.mjs) en zet de volledige lijst rechtstreeks als geheim GEBRUIKERS bij
 * Cloudflare (npx wrangler secret put). Wachtwoorden en hashes worden nergens getoond of bewaard.
 *
 * Let op: dit vervangt de hele lijst. Wil je iemand toevoegen, geef dan opnieuw iedereen op die toegang moet houden.
 * Iemand toegang ontnemen = het script opnieuw uitvoeren zonder die persoon (werkt meteen, ook voor wie ingelogd is).
 */
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { pbkdf2Sync, randomBytes } from "node:crypto";
import readline from "node:readline";

const b64url = (b) => Buffer.from(b).toString("base64url");
const hash = (ww) => {
  const salt = randomBytes(16);
  return `pbkdf2$100000$${b64url(salt)}$${b64url(pbkdf2Sync(ww, salt, 100000, 32, "sha256"))}`;
};

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
let verborgen = false;
const schrijf = rl._writeToOutput.bind(rl);
rl._writeToOutput = (s) => {
  if (!verborgen || s.includes(":")) schrijf(s);
};
const vraag = (tekst, geheim = false) =>
  new Promise((ok) => {
    verborgen = geheim;
    rl.question(tekst, (a) => {
      verborgen = false;
      if (geheim) process.stdout.write("\n");
      ok(a.trim());
    });
  });

const gebruikers = [];
console.log("Wie mag inloggen op het beheer van de website? (de volledige lijst vervangt de vorige)\n");
for (;;) {
  const email = (await vraag(`E-mailadres van persoon ${gebruikers.length + 1}: `)).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.log("  Dat lijkt geen geldig e-mailadres. Probeer opnieuw.\n");
    continue;
  }
  const naam = await vraag("Naam (zoals getoond in het beheer, bv. Steven): ");
  let ww = "";
  for (;;) {
    ww = await vraag("Wachtwoord (min. 12 tekens, wordt niet getoond): ", true);
    if (ww.length < 12) {
      console.log("  Te kort: gebruik minstens 12 tekens.");
      continue;
    }
    const nog = await vraag("Herhaal het wachtwoord: ", true);
    if (nog !== ww) {
      console.log("  De twee wachtwoorden zijn niet gelijk. Probeer opnieuw.");
      continue;
    }
    break;
  }
  gebruikers.push({ email, naam: naam || email, hash: hash(ww) });
  console.log(`  ✓ ${email} toegevoegd.\n`);
  if (!/^j/i.test(await vraag("Nog iemand toevoegen? (j/n): "))) break;
}
rl.close();

console.log(`\nDe lijst met ${gebruikers.length} gebruiker(s) wordt bij Cloudflare ingesteld…`);
// npx naast deze node zoeken (ook als node via het volledige pad gestart werd en niet in PATH staat)
const nodeMap = dirname(process.execPath);
const proces = spawn(join(nodeMap, "npx"), ["wrangler", "secret", "put", "GEBRUIKERS"], {
  stdio: ["pipe", "inherit", "inherit"],
  env: { ...process.env, PATH: `${nodeMap}:${process.env.PATH ?? ""}` },
});
proces.on("error", (e) => {
  console.error(`\nKon wrangler niet starten (${e.message}).`);
  process.exit(1);
});
proces.stdin.end(JSON.stringify(gebruikers));
proces.on("exit", (code) => {
  if (code === 0) console.log("\n✓ Klaar. Deze personen kunnen nu inloggen op /beheer/.");
  else console.error("\nEr ging iets mis bij Cloudflare (zie hierboven). Ben je ingelogd met npx wrangler login?");
  process.exit(code ?? 1);
});
