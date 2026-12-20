# Étape É1 · Le bloc de l'écran verrouillé (prototype)

Choix de francois le 20/12 : **le bloc informe, il ne fait rien d'autre**. Pas de bouton dedans ; le toucher ouvre Tee Line.
Dessin choisi sur le canvas (planche WIDGET-choix : bloc 3, vent en mots, île C) ; référence : `/mnt/project-files/maquette-3d/widget-lecture/widget-choisi.jpg`. La montre est mise de côté pour l'instant.

## Ce qu'il affiche

- La **distance au drapeau** en grand (un tiret au-delà de 999 m), le **nombre de coups**, le **vent** en km/h avec son sens en mots (de face, de dos, de gauche, de droite) par rapport à la ligne joueur → drapeau.
- Police IBM Plex Mono Medium, livrée dans l'extension (`TeeLineWidgets/IBMPlexMono-Medium.ttf`, licence SIL OFL).
- Une seule partie à la fois : la plus récente qui n'est pas finie.
- **Bouton Action** (facultatif) : raccourci « Marquer la balle » (Réglages › Bouton Action › Raccourci › Tee Line). Le coup est rangé dans la partie au retour dans l'app.

## Comment c'est fait

- `Commun/TeePartieAttributs.swift` (dans les deux cibles) : l'état du bloc, `TeeJeu` (position en continu, coups en attente), le geste du bouton Action.
- `App/TeeNatifPlugin.swift` : le pont appelé par la page (`liveMaj`, `liveFin`, `prendre`), un appel après l'autre.
- `App/MonControleur.swift` : le script espion (aucun fichier web modifié), le raccourci du bouton Action, la réception des fichiers de la montre.
- `TeeLineWidgets/` : le dessin du bloc.
- Installation : `node spikes/apple-watch/s2-enregistreur/installer.mjs`.

## Limites connues

- La position est suivie en continu pendant la partie (pastille bleue) : effet sur la batterie à mesurer.
- La distance est celle de l'iPhone : s'il est dans le sac, c'est la distance du sac au drapeau.
- Le vent n'apparaît que si l'app l'a relevé dans les 3 dernières heures.
- Drapeaux déplacés par un contributeur : pas pris en compte par le bloc.
