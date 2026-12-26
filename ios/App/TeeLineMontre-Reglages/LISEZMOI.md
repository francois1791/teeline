# L'Enregistreur de la montre, dans « Tee Line »

**Pour l'iPhone et la montre de francois seulement. Ne pas fusionner dans main** : la version 1.0 de l'App Store est une app d'iPhone seule.

L'Enregistreur est l'outil de mesure de la montre (séance de golf, GPS, capteurs autour de chaque choc). Il vient de la branche
`watch/s2-enregistreur` ; ici il est posé sur l'app du jour, pour ne plus avoir à choisir entre « Tee Line » à jour et l'Enregistreur.

- iOS retire l'app de la montre dès que « Tee Line » (`fr.fls.teeline`) est réinstallée sans elle. C'est arrivé le 22 décembre.
  Tant que francois enregistre des coups, « Tee Line » se construit donc depuis cette branche, jamais depuis main.
- Cible « TeeLineMontre Watch App », `fr.fls.teeline.watchkitapp`, nom sur la montre : Enregistreur. Mêmes réglages que la cible créée par Xcode dans `~/teeline`.
- `App/PontMontre.swift` reçoit les fichiers de la montre, même si l'app est fermée : Fichiers › Sur mon iPhone › Tee Line › Montre › seance-….

Ce qui change par rapport à la branche `watch/s2-enregistreur` :
- le rythme des capteurs s'affiche au bout de 5 secondes (environ 800 / 200 Hz), et non plus au bout de 5 minutes ;
- des capteurs qui se taisent, avec ou sans erreur, sont relancés ;
- plus aucun temps mort après un choc (`Extraits.swift`) : avant, prendre la montre pouvait cacher le vrai coup pendant 3 secondes. Le mouvement est gardé jusqu'au bout de l'extrait ;
- trois façons de démarrer (`Fiche.swift`) : Practice (la montre dit quoi faire à chaque bloc), Putt à la maison, Sans fiche. Au putt et aux petites approches,
  tout est enregistré sans attendre un choc (`suite` au lieu de `cand` dans le journal, morceaux de 10 s bout à bout dans capteurs.bin). Pas de GPS au putt ;
- un extrait commence 2,5 s avant le premier choc (1,5 s avant) : la montée entière, même lente ;
- deux compteurs à l'écran : CHOCS (tout ce qui dépasse 3 g, c'est ce qui est gardé) et SWINGS (dedans, le poignet reste au-dessus de 600 °/s pendant 0,2 s) ;
- un fichier que l'iPhone n'a pas reçu repart tout seul à l'ouverture suivante. `Documents/envoi.txt` (montre) et `Montre/pont.txt` (iPhone) disent ce que chacun voit de l'autre.

Les tests au golf (24 décembre, fiche 3) :
- quatre programmes de plus (`Fiche.swift`) : Putt au golf, Approches, Balle ou tapis, Centre de la face. Après chaque balle, la montre pose une question, un toucher répond ;
- le son de chaque coup (`Micro.swift`, `Sons.swift`), dans ces programmes et au putt à la maison. Seul le son autour d'un choc net est gardé, le reste s'efface au bout de 20 secondes.
  Le micro ne passe jamais avant les capteurs : refusé, coupé ou en panne, le reste continue. S'il a fait tomber l'app en démarrant, il ne redémarre pas tout seul ;
- chaque programme commence par trois claquements de mains : la montre compare l'heure du choc et celle du bruit, et dit tout de suite si le son est bien calé ;
- « Je putte », pendant une séance sans fiche : tout est gardé pendant 4 minutes, putts compris ;
- la montre reconnaît chaque frappe (`Extraits.swift`, 124 balles sur 125 le 24 décembre au matin) : un choc net, le bras en bas, juste après un geste rapide.

« 30 balles » et toutes les mesures de la montre (26 décembre, fiche 4) :
- « 30 balles » : un seul club, choisi au départ, et une réponse par balle (Bonne, Moyenne, Grattée, Topée). « Changer de club » ou « Autre série » recommence avec un autre ;
- le son dans tous les programmes, « Practice complet » et « Sans fiche » compris. « Réécouter » joue le dernier coup dans le haut-parleur de la montre ;
- le cœur, la boussole, l'altitude et la marche (`Appoint.swift`), écrits dans le journal quand ils changent. Refusés ou absents, la séance continue sans eux.
  Lire le cœur demande une autorisation de plus, une fois, au premier départ.

« Mes balles » (26 décembre au soir, règles 1, figées dans `Compte.swift`) :
- la montre propose une frappe (la règle de `Extraits.swift`, inchangée), le son décide : balle si son niveau atteint 63 + 10·log10(rotation ÷ 1000), sinon swing d'essai.
  De 1,5 dB sous ce seuil à 3 dB au-dessus : comptée, « à confirmer ». Sans son : comptée, et l'écran dit que le compte est moins sûr ;
- l'écran ne montre que le nombre de balles, et −1 / +1 pour corriger. Les putts ne sont pas comptés ;
- « Mes balles » n'écrit aucun son : il est jugé puis il s'efface. « Mes balles, test » le garde, pour nos vérifications.

Le journal (`journal.csv` : heure, genre, valeurs), ce qui est nouveau :

| Genre | Valeurs |
|---|---|
| `club` | « 30 balles » : numéro de la série, club |
| `note` | bloc, numéro de la balle, rang de la réponse (à partir de 1 ; 0 : la dernière réponse est effacée), la réponse, 1 si la fiche demandait un essai avant |
| `frappe` | numéro de l'extrait, instant, saut entre deux mesures (g) |
| `son` | rang de la première valeur dans `sons.wav`, nombre de valeurs, instant de la première, valeurs par seconde, la plus forte (32 767 : saturé), instant du premier choc |
| `compte` | numéro de l'extrait, instant, avis (balle, confirmer, essai, muet), force du bruit (dB), écart au seuil (dB), rotation (°/s) |
| `correction` | 1 ou -1, le nouveau compte, `ajoutee` ou l'instant de la balle retirée |
| `coeur` | battements par minute, âge de la mesure (s) |
| `cap` | la boussole : cap magnétique, cap vrai (négatif : inconnu), précision (degrés), champ x, y, z. Quatre lignes par seconde au plus |
| `alt` | mètres depuis le départ, pression (kPa) |
| `marche` | arret, marche, course, velo, voiture ou inconnu, puis la confiance (0 à 2) |
| `pas` | pas, mètres, pas par seconde, depuis le départ |
| `horloge` | la montre, la dernière mesure des capteurs, la dernière valeur du micro : la même horloge, qui s'arrête quand la montre dort |

Tous les instants sont en secondes, à l'horloge des capteurs. Dans un simulateur, `Faux.swift` invente des coups et leur bruit : `SIMCTL_CHILD_ESSAI=contact:6:5` ouvre
la fiche « contact » au bloc 6 avec 5 réponses déjà données, `SIMCTL_CHILD_ARRET=45` arrête la séance au bout de 45 secondes. `essai/ecrans.sh` s'en sert pour
photographier tous les écrans, sur la petite et la grande montre, et jouer deux séances entières.

Essai de la capture, sur un Mac, sans la montre (séances inventées et vrais fichiers) : la commande est en tête de `essai/main.swift`.

Construire (Xcode, une fois les profils présents sur le Mac) :

```
npm install && node outils/www.mjs && npx cap sync ios && node outils/ios-reglages.mjs
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' -derivedDataPath build/dd DEVELOPMENT_TEAM=… CURRENT_PROJECT_VERSION=… build
```
