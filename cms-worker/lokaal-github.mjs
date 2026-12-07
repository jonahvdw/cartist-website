/**
 * LOKALE GITHUB — laat het CMS werken op deze computer, zonder GitHub- of Cloudflare-account.
 *
 * Bootst het stukje GitHub-API na dat de Worker gebruikt, maar schrijft rechtstreeks in de projectbestanden:
 *   src/data/wagens.json  en  public/images/wagens/<slug>/…
 * Wat je in /beheer/ toevoegt, staat dus meteen op http://localhost:3000 (en gaat mee online bij de volgende publicatie).
 *
 * Veiligheid:
 *  - luistert enkel op 127.0.0.1 en vraagt hetzelfde geheime token als de Worker (.dev.vars → GITHUB_TOKEN);
 *  - schrijft en verwijdert enkel binnen src/data/wagens.json en public/images/wagens/<slug>/ (geen pad-trucs);
 *  - verwijderde én overschreven foto's gaan naar cms-worker/.prullenbak/<datum-tijd>/ (niets gaat definitief verloren).
 *
 * Gebruik (in de map cms-worker):  node lokaal-github.mjs   (en in .dev.vars: GITHUB_API=http://127.0.0.1:8799)
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { dirname, join, normalize, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const hier = dirname(fileURLToPath(import.meta.url));
const project = join(hier, "..");
const prullenbak = join(hier, ".prullenbak");
const vars = Object.fromEntries(
  readFileSync(join(hier, ".dev.vars"), "utf8")
    .split("\n")
    .filter((r) => r.includes("="))
    .map((r) => [r.slice(0, r.indexOf("=")), r.slice(r.indexOf("=") + 1)]),
);
const TOKEN = vars.GITHUB_TOKEN;
if (!TOKEN) throw new Error("GITHUB_TOKEN ontbreekt in .dev.vars");

const DATA = "src/data/wagens.json";
const magSchrijven = (p) => p === DATA || /^public\/images\/wagens\/[a-z0-9-]{1,60}\/\d{2}\.(jpg|webp|png)$/.test(p);
const magVerwijderen = (p) => /^public\/images\/wagens\/[a-z0-9-]{1,60}\/[A-Za-z0-9._/-]+$/.test(p) && !p.includes("..");
const absoluut = (p) => {
  const a = normalize(join(project, p));
  if (!a.startsWith(project + sep)) throw new Error("pad buiten het project");
  return a;
};

function bestandenOnder(map) {
  const uit = [];
  if (!existsSync(map)) return uit;
  for (const naam of readdirSync(map)) {
    const p = join(map, naam);
    if (statSync(p).isDirectory()) uit.push(...bestandenOnder(p));
    else uit.push(relative(project, p).split(sep).join("/"));
  }
  return uit;
}

const blobs = new Map();
const trees = new Map();
const commits = new Map();
let teller = 0;
let head = "lokaal-0";

http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
      const stuur = (code, o) => {
        res.writeHead(code, { "Content-Type": "application/json" });
        res.end(JSON.stringify(o));
      };
      try {
        if (req.headers.authorization !== `Bearer ${TOKEN}`) return stuur(401, {});
        const p = new URL(req.url, "http://x").pathname.replace(/^\/repos\/[^/]+\/[^/]+/, "");
        const j = body ? JSON.parse(body) : {};

        if (req.method === "GET" && p.startsWith("/contents/"))
          return stuur(200, { sha: "lokaal", content: readFileSync(absoluut(DATA)).toString("base64") });
        if (req.method === "GET" && p.startsWith("/git/ref/heads/")) return stuur(200, { object: { sha: head } });
        if (req.method === "GET" && p.startsWith("/git/commits/")) return stuur(200, { tree: { sha: "boom" } });
        if (req.method === "GET" && p.startsWith("/git/trees/"))
          return stuur(200, {
            // sha "pad:<pad>" = verwijzing naar een bestaand bestand (zo kan de Worker foto's hergebruiken)
            tree: [DATA, ...bestandenOnder(join(project, "public/images/wagens"))].map((path) => ({ path, type: "blob", sha: `pad:${path}` })),
          });
        if (req.method === "POST" && p === "/git/blobs") {
          const id = `blob-${++teller}`;
          blobs.set(id, j.encoding === "base64" ? Buffer.from(j.content, "base64") : Buffer.from(j.content, "utf8"));
          return stuur(201, { sha: id });
        }
        if (req.method === "POST" && p === "/git/trees") {
          const id = `boom-${++teller}`;
          trees.set(id, j.tree);
          return stuur(201, { sha: id });
        }
        if (req.method === "POST" && p === "/git/commits") {
          const id = `lokaal-${++teller}`;
          commits.set(id, { tree: j.tree, bericht: j.message, ouder: j.parents?.[0] });
          return stuur(201, { sha: id });
        }
        if (req.method === "PATCH" && p.startsWith("/git/refs/heads/")) {
          const c = commits.get(j.sha);
          if (!c || c.ouder !== head) return stuur(422, {});
          const wijzigingen = trees.get(c.tree) || [];
          // Eerst alles controleren, dan pas uitvoeren
          for (const w of wijzigingen) {
            if (w.sha === null ? !magVerwijderen(w.path) : !magSchrijven(w.path)) return stuur(422, { fout: `niet toegestaan: ${w.path}` });
          }
          // Inhoud van hergebruikte bestanden eerst inlezen (vóór er iets overschreven of verplaatst wordt)
          const inhoud = new Map();
          for (const w of wijzigingen) {
            if (w.sha === null) continue;
            if (String(w.sha).startsWith("pad:")) {
              const bron = w.sha.slice(4);
              if (!magVerwijderen(bron) && bron !== DATA) return stuur(422, { fout: `niet toegestaan: ${bron}` });
              inhoud.set(w.path, readFileSync(absoluut(bron)));
            } else inhoud.set(w.path, blobs.get(w.sha));
          }
          const stempel = new Date().toISOString().replace(/[:.]/g, "-");
          for (const w of wijzigingen) {
            const doel = absoluut(w.path);
            if (w.sha === null) {
              if (!existsSync(doel)) continue;
              const bak = join(prullenbak, stempel, w.path);
              mkdirSync(dirname(bak), { recursive: true });
              renameSync(doel, bak);
            } else {
              // Een bestaande foto die overschreven wordt, eerst naar de prullenbak (wagens.json niet: dat staat in git)
              if (existsSync(doel) && w.path !== DATA) {
                const bak = join(prullenbak, stempel, w.path);
                mkdirSync(dirname(bak), { recursive: true });
                writeFileSync(bak, readFileSync(doel));
              }
              mkdirSync(dirname(doel), { recursive: true });
              writeFileSync(doel, inhoud.get(w.path));
            }
          }
          head = j.sha;
          // De ontwikkelserver laten weten dat er een wagenpagina bij- of afkwam
          const pagina = join(project, "src/app/aanbod/[slug]/page.tsx");
          const nu = new Date();
          utimesSync(pagina, nu, nu);
          console.log(`${nu.toLocaleTimeString("nl-BE")}  ${c.bericht}`);
          return stuur(200, { object: { sha: head } });
        }
        stuur(404, {});
      } catch (e) {
        console.error(e);
        stuur(500, {});
      }
    });
  })
  .listen(8799, "127.0.0.1", () => console.log("Lokale GitHub klaar op http://127.0.0.1:8799 (schrijft in de projectbestanden)"));
