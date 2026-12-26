// Lot 158 (26 décembre) : une seule écriture dans toute l'app, celle des boutons (--sf, l'écriture de l'iPhone). Choix de francois du 25 décembre.
// Plus de Newsreader ni d'IBM Plex Sans Condensed ; seul le nom « tee line » reste en IBM Plex Mono. (Avant, lot 153 : l'écriture « Carte gravée ».)
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, rapide, CHEMIN, DEPOT, ouvrirParcours, demarrerPartie, gps, versLatLon, marche, sansBulleAuto } from '../outils/aide.mjs';
test.use({ ...rapide, serviceWorkers: 'allow' });
// la première écriture demandée par chaque texte visible de l'écran
const ecritures = page => page.evaluate(() => { const vus = {}; for (const e of document.querySelectorAll('body *')) {
  if (!e.checkVisibility({ visibilityProperty: true }) || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
  const f = getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim(); (vus[f] ||= []).push(e.textContent.trim().slice(0, 24)); } return vus; });
const SEULES = ['-apple-system', 'IBM Plex Mono'];
const PAGES_INFO = ['credits', 'mentions-legales', 'confidentialite', 'conditions'];
const controle = async (page, ou) => { const v = await ecritures(page); expect.soft(Object.keys(v).filter(f => !SEULES.includes(f)).map(f => `${f} : ${v[f].slice(0, 3).join(' | ')}`), `${ou} : une seule écriture`).toEqual([]);
  // le nom s'écrit « tee lıne », son « ı » sans point porte le point vermillon
  expect.soft([...new Set(v['IBM Plex Mono'] || [])].filter(t => !/^(tee l[ıi]ne|[ıi])$/.test(t)), `${ou} : seul le nom de l'app garde son écriture`).toEqual([]); };
test('une seule écriture, de l\'accueil à la partie, et sans réseau', async ({ page, context, browserName }) => {
  await page.goto(CHEMIN); await page.waitForFunction(() => navigator.serviceWorker.controller); await page.reload(); await page.waitForTimeout(1200);
  await controle(page, 'accueil');
  // recharger sans réseau : le Safari d'essai ne sait pas le faire (« internal error »), ce pas se contrôle dans Chromium
  if (browserName !== 'webkit') { await context.setOffline(true); await page.reload(); await page.waitForTimeout(1500); await controle(page, 'accueil sans réseau'); }
  const chargees = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/["']/g, '')); });
  expect(chargees, 'les anciennes écritures ne sont plus demandées').not.toEqual(expect.arrayContaining(['Newsreader'])); expect(chargees).not.toEqual(expect.arrayContaining(['IBM Plex Sans Condensed']));
  await context.setOffline(false);
  await ouvrirParcours(page, 'phare'); await page.waitForTimeout(800); await controle(page, 'écran de départ');
  await demarrerPartie(page); await page.waitForTimeout(1500); await controle(page, 'partie');
});
test('Repérage : le grand chiffre est dans sa case', async ({ page }) => {
  await ouvrirParcours(page, 'phare'); await page.getByRole('button', { name: 'Repérage', exact: true }).first().click(); await page.waitForTimeout(1500);
  await page.locator('#rpTab .rpCol[data-n="4"]').click(); await expect(page.locator('#rpBig')).toBeVisible(); await page.waitForTimeout(900);
  const r = await page.evaluate(() => { const B = document.getElementById('rpBig'), cs = getComputedStyle(B), g = document.createElement('canvas').getContext('2d'); g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const m = [...'0123456789'].map(c => g.measureText(c));
    const d = document.querySelector('#rpBig .dv').getBoundingClientRect(); return { police: cs.fontFamily.split(',')[0], haut: Math.max(...m.map(x => x.actualBoundingBoxAscent)), bas: Math.max(...m.map(x => x.actualBoundingBoxDescent)), a: m[0].fontBoundingBoxAscent, d: m[0].fontBoundingBoxDescent, case: d.height }; });
  console.log(r); expect(r.police).toBe('-apple-system'); // la ligne fait 0,82 em : le dessin du chiffre doit y tenir, en haut comme en bas
  const marge = (r.case - (r.a + r.d)) / 2; expect(marge + r.a - r.haut).toBeGreaterThanOrEqual(0); expect(marge + r.d - r.bas).toBeGreaterThanOrEqual(0);
});

// Le code lui-même : toute écriture demandée est celle des boutons. Les écrans d'essai ne passent pas partout (« Pas de réseau », effacer une partie,
// l'espace du contributeur) : le 26 décembre, six endroits demandaient 'var(--sf)' entre apostrophes, un nom de police qui n'existe pas, et leur texte
// tombait dans l'écriture de secours sans qu'aucun écran d'essai le montre.
test('le code ne demande aucune autre écriture', () => {
  const dir = path.join(DEPOT, CHEMIN), mal = [], autour = (s, i) => s.slice(Math.max(0, i - 40), i + 50).replace(/\s+/g, ' ');
  const TAILLE = /^(?:(?:italic|normal|bold|[1-9]00|\$\{[^}]*\})\s+)*(?:[\d.]+(?:px|em|rem|vw|pt)|clamp\([^)]*\)|calc\((?:[^()]|\([^()]*\))*\)|var\(--[a-zA-Z0-9]+\)|\$\{[^}]*\}(?:px)?)(?:\s*\/\s*[\d.]+(?:px|em)?)?\s*/;
  for (const f of ['index.html', ...fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'sw.js')]) { const s = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const m of s.matchAll(/['"]var\(--sf\)['"]|IBM Plex Sans Condensed|Newsreader/g)) mal.push(`${f} : ${autour(s, m.index)}`);
    for (const m of s.matchAll(/(?<![-\w])font-family\s*[:=]\s*"?([^;}<>`"]{1,140})/g)) if (!/^(var\(--sf\)|inherit)/.test(m[1].trim())) mal.push(`${f} : ${autour(s, m.index)}`);
    for (const m of s.matchAll(/(?<![-\w])font\s*:\s*([^;}<>`]{1,160})/g)) { const fam = m[1].trim().replace(TAILLE, '');
      if (!/^(var\(--sf\)|inherit|"IBM Plex Mono",monospace$)/.test(fam)) mal.push(`${f} : ${autour(s, m.index)}`); } }
  // lot 163 : les quatre pages d'information suivent l'app. Seul leur style compte : Crédits cite le nom des polices dans son texte.
  const liste = (fs.readFileSync(path.join(dir, 'index.html'), 'utf8').match(/:root\{--sf:([^;}]+)/) || [])[1];
  for (const f of PAGES_INFO) { const t = fs.readFileSync(path.join(dir, f + '.html'), 'utf8'), s = t.slice(t.indexOf('<style>'), t.indexOf('</style>'));
    if (!s.includes(`--sf:${liste};`)) mal.push(`${f}.html : --sf n'a pas la liste de polices de l'app`);
    for (const m of s.matchAll(/IBM Plex|Newsreader|monospace|system-ui|font-weight:700/g)) mal.push(`${f}.html : ${autour(s, m.index)}`);
    for (const m of s.matchAll(/(?<![-\w])font(?:-family)?\s*:\s*([^;}]{1,160})/g)) if (!/^(var\(--sf\)|inherit)/.test(m[1].trim().replace(TAILLE, ''))) mal.push(`${f}.html : ${autour(s, m.index)}`); }
  expect(mal, 'écritures qui ne sont pas celle des boutons (--sf)').toEqual([]);
});

// Lot 163 (26 décembre) : les quatre pages d'information ouvertes depuis les Réglages s'écrivent comme l'app. Cinq langues, le grand et le petit iPhone :
// chaque texte visible dans l'écriture des boutons, le titre sur une ligne, rien qui dépasse de l'écran.
for (const [w, h] of [[393, 852], [320, 568]]) test(`les pages d'information dans l'écriture des boutons, ${w} points de large, cinq langues`, async ({ browser }) => {
  for (const lg of ['fr', 'en', 'de', 'es', 'it']) { const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'fr-FR' }); await ctx.addInitScript(l => localStorage.setItem('tee.langue', l), lg);
    for (const pg of PAGES_INFO) { const page = await ctx.newPage(); await page.goto(`${CHEMIN}${pg}.html`); await page.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); return document.fonts.ready; });
      const v = await ecritures(page); expect.soft(Object.keys(v).filter(f => f !== '-apple-system').map(f => `${f} : ${v[f].slice(0, 3).join(' | ')}`), `${pg} ${lg} : une seule écriture`).toEqual([]);
      const m = await page.evaluate(() => { const t = [...document.querySelectorAll('h1')].find(e => e.checkVisibility()), b = t.getBoundingClientRect();
        return { titre: t.textContent, lignes: Math.round(b.height / parseFloat(getComputedStyle(t).lineHeight)), marge: Math.round(innerWidth - b.right), deborde: document.documentElement.scrollWidth > innerWidth, textes: [...document.querySelectorAll('body *')].filter(e => e.checkVisibility()).length }; });
      expect.soft(m.textes, `${pg} ${lg} : la page s'affiche`).toBeGreaterThan(20); expect.soft(m.lignes, `${pg} ${lg} : « ${m.titre} » sur une ligne`).toBe(1);
      expect.soft(m.marge, `${pg} ${lg} : le titre reste dans l'écran`).toBeGreaterThanOrEqual(20); expect.soft(m.deborde, `${pg} ${lg} : rien ne dépasse`).toBe(false);
      if (process.env.TEE_PHOTOS && lg === 'fr') await page.screenshot({ path: `${process.env.TEE_PHOTOS}/page-${pg}-${w}.png` });
      await page.close(); }
    await ctx.close(); }
});

// 26 décembre, francois : « est-ce que glisser pour marquer peut être un peu plus grand en police ». 18 points (16 sous 350 de large : à 17, « Wischen zum Markieren » passe sur deux lignes), la taille du texte des boutons.
// Les cinq langues, le grand et le petit iPhone, « marquer » et « dropper » : une ligne, sans toucher le bouton rond ni le bord de la piste.
for (const lg of ['fr', 'en', 'de', 'es', 'it']) for (const [w, h, px] of [[393, 852, 18], [320, 568, 16]]) test(`« Glisser pour marquer » en ${px} points, ${lg}, ${w} points de large : une ligne entière`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await page.addInitScript(l => localStorage.setItem('tee.langue', l), lg);
  await ouvrirParcours(page, 'phare'); await sansBulleAuto(page); await demarrerPartie(page);
  await gps(page, versLatLon('phare', marche('phare', 1, 9)[0])); await expect(page.locator('#ball .mTx b')).toBeVisible(); await page.waitForTimeout(600); // au départ du trou 1 : la piste invite à glisser
  const mes = () => page.locator('#ball .mTx b').evaluate(b => { const r = document.createRange(); r.selectNodeContents(b); const t = r.getBoundingClientRect(), p = document.getElementById('ball').getBoundingClientRect(), o = document.querySelector('#ball .mBo').getBoundingClientRect(), cs = getComputedStyle(b);
    return { mot: b.textContent, px: parseFloat(cs.fontSize), fam: cs.fontFamily.split(',')[0], lignes: new Set([...r.getClientRects()].map(q => Math.round(q.top))).size, gauche: Math.round(t.left - o.right), droite: Math.round(p.right - t.right) }; });
  for (const mot of ['Glisser pour marquer', 'Glisser pour dropper']) { await page.evaluate(m => { document.querySelector('#ball .mTx b').textContent = window.tt(m); }, mot); const m = await mes();
    expect.soft(m.px, `${m.mot} : taille`).toBe(px); expect.soft(m.fam, `${m.mot} : écriture`).toBe('-apple-system'); expect.soft(m.lignes, `${m.mot} : une ligne`).toBe(1);
    expect.soft(m.gauche, `${m.mot} : écart avec le bouton rond`).toBeGreaterThanOrEqual(4); expect.soft(m.droite, `${m.mot} : écart avec le bord droit de la piste`).toBeGreaterThanOrEqual(8); }
  if (lg === 'de') await page.locator('#gBot').screenshot({ path: `${process.env.TEE_PHOTOS || '/tmp'}/glisser-${lg}-${w}.png` });
});
