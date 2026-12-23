#!/usr/bin/env node
/* Passe téléphone du 13/12/2026, côté pages (le reste est dans
   assets/css/site.css et assets/js/site.js) :

       node outils/mobile-2026-12.mjs

   - bandeau cookies : « En savoir plus » devient un lien dans la phrase (au
     lieu d'un 3e bouton) et le bouton « Cookies essentiels uniquement » a une
     forme courte, « Essentiels uniquement », affichée sur téléphone. Les deux
     choix et leur effet ne changent pas ;
   - simulateur d'éligibilité : le montant du revenu devient un champ où l'on
     peut taper la somme, relié au curseur (site.js) ;
   - simulateur de mensualité : prix et apport passent en champ texte chiffré,
     pour afficher les montants avec leurs espaces (« 199 000 ») ; « 25 ans »
     prend une espace insécable ;
   - pied de page : le « · » devant la commune reste collé au nom du
     programme, il ne commence plus jamais une ligne ;
   - filtres de la page Programmes : « Budget maximum » et « Sans limite » ont
     une forme courte sur téléphone (« Budget », « Tous »).

   Aucun texte à repère data-e n'est touché. Idempotent : on peut le relancer
   sans risque. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const PAGES = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", "*.html"])
  .toString().split(/\s+/).filter(Boolean);
const bilan = {};
const remplacer = (s, motif, par, nom) => {
  const n = (s.match(motif) || []).length;
  if (n) bilan[nom] = (bilan[nom] || 0) + n;
  return s.replace(motif, par);   /* « $1 » : le groupe trouvé */
};

for (const page of PAGES) {
  const avant = fs.readFileSync(page, "utf8");
  let s = avant;

  /* bandeau cookies */
  s = remplacer(s, /(Aucun cookie publicitaire n'est déposé sans votre accord\.)<\/p>/g,
    '$1 <a href="/cookies.html">En savoir plus</a></p>', "cookies : lien dans la phrase");
  s = remplacer(s, /\r?\n[ \t]*<a class="btn btn-sm btn-ghost" href="\/cookies\.html">En savoir plus<\/a>/g, "", "cookies : 3e bouton retiré");
  s = remplacer(s, /(data-choice="essential" type="button">)Cookies essentiels uniquement</g,
    '$1<span class="txt-long">Cookies essentiels uniquement</span><span class="txt-court">Essentiels uniquement</span><', "cookies : forme courte");

  /* simulateur d'éligibilité : champ de saisie du revenu */
  s = remplacer(s, /<b class="tabnum" id="rfrVal">44&nbsp;000&nbsp;€<\/b>/g,
    '<span class="rfr-saisie"><input id="rfr-saisie" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" value="44&nbsp;000" aria-label="Revenu fiscal de référence, en euros"><span aria-hidden="true">€</span></span>',
    "simulateur : champ du revenu");

  /* simulateur de mensualité */
  s = remplacer(s, /<input id="(m-prix|m-apport)" type="number"/g, '<input id="$1" type="text" autocomplete="off"', "mensualité : champ texte");
  s = remplacer(s, /<b id="m-duree-val">25 ans<\/b>/g, '<b id="m-duree-val">25&nbsp;ans</b>', "mensualité : 25 ans insécable");

  /* pied de page : « Nom · Commune » */
  s = remplacer(s, /([^>]) <span style="opacity:\.6">· /g, '$1&nbsp;<span style="opacity:.6">· ', "pied de page : point collé");
  /* « Chênes 2 » : le numéro ne part pas seul à la ligne */
  s = remplacer(s, / (\d+)&nbsp;<span style="opacity:\.6">· /g, '&nbsp;$1&nbsp;<span style="opacity:.6">· ', "pied de page : numéro collé");

  /* accueil, barre de l'annonce du héros : le département dans un span
     (masqué sur téléphone, comme sur les cartes), même forme que app.js */
  s = remplacer(s, /(<div class="loc"><svg viewBox="0 0 24 24">(?:(?!<\/svg>).)*<\/svg>)([^<·]+?) · ([^<(]+?) \((\w+)\)<\/div>/g,
    '$1$2<span class="loc-dep"> · $3&nbsp;($4)</span></div>', "héros : département à part");

  /* filtres de la page Programmes */
  s = remplacer(s, /<label for="f-budget">Budget maximum<\/label>/g,
    '<label for="f-budget">Budget<span class="txt-long"> maximum</span></label>', "filtres : Budget");
  s = remplacer(s, /<option value="">Sans limite<\/option>/g, '<option value="" data-court="Tous">Sans limite</option>', "filtres : Tous");

  if (s !== avant) fs.writeFileSync(page, s);
}

console.log(Object.keys(bilan).length ? bilan : "Rien à changer : tout est déjà à jour.");
