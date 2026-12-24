#!/usr/bin/env node
/* Photos légères sur téléphone (24/12/2026) :

       node outils/photos-mobile.mjs

   Chaque photo de programme a une petite version (960 px de large) du même
   nom dans assets/img/m/. Le script l'indique dans les pages (srcset) : un
   téléphone charge la petite, un ordinateur la grande. app.js reprend ces
   indications pour les cartes venues de la base.
   Une photo sans petite version reste comme elle est : rien ne casse.
   Le relancer ne change rien. Les photos d'actualité (« actu- ») sont
   laissées de côté, leurs pages étant fabriquées par articles.mjs. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const PAGES = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "--", "*.html"])
  .toString().split(/\s+/).filter(Boolean);
const empreinte = (f) => createHash("md5").update(fs.readFileSync(f)).digest("hex").slice(0, 8);

function largeur(f) {
  const b = fs.readFileSync(f);
  for (let i = 2; i < b.length;) {
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc3) return b.readUInt16BE(i + 7);
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error("largeur illisible : " + f);
}

const TAILLES = { hero: "(max-width:1060px) 92vw, 610px", carte: "(max-width:700px) 82vw, 380px", page: "(max-width:1200px) 92vw, 1200px" };
const photos = new Map();
for (const n of fs.readdirSync("assets/img/m")) {
  const grande = "assets/img/" + n, petite = "assets/img/m/" + n;
  if (!fs.existsSync(grande)) { console.log("sans grande photo :", petite); continue; }
  photos.set(n, `/${petite}?v=${empreinte(petite)} ${largeur(petite)}w, /${grande}?v=${empreinte(grande)} ${largeur(grande)}w`);
}

let modifiees = 0;
for (const f of PAGES) {
  const s = fs.readFileSync(f, "utf8");
  const t = s.replace(/<img [^>]*>/g, (img, pos) => {
    const n = (img.match(/ src="\/assets\/img\/([a-z0-9-]+\.jpg)/) || [])[1];
    if (!n || !photos.has(n)) return img;
    const avant = s.slice(Math.max(0, pos - 260), pos);
    const genre = /<article class="slide[^>]*>\s*$/.test(avant) ? "hero" : /class="card-img">(?:(?!<\/div>)[\s\S])*$/.test(avant) ? "carte" : "page";
    return img.replace(/ srcset="[^"]*"/, "").replace(/ sizes="[^"]*"/, "")
      .replace(/( src="[^"]*")/, `$1 srcset="${photos.get(n)}" sizes="${TAILLES[genre]}"`);
  });
  if (t !== s) { fs.writeFileSync(f, t); modifiees++; }
}
console.log("pages mises à jour : " + modifiees + " · photos : " + photos.size);
