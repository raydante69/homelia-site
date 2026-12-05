#!/usr/bin/env node
/* Télécharge une vraie photo libre de droits pour un article, au bon format
   (1 600 × 900, JPEG), et l'inscrit dans assets/img/CREDITS.md :

       node outils/photo-article.mjs <adresse de l'image> <nom>.jpg "<auteur>" "<page de la photo>"

   Exemple :
       node outils/photo-article.mjs "https://images.unsplash.com/photo-1580709430621-697349bd4bb9" \
            actu-revente-brs.jpg "HiveBoxx" "https://unsplash.com/photos/FwdWO5yEo5s"

   Seules deux banques d'images sont acceptées, parce que leur licence permet
   un usage commercial sans autorisation : Unsplash et Pexels. Jamais d'image
   générée par une IA, jamais d'image prise sur un autre site. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.chdir(RACINE);
const [adresse, nom, auteur, page] = process.argv.slice(2);
function arret(m) { console.error(m); process.exit(1); }
if (!adresse || !nom || !auteur || !page) arret("Il faut quatre informations : adresse de l'image, nom du fichier, auteur, page de la photo.");
if (!/^actu-[a-z0-9-]+\.jpg$/.test(nom)) arret("Le nom doit être de la forme actu-quelque-chose.jpg");

const u = new URL(adresse), p = new URL(page);
let source, licence, finale;
if (u.hostname === "images.unsplash.com" && p.hostname === "unsplash.com") {
  source = "Unsplash"; licence = "Licence Unsplash (usage commercial permis, sans attribution obligatoire)";
  finale = `${u.origin}${u.pathname}?w=1600&h=900&fit=crop&crop=entropy&q=78&fm=jpg`;
} else if (u.hostname === "images.pexels.com" && /(^|\.)pexels\.com$/.test(p.hostname)) {
  source = "Pexels"; licence = "Licence Pexels (usage commercial permis, sans attribution obligatoire)";
  finale = `${u.origin}${u.pathname}?auto=compress&cs=tinysrgb&w=1600&h=900&fit=crop`;
} else arret("Banque d'images refusée : seules images.unsplash.com et images.pexels.com sont acceptées, avec la page de la photo sur le même site.");

const r = await fetch(finale);
if (!r.ok) arret("Téléchargement refusé (" + r.status + ") : " + finale);
const octets = Buffer.from(await r.arrayBuffer());
if (octets[0] !== 0xff || octets[1] !== 0xd8) arret("Le fichier reçu n'est pas une image JPEG.");
if (octets.length > 400 * 1024) arret("Photo trop lourde (" + Math.round(octets.length / 1024) + " Ko, 400 au plus).");
fs.writeFileSync("assets/img/" + nom, octets);

const credits = "assets/img/CREDITS.md";
let c = fs.readFileSync(credits, "utf8").replace(/\r\n/g, "\n");
const ligne = `| \`${nom}\` | ${page} (recadrée) | ${auteur.replace(/\|/g, "/")} | ${licence} |`;
const lignes = c.split("\n").filter((l) => !l.startsWith("| `" + nom + "`"));
let dernier = -1;
lignes.forEach((l, i) => { if (l.startsWith("| ")) dernier = i; });
lignes.splice(dernier + 1, 0, ligne);
fs.writeFileSync(credits, lignes.join("\n"));
console.log(`${source} : assets/img/${nom} (${Math.round(octets.length / 1024)} Ko), crédit inscrit. Regarder la photo avant de publier.`);
