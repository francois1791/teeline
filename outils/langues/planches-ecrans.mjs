// Les écrans de Tee Line, dans l'ordre où un joueur les rencontre. Lu par planches.mjs.
//
// Chaque parcours d'écrans part d'une app neuve (mémoire du téléphone vide), fait les gestes d'un joueur
// et photographie les écrans au passage : S.photo('nom-du-fichier', 'Titre sur la planche').
// Les gestes visent les éléments par leur identifiant, jamais par leur texte : le même parcours sert pour toutes les langues.
//   compte  : le joueur connecté au départ (camille : membre, alex : abonné, sam : VIP contributeur, master) ; rien = sans compte
//   gps     : false = le téléphone n'a pas donné sa position
//   memoire : ce que le téléphone a gardé d'une visite précédente (localStorage)
// Un nouvel écran dans l'app ? L'ajouter ici, relancer planches.mjs : il est photographié dans chaque langue.

const PHARE = [43.49215, -1.5441];

export const ECRANS = [
  { id: 'accueil', titre: 'Accueil', gps: false, async jouer(S) {
    await S.accueil();
    await S.photo('accueil', 'Accueil, première visite');
    await S.$('#pickList [data-act="all"]').last().click(); await S.$('#pickAll .hRow').first().waitFor();
    await S.photo('liste-regions', 'Liste des parcours, par région');
    await S.$('#pickAll .hRg').first().click();
    await S.photo('liste-region-ouverte', 'Une région ouverte');
    await S.$('#pickAll .hFind input').fill('bia');
    await S.photo('liste-recherche', 'Recherche d’un parcours');
    await S.$('#pickAll .hFind input').fill('zzz');
    await S.photo('liste-recherche-vide', 'Recherche sans résultat');
  } },

  { id: 'accueil-gps', titre: 'Accueil', async jouer(S) {
    await S.gpsLibre(PHARE[0], PHARE[1], 8);
    await S.accueil(); await S.$('#pickList [data-g]').first().waitFor(); await S.attendre(400);
    await S.photo('accueil-ici', 'Accueil, le joueur est sur un golf');
    await S.$('#pickList [data-act="all"]').last().click(); await S.$('#pickAll .hRow').first().waitFor();
    await S.photo('liste-pres', 'Liste des parcours, les plus proches d’abord');
  } },

  { id: 'depart', titre: 'Avant la partie', gps: false, async jouer(S) {
    await S.parcours('phare');
    await S.photo('depart', 'Écran de départ');
    await S.$('#mTeeB').click();
    await S.photo('depart-reperes', 'Choix des repères');
    await S.$('#mTab [data-tee]').first().click();
    if (await S.$('#mSty').count()) { await S.$('#mSty').click(); await S.$('#stySh .styC').first().waitFor(); await S.attendre(500);
      await S.photo('style-carte', 'Style de la carte'); await S.$('#stySh .styX').click(); }
    await S.$('#menu .mc > a.cred').click();
    await S.photo('sources', 'Sources du parcours');
    await S.$('#srcSh .srcX').click();
    await S.$('#explore').click(); await S.$('#rpTab .rpCol').first().waitFor(); await S.attendre(1200);
    await S.photo('reperage', 'Repérage : tout le parcours');
    await S.$('#rpTab .rpCol[data-n="4"]').click(); await S.attendre(1500);
    await S.photo('reperage-trou', 'Repérage : un trou');
    await S.$('#rpMes').click(); await S.attendre(1200);
    await S.photo('reperage-mesure', 'Repérage : mesurer une distance');
  } },

  { id: 'sources', titre: 'Avant la partie', gps: false, async jouer(S) {
    // les notes des sources changent d'un golf à l'autre : départs estimés, repères d'une autre couleur, parcours à l'étranger
    for (const [id, titre] of [['ilbarritz', 'Sources : Ilbarritz'], ['pinsolle', 'Sources : Pinsolle'], ['ileauxcerfs', 'Sources : Île aux Cerfs']]) {
      await S.parcours(id); await S.$('#menu .mc > a.cred').click();
      await S.photo('sources-' + id, titre);
    }
  } },

  { id: 'partie', titre: 'Pendant la partie', async jouer(S) {
    const nav = t => S.page.evaluate(t => window.TEE_NAV.go({ ...window.TEE_NAV.snap(), t }), t);
    await S.gps('phare', 1, 0);
    await S.parcours('phare'); await S.partie(); await S.attendre(1200);
    await S.photo('partie-depart', 'Au départ du trou');
    await S.marquer();
    await S.photo('partie-encore-depart', 'Balle marquée trop près du départ');
    await S.sansMessage(); await S.gps('phare', 1, 215, 8); await S.avancer(4 * 6e4); await S.marquer();
    await S.photo('partie-coup-note', 'Balle marquée');
    await S.attendre(5300); await nav('shot0'); await S.attendre(600);
    await S.photo('partie-coup-choisi', 'Un coup choisi sur la carte');
    await nav('mv0'); await S.attendre(400);
    await S.photo('partie-deplacer', 'Déplacer un coup');
    await nav(''); await S.attendre(400);
    await S.gps('phare', 1, 330, -14); await S.avancer(5 * 6e4);
    await S.menu('pen'); await S.$('#penDlg .sh').waitFor();
    await S.photo('partie-penalite', 'Pénalité');
    await S.$('#penHZ').click(); await S.attendre(300);
    await S.photo('partie-drop', 'Zone à pénalité : aller au point de drop');
    await S.sansMessage(); await S.gps('phare', 1, 322, 4); await S.marquer();
    await S.photo('partie-drop-fait', 'Balle droppée');
    await S.sansMessage(); await S.menu('pen'); await S.$('#penOB').click(); await S.attendre(300);
    await S.photo('partie-hors-limites', 'Hors limites ou balle perdue');
    await S.sansMessage(); await S.gps('phare', 1, -9, 2); await S.avancer(6 * 6e4); await S.attendre(700);
    await S.photo('partie-pres-drapeau', 'Près du drapeau');
    await S.finirTrou(); await S.attendre(900);
    await S.photo('partie-trou-fini', 'Trou fini');
    await S.$('#bOpt').click(); await S.attendre(400);
    await S.photo('partie-menu', 'Menu de la partie');
    await S.$('#gMenu [data-m="carte"]').click(); await S.$('#sheet .sh').waitFor(); await S.attendre(900);
    await S.photo('carte-score', 'Carte de score');
    await S.$('#closeSheet').click(); await S.attendre(400);
    await S.$('#nextTee').click(); await S.attendre(1500); await S.gps('phare', 2, 0); await S.avancer(3 * 6e4);
    await S.menu('mesure'); await S.attendre(1200);
    await S.photo('partie-mesure', 'Mesurer une distance pendant la partie');
    await nav(''); await S.attendre(700);
    await S.menu('rep'); await S.attendre(1500);
    await S.photo('partie-reperage', 'Repérage pendant la partie');
    await S.$('#rpX').click(); await S.attendre(1200);
    await S.menu('exit'); await S.$('#sortie .sxIn').waitFor();
    await S.photo('partie-sortir', 'Sortir de la partie');
    await S.$('#sxRet').click();
    await S.gpsLibre(43.5206, -1.5441, 6); await S.attendre(600);
    await S.photo('partie-hors-golf', 'Le joueur n’est pas sur le golf');
    await S.menu('exit'); await S.$('#sxMenu').click(); await S.$('#pickList .hL').first().waitFor({ state: 'visible', timeout: 30000 }); await S.attendre(700);
    await S.photo('accueil-reprendre', 'Accueil, une partie en cours');
    await S.parcours('phare');
    await S.photo('depart-en-cours', 'Écran de départ, une partie en cours');
    await S.$('#mNew2').click(); await S.$('#cfm .sh').waitFor();
    await S.photo('nouvelle-confirmer', 'Nouvelle partie : confirmer');
  } },

  { id: 'gps', titre: 'Pendant la partie', gps: false, async jouer(S) {
    await S.parcours('ilbarritz'); await S.partie(); await S.attendre(1500);
    await S.photo('partie-sans-gps', 'Le téléphone refuse de donner sa position');
    await S.page.mouse.click(190, 250); await S.attendre(500); await S.marquer();
    await S.photo('partie-sans-gps-place', 'Sans position : la balle placée au doigt');
  } },

  { id: 'fin', titre: 'Fin de partie', async jouer(S) {
    await S.gps('ilbarritz', 1, 0);
    await S.parcours('ilbarritz'); await S.partie();
    for (let n = 1; n <= 9; n++) {
      const h = S.GOLFS.ilbarritz.holes.find(h => h.n === n);
      await S.gps('ilbarritz', n, 0); await S.attendre(300);
      if (h.par > 3) { await S.gps('ilbarritz', n, 180, 6); await S.avancer(4 * 6e4); await S.marquer(); }
      if (h.par > 4) { await S.gps('ilbarritz', n, 330, -5); await S.avancer(4 * 6e4); await S.marquer(); }
      await S.gps('ilbarritz', n, -6, 2); await S.avancer(5 * 6e4); await S.marquer();
      if (n !== 5) { await S.gps('ilbarritz', n, -1, 0); await S.avancer(2 * 6e4); await S.marquer(); }       // un putt de moins au 5 : birdie
      if (n % 3 === 0) { await S.gps('ilbarritz', n, -0.3, 0.4); await S.avancer(6e4); await S.page.evaluate(() => document.getElementById('toastB')?.click()); await S.marquer(); await S.page.evaluate(() => { const b = document.getElementById('toastB'); if (b && !b.hidden) b.click(); }); } // trois putts : bogey
      await S.avancer((n % 2 ? 2 : 4) * 6e4); await S.finirTrou(); await S.attendre(500);
      await S.$('#nextTee').click(); await S.attendre(n < 9 ? 900 : 1500);
    }
    await S.$('#sheet .sh').waitFor();
    await S.photo('fin-partie', 'Partie terminée');
  } },
];
