/* L'app iPhone ajoute ce script avant la première ligne de chaque page (TeeViewController.swift). Le site ne le reçoit jamais.
   COPIE = { n, v } : la mémoire de la page telle que le téléphone l'a gardée (Memoire.swift). v : les valeurs, n : le compte des changements. */
const dire = m => webkit.messageHandlers.tee.postMessage(m);

/* Ce que la page demande au téléphone (index.html) */
window.TeeTel = {
  // la page apprend la place de l'heure (env(safe-area-inset-top)) quelques images après sa première ligne : on l'attend, une demi-seconde au plus, pour ne pas la dessiner trop haut (défaut 191872 de WebKit)
  bords: () => new Promise(ok => {
    const e = document.createElement('div'), fin = performance.now() + 500;
    e.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top)';
    document.documentElement.append(e);
    const voir = () => (e.offsetHeight || performance.now() > fin ? (e.remove(), ok()) : requestAnimationFrame(voir));
    voir();
  }),
  pret: () => requestAnimationFrame(() => requestAnimationFrame(() => dire({ pret: true }))), // le premier écran est dessiné : celui de lancement peut partir
  trou: () => dire({ trou: true }), // la balle tombe dans le trou
};

/* La mémoire de la page (localStorage : partie en cours, favoris, sac, réglages, connexion) reste la référence. Le téléphone la reçoit
   en entier à chaque chargement, puis changement par changement. Si elle revient avec un compte plus petit que celui de la copie,
   c'est qu'iOS l'a effacée, ou que l'app a été coupée avant ses dernières écritures : la copie prend sa place, avant que l'app ne la lise. */
try {
  const L = localStorage, N = 'tee.memoire', { setItem, removeItem, clear } = Storage.prototype;
  const compte = () => +L.getItem(N) || 0; // relu à chaque fois : une page rendue par le bouton retour a dormi pendant qu'une autre écrivait
  const rendre = c => {
    clear.call(L);
    for (const k in c.v) setItem.call(L, k, c.v[k]);
    setItem.call(L, N, c.n);
  };
  const envoyer = (m, n = compte()) => {
    setItem.call(L, N, ++n);
    dire({ ...m, n });
  };
  if (compte() < COPIE.n) rendre(COPIE);
  envoyer({ tout: Object.fromEntries(Object.entries(L).filter(([k]) => k !== N)) });
  Storage.prototype.setItem = function (k, v) {
    setItem.call(this, k, v);
    if (this === L) envoyer({ k: `${k}`, v: `${v}` });
  };
  Storage.prototype.removeItem = function (k) {
    removeItem.call(this, k);
    if (this === L) envoyer({ k: `${k}` });
  };
  Storage.prototype.clear = function () {
    const n = compte();
    clear.call(this);
    if (this === L) envoyer({ tout: {} }, n);
  };
  // la mémoire a disparu pendant que l'app tournait : le téléphone rend la sienne, à jour, et la page repart
  window.teeRendre = c => {
    rendre(c);
    location.reload();
  };
} catch (e) {
  console.error('mémoire du téléphone', e);
}
