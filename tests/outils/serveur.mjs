// Petit serveur web local pour les tests : sert le dépôt tel quel (comme GitHub Pages),
// sur http://127.0.0.1:8765/ (app principale) et http://127.0.0.1:8765/beta/ (canal d'essai).
// Aucun fichier n'est modifié. Lancé tout seul par Playwright (voir playwright.config.mjs).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

// TEE_APP=/chemin : sert une autre copie de l'app que celle où sont les tests (voir outils/aide.mjs)
const RACINE = process.env.TEE_APP ? path.resolve(process.env.TEE_APP) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = +(process.env.TEE_PORT || 8765);
const GARDE = +(process.env.TEE_GARDE || 600); // secondes pendant lesquelles le navigateur peut garder un fichier sans le redemander (GitHub Pages : 600)
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.f32': 'application/octet-stream', '.txt': 'text/plain' };

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RACINE, p);
  if (!f.startsWith(RACINE) || f.includes(`${path.sep}node_modules${path.sep}`)) { res.writeHead(403).end(); return; }
  fs.stat(f, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain' }).end('404'); return; }
    // comme GitHub Pages : les fichiers peuvent être gardés 10 minutes par le navigateur,
    // et les fichiers texte (HTML, JS, CSS, JSON, SVG) sont compressés (gzip) pendant le transfert
    const type = TYPES[path.extname(f)] || 'application/octet-stream';
    const gz = /text|json|javascript|svg|manifest/.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    res.writeHead(200, { 'content-type': type, 'cache-control': `max-age=${GARDE}`, 'vary': 'Accept-Encoding',
      ...(gz ? { 'content-encoding': 'gzip' } : { 'content-length': st.size }) });
    if (req.method === 'HEAD') { res.end(); return; }
    const flux = fs.createReadStream(f);
    (gz ? flux.pipe(zlib.createGzip({ level: 6 })) : flux).pipe(res);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Tee Line servie sur http://127.0.0.1:${PORT}/`));
