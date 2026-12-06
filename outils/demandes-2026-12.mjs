#!/usr/bin/env node
/* Demandes de contact, décembre 2026 :

       node outils/demandes-2026-12.mjs

   - la page Contact commence par un formulaire de rappel en trois champs
     (prénom, téléphone, moment préféré) ;
   - le bouton « Être rappelé » de l'en-tête y mène directement, et garde le
     programme en mémoire quand on vient d'une fiche programme ;
   - sous le résultat du simulateur d'éligibilité, un bouton propose d'être
     rappelé avec ce résultat.

   Idempotent : le relancer ne change rien. À relancer après l'ajout d'une
   page ou d'un programme. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(RACINE);
const PAGES = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", "*.html"])
  .toString().split(/\s+/).filter((f) => f && !f.startsWith("outils/"));

const RAPPEL = `<section class="rappel-zone" id="rappel"><div class="wrap">
  <form class="form rappel" id="rappel-form" novalidate>
    <div class="rappel-intro">
      <h2>Être rappelé</h2>
      <p>Laissez votre numéro, nous vous rappelons. C'est sans engagement.</p>
    </div>
    <div class="rappel-champs">
      <div class="fw"><label for="r-prenom">Prénom *</label><input id="r-prenom" name="prenom" type="text" autocomplete="given-name" data-req><span class="err">Merci d'indiquer votre prénom.</span></div>
      <div class="fw"><label for="r-tel">Téléphone *</label><input id="r-tel" name="tel" type="tel" autocomplete="tel" inputmode="tel" data-req><span class="err">Merci d'indiquer un numéro complet.</span></div>
      <div class="fw"><label for="r-moment">Moment préféré</label><select id="r-moment" name="moment"><option>Dès que possible</option><option>Le matin</option><option>À l'heure du déjeuner</option><option>L'après-midi</option><option>En fin de journée</option></select></div>
      <div class="rappel-envoi"><button class="btn" type="submit">Me rappeler</button></div>
    </div>
    <p class="note rappel-note" id="rappel-contexte" hidden></p>
    <p class="note rappel-note">Votre numéro sert uniquement à vous rappeler. Voir la <a href="/confidentialite.html">politique de confidentialité</a>.</p>
    <div class="form-ok" id="rappel-ok" role="status"></div>
  </form>
</div></section>
`;
const BOUTON_SIM = `<a class="btn btn-sm verdict-cta" id="vCta" href="CIBLE">Être rappelé avec ce résultat</a>\n    `;

let modifiees = 0;
for (const f of PAGES) {
  const avant = fs.readFileSync(f, "utf8");
  let s = avant;

  /* le bouton de l'en-tête (et du menu mobile) mène au formulaire de rappel */
  const prog = f.match(/^programmes\/([a-z0-9-]+)\.html$/);
  const cible = "/contact.html" + (prog ? "?programme=" + prog[1] : "") + "#rappel";
  s = s.replace(/(<a class="btn btn-sand" href=")\/contact\.html[^"]*(">Être rappelé)/g, "$1" + cible + "$2");

  /* le formulaire de rappel, en tête de la page Contact */
  if (f === "contact.html" && !s.includes('id="rappel-form"')) {
    s = s.replace(/(<\/div><\/section>\r?\n)(<section><div class="wrap split")/, "$1" + RAPPEL + "$2");
    s = s.replace('<form class="form" id="contact-form" novalidate>',
      '<h2 class="titre-form" id="ecrire">Ou écrivez-nous</h2>\n    <form class="form" id="contact-form" novalidate>');
  }

  /* le bouton sous le résultat du simulateur d'éligibilité */
  if (s.includes('id="verdict"')) {
    s = s.replace(/<a class="btn btn-sm verdict-cta" id="vCta"[^>]*>[^<]*<\/a>\s*/, "");
    s = s.replace(/(<div class="verdict" id="verdict">[\s\S]*?)(<small>)/, "$1" + BOUTON_SIM.replace("CIBLE", cible.replace("#rappel", "#ecrire")) + "$2");
  }

  if (s !== avant) { fs.writeFileSync(f, s); modifiees++; }
}
console.log("pages modifiées : " + modifiees);
