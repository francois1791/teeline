// Écrans : trois tailles d'iPhone, paysage, taille des boutons, contrastes (lisibilité au soleil),
// et captures de chaque écran dans chacun des 4 styles de carte (dossier docs/tests/captures).
import { test, expect, sansErreur, ouvrirParcours, demarrerPartie, rapide, gps, versLatLon, marche, CHEMIN, CAPTURES, couperServices } from '../outils/aide.mjs';
import fs from 'node:fs';
import path from 'node:path';

test.skip(({ browserName }) => browserName !== 'chromium', 'captures faites avec Chromium');
test.use(rapide);

const TAILLES = { 'iPhone SE': { width: 375, height: 667 }, 'iPhone 15': { width: 393, height: 852 }, 'iPhone 15 Pro Max': { width: 430, height: 932 } };
const STYLES = ['sauge', 'carnet', 'lisere', 'talus'];

async function contexte(browser, viewport, dsf = 1, extra = {}) {
  const ctx = await browser.newContext({ ...test.info().project.use, viewport, deviceScaleFactor: dsf, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce', serviceWorkers: 'block', ...extra });
  await couperServices(ctx);
  return ctx;
}
const capture = async (page, nom) => {
  const f = path.join(CAPTURES, nom);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  await page.screenshot({ timeout: 60_000, path: f });
};

// Boutons visibles plus petits que 44 × 44 points (minimum conseillé par Apple pour le doigt)
const petitsBoutons = page => page.evaluate(() => {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  return [...document.querySelectorAll('button, a[href], input, [role=button], [role=radio], [role=switch]')].filter(vis)
    .map(e => { const r = e.getBoundingClientRect(); return { nom: (e.getAttribute('aria-label') || e.textContent || e.id || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40), l: Math.round(r.width), h: Math.round(r.height) }; })
    .filter(b => b.l < 44 || b.h < 44);
});

// Textes visibles dont le contraste avec le fond est sous 4,5 : 1 (règle WCAG ; au soleil, plus c'est haut, mieux c'est).
// Le fond retenu est celui qui est peint derrière le texte. C'est souvent un parent du texte, mais pas toujours :
// le panneau sombre de la partie est un bouton posé SOUS la distance (un voisin, pas un parent).
// Ne sont pas comptés : les textes coupés par leur cadre (la distance est faite de rouleaux de 10 chiffres,
// un seul est visible par colonne) et les textes recouverts par un autre élément.
const contrastesFaibles = page => page.evaluate(() => {
  const lum = c => { const v = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const alpha = c => { const m = c.match(/[\d.]+/g); return m.length > 3 ? +m[3] : 1; };
  const opaque = x => alpha(getComputedStyle(x).backgroundColor) > 0.9;
  // Ordre de peinture, en simplifié, entre deux éléments qui ne sont pas parents l'un de l'autre :
  // on compare leurs branches sous le parent commun (z-index, puis « positionné », puis ordre dans la page).
  const auDessus = (a, b, commun) => {
    const branche = v => { while (v.parentElement !== commun) v = v.parentElement; return v; };
    const rang = v => { const s = getComputedStyle(v), pos = s.position !== 'static'; return [pos && s.zIndex !== 'auto' ? +s.zIndex : 0, pos ? 1 : 0]; };
    const A = branche(a), B = branche(b), [za, pa] = rang(A), [zb, pb] = rang(B);
    if (za !== zb) return za > zb;
    if (pa !== pb) return pa > pb;
    return !!(B.compareDocumentPosition(A) & Node.DOCUMENT_POSITION_FOLLOWING);
  };
  // La couleur de fond derrière le texte e, au point (x, y) ; null si le texte est recouvert
  const fond = (e, x, y) => {
    let parent = null;
    for (let v = e; v; v = v.parentElement) if (opaque(v)) { parent = v; break; }
    const haut = document.elementsFromPoint(x, y).find(v => opaque(v) && !e.contains(v));
    if (!haut || haut.contains(e)) return parent ? getComputedStyle(parent).backgroundColor : 'rgb(236,228,210)';
    let commun = haut.parentElement;
    while (!commun.contains(e)) commun = commun.parentElement;
    if (auDessus(haut, e, commun)) return null;
    return getComputedStyle(parent && parent !== commun && commun.contains(parent) ? parent : haut).backgroundColor;
  };
  const res = [];
  for (const e of document.querySelectorAll('body *')) {
    const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').trim();
    if (!t) continue;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (!r.width || !r.height || s.visibility === 'hidden' || r.bottom < 0 || r.top > innerHeight) continue;
    if (alpha(s.color) < 0.2) continue;
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    let cache = x < 0 || x > innerWidth || y < 0 || y > innerHeight;
    for (let v = e; v && !cache; v = v.parentElement) {
      const sv = getComputedStyle(v);
      if (+sv.opacity === 0) cache = true;
      else if (v !== e && (sv.overflowX !== 'visible' || sv.overflowY !== 'visible')) { const q = v.getBoundingClientRect(); cache = x < q.left || x > q.right || y < q.top || y > q.bottom; }
    }
    if (cache) continue;
    const f = fond(e, x, y);
    if (!f) continue;
    const a = lum(s.color), b = lum(f), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const grand = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700);
    if (ratio < (grand ? 3 : 4.5)) res.push({ texte: t.slice(0, 40), ratio: +ratio.toFixed(2), taille: s.fontSize });
  }
  return res;
});

test('trois tailles d\'iPhone : rien ne déborde, le panneau du bas et la distance restent visibles ; boutons et contrastes relevés', async ({ browser }) => {
  test.setTimeout(300_000);
  const bilan = {};
  for (const [nom, vp] of Object.entries(TAILLES)) {
    const ctx = await contexte(browser, vp);
    const page = await ctx.newPage();
    const erreurs = []; page.on('pageerror', e => erreurs.push(e.message));
    const b = bilan[nom] = {};
    await page.goto(CHEMIN);
    await expect(page.locator('#pickList .hL').first()).toBeVisible();
    await capture(page, `tailles/${nom.replace(/ /g, '-')}-accueil.png`);
    b.accueil = { petits: await petitsBoutons(page), contrastes: await contrastesFaibles(page) };
    await ouvrirParcours(page, 'phare');
    await capture(page, `tailles/${nom.replace(/ /g, '-')}-depart.png`);
    b.depart = { petits: await petitsBoutons(page), contrastes: await contrastesFaibles(page) };
    await demarrerPartie(page);
    await gps(page, versLatLon('phare', marche('phare', 1, 4)[1]));
    await page.waitForTimeout(800);
    await capture(page, `tailles/${nom.replace(/ /g, '-')}-partie.png`);
    b.partie = { petits: await petitsBoutons(page), contrastes: await contrastesFaibles(page) };
    const deborde = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    expect(deborde, `${nom} : la page déborde sur le côté`).toBe(false);
    for (const sel of ['#ball', '#remV', '#gTagT']) {
      const r = await page.locator(sel).boundingBox();
      expect(r && r.y >= 0 && r.y + r.height <= vp.height + 1, `${nom} : ${sel} entièrement visible`).toBe(true);
    }
    b.tailleDistance = await page.locator('#remV .n').evaluate(e => getComputedStyle(e).fontSize).catch(() => null);
    expect(erreurs).toEqual([]);
    await ctx.close();
  }
  fs.mkdirSync(path.join(CAPTURES, '..', 'mesures'), { recursive: true });
  fs.writeFileSync(path.join(CAPTURES, '..', 'mesures', 'ecrans.json'), JSON.stringify(bilan, null, 1));
  for (const [nom, b] of Object.entries(bilan)) console.log(nom, '· distance', b.tailleDistance, '·', Object.entries(b).filter(([k]) => k !== 'tailleDistance').map(([k, v]) => `${k} : ${v.petits.length} boutons < 44 pt, ${v.contrastes.length} textes peu contrastés`).join(' ; '));
});

test('iPhone tourné en paysage pendant la partie : message clair, la partie n\'est pas perdue', async ({ browser }) => {
  const ctx = await contexte(browser, { width: 852, height: 393 });
  const page = await ctx.newPage();
  await ouvrirParcours(page, 'phare');
  await demarrerPartie(page);
  // le message est écrit par la feuille de style (body.game::after), pas dans la page
  const msg = await page.evaluate(() => getComputedStyle(document.body, '::after').content);
  expect(msg).toMatch(/vertical/i);
  await capture(page, 'tailles/iPhone-15-paysage-partie.png');
  await ctx.close();
});

test('Réglages, liens du bas (Crédits, Mentions…) : sur une ligne et assez grands pour le doigt, même sur un petit iPhone (P-16)', async ({ browser }) => {
  for (const taille of [TAILLES['iPhone SE'], TAILLES['iPhone 15']]) {
    const ctx = await contexte(browser, taille), page = await ctx.newPage();
    await page.goto(CHEMIN);
    await page.locator('#pick .acctBtn').click();
    await expect(page.locator('.accPied.bas a')).toHaveCount(4);
    // hauteur où le doigt tombe bien sur le lien (et pas sur son voisin ou à côté)
    const L = await page.locator('.accPied.bas a').evaluateAll(l => { l[0].scrollIntoView({ block: 'end' }); return l.map(e => {
      const r = e.getBoundingClientRect(), x = r.left + r.width / 2; let zone = 0;
      for (let y = Math.max(0, r.top - 20); y < Math.min(innerHeight, r.bottom + 20); y += .5) if (document.elementFromPoint(x, y) === e) zone += .5;
      return { nom: e.textContent, haut: Math.round(r.top), zone }; }); });
    expect(new Set(L.map(l => l.haut)).size, `une seule ligne à ${taille.width} points`).toBe(1);
    for (const l of L) expect(l.zone, `${l.nom}, ${taille.width} points`).toBeGreaterThanOrEqual(44);
    await ctx.close();
  }
});

for (const style of STYLES) {
  test(`captures des écrans, style de carte « ${style} »`, async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await contexte(browser, TAILLES['iPhone 15'], 2);
    await ctx.addInitScript(s => localStorage.setItem('tee.carte', s), style);
    const erreurs = [];
    const page = await ctx.newPage(); page.on('pageerror', e => erreurs.push(e.message));
    await ouvrirParcours(page, 'phare');
    await page.waitForTimeout(1500);
    await capture(page, `styles/${style}-1-depart.png`);
    await page.locator('#explore').click();
    await page.waitForTimeout(1500);
    await capture(page, `styles/${style}-2-reperage.png`);
    await page.close();
    const p2 = await ctx.newPage(); p2.on('pageerror', e => erreurs.push(e.message));
    await ouvrirParcours(p2, 'phare');
    await demarrerPartie(p2);
    await gps(p2, versLatLon('phare', marche('phare', 1, 4)[1]));
    await p2.waitForTimeout(1500);
    await capture(p2, `styles/${style}-3-partie.png`);
    await p2.locator('#bOpt').click();
    await p2.locator('#gMenu [data-m="mesure"]').click();
    await p2.waitForTimeout(1200);
    await capture(p2, `styles/${style}-4-mesurer.png`);
    expect(erreurs).toEqual([]);
    await ctx.close();
  });
}

test('captures des autres écrans : accueil, liste des parcours, compte, carte de score, menu de la partie', async ({ browser }) => {
  const ctx = await contexte(browser, TAILLES['iPhone 15'], 2);
  const page = await ctx.newPage();
  await page.goto(CHEMIN);
  await expect(page.locator('#pickList .hL').first()).toBeVisible();
  await capture(page, 'ecrans/1-accueil.png');
  await page.getByRole('button', { name: /^Les parcours/ }).first().click();
  await page.waitForTimeout(600);
  await capture(page, 'ecrans/2-liste-des-parcours.png');
  await page.goto(CHEMIN);
  await page.locator('.memB').first().click();
  await page.waitForTimeout(600);
  await capture(page, 'ecrans/3-espace-membre.png');
  await page.goto(`${CHEMIN}?golf=chiberta`);
  await page.waitForFunction(() => document.body?.classList.contains('menu'));
  await demarrerPartie(page);
  await page.locator('#bOpt').click();
  await page.waitForTimeout(400);
  await capture(page, 'ecrans/4-menu-de-la-partie.png');
  await page.locator('#gMenu [data-m="carte"]').click();
  await page.waitForTimeout(800);
  await capture(page, 'ecrans/5-carte-de-score.png');
  await ctx.close();
});
