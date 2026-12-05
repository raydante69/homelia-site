#!/usr/bin/env node
/* Fabrique les pages d'actualité à partir de outils/articles/ :

       node outils/articles.mjs            fabrique tout
       node outils/articles.mjs --verifier contrôle seulement, n'écrit rien

   - outils/articles/articles.json : la liste des articles (titre, chapeau,
     date, photo…) ;
   - outils/articles/<slug>.htm    : le texte de chaque article.

   Le script refait chaque page d'article, la liste de la page Actualités,
   le plan du site et le sitemap, puis relance les empreintes. Le relancer
   deux fois ne change rien. Un article qui ne respecte pas les règles de
   qualité (longueur, sources, photo créditée, tournures interdites) bloque
   la fabrication : rien n'est écrit tant que ce n'est pas corrigé. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(RACINE);
const SRC = "outils/articles";
const SITE = "https://www.homelia-accession.fr";
const VERIFIER = process.argv.includes("--verifier");
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const FLECHE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h13M12 5l7 7-7 7"/></svg>';

const lire = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const ecrits = [];
/* Les empreintes « ?v= » sont posées ensuite par versionner.mjs : on n'en tient
   pas compte pour savoir si une page a changé. */
const sansEmpreinte = (s) => s.replace(/\?v=[0-9a-f]+/g, "");
function ecrire(f, s) {
  if (fs.existsSync(f) && sansEmpreinte(lire(f)) === sansEmpreinte(s)) return;
  if (!VERIFIER) fs.writeFileSync(f, s);
  ecrits.push(f);
}

/* ---- petites aides de texte ---- */
const echapper = (s) => s.replace(/&(?!nbsp;|amp;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attribut = (s) => s.replace(/&nbsp;/g, " ").replace(/&/g, "&amp;").replace(/"/g, "&quot;");
/* Espaces insécables à la française, hors des balises. */
function typo(html) {
  return html.split(/(<[^>]+>)/).map((bout) => bout.startsWith("<") ? bout : bout
    .replace(/(\d) (?=\d{3}(?!\d))/g, "$1&nbsp;")
    .replace(/ (?=[:;?!%€»])/g, "&nbsp;")
    .replace(/« /g, "«&nbsp;")).join("");
}
const titreHtml = (s) => typo(echapper(s));
function dateFr(iso) {
  const [a, m, j] = iso.split("-").map(Number);
  return (j === 1 ? "1er" : j) + " " + MOIS[m - 1] + " " + a;
}
const texteNu = (html) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
const nbMots = (html) => texteNu(html).split(" ").filter(Boolean).length;
const lecture = (html) => Math.max(1, Math.ceil(nbMots(html) / 200));

/* Largeur et hauteur d'une image JPEG ou PNG. */
function dimensions(fichier) {
  const b = fs.readFileSync(fichier);
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  let i = 2;
  while (i < b.length - 9) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  return [0, 0];
}

/* ---- règles de qualité d'un article ---- */
/* Tournures qui trahissent un texte écrit par une machine, ou des promesses
   qu'Homelia ne peut pas tenir. Une seule suffit à bloquer la publication. */
const INTERDITS = [
  "dans un monde où", "à l'ère de", "il est important de noter", "il convient de noter", "il est essentiel de",
  "en conclusion", "en résumé", "pour conclure", "n'hésitez pas", "plongeons", "explorons", "décryptage",
  "véritable opportunité", "solution innovante", "dispositif innovant", "révolutionn", "incontournable",
  "que vous soyez", "bien plus qu'un", "ce n'est pas seulement", "ne se contente pas", "au cœur de vos",
  "sans plus attendre", "vous l'aurez compris", "force est de constater", "garanti sans risque", "sans aucun risque",
  "meilleur investissement", "rendement", "défiscalis",
];
const OFFICIELS = /(^|\.)(gouv\.fr|service-public\.fr|anil\.org|legifrance\.gouv\.fr|insee\.fr|notaires\.fr|foncier-solidaire\.fr|banque-france\.fr|economie\.gouv\.fr|ecologie\.gouv\.fr|impots\.gouv\.fr|anah\.gouv\.fr|actionlogement\.fr|cerema\.fr|senat\.fr|assemblee-nationale\.fr|vie-publique\.fr|data\.gouv\.fr|union-habitat\.org|collectivites-locales\.gouv\.fr)$/;

function controler(a, corps, credits) {
  const pb = [];
  const dire = (m) => pb.push(a.slug + " : " + m);
  if (!/^[a-z0-9]+(-[a-z0-9]+){1,9}$/.test(a.slug)) dire("adresse (slug) invalide : minuscules, chiffres et tirets, 2 à 10 mots");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date)) dire("date invalide (AAAA-MM-JJ)");
  if (a.maj && !/^\d{4}-\d{2}-\d{2}$/.test(a.maj)) dire("date de mise à jour invalide");
  const img = "assets/img/" + a.image;
  if (!fs.existsSync(img)) dire("photo introuvable : " + img);
  if (/<h1|<script|<style|<iframe|\son[a-z]+=/i.test(corps)) dire("le texte contient une balise interdite (h1, script, style, iframe, onclick…)");
  if (a.ancien) return pb;   /* articles repris de l'ancien site : pas de contrôle de fond */

  if (a.titre.length > 70) dire("titre trop long (" + a.titre.length + " caractères, 70 au plus)");
  if (a.chapeau.length < 110 || a.chapeau.length > 165) dire("chapeau de " + a.chapeau.length + " caractères (entre 110 et 165)");
  if (!a.alt || a.alt.length < 20 || a.alt.length > 140 || a.alt === a.titre) dire("description de la photo (alt) absente, trop courte, trop longue ou copiée du titre");
  if (!a.requete) dire("requête visée absente (champ « requete »)");
  const mots = nbMots(corps);
  if (mots < 700) dire("texte trop court (" + mots + " mots, 700 au moins)");
  if (mots > 1800) dire("texte trop long (" + mots + " mots, 1 800 au plus)");
  if ((corps.match(/<h2/g) || []).length < 3) dire("moins de trois intertitres (h2)");
  if (!/<h2[^>]*>\s*Sources\s*<\/h2>/i.test(corps)) dire("partie « Sources » absente en fin d'article");
  const liens = [...corps.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  const internes = liens.filter((u) => u.startsWith("/"));
  const externes = liens.filter((u) => /^https:\/\//.test(u));
  if (liens.some((u) => !u.startsWith("/") && !/^https:\/\//.test(u) && !/^(tel|mailto):/.test(u))) dire("lien ni interne ni en https");
  if (internes.length < 3) dire("moins de trois liens vers d'autres pages du site");
  if (!internes.some((u) => /^\/(programmes|eligibilite|contact)/.test(u))) dire("aucun lien vers les programmes, le simulateur ou le contact");
  for (const u of internes) {
    const f = u.replace(/[?#].*$/, "").replace(/^\//, "") || "index.html";
    if (!fs.existsSync(f)) dire("lien interne cassé : " + u);
  }
  const domaines = new Set(externes.map((u) => new URL(u).hostname.replace(/^www\./, "")));
  const officiels = [...domaines].filter((d) => OFFICIELS.test(d));
  if (officiels.length < 2) dire("moins de deux sources officielles différentes en lien (service-public.fr, anil.org, legifrance…)");
  if (externes.length > 8) dire("trop de liens sortants (" + externes.length + ", 8 au plus)");
  const bas = texteNu(corps).toLowerCase().replace(/’/g, "'");
  for (const t of INTERDITS) if (bas.includes(t)) dire("tournure interdite : « " + t + " »");
  const tirets = (corps.match(/—/g) || []).length;
  if (tirets > 0) dire(tirets + " tiret(s) long(s) (—) : aucun sur le site, préférer la virgule, les deux-points ou deux phrases");
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(corps)) dire("émoji dans le texte");
  if (fs.existsSync(img)) {
    const [l] = dimensions(img);
    if (l < 1200) dire("photo trop petite (" + l + " px de large, 1 200 au moins)");
    if (fs.statSync(img).size > 400 * 1024) dire("photo trop lourde (400 Ko au plus)");
    if (!credits.includes("`" + a.image + "`")) dire("photo non créditée dans assets/img/CREDITS.md");
  }
  return pb;
}

/* ---- gabarits ---- */
function carte(a, grande) {
  return `<a class="actu ${grande ? "grande" : ""}" href="/actualites/${a.slug}.html">
      <div class="actu-img"><img src="/assets/img/${a.image}" alt="${attribut(a.alt || a.titre)}" loading="lazy" class="${a.illustration ? "contenu" : ""}"></div>
      <div class="actu-corps">
        <p class="actu-meta"><time datetime="${a.date}">${dateFr(a.date)}</time> · ${a.lecture} min de lecture</p>
        <h3>${titreHtml(a.titre)}</h3>
        <p class="actu-chapeau">${titreHtml(a.chapeau)}</p>
        <span class="actu-lien">Lire l'article ${FLECHE}</span>
      </div>
    </a>`;
}

function donneesStructurees(a) {
  const url = `${SITE}/actualites/${a.slug}.html`;
  const organisation = { "@type": "Organization", name: "Homelia", url: SITE + "/", logo: { "@type": "ImageObject", url: SITE + "/assets/img/logo-icone.png" } };
  const blocs = [{
    "@context": "https://schema.org", "@type": "Article",
    headline: a.titre, description: a.chapeau, image: [`${SITE}/assets/img/${a.image}`],
    datePublished: a.date, dateModified: a.maj || a.date, inLanguage: "fr-FR",
    author: organisation, publisher: organisation, mainEntityOfPage: url,
  }, {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [["Accueil", SITE + "/"], ["Actualités", SITE + "/actualites.html"], [a.titre, url]]
      .map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
  }];
  return blocs.map((b) => `<script type="application/ld+json">${JSON.stringify(b).replace(/</g, "\\u003c")}</script>`).join("\n");
}

function pageArticle(a, tous, avant, apres, final) {
  const titre = titreHtml(a.titre), maj = a.maj ? ` · Mis à jour le ${dateFr(a.maj)}` : "";
  const tete = avant
    .replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\n?/g, "")
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${titre} | Homelia</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${attribut(a.chapeau)}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${SITE}/actualites/${a.slug}.html`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${attribut(a.titre)} | Homelia`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${attribut(a.chapeau)}`)
    .replace(/(<meta property="og:type" content=")[^"]*/, "$1article")
    .replace(/(<meta property="og:image" content=")[^"]*/, `$1${SITE}/assets/img/${a.image}`)
    .replace("</head>", donneesStructurees(a) + "\n</head>");
  const suite = tous.filter((x) => x.slug !== a.slug).slice(0, 2).map((x) => carte(x, false)).join("");
  const photo = a.credit ? ` Photo&nbsp;: ${echapper(a.credit)}.` : "";
  return `${tete}<main id="main">
<section class="phead"><div class="wrap">
  <p class="crumb"><a href="/index.html">Accueil</a> · <a href="/actualites.html">Actualités</a> · ${titre}</p>
  <h1>${titre}</h1>
  <p>${titreHtml(a.chapeau)}</p>
  <p class="phead-meta"><time datetime="${a.date}">${dateFr(a.date)}</time> · ${a.lecture} min de lecture${maj}</p>
</div></section>

<section class="chevauche"><div class="wrap" style="max-width:920px;margin-top:-34px;position:relative;z-index:5">
  <img src="/assets/img/${a.image}" alt="${attribut(a.alt || a.titre)}" class="actu-hero ${a.illustration ? "contenu" : ""}" width="${a.largeur}" height="${a.hauteur}">
</div></section>

<section><div class="wrap" style="max-width:920px">
  <article class="prose actu-texte">
${a.corps}</article>
  <p class="note" style="margin-top:34px">Publié par l'équipe Homelia le ${dateFr(a.date)}${maj}. Les informations de cet article sont données
    à titre général et ne constituent pas un conseil personnalisé.${photo}</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:26px">
    <a class="btn" href="/programmes.html">Voir les programmes ${FLECHE}</a>
    <a class="btn btn-ghost" href="/actualites.html">Toutes les actualités</a>
  </div>
</div></section>

<section class="why"><div class="wrap" style="text-align:left">
  <p class="eyebrow">À lire ensuite</p>
  <h2 class="titre">Sur le même sujet</h2>
  <div class="actus">${suite}</div>
</div></section>
${final}${apres}`;
}

/* Remplace ce qui se trouve entre deux repères ; les pose au premier passage. */
function entreReperes(page, nom, contenu, premierPassage) {
  const debut = `<!-- ${nom}:debut -->`, fin = `<!-- ${nom}:fin -->`;
  const bloc = debut + contenu + fin;
  if (page.includes(debut)) return page.slice(0, page.indexOf(debut)) + bloc + page.slice(page.indexOf(fin) + fin.length);
  const m = page.match(premierPassage);
  if (!m) throw new Error("repère « " + nom + " » introuvable");
  return page.replace(m[0], bloc);
}

/* ---- fabrication ---- */
const articles = JSON.parse(lire(`${SRC}/articles.json`));
const credits = fs.existsSync("assets/img/CREDITS.md") ? lire("assets/img/CREDITS.md") : "";
let problemes = [];
const vus = new Set();
for (const a of articles) {
  if (vus.has(a.slug)) problemes.push(a.slug + " : adresse en double");
  vus.add(a.slug);
  const f = `${SRC}/${a.slug}.htm`;
  if (!fs.existsSync(f)) { problemes.push(a.slug + " : texte introuvable (" + f + ")"); continue; }
  a.corps = typo(lire(f).trim()).replace(/<a href="(https:\/\/[^"]+)"(?![^>]*\brel=)/g, '<a href="$1" target="_blank" rel="noopener"') + "\n";
  a.lecture = lecture(a.corps);
  problemes = problemes.concat(controler(a, a.corps, credits));
  const img = "assets/img/" + a.image;
  if (fs.existsSync(img) && !(a.largeur && a.hauteur)) [a.largeur, a.hauteur] = dimensions(img);
}
if (problemes.length) {
  console.error("Publication bloquée :\n - " + problemes.join("\n - "));
  process.exit(1);
}
articles.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : 0));

const liste = lire("actualites.html");
const avant = liste.slice(0, liste.indexOf("<main"));
const apres = liste.slice(liste.indexOf("</main>"));
const final = liste.slice(liste.lastIndexOf("<section>", liste.indexOf('class="final')), liste.indexOf("</main>"));

for (const a of articles) ecrire(`actualites/${a.slug}.html`, pageArticle(a, articles, avant, apres, final));

/* la page Actualités : le plus récent « à la une », les autres dessous */
const [une, ...autres] = articles;
const blocListe = `
  <div class="actus-titre reveal"><h2>À la une</h2></div>
  <div class="actu-une reveal">${carte(une, true)}</div>

  <div class="actus-titre reveal">
    <h2>Les publications précédentes</h2>
    <span>${autres.length} article${autres.length > 1 ? "s" : ""}</span>
  </div>
  <div class="actus reveal">${autres.map((a) => carte(a, false)).join("")}</div>
`;
ecrire("actualites.html", entreReperes(liste, "articles", blocListe,
  /\n\s*<div class="actus-titre reveal"><h2>À la une<\/h2><\/div>[\s\S]*?<\/a><\/div>\n(?=\s*(?:<div class="callout"|<\/div><\/section>))/));

/* le plan du site */
const plan = lire("plan-du-site.html");
const blocPlan = "<ul>" + articles.map((a) => `<li><a href="/actualites/${a.slug}.html">${titreHtml(a.titre)}</a></li>`).join("") + "</ul>";
ecrire("plan-du-site.html", entreReperes(plan, "articles", blocPlan, /(?<=<h2>Articles<\/h2>\s*)<ul>[\s\S]*?<\/ul>/));

/* le sitemap : une ligne par article, datée de sa dernière mise à jour */
let sitemap = lire("sitemap.xml").replace(/\s*<url><loc>[^<]*\/actualites\/[^<]*<\/loc>[\s\S]*?<\/url>/g, "");
const lignes = articles.map((a) => `  <url><loc>${SITE}/actualites/${a.slug}.html</loc><lastmod>${a.maj || a.date}</lastmod></url>`).join("\n");
const derniere = articles.map((a) => a.maj || a.date).sort().pop();
sitemap = sitemap
  .replace(/(<loc>[^<]*\/actualites\.html<\/loc><lastmod>)[^<]*/, "$1" + derniere)
  .replace(/\s*<\/urlset>/, "\n" + lignes + "\n</urlset>");
ecrire("sitemap.xml", sitemap);

if (VERIFIER) {
  console.log("Contrôle réussi : " + articles.length + " articles conformes" + (ecrits.length ? ", " + ecrits.length + " fichier(s) à refaire" : ", rien à refaire") + ".");
} else {
  execFileSync(process.execPath, ["outils/versionner.mjs"], { stdio: "ignore" });
  const change = execFileSync("git", ["status", "--porcelain"]).toString().trim();
  console.log(articles.length + " articles. " + (change ? "Fichiers modifiés :\n" + change : "Rien à faire : tout est déjà à jour."));
}
