#!/usr/bin/env node
/* Même travail que versionner.py, pour les postes sans Python :

       node outils/versionner.mjs

   Ajoute une empreinte (« ?v=1a2b3c4d ») aux adresses des fichiers de
   /assets/ dans toutes les pages. vercel.json fait garder ces fichiers un an
   par les navigateurs : sans nouvelle empreinte, un visiteur déjà venu
   garderait l'ancienne feuille de style après une mise à jour.
   Les deux scripts donnent exactement le même résultat. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(RACINE);
const PAGES = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", "*.html"]).toString().split(/\s+/).filter(Boolean);
const REF = /((?:href|src)=")(\/assets\/[^"?#]+)(?:\?v=[0-9a-f]*)?(")/g;
/* adresses d'un srcset : « /assets/…?v=… 960w » */
const REF_SET = /(\/assets\/[^"?#\s,]+)\?v=[0-9a-f]*( \d+w)/g;
const TEXTE = /\.(css|js|mjs|json|svg|txt|md|html|xml)$/i;
const empreintes = new Map();

/* Sous Windows, git peut poser les fichiers texte avec des fins de ligne
   « CRLF » alors que le site en ligne les sert en « LF ». L'empreinte est
   calculée sur la version en ligne, pour rester la même d'un poste à l'autre. */
function contenu(fichier) {
  const octets = fs.readFileSync(fichier);
  return TEXTE.test(fichier) ? Buffer.from(octets.toString("latin1").replace(/\r\n/g, "\n"), "latin1") : octets;
}

function empreinte(chemin) {
  if (!empreintes.has(chemin)) {
    const fichier = chemin.replace(/^\/+/, "");
    empreintes.set(chemin, fs.existsSync(fichier) && fs.statSync(fichier).isFile()
      ? createHash("md5").update(contenu(fichier)).digest("hex").slice(0, 8)
      : null);
  }
  return empreintes.get(chemin);
}

let modifiees = 0;
const absents = new Set();
for (const f of PAGES) {
  const s = fs.readFileSync(f, "utf8");
  const t = s.replace(REF, (tout, debut, chemin, fin) => {
    const e = empreinte(chemin);
    if (e === null) { absents.add(chemin); return tout; }
    return `${debut}${chemin}?v=${e}${fin}`;
  }).replace(REF_SET, (tout, chemin, fin) => {
    const e = empreinte(chemin);
    if (e === null) { absents.add(chemin); return tout; }
    return `${chemin}?v=${e}${fin}`;
  });
  if (t !== s) { fs.writeFileSync(f, t); modifiees++; }
}
console.log("pages mises à jour : " + modifiees);
for (const a of [...absents].sort()) console.log("introuvable :", a);
