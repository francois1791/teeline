/* L'app iPhone ajoute ce script avant la première ligne de chaque page (TeeViewController.swift). Le site ne le reçoit jamais.
   COPIE = { n, v } : la mémoire de la page telle que le téléphone l'a gardée (Memoire.swift). v : les valeurs, n : le compte des changements.
   CHOIX : l'écran choisi par un appui long sur l'icône, si l'app s'est ouverte ainsi ; sinon null. */
const dire = m => webkit.messageHandlers.tee.postMessage(m);

/* Ce que la page demande au téléphone (index.html) */
window.TeeTel = {
  /* La page n'apprend la place de l'heure (env(safe-area-inset-top)) que quelques images après sa première ligne (défaut 191872 de WebKit) :
     on l'attend, sinon le premier écran se dessine trop haut. Une seconde et demie au plus, et une seule fois si l'appareil n'a pas de marge. */
  bords: () => new Promise(ok => {
    const S = sessionStorage, e = document.createElement('div'), fin = performance.now() + (S.getItem('tee.bords') ? 0 : 1500);
    e.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top)';
    document.documentElement.append(e);
    const voir = () => {
      const la = e.offsetHeight > 0, tard = performance.now() > fin;
      if (!la && !tard) return requestAnimationFrame(voir);
      if (!la) S.setItem('tee.bords', 'non');
      e.remove();
      ok();
    };
    voir();
  }),
  pret: () => requestAnimationFrame(() => requestAnimationFrame(() => dire({ pret: true }))), // le premier écran est dessiné : celui de lancement peut partir
  trou: () => dire({ trou: true }), // la balle tombe dans le trou
  apple: () => webkit.messageHandlers.teeApple.postMessage({}), // la feuille « Continuer avec Apple » : rend { jeton, grain }, ou rien si le joueur la referme (ConnexionApple.swift)
  reseau: () => webkit.messageHandlers.teeReseau.postMessage({}), // Wi-Fi ou forfait mobile, pour les golfs téléchargés d'avance (Reseau.swift)
  exacte: () => webkit.messageHandlers.teeExacte.postMessage({}), // redemander « Position exacte » (PositionExacte.swift)
  raccourcis: l => dire({ raccourcis: l }), // l'appui long sur l'icône : [{ ecran, titre, sous, image }]
};

/* Appui long sur l'icône : l'écran choisi est une entrée de l'historique ({ s, g… }, nav.js), que la page rejoue une fois son parcours chargé. */
const adresse = d => `${location.pathname}?golf=${d.g}`;
if (CHOIX && !sessionStorage.getItem('tee.choix')) { // l'app s'ouvre par lui : la première page seulement
  sessionStorage.setItem('tee.choix', '1');
  history.replaceState({ tee: 2, i: 0, d: CHOIX }, '', adresse(CHOIX));
}
window.teeChoix = d => { // l'app était déjà ouverte
  const ici = history.state?.d;
  if (window.teeGo && !(ici && ici.s === d.s && ici.g === d.g && !ici.L)) teeGo(adresse(d), d);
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
