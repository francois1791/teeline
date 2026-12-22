# Tee Line sur iPhone (Capacitor)

L'app iPhone emballe l'app web telle quelle : HTML, CSS, JavaScript et Three.js, toujours sans framework ni étape de build. Capacitor met ces fichiers dans une vraie app iPhone. Le dossier `ios/` contient le projet Xcode.

## Une seule fois, sur le Mac

1. Installer **Xcode** depuis le Mac App Store, l'ouvrir une fois et accepter ce qu'il propose (licence, composants iOS).
2. Installer **Node.js** 22 ou plus récent (nodejs.org).
3. Dans le Terminal :

   ```
   git clone https://github.com/francois1791/teeline.git
   cd teeline
   npm install
   ```

## Essayer l'app sur l'iPhone

1. Dans le Terminal, dans le dossier `teeline` :

   ```
   npm run ios
   ```

   Cette commande prépare les fichiers de l'app, les copie dans le projet iPhone, puis ouvre Xcode.
2. Dans Xcode, à gauche, cliquer sur **App** (l'icône bleue), puis sur l'onglet **Signing & Capabilities**. Dans **Team**, choisir son identifiant Apple. Sans compte développeur payant, « Personal Team » suffit pour essayer : l'app reste 7 jours sur l'iPhone.
3. Brancher l'iPhone, le choisir en haut de la fenêtre Xcode, puis appuyer sur **▶**.
4. La première fois, sur l'iPhone :
   - activer le **Mode développeur** (Réglages, Confidentialité et sécurité, Mode développeur) ;
   - faire confiance au développeur (Réglages, Général, VPN et gestion de l'appareil).

Si le dossier a été copié sous son ancien nom (`golf-du-phare`), il marche toujours : GitHub fait suivre.

**Après un changement du code :** `git pull`, puis `npm run ios`, puis **▶** dans Xcode.

## À savoir

- `www/` n'est qu'une copie des fichiers de l'app, refaite à chaque `npm run ios`. La liste des fichiers vient de `sw.js` (`FILES`), seule liste à tenir à jour.
- **Parcours emportés, parcours téléchargés :** l'app n'emporte que les parcours de la liste `FILES`. Les autres sont téléchargés sur le site (teeline.eu) la première fois qu'on les ouvre, environ 3 Mo par parcours, puis gardés dans le téléphone : ils se rejouent ensuite sans réseau (`beta/fichiers.js`). Un parcours jamais ouvert a besoin de réseau une fois. Le téléphone peut effacer ces copies s'il manque de place : le parcours est alors téléchargé de nouveau.
- **App d'essai légère :** une app d'essai faite avec la bêta emporte tous les parcours (287 Mo pour 61 parcours). `node outils/www-leger.mjs`, lancé juste avant `npx cap sync`, n'y laisse que les parcours prévus dans `beta/bascule.py` (8 Mo). C'est aussi le moyen d'essayer le téléchargement sur l'iPhone.
- **Règle pour le site :** ne jamais changer le format d'un fichier de parcours déjà en ligne (`data-*.json`, `lidar/`, `traces/`) sans garder l'ancien. Les apps déjà installées continuent de le lire.
- **Revue Apple :** l'app marche dès l'installation sans rien télécharger (accueil, Le Phare). Elle ne télécharge que des données de carte, jamais de code.
- **Langue :** l'app s'ouvre dans la langue de l'iPhone, en français ou en anglais (un iPhone dans une autre langue reçoit l'anglais), et la ligne « Langue » des Réglages permet de changer. `npm run ios` déclare aussi les deux langues à iOS (`outils/ios-reglages.mjs`) : les fenêtres d'iOS dans l'app suivent alors la langue de l'iPhone, et la ligne « Langue » apparaît dans Réglages › Tee Line. La phrase de demande de position reste en français pour l'instant.
- **Connexion :** la connexion par code email marche dans l'app iPhone. Face ID (les clés d'accès) est lié à l'adresse du site : le bouton est caché dans l'app iPhone. Pour le rallumer, il faudra un nom de domaine à nous.
- **Identifiant de l'app :** `fr.fls.teeline` (choisi le 17 décembre). Il devient définitif dès que la fiche App Store est créée.
- **Icône :** l'icône actuelle est agrandie depuis la version 512 px. Pour l'App Store, il faudra un original en 1024 px.
- **Jeu à plusieurs :** il reste dans la branche `multijoueur`.
