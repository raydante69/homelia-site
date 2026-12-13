#!/usr/bin/env node
/* Passe « moins gabarit » du 13/12/2026, côté pages (le reste est dans
   assets/css/site.css) :

       node outils/style-2026-12.mjs

   - les petits pictogrammes dans un carré beige (.tile) sont retirés des
     grilles de 4 (accueil, guide, accompagnement, promoteurs, prestations de
     chaque fiche, et la fiche d'annonce fabriquée par annonce.html). Seul le
     pictogramme part : le titre et le texte, avec leur repère data-e, restent ;
   - une légende courte sous l'image principale de chaque fiche programme :
     « Perspective du promoteur, document non contractuel » (ces images sont
     des perspectives d'architecte, qu'on pouvait prendre pour des images
     générées).

   Idempotent : on peut le relancer sans risque. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const PAGES = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", "*.html"])
  .toString().split(/\s+/).filter(Boolean);
const bilan = {};
const compter = (k, n = 1) => { if (n) bilan[k] = (bilan[k] || 0) + n; };

const TUILE = /<div class="tile"><svg[^>]*>[\s\S]*?<\/svg><\/div>[ \t]*(?:\r?\n[ \t]*)?/g;
const LEGENDE = '<p class="legende-visuel">Perspective du promoteur, document non contractuel</p>';
/* l'image principale d'une fiche : la première image de la section .chevauche */
const IMAGE_FICHE = /(<section class="chevauche"><div class="wrap"[^>]*>\s*<img\b[^>]*>)(?!\s*<p class="legende-visuel"[ >])/;

for (const page of PAGES) {
  const avant = fs.readFileSync(page, "utf8");
  let s = avant;

  s = s.replace(TUILE, () => { compter("pictogrammes retirés"); return ""; });

  if (page.startsWith("programmes/")) {
    const fin = s.includes("\r\n") ? "\r\n" : "\n";
    s = s.replace(IMAGE_FICHE, (m, img) => { compter("légendes ajoutées"); return img + fin + "  " + LEGENDE; });
  }

  if (s !== avant) fs.writeFileSync(page, s);
}

console.log(Object.keys(bilan).length ? bilan : "Rien à changer : tout est déjà à jour.");
