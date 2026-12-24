/* Demandes plus faciles à envoyer (24/12/2026). À lancer depuis la racine :
     node outils/conversion-2026-12.mjs
   - chaque fiche programme porte le formulaire « Être rappelé » (prénom et
     téléphone), et ses boutons « Être rappelé » y descendent ;
   - les liens vers la page Contact gardent le programme regardé ;
   - sur la page Contact, le message devient facultatif.
   Le relancer ne change rien. Ensuite : node outils/textes-modifiables.mjs,
   puis node outils/versionner.mjs. */
import fs from "node:fs";

const contact = fs.readFileSync("contact.html", "utf8");
const lireOption = (slug) => (contact.match(new RegExp('data-slug="' + slug + '" value="([^"]+)"')) || [])[1];

const formulaire = (slug, nom) => `<section class="rappel-zone rappel-fiche" id="rappel"><div class="wrap">
  <form class="form rappel" id="rappel-form" data-programme="${slug}" data-nom="${nom}" novalidate>
    <div class="rappel-intro">
      <h2>Être rappelé pour ce programme</h2>
      <p>Prix à jour, logements encore disponibles, éligibilité&nbsp;: laissez votre numéro, nous vous rappelons. C'est sans engagement.</p>
    </div>
    <div class="rappel-champs">
      <div class="fw"><label for="r-prenom">Prénom *</label><input id="r-prenom" name="prenom" type="text" autocomplete="given-name" data-req><span class="err">Merci d'indiquer votre prénom.</span></div>
      <div class="fw"><label for="r-tel">Téléphone *</label><input id="r-tel" name="tel" type="tel" autocomplete="tel" inputmode="tel" data-req><span class="err">Merci d'indiquer un numéro complet.</span></div>
      <div class="fw"><label for="r-moment">Moment préféré</label><select id="r-moment" name="moment"><option>Dès que possible</option><option>Le matin</option><option>À l'heure du déjeuner</option><option>L'après-midi</option><option>En fin de journée</option></select></div>
      <div class="rappel-envoi"><button class="btn" type="submit">Me rappeler</button></div>
    </div>
    <p class="note rappel-note">Votre numéro sert uniquement à vous rappeler. Voir la <a href="/confidentialite.html">politique de confidentialité</a>.</p>
    <div class="form-ok" id="rappel-ok" role="status"></div>
  </form>
</div></section>
`;

const ecrire = (f, avant, apres) => {
  if (avant === apres) return;
  fs.writeFileSync(f, apres);
  console.log("modifié : " + f);
};

for (const nomFichier of fs.readdirSync("programmes").filter((f) => f.endsWith(".html"))) {
  const f = "programmes/" + nomFichier, slug = nomFichier.replace(".html", ""), nom = lireOption(slug);
  if (!nom) throw new Error("programme absent de la liste de contact : " + slug);
  const avant = fs.readFileSync(f, "utf8");
  let s = avant;
  if (!s.includes('id="rappel-form"')) {
    const repere = /<section><div class="wrap">\s*<div class="sec-head reveal"><div><p class="eyebrow"[^>]*>Continuer<\/p>/;
    if (!repere.test(s)) throw new Error("« Autres programmes » introuvable : " + f);
    s = s.replace(repere, (m) => formulaire(slug, nom) + m);
  }
  s = s.replaceAll('href="/contact.html?programme=' + slug + '#rappel"', 'href="#rappel"');
  /* les liens du contenu seulement : le menu et le pied de page restent généraux */
  s = s.replace(/<main[\s\S]*<\/main>/, (m) => m.replaceAll('href="/contact.html"', 'href="/contact.html?programme=' + slug + '#ecrire"'));
  ecrire(f, avant, s);
}

{
  const avant = fs.readFileSync("annonce.html", "utf8");
  let s = avant;
  if (!s.includes('id="rappel-form"')) {
    const repere = '<section><div class="wrap"><div class="final">';
    if (s.split(repere).length !== 2) throw new Error("bandeau de fin introuvable : annonce.html");
    s = s.replace(repere, () => formulaire("", "") + repere);
  }
  s = s.replace(`    b.href = "/contact.html?programme=" + encodeURIComponent(a.slug) + "#rappel";
  });`, `    b.href = "#rappel";
  });
  var fRappel = $("#rappel-form");
  if (fRappel) { fRappel.dataset.programme = a.slug; fRappel.dataset.nom = lieu + ", " + a.nom; }
  var versContact = $('.final-cta a[href="/contact.html"]');
  if (versContact) versContact.href = "/contact.html?programme=" + encodeURIComponent(a.slug) + "#ecrire";`);
  ecrire("annonce.html", avant, s);
}

{
  let s = contact.replace('<label for="message">Votre message *</label><textarea id="message" name="message" data-req></textarea><span class="err">Merci de préciser votre demande.</span>',
    '<label for="message">Votre message</label><textarea id="message" name="message"></textarea>');
  ecrire("contact.html", contact, s);
}
