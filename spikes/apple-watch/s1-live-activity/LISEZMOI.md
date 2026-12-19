# Spike S1 · Live Activity lancée depuis l'app

**Prototype jetable.** But : vérifier qu'on peut piloter une Live Activity (l'encart de la partie sur l'écran verrouillé, repris tout seul sur la montre) depuis notre web app sans étape de build. Ce prototype ne modifie **aucun fichier de la web app**. Un petit script glissé par le natif lit la partie quand l'app l'enregistre.

Ce qu'on vérifie :
1. Le plugin local `TeeNatif` est-il joignable depuis le JavaScript, sans `npm` ni build ? Si oui, par quelle voie ?
2. La Live Activity démarre-t-elle au premier COUP, change-t-elle à chaque coup et à chaque trou, et se termine-t-elle en fin de partie ?
3. Apparaît-elle dans la Smart Stack de la montre, sans appli montre ?
4. Que se passe-t-il quand l'iPhone est verrouillé dans la poche ?

Durée : environ 30 min d'installation, puis 3 trous sur le parcours.

---

## 1. Récupérer le prototype (Terminal)

```
cd teeline
git fetch
git checkout watch/s1-live-activity
npm install
npm run ios
```

Xcode s'ouvre sur le projet.

## 2. Ajouter la « cible » des widgets (une seule fois)

1. Dans Xcode : menu **File › New › Target…**
2. En haut, choisir **iOS**, puis **Widget Extension**, puis **Next**.
3. **Product Name** : `TeeLineWidgets`
   - **Team** : ton équipe (celle du compte à 99 €).
   - Cocher **Include Live Activity**.
   - Décocher **Include Control** et **Include Configuration App Intent** s'ils sont là.
4. **Finish**. Si Xcode propose « Activate "TeeLineWidgetsExtension" scheme? », répondre **Cancel** pour garder le schéma App.

## 3. Remplacer les fichiers d'exemple par les nôtres

1. À gauche, ouvrir le dossier jaune **TeeLineWidgets** créé par Xcode.
2. Sélectionner tous les fichiers `.swift` de ce dossier (par exemple `TeeLineWidgets.swift`, `TeeLineWidgetsBundle.swift`, `TeeLineWidgetsLiveActivity.swift`). Clic droit, **Delete**, puis **Move to Trash**. Garder `Assets.xcassets` et `Info.plist`.
3. Dans le Finder, ouvrir `teeline/spikes/apple-watch/s1-live-activity/`.
4. Glisser **les 2 fichiers** de `TeeLineWidgets/` sur le dossier jaune **TeeLineWidgets** dans Xcode. Dans la fenêtre qui s'ouvre :
   - Action : **Copy files to destination**.
   - Targets : cocher **TeeLineWidgetsExtension** seulement.
5. Glisser **les 2 fichiers** de `App/` (`MonControleur.swift`, `TeeNatifPlugin.swift`) sur le dossier jaune **App**. Cette fois, cocher la cible **App** seulement.
6. Glisser `Commun/TeePartieAttributs.swift` sur le dossier jaune **App**. Cocher **les deux cibles**, **App** et **TeeLineWidgetsExtension**.

## 4. Trois réglages

1. **Version d'iOS de l'extension** : clic sur l'icône bleue **App** tout en haut à gauche, puis, dans la liste TARGETS, **TeeLineWidgetsExtension**. Onglet **General**, **Minimum Deployments** : **iOS 18.0**.
2. **Autoriser les Live Activities** : dans TARGETS, choisir **App**, onglet **Info**. Survoler une ligne, cliquer **+**, taper `Supports Live Activities`, valeur **YES**.
3. **Notre contrôleur** :
   - Ouvrir `App › Main` (le fichier `Main.storyboard`).
   - Dans la colonne de gauche du storyboard, cliquer sur **Bridge View Controller**.
   - À droite, ouvrir le 4e onglet (Identity inspector). Dans **Custom Class** :
     - **Class** : taper `MonControleur` ;
     - **Module** : choisir **App**, ou cocher « Inherit Module From Target ».

Vérifier aussi l'onglet **Signing & Capabilities** des deux cibles, **App** et **TeeLineWidgetsExtension** : même **Team** (l'équipe payante).

## 5. Lancer sur l'iPhone

En haut de Xcode : schéma **App**, ton iPhone, puis **▶**.

Sur l'iPhone, vérifier dans **Réglages › Tee Line** que **Activités en direct** est activé.

## 6. Essai à la maison (5 minutes)

1. Ouvrir Tee Line, choisir un parcours, lancer une **nouvelle partie**.
2. Hors du golf, l'app est en mode démo : toucher la carte pour placer la balle, puis **COUP**.
3. Verrouiller l'iPhone : l'encart **TROU · PAR · COUPS · SCORE** doit être sur l'écran verrouillé.
4. Sur la montre, depuis le cadran, tourner la couronne vers le haut (Smart Stack) : l'encart doit y être, en petit.
5. Finir un trou (appui long sur COUP), passer au trou suivant : le trou et le score doivent changer.

## 7. Sur le parcours (3 trous)

Jouer 3 trous normalement avec l'app. Noter :
- l'écran verrouillé et la montre suivent-ils chaque coup ?
- combien de temps entre le COUP et l'affichage sur la montre ?
- après quelques minutes iPhone verrouillé en poche, l'encart est-il encore là ? Change-t-il ? (Normalement non : la vue web dort, c'est le risque R4 du plan.)
- s'il y a un souci : une capture d'écran suffit.

## 8. Si quelque chose ne marche pas

- **Erreur de compilation dans Xcode** : copie-moi le message rouge (ou une capture).
- **Rien sur l'écran verrouillé** : sur le Mac, ouvrir Safari, **Réglages › Avancées**, cocher « Afficher les fonctionnalités pour les développeurs web ». Puis, iPhone branché et Tee Line ouvert : menu **Développement › (ton iPhone) › Tee Line**. Dans la console, taper `teeNatifJournal` et m'envoyer ce qui s'affiche.

## Revenir à l'app normale

Rien n'est envoyé sur GitHub pendant cet essai. Quand le prototype aura répondu à ses questions, je te donnerai la commande pour remettre ton dossier `teeline` comme avant.

---

## Fichiers

| Fichier | Cible Xcode | Rôle |
|---|---|---|
| `Commun/TeePartieAttributs.swift` | App + TeeLineWidgetsExtension | Ce que la Live Activity affiche (trou, par, coups, score). |
| `App/TeeNatifPlugin.swift` | App | Plugin Capacitor local : `liveMaj`, `liveFin`, `liveEtat`. |
| `App/MonControleur.swift` | App | Enregistre le plugin, glisse le script « espion » qui lit `golf….partie.v1`. |
| `TeeLineWidgets/TeeLineWidgetsBundle.swift` | TeeLineWidgetsExtension | Point d'entrée de l'extension. |
| `TeeLineWidgets/TeePartieLive.swift` | TeeLineWidgetsExtension | Dessin : écran verrouillé, île dynamique, Smart Stack de la montre. |

Limites connues du prototype :
- Le style est provisoire (police système à chasse fixe, pas encore IBM Plex) ; le vrai sera choisi parmi les pistes α, β, γ.
- Pas de distance au drapeau (elle n'est pas dans la partie enregistrée).
- Le par des trous est recopié dans le script (copie de `parcours.js`).
- Code écrit sans pouvoir le compiler ici (pas de Mac de mon côté) : des petites erreurs de compilation sont possibles, je les corrige sur ton message.
