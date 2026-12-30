# Practice, l'app d'essai du téléphone en poche

**Pour l'iPhone de francois seulement. Ne pas fusionner dans main.** Demandée le 29 décembre 2026 : savoir si l'iPhone, verrouillé dans la poche avant,
reconnaît les swings au practice avec ses capteurs de mouvement, sans micro. La montre sert de référence.

App à part (`fr.fls.practice.essai`) : la poser ne touche ni à « Tee Line » ni à l'Enregistreur de la montre.

- `Practice/Regle.swift` : la règle 0. Écrite d'après des études du bassin, essayée seulement sur des mouvements inventés. À régler sur la première séance.
- `Practice/Enregistrement.swift` : garde toutes les mesures (100 par seconde, 16 Mo par heure) et le journal ; le format des fichiers est en tête.
- `Practice/Faux.swift` : mouvements inventés pour le simulateur (variable `ESSAI`).
- `outils/essai/main.swift` : essaie la règle. `outils/comparer.py` : le téléphone contre la montre, balle par balle.
- `.github/workflows/practice-iphone.yml` : essaie la règle, construit l'app, photographie ses écrans. Part à chaque envoi sur la branche.

Écran verrouillé, iOS arrête les capteurs d'une app qui dort. La localisation en arrière-plan, au réglage le plus grossier, la tient éveillée ; la position n'est pas écrite.
Apple n'accepte pas la localisation pour ce seul usage : une app destinée à l'App Store devrait ouvrir une séance de sport (`HKWorkoutSession`, iPhone depuis iOS 26).

## Poser (Mac et iPhone de francois, avec son accord)

```
export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
xcodebuild -project practice-iphone/Practice.xcodeproj -scheme Practice -configuration Release -destination 'generic/platform=iOS' \
  -derivedDataPath build/practice DEVELOPMENT_TEAM=… -allowProvisioningUpdates build
xcrun devicectl device install app --device <iPhone> build/practice/Build/Products/Release-iphoneos/Practice.app
```
Première fois : le nouvel identifiant est inscrit au compte Apple Developer, d'où `-allowProvisioningUpdates`.

## Lire une séance

```
xcrun devicectl device copy from --device <iPhone> --domain-type appDataContainer --domain-identifier fr.fls.practice.essai --source Documents --destination <dossier neuf>
python3 practice-iphone/outils/comparer.py <poche-…> <seance-… de la montre> --regler --details details.csv
```

## La première séance (environ 25 minutes)

1. iPhone : Practice, choisir la poche, Commencer, verrouiller, poche avant. Montre : « 30 balles », au fer 7.
2. Vingt balles normales. Puis dix balles, avec un swing à vide avant chacune. Une réponse par balle sur la montre.
3. Deux minutes à marcher, se retourner, se baisser, s'asseoir, sans taper : le téléphone ne doit rien compter.
4. Montre : « 30 approches », une quinzaine à 20 ou 30 m. C'est là que le corps tourne le moins.
5. iPhone : Terminer, le nombre de balles, Enregistrer. Arrêter la montre.
