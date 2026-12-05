#!/usr/bin/env node
/* Fabrique en PDF la plaquette de chaque fiche programme, pour la relire avant
   de pousser. La plaquette est la version imprimée de la fiche : le bouton
   « Télécharger la plaquette » lance l'impression, et les règles
   « plaquette imprimable » de assets/css/site.css la mettent en page.

       node outils/serveur.mjs                       (dans une autre fenêtre)
       node outils/plaquettes.mjs <dossier>          les 12 fiches
       node outils/plaquettes.mjs <dossier> communay gleize

   Par défaut les pages sont lues sur http://localhost:4173 ; pour relire le
   site en ligne : --site=https://homelia-site.vercel.app
   Il faut Chrome ou Edge installé. Rien n'est écrit dans le dépôt : donner un
   dossier en dehors (les PDF ne se poussent pas). */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const navigateur = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find(p => fs.existsSync(p));

const args = process.argv.slice(2);
const site = (args.find(a => a.startsWith("--site=")) || "--site=http://localhost:4173").slice(7).replace(/\/$/, "");
const reste = args.filter(a => !a.startsWith("--"));
if (!reste.length) { console.error("Donner le dossier où écrire les PDF : node outils/plaquettes.mjs <dossier> [fiche ...]"); process.exit(1); }
if (!navigateur) { console.error("Chrome ou Edge introuvable sur ce poste."); process.exit(1); }

const dossier = path.resolve(reste[0]);
if (dossier.startsWith(racine + path.sep) || dossier === racine) { console.error("Choisir un dossier en dehors du dépôt."); process.exit(1); }
fs.mkdirSync(dossier, { recursive: true });
const fiches = reste.length > 1 ? reste.slice(1)
  : fs.readdirSync(path.join(racine, "programmes")).filter(f => f.endsWith(".html")).map(f => f.slice(0, -5)).sort();

let echecs = 0;
for (const fiche of fiches) {
  const pdf = path.join(dossier, fiche + ".pdf");
  fs.rmSync(pdf, { force: true });
  spawnSync(navigateur, ["--headless=new", "--disable-gpu", "--no-first-run", "--user-data-dir=" + path.join(dossier, "profil"),
    "--virtual-time-budget=8000", "--run-all-compositor-stages-before-draw",
    "--print-to-pdf=" + pdf, site + "/programmes/" + fiche + ".html"], { encoding: "utf8", timeout: 90000 });
  if (!fs.existsSync(pdf)) { console.log(fiche.padEnd(26), "ÉCHEC"); echecs++; continue; }
  const pages = (fs.readFileSync(pdf, "latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  console.log(fiche.padEnd(26), pages + " pages" + (pages > 3 ? "   <- trop long : à regarder" : ""));
}
fs.rmSync(path.join(dossier, "profil"), { recursive: true, force: true });
console.log("PDF écrits dans " + dossier);
process.exit(echecs ? 1 : 0);
