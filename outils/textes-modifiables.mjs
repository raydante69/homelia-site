#!/usr/bin/env node
/* Textes du site modifiables depuis un compte admin (« Modifier cette page ») :

       node outils/textes-modifiables.mjs             marque les textes des pages
       node outils/textes-modifiables.mjs --essai     dit ce qui serait marqué, sans rien écrire
       node outils/textes-modifiables.mjs --recopier  recopie dans les pages les textes modifiés en ligne
       (avec « --depuis lignes.json » : depuis un fichier plutôt que depuis la base)
       node outils/textes-modifiables.mjs --liste     montre les textes modifiés en ligne

   Marquage. Chaque texte qu'un admin peut modifier porte un repère stable,
   « data-e="t12" » : c'est grâce à lui que la modification retrouve sa place.
   Sont marqués, dans le contenu des pages (pas l'en-tête ni le pied) : titres,
   paragraphes, lignes de liste, questions et réponses, libellés des boutons.
   Ne sont pas marqués : les cartes d'annonce (elles se modifient dans l'espace
   admin, onglet Annonces), les simulateurs, les tableaux de plafonds, les
   formulaires, la liste des articles et tout ce qu'un autre script fabrique.
   Le bandeau de fin « Parlons de votre projet », identique partout, porte des
   repères communs (« c1 », « c2 »…) : le modifier une fois le change partout.

   Idempotent : relancer ne change rien, un repère posé ne change plus jamais.
   À relancer après l'ajout d'une page ou d'un bloc de texte, puis
   `articles.mjs`, `seo-2026-12.mjs` et `versionner.mjs`.

   Recopie. Les textes modifiés sont rangés dans la table « textes » de
   Supabase et affichés tout de suite aux visiteurs par app.js. `--recopier`
   les écrit dans les pages elles-mêmes, pour Google et pour que rien ne bouge
   au chargement. Une tâche GitHub le fait toutes les heures
   (.github/workflows/textes.yml). Seule la clé publique est utilisée. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(RACINE);
const ESSAI = process.argv.includes("--essai");
const RECOPIER = process.argv.includes("--recopier");
const PAGES = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", "*.html"])
  .toString().split(/\s+/).filter((f) => f && !f.startsWith("outils/"));

/* Pages dont seul le bandeau de fin commun est marqué : écrans de compte,
   fiche d'annonce (remplie depuis la base) et articles (fabriqués). */
const SANS_TEXTES = (f) => /^(admin|espace|connexion|annonce)\.html$/.test(f) || f.startsWith("actualites/");

/* ------------------------------------------------------------------ lecture */
const BALISE = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
const VIDES = new Set(["br", "img", "input", "hr", "meta", "link", "source", "wbr", "col"]);
const OPAQUES = new Set(["svg", "script", "style", "select", "textarea", "template", "iframe"]);

/* Arbre des balises d'un morceau de page, avec la position de chacune. */
function arbre(m, fichier) {
  const racine = { tag: "#", attrs: "", kids: [], s: 0, oe: 0, cs: m.length, e: m.length, parent: null };
  let cur = racine, opaque = null, fabrique = false, t;
  BALISE.lastIndex = 0;
  while ((t = BALISE.exec(m))) {
    if (t[0].startsWith("<!--")) {
      if (!opaque) { if (/:debut -->$/.test(t[0])) fabrique = true; else if (/:fin -->$/.test(t[0])) fabrique = false; }
      continue;
    }
    const tag = t[2].toLowerCase(), ferme = t[1] === "/";
    if (opaque) {
      if (ferme && tag === opaque.tag) { opaque.cs = t.index; opaque.e = BALISE.lastIndex; opaque = null; }
      continue;
    }
    if (ferme) {
      if (cur.tag !== tag) throw new Error(fichier + " : </" + tag + "> inattendu (</" + cur.tag + "> attendu) vers « " + m.slice(Math.max(0, t.index - 70), t.index + 12).replace(/\s+/g, " ") + " »");
      cur.cs = t.index; cur.e = BALISE.lastIndex; cur = cur.parent;
      continue;
    }
    const n = { tag, attrs: t[3], kids: [], s: t.index, oe: BALISE.lastIndex, cs: -1, e: -1, parent: cur, fabrique };
    cur.kids.push(n);
    if (VIDES.has(tag) || /\/\s*$/.test(t[3])) { n.cs = n.e = n.oe; n.vide = true; }
    else if (OPAQUES.has(tag)) { n.opaque = true; opaque = n; }
    else cur = n;
  }
  if (cur !== racine) throw new Error(fichier + " : <" + cur.tag + "> jamais refermé");
  return racine;
}

const attr = (n, nom) => {
  const m = n.attrs.match(new RegExp("(?:^|\\s)" + nom + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')"));
  if (m) return m[1] ?? m[2];
  return new RegExp("(?:^|\\s)" + nom + "(?:\\s|/|$)").test(n.attrs) ? "" : null;
};
const classes = (n) => (attr(n, "class") || "").split(/\s+/).filter(Boolean);
const nomsAttrs = (n) => [...n.attrs.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?/g)].map((x) => x[1].toLowerCase());
const texteNu = (h) => h.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, "").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ").trim();

/* ------------------------------------------------------------------ règles */
/* Balises qu'un texte modifiable peut contenir : ce que l'éditeur sait écrire
   (gras, italique, lien, retour à la ligne) et ce qu'il conserve tel quel. */
const EN_LIGNE = new Set(["b", "strong", "i", "em", "sup", "sub", "small", "span", "a", "br"]);
const ATTRS_PERMIS = { a: ["href", "target", "rel", "class"] };
/* Balises qui peuvent porter un repère. */
const PORTEUSES = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "p", "li", "span", "div", "b", "strong", "small",
  "a", "figcaption", "blockquote", "dt", "dd", "em", "i", "summary", "cite", "button"]);
/* Zones laissées de côté, avec tout ce qu'elles contiennent. */
const ZONES = new Set(["cards", "rail", "card", "hero-frame", "sim", "crumb", "choix", "verdict", "form-ok",
  "carte", "filtres", "vh", "err", "seg", "onglets", "skip"]);
const BALISES_EXCLUES = new Set(["table", "nav", "label", "option", "input", "picture", "noscript", "video", "audio", "map"]);

function exclu(n) {
  if (n.fabrique || n.opaque || n.vide) return true;
  if (BALISES_EXCLUES.has(n.tag)) return true;
  /* boutons : seulement la question d'une FAQ et les boutons d'action (« Télécharger la plaquette ») */
  if (n.tag === "button" && !(n.parent && classes(n.parent).includes("q")) && !classes(n).includes("btn")) return true;
  if (attr(n, "hidden") !== null || attr(n, "aria-hidden") === "true") return true;
  return classes(n).some((c) => ZONES.has(c));
}

/* Un contenu « simple » : du texte et des balises en ligne sans surprise.
   Une balise vide (pastille de couleur, point animé) est un décor : le texte
   qui la suit est alors marqué à part, pour qu'on ne puisse pas l'effacer. */
function simple(n, m) {
  return n.kids.every((k) => {
    if (!EN_LIGNE.has(k.tag) || k.opaque) return false;
    if (k.tag === "br") return true;
    if (!texteNu(m.slice(k.oe, k.cs))) return false;
    const permis = ATTRS_PERMIS[k.tag] || ["class"];
    if (!nomsAttrs(k).every((a) => permis.includes(a))) return false;
    if (k.tag === "a" && attr(k, "href") === null) return false;
    return simple(k, m);
  });
}

/* Texte posé directement dans la balise, hors de ses balises enfants. */
function texteDirect(n, m) {
  const bornes = [n.oe, ...n.kids.flatMap((k) => [k.s, k.e]), n.cs];
  let t = "";
  for (let i = 0; i < bornes.length; i += 2) t += m.slice(bornes[i], bornes[i + 1]);
  return texteNu(t);
}

/* Mentions à ne pas modifier : crédits imposés par une licence, et la note
   des plafonds, que plafonds-2026.py réécrit. */
const INTOUCHABLE = /©s*OpenStreetMap|^Contourss*: IGN|^Plafonds 20dd de revenu fiscal/;

function porteuse(n, m, dansFormulaire) {
  if (!PORTEUSES.has(n.tag)) return false;
  if (dansFormulaire && !["h2", "h3", "p"].includes(n.tag)) return false;
  if (attr(n, "id") !== null && !/^h[1-6]$/.test(n.tag)) return false;         /* rempli par un script */
  if (["data-pluriel", "data-year", "data-compte", "data-fav", "contenteditable"].some((a) => attr(n, a) !== null)) return false;
  if (n.tag === "a" && /^(tel|mailto):/.test(attr(n, "href") || "")) return false; /* le numéro affiché suit le lien */
  const texte = texteNu(m.slice(n.oe, n.cs));
  if (!texte || INTOUCHABLE.test(texte)) return false;
  /* plusieurs blocs côte à côte (un chiffre et sa légende, des pastilles) :
     chacun se modifie séparément */
  if (!texteDirect(n, m) && n.kids.filter((k) => k.tag !== "br").length > 1) return false;
  return true;
}

/* Texte posé directement dans une balise qui contient aussi une icône :
   « Voir le programme <svg…> ». On l'entoure d'un <span> pour le marquer. */
function texteSeul(n, m) {
  if (!["a", "div", "li", "p", "span", "h2", "h3", "h4"].includes(n.tag)) return null;
  if (!n.kids.length || !n.kids.every((k) => k.opaque ? k.tag === "svg" : ["span", "i", "b"].includes(k.tag) && !texteNu(m.slice(k.oe, k.cs)))) return null;
  if (n.tag === "a" && /^(tel|mailto):/.test(attr(n, "href") || "")) return null;
  const bornes = [n.oe, ...n.kids.flatMap((k) => [k.s, k.e]), n.cs];
  const morceaux = [];
  for (let i = 0; i < bornes.length; i += 2) {
    const brut = m.slice(bornes[i], bornes[i + 1]);
    if (/<!--/.test(brut)) return null;
    if (brut.trim()) morceaux.push([bornes[i] + brut.length - brut.trimStart().length, bornes[i] + brut.trimEnd().length]);
  }
  return morceaux.length === 1 ? morceaux[0] : null;
}

/* Parcourt le contenu et rend la liste des repères à poser. */
function reperer(m, fichier, options) {
  const racine = arbre(m, fichier);
  const poses = [];                 /* { pos, texte } à insérer */
  const vus = [];                   /* pour le rapport */
  const oublis = [];
  let numero = Math.max(0, ...[...m.matchAll(/data-e="t(\d+)"/g)].map((x) => Number(x[1])));
  let rangCommun = 0;

  function cle(commun) {
    if (commun) return "c" + (++rangCommun);
    return "t" + (++numero);
  }
  function visiter(n, etat) {
    for (const k of n.kids) {
      if (exclu(k)) continue;
      const commun = etat.commun || (options.bandeauCommun && classes(k).includes("final"));
      const formulaire = etat.formulaire || k.tag === "form";
      const actif = commun || !options.communSeulement;
      const deja = attr(k, "data-e");
      if (deja !== null) { if (commun) rangCommun++; vus.push([deja, k.tag, texteNu(m.slice(k.oe, k.cs))]); continue; }
      if (simple(k, m) && porteuse(k, m, formulaire)) {
        if (!actif) continue;
        const c = cle(commun);
        poses.push({ pos: k.oe - 1, texte: ' data-e="' + c + '"' });
        vus.push([c, k.tag, texteNu(m.slice(k.oe, k.cs))]);
        continue;
      }
      const seul = !formulaire && actif ? texteSeul(k, m) : null;
      if (seul) {
        const c = cle(commun);
        poses.push({ pos: seul[0], texte: '<span data-e="' + c + '">' }, { pos: seul[1], texte: "</span>" });
        vus.push([c, k.tag + ">span", texteNu(m.slice(seul[0], seul[1]))]);
        continue;
      }
      /* texte laissé de côté : signalé à l'essai, pour savoir ce qui manque */
      if (actif && !formulaire) {
        const bornes = [k.oe, ...k.kids.flatMap((x) => [x.s, x.e]), k.cs];
        for (let i = 0; i < bornes.length; i += 2) {
          const brut = texteNu(m.slice(bornes[i], bornes[i + 1]));
          if (brut.length > 1 && !INTOUCHABLE.test(texteNu(m.slice(k.oe, k.cs)))) oublis.push(k.tag + (attr(k, "class") ? "." + classes(k).join(".") : "") + " : " + brut.slice(0, 70));
        }
      }
      visiter(k, { commun, formulaire });
    }
  }
  visiter(racine, { commun: false, formulaire: false });
  return { poses, vus, oublis };
}

function appliquer(m, poses) {
  let s = m;
  for (const p of [...poses].sort((a, b) => b.pos - a.pos || (a.texte === "</span>" ? 1 : -1))) s = s.slice(0, p.pos) + p.texte + s.slice(p.pos);
  return s;
}

const contenu = (s) => { const d = s.indexOf("<main"), f = s.indexOf("</main>"); return d < 0 || f < 0 ? null : [d, f + 7]; };
const sansReperes = (h) => h.replace(/ data-e="[a-z]\d+"/g, "").replace(/<span>([^<]*)<\/span>/g, "$1").replace(/\s+/g, " ").trim();
function bandeau(s) {
  const z = contenu(s); if (!z) return null;
  const m = s.slice(z[0], z[1]);
  const d = m.search(/<div class="final[ "]/); if (d < 0) return null;
  return sansReperes(m.slice(d, m.indexOf("</section>", d)));
}

/* --------------------------------------------------------- contrôle du HTML */
/* La seule forme acceptée pour un texte modifié : la même règle que dans la
   base (supabase/correctif-04-textes.sql) et que dans le navigateur. */
const FORME = /<\/(?:b|strong|i|em|sup|sub|small|span|a)>|<(?:b|strong|i|em|sup|sub|small|span)(?: class="[a-zA-Z0-9 _-]*")?>|<br>|<a href="(?:https?:\/\/|mailto:|tel:|\/|#)[^"<>]*"(?: target="_blank" rel="noopener")?(?: class="[a-zA-Z0-9 _-]*")?>/g;
const htmlSur = (h) => typeof h === "string" && h.length <= 8000 && !/[<>]/.test(h.replace(FORME, "")) && !/[\r\n]/.test(h);

/* ------------------------------------------------------------------ recopie */
async function lireLignes() {
  /* « --depuis lignes.json » : pour un essai, ou pour remettre des textes
     depuis une sauvegarde, sans passer par la base */
  const depuis = process.argv.indexOf("--depuis");
  if (depuis > -1) return JSON.parse(fs.readFileSync(process.argv[depuis + 1], "utf8"));
  const conf = fs.readFileSync("assets/js/supabase-config.js", "utf8");
  const url = (conf.match(/url:\s*"([^"]+)"/) || [])[1], cleP = (conf.match(/anonKey:\s*"([^"]+)"/) || [])[1];
  if (!url || !cleP) { console.log("Supabase n'est pas configuré : rien à recopier."); return null; }
  const r = await fetch(url + "/rest/v1/textes?select=page,cle,html&order=page,cle", { headers: { apikey: cleP, Authorization: "Bearer " + cleP } });
  if (r.status === 404) { console.log("La table « textes » n'existe pas encore (supabase/correctif-04-textes.sql) : rien à recopier."); return null; }
  if (!r.ok) throw new Error("lecture des textes impossible : " + r.status + " " + (await r.text()).slice(0, 200));
  return await r.json();
}

async function recopier() {
  const lignes = await lireLignes();
  if (!Array.isArray(lignes)) return;
  let ecrites = 0, pages = 0, refus = 0;
  for (const f of PAGES) {
    const brut = fs.readFileSync(f, "utf8");
    const z = contenu(brut); if (!z) continue;
    const m = brut.slice(z[0], z[1]);
    const pour = lignes.filter((l) => l.page === "/" + f || l.page === "*");
    if (!pour.length) continue;
    const noeuds = new Map();
    (function tous(n) { for (const k of n.kids) { const c = attr(k, "data-e"); if (c !== null) noeuds.set(c, k); else if (!k.opaque && !k.vide) tous(k); } })(arbre(m, f));
    const poses = [];
    for (const l of pour) {
      if (!/^[ct]\d{1,5}$/.test(l.cle) || (l.cle[0] === "c") !== (l.page === "*")) continue;
      const n = noeuds.get(l.cle); if (!n) continue;
      if (!htmlSur(l.html)) { refus++; console.log("  ! " + l.page + " " + l.cle + " : forme refusée, texte laissé tel quel"); continue; }
      if (m.slice(n.oe, n.cs).replace(/\s+/g, " ").trim() === l.html) continue;
      poses.push([n.oe, n.cs, l.html]);
    }
    if (!poses.length) continue;
    let s = m;
    for (const [d, fin, h] of poses.sort((a, b) => b[0] - a[0])) s = s.slice(0, d) + h + s.slice(fin);
    fs.writeFileSync(f, brut.slice(0, z[0]) + s + brut.slice(z[1]));
    ecrites += poses.length; pages++;
  }
  console.log("textes recopiés : " + ecrites + " dans " + pages + " page(s)" + (refus ? " · " + refus + " refusé(s)" : ""));
}

/* ----------------------------------------------------------------- marquage */
function marquer() {
  const reference = bandeau(fs.readFileSync("index.html", "utf8"));
  let modifiees = 0, total = 0;
  const rapport = [];
  for (const f of PAGES) {
    const brut = fs.readFileSync(f, "utf8");
    const z = contenu(brut); if (!z) continue;
    const m = brut.slice(z[0], z[1]);
    const r = reperer(m, f, { bandeauCommun: reference !== null && bandeau(brut) === reference, communSeulement: SANS_TEXTES(f) });
    let s = brut.slice(0, z[0]) + appliquer(m, r.poses) + brut.slice(z[1]);
    /* l'adresse de l'éditeur, que versionner.mjs tient à jour ; lue par app.js */
    if (!SANS_TEXTES(f) && r.vus.some((v) => v[0][0] === "t") && !/<link rel="edition"/.test(s))
      s = s.replace(/(<script src="\/assets\/js\/app\.js[^"]*" defer><\/script>)/, '$1\n<link rel="edition" href="/assets/js/edition.js">');
    total += r.vus.length;
    rapport.push([f, r]);
    if (s !== brut) { modifiees++; if (!ESSAI) fs.writeFileSync(f, s); }
  }
  if (ESSAI) {
    for (const [f, r] of rapport) {
      console.log("\n== " + f + " : " + r.vus.length + " textes, " + r.poses.filter((p) => p.texte !== "</span>").length + " à marquer");
      if (process.argv.includes("--detail")) for (const v of r.vus) console.log("   " + v[0].padEnd(5) + v[1].padEnd(12) + v[2].slice(0, 90));
      for (const o of [...new Set(r.oublis)]) console.log("   (non marqué) " + o);
    }
  }
  console.log((ESSAI ? "essai, rien d'écrit · " : "") + "pages modifiées : " + modifiees + " · textes modifiables : " + total);
}

/* « --liste » : les textes modifiés depuis l'admin, tels qu'ils sont en base.
   À regarder avant de réécrire un texte dans une page : tant que sa ligne
   existe en base, c'est elle qui s'affiche. */
async function lister() {
  const lignes = await lireLignes();
  if (!Array.isArray(lignes)) return;
  for (const l of lignes) console.log(l.page.padEnd(44) + l.cle.padEnd(6) + texteNu(l.html).slice(0, 110));
  console.log(lignes.length + " texte(s) modifié(s) depuis l'admin");
}

if (process.argv.includes("--liste")) await lister();
else if (RECOPIER) await recopier();
else marquer();
