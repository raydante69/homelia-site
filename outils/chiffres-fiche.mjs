#!/usr/bin/env node
/* Tuiles « Typologies / Programme / Prix / Livraison » en haut de chaque fiche
   programme (05/12/2026).

       node outils/chiffres-fiche.mjs

   Ces tuiles reprenaient celles de l'accueil, faites pour un grand chiffre
   (« 12 », « 5,5 % »). Sur une fiche la valeur est un mot (« T3 · T4 »,
   « Été 2028 »), forcée à 20 px par un style posé dans la page : il restait
   un grand vide entre la valeur, en haut, et le libellé, tout en bas.

   Le script donne à ces tuiles leur propre classe, `stats-fiche`, et retire
   le style posé dans la page. La mise en forme est dans assets/css/site.css
   (« chiffres clés d'une fiche »). Il traite les fiches de programmes/ et la
   page annonce.html, qui affiche les annonces créées depuis l'admin.

   Idempotent : on peut le relancer sans risque. Les repères data-e ne sont
   pas touchés. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const pages = fs.readdirSync("programmes").filter(f => f.endsWith(".html")).map(f => "programmes/" + f).concat("annonce.html");

let changees = 0;
for (const f of pages) {
  const avant = fs.readFileSync(f, "utf8");
  const s = avant
    .replace(/class="stats(?! stats-fiche)((?: reveal)?)"/g, 'class="stats stats-fiche$1"')
    .replace(/(<div class="stat"><strong) style="font-size:20px"/g, "$1");
  if (!/class="stats stats-fiche/.test(s)) { console.error(f + " : tuiles introuvables, page à regarder."); process.exitCode = 1; continue; }
  if (s !== avant) { fs.writeFileSync(f, s); changees++; }
}
console.log(pages.length + " pages lues, " + changees + " modifiée" + (changees > 1 ? "s" : "") + ".");
