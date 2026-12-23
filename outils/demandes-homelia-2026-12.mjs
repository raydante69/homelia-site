#!/usr/bin/env node
/* Retours de Homelia du 23/12/2026, partie « pages » :

   - la commune d'abord, le nom du programme ensuite, partout où un programme
     est cité : menu « Programmes », cartes d'annonce, carrousel de l'accueil,
     pied de page, listes « Programme visé » et formulaire de contact, plan du
     site. Forme commune à tout le site (voir site.css, « commune d'abord ») :
       carte   <h3>Communay</h3><p class="loc">Le 16 Télégraphe<span class="loc-dep"> · Rhône (69)</span></p>
       menu    <a class="mp-prog"><b>Communay</b><span>Le 16 Télégraphe</span></a>
       liste   « Communay (69) · Le 16 Télégraphe »
     Sur une fiche, la commune de la ligne d'information passe en gras ;
   - nouvelles typologies : Communay « Duplex T3 – T4 », Coublevie
     « T2 à T3 », Bourg-Saint-Christophe « Maison T4 », Savigneux « T4 duplex » ;
   - Bassens : plafonds des zones B2 et C (cas particulier, plafonds abaissés) ;
   - le simulateur de mensualité (« Votre budget ») est retiré de partout ;
   - pied de page : adresse de l'accueil client et du siège social ;
   - relecture : carrousel du haut dans l'ordre de la base, nombres de
     programmes repérés (data-nbprog) pour app.js, note du héros commune
     d'abord, menu actif des pages de territoire, commune insécable du pied
     de page.

   Ne touche jamais un texte modifié depuis l'admin (table « textes ») :
   les repères data-e restent, et seuls des textes encore d'origine changent.
   Idempotent : le relancer ne change rien.

       node outils/demandes-homelia-2026-12.mjs
       node outils/demandes-homelia-2026-12.mjs --essai   (dit ce qui changerait)
*/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(RACINE);
const ESSAI = process.argv.includes("--essai");

function pages(dir = ".") {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.posix.join(dir, e.name);
    if (e.isDirectory()) return /^(\.|node_modules|outils|supabase)/.test(e.name) ? [] : pages(p);
    return e.name.endsWith(".html") ? [p.replace(/^\.\//, "")] : [];
  });
}

/* slug, nom du programme, commune, numéro de département */
const PROGRAMMES = [
  ["communay", "Le 16 Télégraphe", "Communay", "69"],
  ["saint-julien", "Le Clos Chopin", "Saint-Julien", "69"],
  ["gleize", "Via Edena", "Gleizé", "69"],
  ["les-cheres", "Côme", "Les Chères", "69"],
  ["bourg-saint-christophe", "Le Domaine des Chênes 2", "Bourg-Saint-Christophe", "01"],
  ["frans", "Green Parc", "Frans", "01"],
  ["savigneux", "L'Orée des champs", "Savigneux", "01"],
  ["coublevie", "Les Terrasses des 3 Parcs", "Coublevie", "38"],
  ["bassens", "Camberia", "Bassens", "73"],
  ["la-chapelle-de-guinchay", "Le Bois de la Croix", "La Chapelle-de-Guinchay", "71"],
  ["drancy", "L'Essentiel", "Drancy", "93"],
  ["thorigne-fouillard", "Serenia", "Thorigné-Fouillard", "35"],
];
const PAR_SLUG = Object.fromEntries(PROGRAMMES.map((p) => [p[0], p]));
/* comparaison sans souci d'apostrophe codée ni d'espace insécable */
const norme = (s) => s.replace(/&#39;|&#x27;|&rsquo;|’/g, "'").replace(/&nbsp;|\u00A0/g, " ").trim();
const estNom = (s) => PROGRAMMES.find((p) => norme(s) === p[1]);
const estCommune = (s) => PROGRAMMES.find((p) => norme(s) === p[2]);

/* typologies demandées par Homelia (cartes, carrousel, chiffres clés des fiches) */
const TYPOS = {
  "communay": "Duplex T3&nbsp;–&nbsp;T4",
  "coublevie": "T2 à T3",
  "bourg-saint-christophe": "Maison T4",
  "savigneux": "T4 duplex",
};

const ADRESSE_AVANT = '<p style="margin:0;line-height:1.8">3 rue de Genève, 69006 Lyon<br>';
const ADRESSE_APRES = '<p style="margin:0;line-height:1.8">Accueil client&nbsp;: 97 rue Delandine, 69002 Lyon<br>\n'
  + '          Siège social&nbsp;: 3 rue de Genève, 69006 Lyon<br>';

/* relecture du 23/12/2026 : carrousel du haut et nombres de programmes */
const ORDRE_HERO = ["bourg-saint-christophe", "communay", "coublevie", "frans", "saint-julien"];
const CODES = { "rhone": "69", "ain": "01", "isere": "38", "savoie": "73", "saone-et-loire": "71",
  "seine-saint-denis": "93", "ille-et-vilaine": "35" };
const SLIDE_SAINT_JULIEN = '\n        <article class="slide" role="tabpanel" aria-label="Le Clos Chopin à Saint-Julien" aria-hidden="true">\n'
  + '          <img src="/assets/img/st-julien.jpg?v=9c7a01ee" alt="Le Clos Chopin à Saint-Julien (69)" loading="lazy" width="1500" height="950">\n'
  + '          <span class="hero-tag">En vente · T4 en duplex</span>\n'
  + '          <div class="hero-ann">\n            <div>\n              <h2>Saint-Julien</h2>\n'
  + '              <div class="loc">Le Clos Chopin<span class="loc-dep"> · Rhône&nbsp;(69)</span></div>\n'
  + "              <p class=\"meta\">8 logements · Près de 100&nbsp;m² · Parcelles jusqu'à 450&nbsp;m²</p>\n            </div>\n"
  + '            <div class="tarif"><b class="tabnum">257&nbsp;500&nbsp;€</b><span>à partir de</span></div>\n'
  + '            <a class="btn" href="/programmes/saint-julien.html">Voir l\'annonce <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h13M12 5l7 7-7 7"/></svg></a>\n'
  + '          </div>\n        </article>';

let total = 0;
for (const f of pages()) {
  const avant = fs.readFileSync(f, "utf8");
  let s = avant;
  const notes = [];
  const r = (re, fn, quoi) => { const t = s.replace(re, fn); if (t !== s) { notes.push(quoi); s = t; } };

  /* ---------- 1. la commune d'abord ---------- */
  /* menu « Programmes » */
  r(/<a class="mp-prog" href="\/programmes\/([a-z-]+)\.html"><b>([^<]+)<\/b><span>([^<]+)<\/span><\/a>/g, (m, slug, b, sp) =>
    estNom(b) && estCommune(sp) ? `<a class="mp-prog" href="/programmes/${slug}.html"><b>${sp}</b><span>${b}</span></a>` : m, "menu");
  /* cartes d'annonce */
  r(/<div class="card-titre"><h3>([^<]+)<\/h3><p class="loc">([^<]+)<span class="loc-dep">/g, (m, h, c) =>
    estNom(h) && estCommune(c) ? `<div class="card-titre"><h3>${c}</h3><p class="loc">${h}<span class="loc-dep">` : m, "cartes");
  /* carrousel de l'accueil : la commune en titre, le programme dessous (sans le repère de lieu) */
  r(/<h2>([^<]+)<\/h2>(\s*)<div class="loc"><svg[^>]*>[\s\S]*?<\/svg>([^<]+)<span class="loc-dep">/g, (m, h, sp, c) =>
    estNom(h) && estCommune(c) ? `<h2>${c}</h2>${sp}<div class="loc">${h}<span class="loc-dep">` : m, "carrousel");
  /* pied de page */
  r(/(<a href="\/programmes\/([a-z-]+)\.html">)([^<]+?)&nbsp;<span style="opacity:\.6">· ([^<]+)<\/span>/g, (m, a, slug, n, c) =>
    PAR_SLUG[slug] && estCommune(c) && estNom(n) ? `${a}${c}&nbsp;<span style="opacity:.6">· ${n}</span>` : m, "pied de page");
  /* listes : « Nom · Commune (69) » devient « Commune (69) · Nom » */
  for (const [, nom, commune, dep] of PROGRAMMES) {
    for (const n of new Set([nom, nom.replace("'", "&#39;"), nom.replace("'", "&#x27;")])) {
      const ancien = `${n} · ${commune} (${dep})`;
      if (s.includes(ancien)) { s = s.split(ancien).join(`${commune} (${dep}) · ${n}`); notes.push("listes"); }
    }
  }
  /* fiche : la commune en gras dans la ligne d'information */
  if (f.startsWith("programmes/")) {
    r(/(<p class="phead-meta" data-e="t3">)([^<(]+ \(\d\d\)) ·/, (m, a, c) => `${a}<strong>${c}</strong> ·`, "ligne d'information");
  }

  /* ---------- 4. typologies ---------- */
  for (const [slug, typo] of Object.entries(TYPOS)) {
    r(new RegExp(`(<a class="card" href="/programmes/${slug}\\.html">[\\s\\S]*?<li class="typo">)[^<]*(</li>)`, "g"),
      (m, a, b) => a + typo + b, "typologie des cartes");
  }
  if (f === "index.html") {
    const hero = [
      ["En vente · T3 · T4</span>", `En vente · ${TYPOS.communay}</span>`],
      ["12 logements · T3 et T4 · Jardin privatif", `12 logements · ${TYPOS.communay} · Jardin privatif`],
      ["En vente · T2 à T5</span>", "En vente · T2 à T3</span>"],
      ["T2 à T5 · Espaces extérieurs", "T2 à T3 · Espaces extérieurs"],
      ["En vente · T4 en duplex</span>\n          <div class=\"hero-ann\">\n            <div>\n              <h2>Bourg-Saint-Christophe",
        "En vente · Maison T4</span>\n          <div class=\"hero-ann\">\n            <div>\n              <h2>Bourg-Saint-Christophe"],
      ["T4 duplex · Près de 90 m² · Jardin privatif", "Maison T4 · Près de 90 m² · Jardin privatif"],
      ["En vente · T4</span>\n          <div class=\"hero-ann\">\n            <div>\n              <h2>Savigneux",
        "En vente · T4 duplex</span>\n          <div class=\"hero-ann\">\n            <div>\n              <h2>Savigneux"],
      ["T4 · Terrasse · Jardin privatif", "T4 duplex · Terrasse · Jardin privatif"],
    ];
    for (const [a, b] of hero) if (s.includes(a)) { s = s.split(a).join(b); notes.push("typologie du carrousel"); }
  }
  const FICHES = {
    "programmes/communay.html": [['<strong data-e="t6">T3 · T4</strong>', `<strong data-e="t6">${TYPOS.communay}</strong>`],
      ['<span data-e="t20">T3 et T4</span>', `<span data-e="t20">${TYPOS.communay}</span>`],
      ["12 maisons de ville neuves T3 et T4 avec jardin", "12 maisons de ville neuves en duplex, T3 et T4, avec jardin"]],
    "programmes/coublevie.html": [['<strong data-e="t6">T2 à T5</strong>', '<strong data-e="t6">T2 à T3</strong>'],
      ['<span data-e="t18">T2 à T5</span>', '<span data-e="t18">T2 à T3</span>'],
      ["appartements neufs du T2 au T5", "appartements neufs du T2 au T3"]],
    "programmes/bourg-saint-christophe.html": [['<strong data-e="t6">T4 en duplex</strong>', '<strong data-e="t6">Maison T4</strong>'],
      ['<span data-e="t18">T4 duplex</span>', '<span data-e="t18">Maison T4</span>'],
      ["maisons neuves T4 en duplex de près de 90 m²", "maisons neuves T4 de près de 90 m²"]],
    "programmes/savigneux.html": [['<strong data-e="t6">T4</strong>', '<strong data-e="t6">T4 duplex</strong>'],
      ['<span data-e="t18">T4</span>', '<span data-e="t18">T4 duplex</span>'],
      ["maisons neuves T4 avec terrasse et jardin", "maisons neuves T4 en duplex avec terrasse et jardin"]],
  };
  for (const [a, b] of FICHES[f] || []) if (s.includes(a)) { s = s.split(a).join(b); notes.push("typologie de la fiche"); }
  if (f === "programmes.html") r(/(data-slug="coublevie" data-dep="38" data-typo=")T2 T3 T4 T5"/, '$1T2 T3"', "filtre Coublevie");

  /* ---------- 3. Bassens : plafonds des zones B2 et C ---------- */
  r(/<option value="bassens" data-zone="[AC]" data-commune="Bassens">/g,
    '<option value="bassens" data-zone="C" data-commune="Bassens" data-abaisse>', "Bassens");
  if (f === "programmes/bassens.html") {
    r(/id="sim-form" data-zone="[AC]" data-commune="Bassens">/, 'id="sim-form" data-zone="C" data-commune="Bassens" data-abaisse>', "Bassens");
    r(/Plafonds 2026 de la zone [AC], celle de Bassens\./, "Plafonds 2026 des zones B2 et C, retenus pour ce programme.", "Bassens");
  }

  /* ---------- 9. plus de simulateur de mensualité ---------- */
  r(/\n*<section class="why" id="mensualite">[\s\S]*?<\/div><\/section>\n?/, "\n", "simulateur de mensualité");
  r(/par taille de foyer, calcul de mensualité\./g, "par taille de foyer.", "description Éligibilité");

  /* ---------- 13. adresses du pied de page ---------- */
  if (s.includes(ADRESSE_AVANT)) { s = s.split(ADRESSE_AVANT).join(ADRESSE_APRES); notes.push("adresse"); }

  /* ---------- relecture du 23/12/2026 ---------- */
  /* carrousel du haut : les 5 programmes « sur l'accueil » de la base, dans
     son ordre (ordre puis commune), pour que rien ne change au chargement */
  if (f === "index.html") {
    const re = /\n {8}<article class="slide[\s\S]*?<\/article>/g;
    const slides = s.match(re) || [];
    const parSlug = Object.fromEntries(slides.map((x) => [(x.match(/href="\/programmes\/([a-z-]+)\.html"/) || [])[1], x]));
    parSlug["saint-julien"] = parSlug["saint-julien"] || SLIDE_SAINT_JULIEN;
    const actuel = slides.map((x) => (x.match(/href="\/programmes\/([a-z-]+)\.html"/) || [])[1]).join(",");
    if (slides.length && (actuel !== ORDRE_HERO.join(",") || !/class="slide on"/.test(slides[0]))) {
      const neuf = ORDRE_HERO.map((slug, i) => {
        let x = parSlug[slug].replace(/class="slide( on)?"/, 'class="slide"').replace(/aria-hidden="(true|false)"/, 'aria-hidden="true"');
        if (!/ loading="lazy"/.test(x)) x = x.replace(/(<img [^>]*?alt="[^"]*")/, '$1 loading="lazy"');
        if (i === 0) x = x.replace('class="slide"', 'class="slide on"').replace('aria-hidden="true"', 'aria-hidden="false"').replace(' loading="lazy"', "");
        return x;
      }).join("");
      const debut = s.indexOf(slides[0]), fin = s.indexOf(slides[slides.length - 1]) + slides[slides.length - 1].length;
      s = s.slice(0, debut) + neuf + s.slice(fin);
      notes.push("carrousel du haut dans l'ordre de la base");
    }
    /* note du héros : la commune d'abord */
    r('<span data-e="t5">Nouveau&nbsp;: Le 16 Télégraphe, Communay (69) · 12 logements en commercialisation</span>',
      '<span data-e="t5">Nouveau&nbsp;: Communay (69) · Le 16 Télégraphe, 12 logements en commercialisation</span>', "note du héros");
    /* nombres de programmes, complétés par app.js quand l'admin en ajoute */
    r('<strong class="tabnum" data-e="t6">', '<strong class="tabnum" data-e="t6" data-nbprog="tout">', "nombres");
    r('<span data-e="t16">Voir les ', '<span data-e="t16" data-nbprog="tout">Voir les ', "nombres");
  }
  if (f === "nous-connaitre.html") r('<strong class="tabnum" data-e="t13">', '<strong class="tabnum" data-e="t13" data-nbprog="tout">', "nombres");
  r(/(<a class="pastille" href="\/territoires\/([a-z-]+)\.html" data-e="t\d+">[^<]*)<span>/g,
    (m, a, t) => CODES[t] ? a + '<span data-nbprog="' + CODES[t] + '">' : m, "nombres");
  const terr = f.match(/^territoires\/([a-z-]+)\.html$/);
  if (terr && CODES[terr[1]]) {
    r(/(<p class="[^"]*" data-e="t3")>([^<]* · \d+ programmes?<\/p>)/, '$1 data-nbprog="' + CODES[terr[1]] + '">$2', "nombres");
    /* menu : « Programmes » souligné, et non « Nous connaître » */
    r('<a href="/programmes.html">Programmes <svg', '<a href="/programmes.html" class="on">Programmes <svg', "menu actif");
    r(/<a href="\/nous-connaitre\.html" class="on">/g, '<a href="/nous-connaitre.html">', "menu actif");
  }
  /* pied de page : la commune ne se coupe plus à son trait d'union */
  r(/(<a href="\/programmes\/[a-z-]+\.html">)([^<]+?)&nbsp;(<span style="opacity:\.6">· )/g,
    (m, a, c, b) => estCommune(c) ? a + "<span>" + c + "</span> " + b : m, "pied de page insécable");

  if (s !== avant) {
    total++;
    console.log(`${f} : ${[...new Set(notes)].join(", ")}`);
    if (!ESSAI) fs.writeFileSync(f, s);
  }
}
console.log(total ? `${total} page(s) ${ESSAI ? "à modifier" : "modifiée(s)"}.` : "Rien à changer.");
