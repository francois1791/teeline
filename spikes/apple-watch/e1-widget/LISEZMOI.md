# Étape É1 · Le bloc de l'écran verrouillé « Marquer la balle » (prototype)

D'après la planche **COUP-5-sans-app** du canvas. Code **non compilé** par Claude (pas de Mac) : envoyer une capture s'il y a du rouge.

## Ce que ça fait

- **Partie sombre** : la distance au drapeau. Un toucher marque la balle à l'endroit où est l'iPhone ; la partie se remplit pendant 5 secondes ; un second toucher pendant ce temps annule.
- **Partie verte (drapeau)** : la balle est dans le trou. Le bloc affiche le résultat du trou ; un toucher sur la partie sombre passe au trou suivant.
- **Bouton Action** : raccourci « Marquer la balle » (Réglages › Bouton Action › Raccourci › Tee Line).
- Les coups marqués hors de l'app sont gardés par l'iPhone, puis rangés dans la partie dès que l'app revient à l'écran (la page se recharge une fois).

## Comment c'est fait

- `Commun/TeePartieAttributs.swift` (dans les deux cibles) : l'état du bloc, `TeeJeu` (position en continu, gestes en attente), les deux gestes.
- `App/TeeNatifPlugin.swift` : le pont appelé par la page (`liveMaj`, `liveFin`, `prendre`).
- `App/MonControleur.swift` : le script espion (aucun fichier web modifié), le raccourci du bouton Action, la réception des fichiers de la montre.
- `TeeLineWidgets/` : le dessin du bloc.
- Installation : `node spikes/apple-watch/s2-enregistreur/installer.mjs` (copie les fichiers, ajoute la position en arrière-plan à Info.plist).

## Limites connues, à essayer

- Un bouton de bloc n'agit que si l'iPhone est déverrouillé (Face ID). Lunettes de soleil, casquette : à essayer.
- Bouton Action téléphone verrouillé, app fermée : pas garanti par la documentation d'Apple.
- La position est suivie en continu pendant la partie (pastille bleue en haut de l'écran) : effet sur la batterie à mesurer.
- La position est celle de l'iPhone : s'il est dans le sac, c'est la position du sac.
- Drapeaux déplacés par un contributeur : pas pris en compte par le bloc (il lit le drapeau du fichier du parcours).
