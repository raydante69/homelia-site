#!/usr/bin/env node
/* Prépare le site pour Cloudflare Pages (hébergement gratuit, 24/12/2026) :

       node outils/cloudflare.mjs

   C'est la « commande de build » du projet Cloudflare, dossier de sortie
   « dist ». Elle est lancée par Cloudflare à chaque envoi sur main : rien à
   faire à la main, et « dist » n'entre pas dans le dépôt.

   - copie seulement ce que voient les visiteurs (ni outils, ni SQL, ni notes) ;
   - traduit les redirections et les en-têtes de vercel.json, qui reste la
     seule liste à tenir à jour ;
   - garde les adresses en « .html » : Cloudflare les raccourcit d'office
     (/contact.html devient /contact), alors que Google, le sitemap et les
     textes modifiés depuis l'admin connaissent les adresses en « .html ». */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(RACINE);
const SORTIE = "dist";
const DOSSIERS = ["assets", "programmes", "territoires", "actualites"];

fs.rmSync(SORTIE, { recursive: true, force: true });
fs.mkdirSync(SORTIE);
for (const f of fs.readdirSync(".")) if (/\.html$|^(robots\.txt|sitemap\.xml)$/.test(f)) fs.copyFileSync(f, path.join(SORTIE, f));
for (const d of DOSSIERS) fs.cpSync(d, path.join(SORTIE, d), { recursive: true, filter: (f) => !/\.md$/i.test(f) });

const pages = fs.readdirSync(SORTIE, { recursive: true }).map((f) => "/" + String(f).replace(/\\/g, "/"))
  .filter((f) => /\.html$/.test(f) && f !== "/404.html").sort();
const { redirects, headers } = JSON.parse(fs.readFileSync("vercel.json", "utf8"));

/* une adresse accentuée est comparée sous sa forme codée (%C3%A9) */
const coder = (p) => encodeURI(decodeURI(p));
const fixes = new Map(), souples = [];
for (const p of pages) fixes.set(p, (p === "/index.html" ? "/" : p.replace(/\.html$/, "")) + " 200");
for (const r of redirects) {
  const code = r.permanent ? 301 : 302;
  if (/\/:reste\*$/.test(r.source)) souples.push(`${coder(r.source.replace(/:reste\*$/, ""))}* ${r.destination} ${code}`);
  else if (/[:*(]/.test(r.source)) throw new Error("redirection à traduire à la main : " + r.source);
  else if (!fixes.has(coder(r.source))) fixes.set(coder(r.source), `${r.destination} ${code}`);
}
for (const p of pages) {
  const court = p.replace(/\.html$/, "");
  if (p !== "/index.html" && !fixes.has(court)) fixes.set(court, p + " 301");
}
fs.writeFileSync(path.join(SORTIE, "_redirects"), [...fixes].map(([a, b]) => a + " " + b).concat(souples).join("\n") + "\n");

const regles = headers.filter((h) => !/outils/.test(h.source))
  .map((h) => h.source.replace("(.*)", "*") + "\n" + h.headers.map((x) => `  ${x.key}: ${x.value}`).join("\n"));
fs.writeFileSync(path.join(SORTIE, "_headers"), regles.join("\n\n") + "\n");
console.log(`${pages.length} pages, ${fixes.size} adresses, ${souples.length} règles larges : ${SORTIE}/`);
