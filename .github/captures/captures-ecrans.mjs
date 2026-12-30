// Les scènes des captures de l'App Store : joueur, parties et scores inventés
const attendreStats = async S => { await S.accueil(); await S.attendre(1500); await S.$('#pickList [data-act="membre"]').click(); await S.$('#pickMb .mbSt').first().waitFor({ timeout: 30000 }); await S.attendre(1300); };
const caler = (S, sel, dy = 0) => S.page.evaluate(([q, dy]) => { const e = document.querySelector(q); let p = e.parentElement; while (p && !(p.scrollHeight > p.clientHeight + 24 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement; p.scrollTop += e.getBoundingClientRect().top - dy; }, [sel, dy]);
const ouvrir = async (S, L) => { for (const v of L) { const b = S.$(`#pickMb .mbSt[data-v="${v}"]`); if (await b.getAttribute('aria-expanded') !== 'true') await b.click(); await S.attendre(1200); } };
export const ECRANS = [
  { id: 'parcours', async jouer(S) { await S.parcours('phare'); await S.attendre(1500); await S.photo('parcours', ''); } },
  { id: 'partie', compte: 'camille', async jouer(S) {
    const G = 'ilbarritz', T = 6e4; await S.gps(G, 1, 0); await S.parcours(G); await S.partie();
    const D = [214, 0, 0, 0, 0, 0, 226, 231, 0], O = [5, 0, 0, 0, 0, 0, 7, -4, 0], P = [2, 2, 1, 2, 2, 2, 1, 2, 2], net = async ms => { await S.avancer(20e3); await S.attendre(ms); await S.sansMessage(); };
    for (let n = 1; n <= 9; n++) { const h = S.GOLFS[G].holes.find(h => h.n === n), i = n - 1;
      await S.gps(G, n, 0); await S.attendre(300);
      if (h.par > 3) { await S.gps(G, n, D[i] || 185, O[i] || 3); await S.avancer(4 * T); await S.marquer(); }
      if (n === 8) { await net(2500);  }
      if (h.par > 4) { await S.gps(G, n, 278, 3); await S.avancer(4 * T); await S.attendre(1500); await S.photo('partie', '');
        await S.marquer(); await net(1500); await S.menu('regles'); await S.$('#regDlg .rgTu button').first().waitFor(); await S.gps(G, n, 278, 3); await S.attendre(900); await S.photo('regles', ''); await S.$('#rgX').click(); await S.attendre(600); }
      const d = h.par === 3 ? 6 + n % 3 * 2 : 8; await S.gps(G, n, -d, 3); await S.avancer(4 * T); await S.marquer();
      for (let k = 1; k < P[i]; k++) { await S.gps(G, n, -1.2 / k, .3 * k); await S.avancer(T); await S.page.evaluate(() => document.getElementById('toastB')?.click()); await S.marquer(); }
      await S.avancer(2 * T); await S.finirTrou(); await S.attendre(500);
      if (n === 7) { await S.attendre(2500); await net(500); await S.gps(G, n, -1, .2); await S.attendre(900); await S.photo('trou-fini', ''); }
      await S.$('#nextTee').click(); await S.attendre(n < 9 ? 900 : 1500); }
    await S.$('#sheet .sh').waitFor(); await net(1500); await S.photo('fin', '');
  } },
  { id: 'stats', compte: 'alex', gps: false, async jouer(S) { await attendreStats(S);
    await ouvrir(S, ['de', 'ap', 'cl']); await S.attendre(900);
    for (const [v, y] of [['de', 47], ['cl', 176]]) { if (v === 'cl') { for (const w of ['de', 'ap']) await S.$(`#pickMb .mbSt[data-v="${w}"]`).click(); await S.attendre(1200); } await caler(S, `#pickMb .mbSt[data-v="${v}"]`, y); await S.attendre(600); await S.photo('stats-' + v, ''); }
  } },
];
