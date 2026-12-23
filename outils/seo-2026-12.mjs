#!/usr/bin/env node
/* Réglages de référencement du 05/12/2026, invisibles pour le visiteur :

       node outils/seo-2026-12.mjs

   - « données structurées » lues par Google : qui est Homelia (accueil), le
     fil d'Ariane de chaque page, les questions-réponses du guide et de
     l'accueil ;
   - l'image affichée quand une page est partagée (WhatsApp, Facebook,
     LinkedIn…) devient celle du programme ou de la page, au lieu de la même
     photo de Communay partout ;
   - la page d'erreur et la fiche vide « annonce » sortent de Google ;
   - le sitemap reçoit la date du jour pour les pages modifiées.

   Idempotent : à relancer après l'ajout d'une page ou d'un programme. Les
   pages d'article sont faites par articles.mjs, qui pose ses propres données. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(RACINE);
const SITE = "https://www.homelia-accession.fr";
const PAGES = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", "*.html"])
  .toString().split(/\s+/).filter((f) => f && !/^actualites\/|^outils\//.test(f));
const HORS_GOOGLE = { "404.html": "noindex", "annonce.html": "noindex, follow" };

const nu = (h) => h.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const adresse = (href) => SITE + (href === "/index.html" ? "/" : href);
const bloc = (o) => `<script type="application/ld+json" data-seo>${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

const HOMELIA = {
  "@context": "https://schema.org", "@type": "RealEstateAgent", "@id": SITE + "/#homelia",
  name: "Homelia", description: "Commercialisation de logements neufs en Bail Réel Solidaire (BRS) et accompagnement des acquéreurs.",
  url: SITE + "/", logo: SITE + "/assets/img/logo-icone.png", image: SITE + "/assets/img/communay-1.jpg",
  telephone: "+33465848711", email: "contact@homelia-accession.fr",
  address: { "@type": "PostalAddress", streetAddress: "97 rue Delandine", postalCode: "69002", addressLocality: "Lyon", addressCountry: "FR" },
  areaServed: ["Rhône", "Ain", "Isère", "Savoie", "Saône-et-Loire", "Seine-Saint-Denis", "Ille-et-Vilaine"],
};

let modifiees = 0;
for (const f of PAGES) {
  const avant = fs.readFileSync(f, "utf8");
  let s = avant.replace(/<script type="application\/ld\+json" data-seo>[\s\S]*?<\/script>\r?\n/g, "");
  const corps = s.slice(s.indexOf("<main"));
  const blocs = [];
  if (f === "index.html") blocs.push(HOMELIA);

  /* fil d'Ariane */
  const fil = corps.match(/<p class="crumb">([\s\S]*?)<\/p>/);
  if (fil) {
    const etapes = [...fil[1].matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g)].map((m) => [nu(m[2]), adresse(m[1])]);
    const ici = nu(fil[1].slice(fil[1].lastIndexOf("·") + 1));
    if (ici) etapes.push([ici, adresse("/" + f)]);
    blocs.push({ "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: etapes.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
  }

  /* questions fréquentes */
  const questions = [...corps.matchAll(/<div class="q"><button[^>]*><span[^>]*>([\s\S]*?)<\/span>[\s\S]*?<div class="panel"><div>([\s\S]*?)<\/div><\/div><\/div>/g)]
    .map((m) => ({ "@type": "Question", name: nu(m[1]), acceptedAnswer: { "@type": "Answer", text: nu(m[2]) } }));
  if (questions.length) blocs.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: questions });

  if (blocs.length) s = s.replace("</head>", blocs.map(bloc).join("\n") + "\n</head>");

  /* image de partage : la première grande image de la page */
  const image = [...corps.matchAll(/<img[^>]*src="(\/assets\/img\/[^"?]+\.(?:jpg|jpeg|png|webp))/g)].map((m) => m[1])
    .find((u) => !/logo|cartes\//.test(u));
  if (image && /^(programmes|territoires)\/|^(guide-du-brs|accompagnement|nous-connaitre)\.html$/.test(f))
    s = s.replace(/(<meta property="og:image" content=")[^"]*/, "$1" + SITE + image);

  /* pages à garder hors de Google */
  if (HORS_GOOGLE[f] && !/<meta name="robots"/.test(s))
    s = s.replace(/(<link rel="canonical"[^>]*>)/, `$1\n<meta name="robots" content="${HORS_GOOGLE[f]}">`);

  if (s !== avant) { fs.writeFileSync(f, s); modifiees++; }
}

/* sitemap : la date du jour pour les pages dont le contenu a changé depuis le dernier envoi */
const changees = new Set(execFileSync("git", ["status", "--porcelain", "--", "*.html"]).toString().split("\n")
  .map((l) => l.slice(3).trim()).filter(Boolean));
const aujourdhui = new Date().toISOString().slice(0, 10);
const carte = fs.readFileSync("sitemap.xml", "utf8");
const carte2 = carte.replace(/<url><loc>([^<]+)<\/loc><lastmod>[^<]*<\/lastmod><\/url>/g, (tout, loc) => {
  const f = loc.replace(SITE + "/", "") || "index.html";
  return changees.has(f) && !f.startsWith("actualites/") && f !== "actualites.html"
    ? `<url><loc>${loc}</loc><lastmod>${aujourdhui}</lastmod></url>` : tout;
});
if (carte2 !== carte) fs.writeFileSync("sitemap.xml", carte2);
console.log("pages mises à jour : " + modifiees + (carte2 !== carte ? " · sitemap daté" : ""));
