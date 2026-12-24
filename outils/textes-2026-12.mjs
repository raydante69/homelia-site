#!/usr/bin/env node
/* Reprise des textes du 05/12/2026 :

       node outils/textes-2026-12.mjs

   - plus aucun tiret long sur le site : titres d'onglet en « … | Homelia »,
     listes en « · », phrases reprises avec une virgule, deux-points ou un point ;
   - formulations retenues (B1 à B7) et bandeau de fin « Parlons de votre projet » ;
   - tournures qui faisaient « écrit par une IA » réécrites ;
   - titre et description de chaque page pour Google, la Bretagne citée partout ;
   - retrait de la maison animée, des chiffres qui défilent et des quatre
     encarts répétés sur la page Éligibilité.

   Idempotent : le relancer ne change rien. À relancer après l'ajout d'un
   programme ou d'un territoire (ajouter sa ligne dans les tables ci-dessous).
   Les pages d'article ne sont pas touchées ici : elles sont refaites par
   articles.mjs à partir de actualites.html. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(RACINE);
const PAGES = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", "*.html"])
  .toString().split(/\s+/).filter((f) => f && !/^outils\/|^actualites\//.test(f));

/* ---- titre d'onglet et description pour Google ---- */
const PROGRAMMES = {
  "bassens": ["Camberia", "à Bassens, près de Chambéry (73)", "Camberia : appartements neufs T2 et T3 en Bail Réel Solidaire à Bassens (73), à la porte de Chambéry. T2 à partir de 153 000 €."],
  "bourg-saint-christophe": ["Le Domaine des Chênes 2", "à Bourg-Saint-Christophe (01)", "Le Domaine des Chênes 2 : maisons neuves T4 de près de 90 m², en Bail Réel Solidaire à Bourg-Saint-Christophe (01). À partir de 235 500 €."],
  "communay": ["Le 16 Télégraphe", "à Communay, près de Lyon (69)", "Le 16 Télégraphe : 12 maisons de ville neuves en duplex, T3 et T4, avec jardin, en Bail Réel Solidaire à Communay (69), au sud de Lyon. À partir de 199 000 €."],
  "coublevie": ["Les Terrasses des 3 Parcs", "à Coublevie, près de Voiron (38)", "Les Terrasses des 3 Parcs : appartements neufs du T2 au T3 en Bail Réel Solidaire à Coublevie (38), près de Voiron. T2 à partir de 129 000 €."],
  "drancy": ["L'Essentiel", "à Drancy, près de Paris (93)", "L'Essentiel : appartements neufs T2 et T3 en Bail Réel Solidaire à Drancy (93), dans le quartier Paris Campagne. T2 à partir de 169 000 €."],
  "frans": ["Green Parc", "à Frans (01)", "Green Parc : 14 pavillons neufs T4 en duplex avec jardin, en Bail Réel Solidaire à Frans (01), entre Villefranche-sur-Saône et Lyon. À partir de 219 000 €."],
  "gleize": ["Via Edena", "à Gleizé, près de Villefranche (69)", "Via Edena : maisons neuves T4 et T5 en Bail Réel Solidaire à Gleizé (69), à 8 minutes de Villefranche-sur-Saône. T4 en duplex à partir de 277 000 €."],
  "la-chapelle-de-guinchay": ["Le Bois de la Croix", "à La Chapelle-de-Guinchay, près de Mâcon (71)", "Le Bois de la Croix : maisons jumelées T4 en duplex, en Bail Réel Solidaire à La Chapelle-de-Guinchay (71), entre Mâcon et Belleville. À partir de 185 000 €."],
  "les-cheres": ["Côme", "aux Chères, près de Lyon (69)", "Côme : 18 appartements neufs du T2 au T4 en Bail Réel Solidaire aux Chères (69), à 20 minutes de l'entrée de Lyon. T2 à partir de 159 400 €."],
  "saint-julien": ["Le Clos Chopin", "à Saint-Julien (69)", "Le Clos Chopin : 8 maisons neuves T4 en duplex en Bail Réel Solidaire à Saint-Julien (69), avec vue sur les monts du Beaujolais. À partir de 257 500 €."],
  "savigneux": ["L'Orée des champs", "à Savigneux (01)", "L'Orée des champs : maisons neuves T4 en duplex avec terrasse et jardin, en Bail Réel Solidaire à Savigneux (01). À partir de 225 000 €."],
  "thorigne-fouillard": ["Serenia", "à Thorigné-Fouillard, près de Rennes (35)", "Serenia : appartements neufs T2 et T3 en Bail Réel Solidaire à Thorigné-Fouillard (35), dans la première couronne de Rennes. T2 à partir de 159 900 €."],
};
const FIN_TERR = " Prix, disponibilités et conditions d'éligibilité.";
const TERRITOIRES = {
  "ain": ["dans l'Ain (01)", "Logements neufs en Bail Réel Solidaire dans l'Ain (01) : Bourg-Saint-Christophe, Frans et Savigneux."],
  "ille-et-vilaine": ["en Ille-et-Vilaine (35), près de Rennes", "Logements neufs en Bail Réel Solidaire en Ille-et-Vilaine (35), à Thorigné-Fouillard, près de Rennes."],
  "isere": ["en Isère (38), près de Voiron", "Logements neufs en Bail Réel Solidaire en Isère (38), à Coublevie, dans le pays voironnais."],
  "rhone": ["dans le Rhône (69), près de Lyon", "Logements neufs en Bail Réel Solidaire dans le Rhône (69) : Communay, Gleizé, Les Chères et Saint-Julien."],
  "saone-et-loire": ["en Saône-et-Loire (71), près de Mâcon", "Logements neufs en Bail Réel Solidaire en Saône-et-Loire (71), à La Chapelle-de-Guinchay, près de Mâcon."],
  "savoie": ["en Savoie (73), près de Chambéry", "Logements neufs en Bail Réel Solidaire en Savoie (73), à Bassens, à la porte de Chambéry."],
  "seine-saint-denis": ["en Seine-Saint-Denis (93), près de Paris", "Logements neufs en Bail Réel Solidaire en Seine-Saint-Denis (93), à Drancy, aux portes de Paris."],
};
const TETES = {
  "index.html": ["Homelia : logements neufs en Bail Réel Solidaire (BRS)",
    "Logements neufs en Bail Réel Solidaire, 30 à 50 % sous le prix du marché : 12 programmes Homelia près de Lyon, Chambéry, Mâcon, Rennes et Paris."],
  "accompagnement.html": ["Acheter en BRS : notre accompagnement, étape par étape | Homelia",
    "De l'étude d'éligibilité à la remise des clés : les 6 étapes d'un achat en Bail Réel Solidaire avec Homelia, et notre aide le jour où vous revendez."],
  "actualites.html": ["Actualités du BRS et du logement abordable | Homelia",
    "Le Bail Réel Solidaire expliqué, l'état du marché et les lancements de programmes : les articles de l'équipe Homelia."],
  "contact.html": ["Contact : être rappelé pour un projet en BRS | Homelia",
    "Contactez Homelia : rappel gratuit, étude d'éligibilité au BRS, grille de prix, visite. Réponse sous 24 h au 04 65 84 87 11 ou par e-mail."],
  "eligibilite.html": ["Suis-je éligible au BRS ? Simulateur et plafonds 2026 | Homelia",
    "Testez votre éligibilité au Bail Réel Solidaire en 2 minutes : plafonds de ressources 2026 par zone (A, B1, B2, C) et par taille de foyer."],
  "guide-du-brs.html": ["Bail Réel Solidaire (BRS) : le guide complet | Homelia", null],
  "nous-connaitre.html": ["Nous connaître | Homelia, spécialiste du Bail Réel Solidaire",
    "Homelia est une société basée à Lyon, fondée par 3 associés et entièrement dédiée au Bail Réel Solidaire : 12 programmes dans 7 départements."],
  "programmes.html": ["Logements neufs en BRS : nos 12 programmes | Homelia",
    "Les 12 programmes neufs en Bail Réel Solidaire de Homelia : près de Lyon et Villefranche, dans l'Ain, en Isère, en Savoie, près de Mâcon, de Rennes et de Paris."],
  "promoteurs.html": ["Promoteurs et OFS : commercialisation de lots en BRS | Homelia", null],
};
for (const [slug, [nom, lieu, desc]] of Object.entries(PROGRAMMES))
  TETES["programmes/" + slug + ".html"] = ["BRS " + lieu + " : " + nom + " | Homelia", desc];
for (const [slug, [lieu, desc]] of Object.entries(TERRITOIRES))
  TETES["territoires/" + slug + ".html"] = ["BRS " + lieu + " : logements neufs | Homelia", desc + FIN_TERR];

const attribut = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const enTitre = (s) => s.replace(/&/g, "&amp;").replace(/ (?=[:?!;])/g, "&nbsp;");

/* ---- phrases reprises : [avant, après], sur toutes les pages ---- */
const N = "&nbsp;";
const PHRASES = [
  /* accueil */
  ["Homelia commercialise des logements neufs en BRS — 30 à 50&nbsp;% sous le prix du marché — et accompagne",
   "Homelia commercialise des logements neufs en BRS, 30 à 50&nbsp;% sous le prix du marché, et accompagne"],
  ["Communay (69) — 12 logements en commercialisation", "Communay (69) · 12 logements en commercialisation"],
  [">Un dispositif complexe, rendu simple<", ">Ce que nous prenons en charge pour vous<"],
  ["<h2 class=\"titre\">Où passe la différence de prix</h2>", `<h2 class="titre">Pourquoi le même logement coûte 30${N}à${N}50${N}% de moins</h2>`],
  [`coûte 30 à 50${N}% de moins</h2>`, `coûte 30${N}à${N}50${N}% de moins</h2>`],
  ["Dans un achat classique, le terrain pèse une part croissante du prix, surtout en métropole. En BRS, il sort du prix d'achat&nbsp;: l'Organisme de Foncier Solidaire le conserve, et vous en avez l'usage contre une redevance mensuelle.",
   `Vous achetez les murs${N}; le terrain reste à l'Organisme de Foncier Solidaire, qui vous en donne l'usage contre une redevance mensuelle. C'est cette part du prix, la plus lourde en zone tendue, qui sort de votre crédit.`],
  ["<span>des ménages français éligibles</span>", "<span>des Français sous les plafonds (estimation 2026)</span>"],
  ["<span>des ménages sous les plafonds</span>", "<span>des Français sous les plafonds (estimation 2026)</span>"],
  ["une plus-value plafonnée — le logement, lui, reste accessible au ménage suivant.", "une plus-value plafonnée. Le logement, lui, reste accessible au ménage suivant."],
  /* bandeau de fin */
  ["<h2>Votre projet mérite<br>une vraie réponse.</h2>", "<h2>Parlons de votre projet</h2>"],
  ["Un échange de vingt minutes suffit à savoir si le BRS correspond à votre situation. Sans engagement, réponse sous 24 h.",
   "En 20 minutes au téléphone, vous savez si le BRS correspond à votre situation. Sans engagement, réponse sous 24 h."],
  /* guide */
  [">Le Bail Réel Solidaire, expliqué sans jargon<", ">Comprendre le Bail Réel Solidaire<"],
  ["Voici comment il fonctionne, ce qu'il implique, et ce qu'il ne permet pas.", "Voici comment il fonctionne, ce qu'il implique et à qui il s'adresse."],
  ["Vous achetez uniquement le bâti — les murs, le jardin, le stationnement — et vous versez", "Vous achetez uniquement le bâti (les murs, le jardin, le stationnement) et vous versez"],
  ["La part foncière devient une redevance mensuelle — 1,15", `La part foncière devient une redevance mensuelle${N}: 1,15`],
  ["<p>Deux conditions, et deux seulement&nbsp;:</p>", "<p>Il y a deux conditions&nbsp;:</p>"],
  ["<p>Environ <strong>87&nbsp;% des ménages français</strong> se situent sous ces plafonds — le BRS n'est pas réservé aux très bas revenus.</p>",
   `<p>Selon une estimation publiée en novembre 2026 dans la presse immobilière, près de <strong>87${N}% des Français</strong> respectent ces plafonds${N}: le BRS n'est pas réservé aux très bas revenus.</p>`],
  /* éligibilité */
  ["Le Bail Réel Solidaire s'adresse aux ménages dont le revenu fiscal de référence reste sous un plafond.<br>",
   "Pour acheter en BRS, le revenu fiscal de référence de votre foyer doit respecter un plafond, fixé selon la commune et le nombre de personnes.<br>"],
  ["Le BRS s'adresse aux ménages dont le revenu fiscal de référence reste sous un plafond. La vérification prend deux minutes.",
   "Pour acheter en BRS, le revenu fiscal de référence de votre foyer doit respecter un plafond. La vérification prend 2 minutes."],
  ["des situations particulières — changement de situation familiale", "des situations particulières&nbsp;: changement de situation familiale"],
  ["Combien cela fait-il par mois&nbsp;?</h2>", "Estimez votre mensualité, crédit et redevance compris</h2>"],
  /* accompagnement */
  ["Notre métier consiste à rendre chaque étape lisible — et à ne rien vous laisser signer que vous n'ayez compris.",
   "Nous vous expliquons chaque étape, et vous ne signez rien sans l'avoir compris."],
  [">Six étapes, et jamais de zone d'ombre<", ">Les 6 étapes de votre achat<"],
  ["Vingt minutes au téléphone pour comprendre votre projet, votre budget et vos contraintes. Nous vous disons franchement si le BRS est adapté — et s'il ne l'est pas.",
   "20 minutes au téléphone pour comprendre votre projet, votre budget et vos contraintes. Nous vous disons si le BRS est adapté à votre situation, et aussi quand il ne l'est pas."],
  [">Quatre raisons de passer par Homelia<", ">Pourquoi passer par Homelia<"],
  ["C'est une sécurité — mais c'est aussi une démarche que personne n'a envie d'affronter seul.", "C'est une sécurité, mais la démarche est lourde à mener seul."],
  /* nous connaître */
  ["Homelia est née d'un constat simple&nbsp;: dans les métropoles, le prix du foncier a écarté de la propriété des ménages qui en avaient pourtant les moyens. Le Bail Réel Solidaire corrige cela — encore faut-il le rendre compréhensible.",
   "Dans les métropoles, le prix du terrain a écarté de la propriété des ménages qui avaient pourtant les moyens d'acheter. Le Bail Réel Solidaire y répond, à condition d'être bien expliqué&nbsp;: c'est le métier de Homelia."],
  ["Nous avons donc construit une société entièrement dédiée au BRS&nbsp;: une seule expertise, poussée loin, plutôt qu'un catalogue immobilier généraliste.",
   "Nous avons donc créé une société qui ne fait que du BRS, et rien d'autre."],
  ["Chacun mérite de devenir propriétaire, quelles que soient ses ressources. C'est le point de départ, et il n'est pas négociable.",
   "Devenir propriétaire ne doit pas être réservé aux hauts revenus. Le BRS le permet à des ménages qui, sans lui, resteraient locataires."],
  ["Nous vous guidons à chaque étape, en français, sans jargon juridique et sans zone d'ombre sur ce que vous signez.",
   "Nous vous guidons à chaque étape, avec des mots simples. Vous savez toujours ce que vous signez."],
  ["La satisfaction de nos clients reste notre priorité&nbsp;: nous préférons dire «&nbsp;ce projet n'est pas pour vous&nbsp;» que vendre un logement inadapté.",
   "Si un projet ne vous convient pas, nous vous le disons, plutôt que de vous vendre un logement inadapté."],
  ["<p class=\"eyebrow\">Où nous intervenons</p>\n  <h2 class=\"titre\">Nos territoires</h2>", "<p class=\"eyebrow\">Nos territoires</p>\n  <h2 class=\"titre\">Où trouver un logement Homelia</h2>"],
  ["Sept départements, de la Bretagne\n    à la Savoie. La carte interactive se trouve désormais en tête de nos programmes, là où elle sert à chercher.",
   "7 départements, de la Bretagne à la Savoie. La carte se trouve en tête de la page Programmes."],
  ["Sept départements, de la Bretagne à la Savoie.", "7 départements, de la Bretagne à la Savoie."],
  /* programmes, promoteurs, actualités : la Bretagne et les tournures */
  ["en Auvergne-Rhône-Alpes, en Bourgogne et en Île-de-France. Tous nos programmes", "en Auvergne-Rhône-Alpes, en Bourgogne, en Île-de-France et en Bretagne. Tous nos programmes"],
  ["12 programmes en Auvergne-Rhône-Alpes, en Bourgogne et en Île-de-France, en lien", "12 programmes en Auvergne-Rhône-Alpes, en Bourgogne, en Île-de-France et en Bretagne, en lien"],
  ["rassurer sur la revente. C'est précisément ce que nous faisons.", "rassurer sur la revente. C'est notre métier."],
  ["<p>Le dispositif expliqué sans jargon, l'état du marché de l'accession et les nouvelles de nos programmes.</p>",
   "<p>Le Bail Réel Solidaire expliqué simplement, l'état du marché de l'accession et les nouvelles de nos programmes.</p>"],
  /* fiches programme et territoires */
  ["d'un extérieur privatif — balcon, terrasse ou jardin — et d'au moins", "d'un extérieur privatif (balcon, terrasse ou jardin) et d'au moins"],
  ["et la plaine de l'Ain — Frans, Savigneux et Bourg-Saint-Christophe.", "et la plaine de l'Ain&nbsp;: à Frans, Savigneux et Bourg-Saint-Christophe."],
  /* pages légales */
  ["69006 Lyon — SIREN", "69006 Lyon, SIREN"],
  ["contact@homelia-accession.fr</a> — <a href=\"tel:0465848711\">", "contact@homelia-accession.fr</a> · <a href=\"tel:0465848711\">"],
  ["type de navigateur — collectées par l'hébergeur", "type de navigateur, collectées par l'hébergeur"],
  ["UE—États-Unis", "UE-États-Unis"],
  ["<strong>CNIL</strong> — 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07 — <a", "<strong>CNIL</strong>, 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07, <a"],
  ["déposé sur votre appareil — ordinateur, tablette, téléphone — lorsque", "déposé sur votre appareil (ordinateur, tablette, téléphone) lorsque"],
  ["ajoutée par la suite</strong> — Google Analytics, Matomo ou équivalent — cette page", "ajoutée par la suite</strong> (Google Analytics, Matomo ou équivalent), cette page"],
  ["[forme juridique — SAS, SARL…]", "[forme juridique&nbsp;: SAS, SARL…]"],
  ["[numéro] — mention", "[numéro], mention"],
  ["[organisme, adresse, montant] — ou mention", "[organisme, adresse, montant], ou mention"],
  ["en Californie, États-Unis — <a", "en Californie, États-Unis&nbsp;: <a"],
  ["figurant sur ce site — textes, images,", "figurant sur ce site (textes, images,"],
  ["vidéos et éléments graphiques — est la propriété", "vidéos et éléments graphiques) est la propriété"],
  ["aux programmes immobiliers — prix, surfaces,", "aux programmes immobiliers (prix, surfaces,"],
  ["délais de livraison, prestations — sont communiquées", "délais de livraison, prestations) sont communiquées"],
  ["remis lors de la réservation — notice descriptive,", "remis lors de la réservation (notice descriptive,"],
  ["contrat de réservation et acte authentique — engagent", "contrat de réservation et acte authentique) engagent"],
  /* espace admin et fiche d'annonce */
  ["Latitude, longitude — copiables depuis", "Latitude, longitude&nbsp;: copiables depuis"],
  ["H.echappe(a.typologies || \"—\")", "H.echappe(a.typologies || \"typologie à préciser\")"],
  ["document.title = a.nom + \" — \" + a.ville + \" (\" + a.departement + \") | Homelia\";",
   "document.title = \"BRS à \" + a.ville + \" (\" + a.departement + \") : \" + a.nom + \" | Homelia\";"],
  ["H.echappe(a.departement) + \") — \" + a.lat", "H.echappe(a.departement) + \") · \" + a.lat"],
];

const BLOC_ENSUITE = /<section class="why"><div class="wrap">\s*<p class="eyebrow reveal">Après le simulateur<\/p>[\s\S]*?<\/div><\/section>\r?\n/;

let modifiees = 0;
const restes = [];
for (const f of PAGES) {
  const brut = fs.readFileSync(f, "utf8");
  const crlf = brut.includes("\r\n");
  let s = brut.replace(/\r\n/g, "\n");

  /* phrases reprises */
  for (const [avant, apres] of PHRASES) if (s.includes(avant)) s = s.split(avant).join(apres);

  /* fiches programme : titres des sections carte et mensualité */
  const prog = f.match(/^programmes\/([a-z0-9-]+)\.html$/);
  if (prog && PROGRAMMES[prog[1]]) {
    const [nom, lieu] = PROGRAMMES[prog[1]];
    s = s.replace(/(<h2 class="reveal titre">)Où se situe [^<]*(<\/h2>)/, "$1" + enTitre(nom) + ", " + lieu + "$2");
    s = s.replace(/(<h2[^>]*>)Combien coûte [^<]*par mois&nbsp;\?(<\/h2>)/, "$1Estimez votre mensualité, crédit et redevance compris$2");
    s = s.replace(/en Bail Réel Solidaire à Les Chères/g, "en Bail Réel Solidaire aux Chères");
  }

  /* séparateurs : logo, listes, cartes, images, cases vides */
  s = s.replace(/alt="Homelia — accession immobilière"/g, 'alt="Homelia, accession immobilière"');
  s = s.replace(/(<option[^>]*>)([^<]*?) — ([^<]*<\/option>)/g, "$1$2 · $3");
  s = s.replace(/(<option[^>]*value="[^"]*?) — /g, "$1 · ");
  s = s.replace(/(<li><a href="\/programmes\/[^"]+">[^<]*?) — /g, "$1 · ");
  s = s.replace(/(<title>[^<—]*) — (\d+ programmes?<\/title>)/g, "$1&nbsp;: $2");
  s = s.replace(/(alt="[^"]*?) — (vue du programme")/g, "$1, $2");
  s = s.replace(/(<(?:b|span|p) class="(?:tabnum|carte-info-nom|carte-info-nb)"[^>]*>)—(<\/)/g, "$1&nbsp;$2");

  /* la maison animée, les chiffres qui défilent, les encarts répétés */
  s = s.replace(/<aside class="chantier"[\s\S]*?<\/aside>\n+/, "");
  s = s.replace(/ data-(?:count|dec|suffix|prefix)="[^"]*"/g, "");
  if (f === "eligibilite.html") s = s.replace(BLOC_ENSUITE, "");

  /* titre d'onglet et description */
  const tete = TETES[f];
  if (tete) {
    s = s.replace(/<title>[\s\S]*?<\/title>/, "<title>" + enTitre(tete[0]) + "</title>");
    s = s.replace(/(<meta property="og:title" content=")[^"]*/, "$1" + attribut(tete[0]));
    if (tete[1]) {
      if (tete[1].length > 160) restes.push(f + " : description de " + tete[1].length + " caractères");
      s = s.replace(/(<meta name="description" content=")[^"]*/, "$1" + attribut(tete[1]));
      s = s.replace(/(<meta property="og:description" content=")[^"]*/, "$1" + attribut(tete[1]));
    }
  } else {
    s = s.replace(/(<title>[^<]*?) — (Homelia[^<]*<\/title>)/, "$1 | $2");
    s = s.replace(/(<meta property="og:title" content="[^"]*?) — (Homelia)/, "$1 | $2");
  }

  if (s.includes("—")) restes.push(f + " : " + (s.match(/—/g) || []).length + " tiret(s) long(s) restant(s)");
  /* on ne réécrit la page que si son texte a changé, pas pour une fin de ligne */
  if (s !== brut.replace(/\r\n/g, "\n")) { fs.writeFileSync(f, crlf ? s.replace(/\n/g, "\r\n") : s); modifiees++; }
}
console.log("pages modifiées : " + modifiees);
if (restes.length) console.log("à reprendre à la main :\n  " + restes.join("\n  "));
