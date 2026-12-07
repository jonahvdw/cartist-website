/**
 * Maakt een veilige hash van een wachtwoord voor het geheim GEBRUIKERS van de CMS-Worker.
 *   node wachtwoord-hash.mjs
 * Het wachtwoord wordt gevraagd zonder het te tonen en nergens bewaard. Plak de regel die verschijnt in GEBRUIKERS:
 *   [{"email":"steven@cartist.be","naam":"Steven","hash":"pbkdf2$100000$..."}]
 */
import { pbkdf2Sync, randomBytes } from "node:crypto";
import readline from "node:readline";

const b64url = (b) => Buffer.from(b).toString("base64url");
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl._writeToOutput = (s) => {
  if (s.includes("Wachtwoord")) process.stdout.write(s);
};
rl.question("Wachtwoord (min. 12 tekens): ", (wachtwoord) => {
  rl.close();
  process.stdout.write("\n");
  if (wachtwoord.length < 12) {
    console.error("Te kort: gebruik minstens 12 tekens.");
    process.exit(1);
  }
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(wachtwoord, salt, 100000, 32, "sha256");
  console.log(`pbkdf2$100000$${b64url(salt)}$${b64url(hash)}`);
});
