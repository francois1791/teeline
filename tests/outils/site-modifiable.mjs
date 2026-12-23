// Une copie de l'app qu'un test peut modifier, pour jouer « une mise en ligne » : le dossier beta/ et les fichiers de la racine
// sont copiés dans un dossier temporaire, les données et les cartes y sont des liens (rien n'est modifié dans le dépôt).
// Elle a son propre serveur et son propre navigateur, parce que la copie des fichiers par le navigateur doit marcher comme chez
// un joueur : Playwright la coupe dès qu'un test intercepte des demandes (context.route), ce que fait aide.mjs partout ailleurs.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { DEPOT } from './aide.mjs';

const portLibre = () => new Promise((ok, ko) => { const s = net.createServer().once('error', ko).listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

// Pose dans « dossier » le code de l'app pris dans « source » (il remplace celui qui y était, comme une mise en ligne) ; les données et les cartes sont des liens
function poser(source, dossier) {
  for (const f of fs.readdirSync(source)) {
    const de = path.join(source, f), vers = path.join(dossier, f);
    if (f === 'beta' || f === 'vitrine') { fs.rmSync(vers, { recursive: true, force: true }); fs.cpSync(de, vers, { recursive: true }); }
    else if (/\.(html|js|png|webmanifest)$/.test(f)) fs.copyFileSync(de, vers);
    else if (/^(lidar|vendor|fonts|traces|langues|img|data.*\.json)$/.test(f)) { fs.rmSync(vers, { recursive: true, force: true }); fs.symlinkSync(fs.realpathSync(de), vers); }
  }
  // le vrai serveur des comptes n'est plus nulle part dans la copie : même un navigateur qui passerait par un autre chemin ne peut pas l'appeler
  for (const d of [dossier, path.join(dossier, 'beta'), path.join(dossier, 'vitrine')]) if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (/\.(html|js)$/.test(f)) {
    const p = path.join(d, f), t = fs.readFileSync(p, 'utf8'), n = t.replace(/[a-z]{20}\.supabase\.co/g, 'banc.invalid'); if (n !== t) fs.writeFileSync(p, n); }
}

// garde : pendant combien de secondes le navigateur peut garder un fichier sans le redemander (GitHub Pages : 600)
// base : le dossier de l'app servi au départ (par défaut, celle qu'on teste) ; publier(dossier) met ensuite une autre version en ligne
export async function siteModifiable(use, { garde = 600, base = DEPOT } = {}) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'tee-site-'));
  poser(base, dossier);
  const port = await portLibre();
  const serveur = spawn('node', [path.join(path.dirname(fileURLToPath(import.meta.url)), 'serveur.mjs')],
    { env: { ...process.env, TEE_APP: dossier, TEE_PORT: String(port), TEE_GARDE: String(garde) }, stdio: ['ignore', 'pipe', 'ignore'] });
  await new Promise((ok, ko) => { serveur.stdout.once('data', ok); serveur.once('exit', () => ko(new Error('le serveur du site modifiable s\'est arrêté'))); });
  // aucun nom de serveur extérieur ne répond : ni Supabase ni un autre service n'est contacté
  const navigateur = await chromium.launch({ args: [...(use.launchOptions?.args || []), '--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });
  const { userAgent, viewport, isMobile, hasTouch, locale, timezoneId } = use;
  const contexte = await navigateur.newContext({ userAgent, viewport, isMobile, hasTouch, locale, timezoneId, reducedMotion: 'reduce', serviceWorkers: 'allow' });
  return {
    adresse: `http://127.0.0.1:${port}`, contexte,
    lire: f => fs.readFileSync(path.join(dossier, f), 'utf8'),
    ecrire(f, t) { fs.writeFileSync(path.join(dossier, f), t); },
    publier(source) { poser(source, dossier); },
    async fermer() { await navigateur.close(); serveur.kill(); fs.rmSync(dossier, { recursive: true, force: true }); },
  };
}
