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
    if (await S.$('#lgB').count()) {   // le globe : absent d'une copie de l'app d'avant la traduction (--app)
      await S.$('#lgB').click(); await S.$('#lgM').waitFor();
      await S.photo('accueil-langue', 'Accueil : le menu de langue');
      await S.$('#lgB').click();
    }
    await S.$('#pickList [data-act="all"]').last().click(); await S.$('#pickAll .hRow').first().waitFor();
    await S.photo('liste-regions', 'Liste des parcours : les pays, les régions du pays du joueur');
    await S.$('#pickAll .hRe').first().click(); await S.$('#pickAll .hGf').first().waitFor();
    await S.photo('liste-region-ouverte', 'Une région ouverte : ses golfs, avec leur téléphone'); // toucher le téléphone lance l'appel : rien à photographier
    await S.$('#pickAll .hGf').first().click(); await S.$('#pickAll .hPc').first().waitFor();
    await S.photo('liste-golf-ouvert', 'Un golf ouvert : ses parcours');
    await S.$('#pickAll .hRe.op').click();                       // la région se referme
    await S.$('#pickAll .hPy').last().click(); await S.attendre(200); await S.$('#pickAll .hFoot').scrollIntoViewIfNeeded();
    await S.photo('liste-pays', 'Un autre pays ouvert');
    await S.$('#pickAll .hFind input').fill('bia');
    await S.photo('liste-recherche', 'Recherche d’un parcours');
    await S.$('#pickAll .hFind input').fill('zzz');
    await S.photo('liste-recherche-vide', 'Recherche sans résultat');
  } },

  { id: 'decouvrir', titre: 'Accueil', gps: false, async jouer(S) {
    await S.accueil();
    await S.$('#pickList [data-act="decouvrir"]').click(); await S.$('#pickDec .dC').first().waitFor(); await S.attendre(1300);
    await S.photo('decouvrir', 'Découvrir : les catégories');
    await S.$('#pickDec .dC').first().click(); await S.attendre(900);
    await S.$('#dC0 .dU').nth(2).click(); await S.attendre(1300);
    await S.photo('decouvrir-sujet', 'Découvrir : un sujet ouvert, sa scène et son texte');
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

  { id: 'connexion', titre: 'Espace membre', gps: false, async jouer(S) {
    await S.accueil(); await S.compte();
    await S.photo('membre', 'Espace membre : se connecter');
    await S.$('#accMail').fill('nora'); await S.$('#accSend').click(); await S.$('#accBody .accMsg').waitFor();
    await S.photo('membre-adresse', 'Adresse refusée');
    await S.$('#accMail').fill('nora@exemple.fr'); await S.$('#accSend').click(); await S.$('#accCode').waitFor();
    await S.photo('membre-code', 'Code envoyé par e-mail');
    await S.$('#accCode').fill('000000'); await S.$('#accBody .accMsg').waitFor();
    await S.photo('membre-code-faux', 'Code refusé');
    await S.avancer(61e3); await S.attendre(1300); await S.$('#accRe').click(); await S.$('#accBody .accMsg.ok').waitFor();
    await S.photo('membre-code-renvoye', 'Nouveau code envoyé');
    await S.$('#accCode').fill(S.CODE); await S.$('#accLater').waitFor();
    await S.photo('membre-face-id', 'Bienvenue : activer Face ID');
    await S.$('#accAddPk').click(); await S.$('#accBody .accMsg').waitFor();
    await S.photo('membre-face-id-annule', 'Face ID : opération annulée');
    await S.$('#accLater').click(); await S.$('#accMP').waitFor();
    await S.photo('compte-nouveau', 'Mon compte, nouveau membre');
    await S.$('#accMP').click(); await S.$('#mp .mpVide').waitFor(); await S.attendre(800);
    await S.photo('historique-vide', 'Historique sans partie');
    await S.$('#mpStats').click(); await S.$('#stBody .stVide').waitFor(); await S.attendre(900);
    await S.photo('statistiques-vide', 'Statistiques sans partie');
    await S.$('#stX').click(); await S.$('#mpX').click(); await S.attendre(400);
    await S.photo('accueil-nouveau-membre', 'Accueil, nouveau membre');
  } },

  { id: 'compte', titre: 'Mon compte', gps: false, compte: 'camille', async jouer(S) {
    await S.accueil(); await dernierePartie(S);
    await S.photo('accueil-membre', 'Accueil, membre connecté');
    await S.compte();
    await S.photos('compte', 'Mon compte', '#acc');
    await S.$('#accPs').click(); await S.$('#accPseudo').waitFor();
    await S.photo('compte-pseudo', 'Pseudo');
    await S.$('#accPseudo').fill(''); await S.$('#accPsOk').click(); await S.$('#accBody .accMsg').waitFor();
    await S.photo('compte-pseudo-vide', 'Pseudo : champ vide');
    await S.$('#accHome').click();
    await S.$('#accSty').click(); await S.$('#accBody .accStyR').first().waitFor(); await S.attendre(700);
    await S.photo('compte-style', 'Style de la carte');
    await S.$('#accX').click(); await S.$('#accBug').click(); await S.$('#accBugT').waitFor();
    await S.photo('signaler', 'Signaler un problème');
    await S.$('#accBugOk').click(); await S.$('#accBody .accMsg').waitFor();
    await S.photo('signaler-vide', 'Signaler un problème : rien d’écrit');
    await S.$('#accCtb').click(); await S.$('#accDemo').waitFor(); await S.attendre(500);
    await S.photo('contributeur', 'Devenir contributeur');
    await S.$('#accBody [data-dm="1"]').click(); await S.attendre(700);
    await S.photo('contributeur-2', 'Devenir contributeur : le relevé');
    await S.$('#accBody [data-dm="2"]').click(); await S.attendre(700);
    await S.photo('contributeur-3', 'Devenir contributeur : la validation');
    await S.$('#accCtbOk').click(); await S.$('#accBody .accCtbW').waitFor();
    await S.photo('contributeur-demande', 'Demande de contributeur envoyée');
    await S.$('#accHome').click(); await S.$('#accBug').click();
    await S.$('#accBugT').fill('Le chiffre du trou 7 est trop petit au soleil.'); await S.$('#accBugOk').click(); await S.$('#accBody .accMsg.ok').waitFor(); await S.defiler('#acc', 'bas');
    await S.photo('signaler-merci', 'Signalement envoyé');
    await S.$('#accDel').click(); await S.$('#accDelTx').waitFor();
    await S.photo('supprimer-compte', 'Supprimer mon compte');
    await S.$('#accDelNo').click();
    await S.$('#accMP').click(); await S.$('#mp .mpCard').first().waitFor(); await S.attendre(400);
    await S.photo('historique', 'Historique des parties');
    await S.$('#mp .mpCard').first().click(); await S.$('#mp .mpRow').first().waitFor(); await S.attendre(400);
    await S.photos('historique-partie', 'Une partie, trou par trou', '#mp');
    await S.$('#mpDelA').click(); await S.$('#mpDelNo').waitFor();
    await S.photo('historique-supprimer', 'Supprimer une partie');
    await S.$('#mpDelNo').click(); await S.$('#mpBack').click();
    await S.$('#mpStats').click(); await S.$('#stAboB').waitFor(); await S.attendre(500); await S.$('#stAboB').click();
    await S.photo('statistiques-apercu', 'Statistiques : aperçu du membre');
    await S.$('#stX').click(); await S.$('#mpX').click(); await S.attendre(300);
    // le mot à taper pour confirmer est lu dans la page : il change avec la langue
    await S.compte(); await S.$('#accDel').click();
    await S.$('#accDelTx').fill((await S.$('#accBody .accTxt b').textContent()).trim()); await S.$('#accDelOk').click(); await S.$('#accMail').waitFor();
    await S.photo('compte-supprime', 'Compte supprimé');
  } },

  { id: 'abonne', titre: 'Historique et statistiques', gps: false, compte: 'alex', async jouer(S) {
    await S.accueil(); await dernierePartie(S);
    await S.page.evaluate(() => import('./mesparties.js').then(m => m.ouvrir()));   // l'accueil « La ligne » n'a plus de ligne « Ton jeu » : l'historique s'ouvre par l'espace membre await S.$('#mp .mpCard').first().waitFor(); await S.attendre(400);
    await S.photos('historique-abonne', 'Historique d’un abonné', '#mp');
    await S.$('#mp .mpCard').first().click(); await S.$('#mp .mpRow').first().waitFor(); await S.attendre(400);
    await S.photos('historique-partie-clubs', 'Une partie, club par club', '#mp');
    await S.defiler('#mp', 'haut'); await S.$('#mp .mpRow').first().click();
    await S.page.waitForFunction(() => document.body.classList.contains('review'), null, { timeout: 90000 }); await S.attendre(2500);
    await S.photo('revoir-trou', 'Revoir un trou sur la carte');
    await S.$('#revBack').click(); await S.$('#mp .mpRow').first().waitFor({ timeout: 60000 });
    await S.$('#mpBack').click(); await S.$('#mpStats').click(); await S.$('#stBody .stL').first().waitFor({ timeout: 30000 }); await S.attendre(600);
    await S.photos('statistiques-resume', 'Statistiques : résumé', '#st');
    for (const [t, nom, titre] of [['clu', 'clubs', 'Statistiques : clubs'], ['tro', 'trous', 'Statistiques : trous'], ['evo', 'evolution', 'Statistiques : évolution']]) {
      await S.$(`#st .stTab[data-t="${t}"]`).click(); await S.attendre(700);
      await S.photos('statistiques-' + nom, titre, '#st');
    }
    await S.defiler('#st', 'haut'); await S.page.evaluate(() => document.querySelector('#stBody [data-pt]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))); await S.attendre(400);
    await S.photo('statistiques-evolution-point', 'Statistiques : une partie sur la courbe');
    await S.$('#stBody [data-pc]').first().click(); await S.attendre(400);
    await S.photo('statistiques-parcours', 'Statistiques : choisir un parcours');
  } },

  { id: 'clubs', titre: 'Pendant la partie', compte: 'alex', async jouer(S) {
    await S.gps('phare', 1, 0);
    await S.parcours('phare'); await S.partie(); await S.attendre(1200);
    await S.gps('phare', 1, 215, 8); await S.avancer(4 * 6e4); await S.marquer(); await S.attendre(5300);
    await S.page.evaluate(() => window.TEE_NAV.go({ ...window.TEE_NAV.snap(), t: 'shot0' })); await S.$('#shotClubs .g [data-k]').first().waitFor();
    await S.photo('partie-club', 'Le club d’un coup (abonné)');
    await S.$('#shotClubs .g [data-k="DR"]').click(); await S.attendre(400);
    await S.photo('partie-club-choisi', 'Le club choisi');
  } },

  { id: 'vip', titre: 'VIP contributeur', compte: 'sam', async jouer(S) {
    await S.gps('phare', 1, 0);
    await S.accueil(); await S.$('#vipA').waitFor({ state: 'visible', timeout: 15000 }); await S.attendre(400);
    await S.photo('vip-annonce', 'Annonce du statut VIP contributeur');
    await S.$('#vALater').click(); await S.$('#pickVip .vBand').waitFor();
    await S.photo('vip-accueil', 'Accueil : des relevés ont reçu une réponse');
    await S.$('#pickVip .vBand').click(); await S.$('#vipM .vRow').first().waitFor(); await S.attendre(400);
    await S.photos('vip-releves', 'Mes relevés', '#vipM');
    await S.$('#vMX').click(); await S.compte();
    await S.photo('vip-compte', 'Mon compte d’un VIP contributeur');
    await S.$('#accX').click();
    await S.parcours('phare'); await S.partie(); await S.attendre(1200);
    await S.gps('phare', 1, -4, 2, 3);
    await S.menu('edit'); await S.$('#vGo').waitFor(); await S.attendre(1200);
    await S.photo('edition', 'Édition : choisir le repère');
    await S.$('#vipSh [data-g="depart"]').first().click(); await S.attendre(1200);
    await S.photo('edition-depart', 'Édition : un départ');
    await S.$('#vipSh [data-g="drapeau"]').click(); await S.attendre(600);
    // le relevé dure vingt secondes : le téléphone donne quelques positions, puis l'heure avance
    await S.$('#vGo').click(); await S.attendre(600);
    for (const [s, o] of [[-4.4, 2.3], [-3.7, 1.8], [-4.2, 2.1], [-3.9, 2.4]]) await S.gps('phare', 1, s, o, 3);
    await S.avancer(12000); await S.attendre(900);
    await S.photo('edition-mesure', 'Édition : relevé en cours');
    await S.avancer(9000); await S.$('#vSend').waitFor(); await S.attendre(900);
    await S.photo('edition-resultat', 'Édition : relevé terminé');
    await S.$('#vSend').click(); await S.$('#vFin').waitFor();
    await S.photo('edition-envoye', 'Édition : relevé envoyé');
    await S.$('#vFin').click(); await S.attendre(500);
    await S.menu('edit'); await S.$('#vGo').click(); await S.attendre(600);
    for (const [s, o] of [[-4.4, 2.3], [-9, 7], [2, -6], [-7, -5]]) await S.gps('phare', 1, s, o, 24);
    await S.avancer(21000); await S.$('#vRe').waitFor(); await S.attendre(700);
    await S.photo('edition-imprecis', 'Édition : relevé trop imprécis');
  } },

  { id: 'master', titre: 'Espace master', compte: 'master', async jouer(S) {
    await S.gps('phare', 1, 0);
    await S.accueil(); await S.$('#pickVip .vBand').waitFor({ timeout: 15000 });
    await S.photo('master-accueil', 'Accueil du master : relevés à valider');
    await S.compte();
    await S.photo('master-compte', 'Mon compte du master');
    await S.$('#accVM').click(); await S.$('#vipM [data-r]').first().waitFor(); await S.attendre(1800);
    await S.photos('master-demandes', 'Demandes de relevés', '#vipM');
    await S.defiler('#vipM', 'haut'); await S.$('#vipM [data-r]').first().click(); await S.$('#vVal').waitFor(); await S.attendre(1500);
    await S.photo('master-demande', 'Une demande de relevé');
    await S.$('#vRef').click(); await S.$('#vRfT').waitFor(); await S.$('#vipM [data-rs]').first().click(); await S.attendre(300);
    await S.photo('master-refuser', 'Refuser un relevé');
    await S.$('#vRfNo').click(); await S.$('#vDB').click();
    await S.$('#vipM [data-r="4"]').click(); await S.$('#vDB').waitFor(); await S.attendre(1500);
    await S.photo('master-releve-refuse', 'Un relevé déjà refusé');
    await S.$('#vDB').click();
    await S.$('#vipM [data-t="ret"]').click(); await S.$('#vipM .vRet').first().waitFor();
    await S.photo('master-retours', 'Retours des joueurs');
    await S.$('#vipM [data-t="cpt"]').click(); await S.$('#vipM .vCand').first().waitFor();
    await S.photos('master-joueurs', 'Joueurs et candidatures', '#vipM');
    await S.$('#vipM [data-sw]:not(.on)').first().click(); await S.$('#vCfOk').waitFor();
    await S.photo('master-nommer', 'Nommer un VIP contributeur');
    await S.$('#vCfNo').click(); await S.$('#vipM [data-sw].on').first().click(); await S.$('#vCfOk').waitFor();
    await S.photo('master-retirer', 'Retirer le statut');
    await S.$('#vCfNo').click(); await S.$('#vQ').fill('zzz'); await S.$('#vipM .vEmpty').waitFor();
    await S.photo('master-recherche-vide', 'Recherche d’un joueur sans résultat');
    await S.$('#vMX').click(); await S.$('#accX').click().catch(() => {});
    // en partie : le master peut poser un repère à la main, sans GPS
    await S.parcours('phare'); await S.partie(); await S.attendre(1200);
    await S.menu('edit'); await S.$('#vGo').click(); await S.$('#vipSh [data-m="main"]').click(); await S.attendre(1200);
    await S.photo('edition-main', 'Édition à la main (master)');
    await S.$('#vPose').click(); await S.$('#vSend').waitFor(); await S.attendre(900);
    await S.photo('edition-main-resultat', 'Édition à la main : emplacement choisi');
    await S.$('#vSend').click(); await S.$('#vFin').waitFor();
    await S.photo('edition-applique', 'Édition : appliqué');
  } },
];

// accueil d'un joueur connecté : l'accueil « La ligne » n'affiche plus sa dernière partie ; on laisse le temps au compte de se relire sur le serveur
async function dernierePartie(S) {
  await S.attendre(1500);
}
