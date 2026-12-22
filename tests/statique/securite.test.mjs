// Aucun secret dans le code ni dans l'historique git (node --test).
// Une clé « secrète » publiée sur GitHub donne les pleins pouvoirs sur la base : c'est le contrôle le plus important.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import readline from 'node:readline';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPOT = process.env.TEE_APP ? path.resolve(process.env.TEE_APP) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'); // TEE_APP : une autre copie de l'app
const git = (...a) => execFileSync('git', a, { cwd: DEPOT, maxBuffer: 1 << 30, encoding: 'utf8' });

// Motifs de secrets connus (jamais de faux positifs sur une clé « publishable » ou « anon », faites pour être publiques)
const MOTIFS = [
  ['clé secrète Supabase', /sb_secret_[A-Za-z0-9_-]{10,}/g],
  ['clé privée', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/g],
  ['clé AWS', /AKIA[0-9A-Z]{16}/g],
  ['jeton GitHub', /gh[pousr]_[A-Za-z0-9]{36,}/g],
  ['clé Stripe live', /sk_live_[0-9a-zA-Z]{20,}/g],
  ['clé Brevo / Sendinblue', /xkeysib-[0-9a-f]{64}/g],
  ['clé Google', /AIza[0-9A-Za-z_-]{35}/g],
];
// Un jeton JWT « service_role » de Supabase (l'ancienne forme de clé secrète)
function jwtServiceRole(texte) {
  const trouves = [];
  for (const m of texte.matchAll(/eyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g)) {
    try { const p = JSON.parse(Buffer.from(m[1], 'base64url').toString()); if (p.role === 'service_role') trouves.push(m[0].slice(0, 20) + '…'); } catch (e) {}
  }
  return trouves;
}
// une vraie clé est tirée au hasard : une suite presque toute pareille (« AKIAAAAAAAAA… » dans un relief en base 64) n'en est pas une
const auHasard = t => new Set(t).size > 8;
function chercher(texte) {
  const r = [];
  for (const [nom, re] of MOTIFS) for (const m of texte.matchAll(re)) if (/BEGIN/.test(m[0]) || auHasard(m[0])) r.push(`${nom} : ${m[0].slice(0, 14)}…`);
  for (const j of jwtServiceRole(texte)) r.push(`jeton service_role : ${j}`);
  return r;
}

test('aucun secret dans les fichiers du dépôt', () => {
  const fichiers = git('ls-files').split('\n').filter(f => f && !/\.(png|jpg|jpeg|f32|woff2?|ico|zip|gz)$/i.test(f));
  const trouves = [];
  for (const f of fichiers) {
    const p = path.join(DEPOT, f);
    if (!fs.existsSync(p) || fs.statSync(p).size > 20e6) continue;
    for (const t of chercher(fs.readFileSync(p, 'utf8'))) trouves.push(`${f} → ${t}`);
  }
  assert.deepEqual(trouves, []);
});

test('aucun secret dans tout l\'historique git (même effacé depuis)', async () => {
  // L'historique dépasse 500 Mo de texte (les cartes) : il est lu ligne à ligne. Les fichiers de cartes, faits par nos outils, sont contrôlés plus haut, à leur dernière version.
  const p = spawn('git', ['log', '--all', '-p', '--no-color', '--no-ext-diff', '--', '.', ':(exclude)lidar', ':(exclude)data*.json', ':(exclude)traces'], { cwd: DEPOT, stdio: ['ignore', 'pipe', 'inherit'] });
  const trouves = new Set(); let lignes = 0;
  for await (const l of readline.createInterface({ input: p.stdout, crlfDelay: Infinity })) { lignes++; for (const t of chercher(l)) trouves.add(t); }
  assert.ok(lignes > 1000, 'historique lu');
  assert.deepEqual([...trouves], []);
});

test('aucun fichier sensible suivi par git (.env, clés Apple, certificats)', () => {
  const l = git('log', '--all', '--name-only', '--pretty=format:').split('\n').filter(Boolean);
  const sensibles = [...new Set(l.filter(f => /(^|\/)\.env(\.|$)|\.p8$|\.p12$|\.mobileprovision$|\.pem$|\.key$|AuthKey_|GoogleService-Info\.plist$/i.test(f)))];
  assert.deepEqual(sensibles, []);
});

test('la clé Supabase de l\'app est une clé publique (publishable / anon), jamais une clé secrète', () => {
  for (const f of ['config.js', 'beta/config.js']) {
    const t = fs.readFileSync(path.join(DEPOT, f), 'utf8');
    const cle = t.match(/SUPABASE_KEY\s*=\s*['"]([^'"]*)['"]/)?.[1];
    assert.ok(cle, `${f} : clé introuvable`);
    const ok = cle.startsWith('sb_publishable_') || (() => { try { return JSON.parse(Buffer.from(cle.split('.')[1], 'base64url').toString()).role === 'anon'; } catch (e) { return false; } })();
    assert.ok(ok, `${f} : la clé n'est ni publishable ni anon`);
  }
});
