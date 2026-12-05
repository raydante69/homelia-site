#!/usr/bin/env node
/* Petit serveur pour regarder le site sur son ordinateur avant de pousser
   (aucune installation, il faut seulement Node) :

       node outils/serveur.mjs            puis ouvrir http://127.0.0.1:4173

   Un autre port : node outils/serveur.mjs 5000 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const racine = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const port = Number(process.argv[2] || 4173);
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon", ".woff2": "font/woff2"
};
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(racine, p);
  if (!f.startsWith(racine)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) {
      fs.readFile(path.join(racine, "404.html"), (e2, d2) => {
        res.writeHead(404, { "content-type": types[".html"] });
        res.end(d2 || "404");
      });
      return;
    }
    res.writeHead(200, { "content-type": types[path.extname(f).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
    res.end(data);
  });
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
