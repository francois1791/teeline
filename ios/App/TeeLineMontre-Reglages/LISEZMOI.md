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
- des capteurs qui se taisent, avec ou sans erreur, sont relancés.

Construire (Xcode, une fois les profils présents sur le Mac) :

```
npm install && node outils/www.mjs && npx cap sync ios && node outils/ios-reglages.mjs
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' -derivedDataPath build/dd DEVELOPMENT_TEAM=… CURRENT_PROJECT_VERSION=… build
```
