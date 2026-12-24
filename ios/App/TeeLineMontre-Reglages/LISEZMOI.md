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

Essai de la capture, sur un Mac, sans la montre (séances inventées et vrais fichiers) : la commande est en tête de `essai/main.swift`.

Construire (Xcode, une fois les profils présents sur le Mac) :

```
npm install && node outils/www.mjs && npx cap sync ios && node outils/ios-reglages.mjs
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' -derivedDataPath build/dd DEVELOPMENT_TEAM=… CURRENT_PROJECT_VERSION=… build
```
