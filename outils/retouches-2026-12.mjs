#!/usr/bin/env node
/* Retouches du 05/12/2026, décidées avec le porteur du projet.

       node outils/retouches-2026-12.mjs

   - plus aucun mot en italique doré dans les titres (« au juste prix »,
     « vraie »…) : il trouvait que cela faisait « site fait par une IA ».
     La police Fraunces, qui ne servait qu'à cela, n'est plus chargée ;
   - A1 : la redevance de 1,15 €/m² n'est plus présentée comme générale sur
     l'accueil. Le chiffre clé devient la TVA à 5,5 % (vraie partout), et
     l'encart du mécanisme précise que la redevance dépend du programme ;
   - A2 : « Suis-je vraiment propriétaire ? » ne dit plus « vous le louez » ;
   - A4 : simulateur de mensualité limité à 25 ans de crédit (30 auparavant) ;
   - Nous connaître : la photo générée par une IA est remplacée par une vraie
     photo (voir assets/img/CREDITS.md).

   Idempotent : on peut le relancer sans risque. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const PAGES = execFileSync("git", ["ls-files", "*.html"]).toString().split(/\s+/).filter(Boolean);
const bilan = {};
const compter = (k, n = 1) => { if (n) bilan[k] = (bilan[k] || 0) + n; };

/* remplace et compte ; `quoi` est une chaîne exacte ou une expression régulière globale */
function changer(s, quoi, par, libelle) {
  let n = 0;
  const t = typeof quoi === "string"
    ? s.split(quoi).map((bout, i, tous) => { if (i < tous.length - 1) n++; return bout; }).join(par)
    : s.replace(quoi, (...m) => { n++; return typeof par === "function" ? par(...m) : par.replace(/\$(\d)/g, (_, d) => m[d]); });
  compter(libelle, n);
  return t;
}

const LOUER = " vous le transmettez à vos héritiers, vous le revendez et, sous conditions, vous le louez.";
const SANS_LOUER = " vous le transmettez à vos héritiers et vous le revendez.";

for (const f of PAGES) {
  const avant = fs.readFileSync(f, "utf8");
  let s = avant;

  s = changer(s, "&amp;family=Fraunces:ital,opsz,wght@1,9..144,400", "", "police Fraunces retirée");
  s = changer(s, /<em class="it">([^<]*)<\/em>/g, "$1", "mots en italique doré");
  s = changer(s, LOUER, SANS_LOUER, "A2 « vous le louez »");
  s = changer(s, '<input id="m-duree" type="range" min="10" max="30"', '<input id="m-duree" type="range" min="10" max="25"', "A4 crédit 25 ans maximum");

  if (f === "index.html") {
    s = changer(s,
      '<div class="stat"><strong class="tabnum" data-count="1.15" data-dec="2" data-suffix=" €">1,15&nbsp;€</strong><span>par m² et par mois de redevance</span></div>',
      '<div class="stat"><strong class="tabnum" data-count="5.5" data-dec="1" data-suffix="&nbsp;%">5,5&nbsp;%</strong><span>de TVA, au lieu de 20&nbsp;%</span></div>',
      "A1 chiffre clé");
    s = changer(s,
      "<p>Le foncier devient une redevance de 1,15&nbsp;€/m² par mois, soit environ 70&nbsp;€ pour un T3 de 60 m².</p>",
      "<p>Le foncier devient une redevance mensuelle, fixée par l'OFS pour chaque programme. Au 16 Télégraphe&nbsp;: 1,15&nbsp;€/m², soit environ 70&nbsp;€ par mois pour un T3 de 60 m².</p>",
      "A1 encart du mécanisme");
  }

  if (f === "nous-connaitre.html") {
    s = changer(s,
      /<img class="reveal" src="\/assets\/img\/equipe\.jpg(?:\?v=[0-9a-f]*)?" alt="Homelia, accession immobilière" loading="lazy" style="position:sticky;top:100px">/g,
      '<img class="reveal" src="/assets/img/nous-connaitre.jpg" alt="Un couple fête son emménagement dans l\'entrée de son nouveau logement" loading="lazy" width="1400" height="1050" style="position:sticky;top:100px">',
      "photo Nous connaître");
  }

  if (s !== avant) fs.writeFileSync(f, s);
}

for (const k of Object.keys(bilan).sort()) console.log(k.padEnd(34) + bilan[k]);
if (!Object.keys(bilan).length) console.log("rien à faire : tout est déjà appliqué");
