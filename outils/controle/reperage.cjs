#!/usr/bin/env node
/* reperage.cjs <id> [<id> ...] : ouvre chaque parcours dans la bêta (Chromium sans écran), passe par Repérage et photographie
   l'écran de départ, le parcours entier puis chaque trou. Sorties dans $TEE_CONTROLE/rp/<id>/ (par défaut /tmp/controle/rp/) :
   menu.png, tout.png, trou-01.png … ; `python3 outils/controle/planche_app.py <id>` en fait des planches de 6 trous.
   Le dépôt est servi par un petit serveur local ; le serveur des comptes n'est pas joint (pas de réseau), l'app s'en passe. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAC = path.resolve(__dirname, '../..'), SOR = process.env.TEE_CONTROLE || '/tmp/controle/';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.f32': 'application/octet-stream' };
const serveur = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(RAC, p);
  if (!f.startsWith(RAC) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res);
});
const attendre = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const ids = process.argv.slice(2).filter(a => !a.startsWith('--'));
  await new Promise(r => serveur.listen(0, '127.0.0.1', r)); const port = serveur.address().port;
  const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let echecs = 0;
  for (const id of ids) {
    const dir = path.join(SOR, 'rp', id); fs.mkdirSync(dir, { recursive: true });
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'fr-FR' });
    const page = await ctx.newPage(); const erreurs = [];
    page.on('pageerror', e => erreurs.push('erreur de page : ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource|net::ERR/.test(m.text())) erreurs.push('console : ' + m.text().slice(0, 200)); });
    page.on('requestfailed', r => { const u = r.url(); if (u.includes('127.0.0.1')) erreurs.push('fichier absent : ' + u.split('/').slice(3).join('/')); });
    page.on('response', r => { if (r.status() === 404 && r.url().includes('127.0.0.1')) erreurs.push('404 : ' + r.url().split('/').slice(3).join('/')); });
    await page.route(u => !u.href.startsWith('http://127.0.0.1'), r => r.abort());
    try {
      await page.goto(`http://127.0.0.1:${port}/beta/?golf=${id}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#explore', { state: 'visible', timeout: 120000 }); await attendre(2500);
      await page.screenshot({ path: path.join(dir, 'menu.png') });
      await page.click('#explore'); await page.waitForSelector('#rpTab .rpCol', { state: 'visible', timeout: 20000 }); await attendre(1800);
      await page.screenshot({ path: path.join(dir, 'tout.png') });
      const trous = await page.$$eval('#rpTab .rpCol', bs => bs.map(b => +b.dataset.n));
      for (const [k, n] of trous.entries()) {
        if (k === 0) await page.click(`#rpTab .rpCol[data-n="${n}"]`); else await page.click(`#rpStrip button[data-n="${n}"]`);
        await attendre(1700);
        await page.screenshot({ path: path.join(dir, `trou-${String(n).padStart(2, '0')}.png`) });
      }
      console.log(`${id} : ${trous.length} trous photographiés dans ${dir}` + (erreurs.length ? `\n  ! ${[...new Set(erreurs)].join('\n  ! ')}` : ''));
      if (erreurs.length) echecs++;
    } catch (e) { echecs++; console.log(`${id} : ÉCHEC ${e.message.split('\n')[0]}` + (erreurs.length ? `\n  ! ${[...new Set(erreurs)].join('\n  ! ')}` : '')); try { await page.screenshot({ path: path.join(dir, 'echec.png') }); } catch (_) { } }
    await ctx.close();
  }
  await nav.close(); serveur.close(); process.exit(echecs ? 1 : 0);
})();
