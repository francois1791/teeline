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
2. Dans Xcode, à gauche, cliquer sur **App** (l'icône bleue), puis sur l'onglet **Signing & Capabilities**. Dans **Team**, choisir son identifiant Apple. Il faut le compte développeur payant : la connexion Apple n'existe pas pour une « Personal Team ».
3. Brancher l'iPhone, le choisir en haut de la fenêtre Xcode, puis appuyer sur **▶**.
4. La première fois, sur l'iPhone :
   - activer le **Mode développeur** (Réglages, Confidentialité et sécurité, Mode développeur) ;
   - faire confiance au développeur (Réglages, Général, VPN et gestion de l'appareil).

Si le dossier a été copié sous son ancien nom (`golf-du-phare`), il marche toujours : GitHub fait suivre.

**Après un changement du code :** `git pull`, puis `npm run ios`, puis **▶** dans Xcode.

## Ce que l'iPhone fait lui-même

L'écran de l'app est `TeeViewController.swift` : la page web de Capacitor, plus six choses. La page et le téléphone se parlent par `telephone.js`, que l'app ajoute avant la première ligne de chaque page ; le site ne le reçoit jamais.

- **La mémoire** (`Memoire.swift`) : la partie en cours, les favoris, le sac, les réglages et la connexion vivent dans la mémoire de la page (`localStorage`), qu'iOS peut effacer quand la place manque. L'app en garde une copie dans un fichier (`Library/Application Support/memoire.json`) et la connexion dans le trousseau. La page reste la référence ; elle envoie tout à chaque chargement, puis chaque changement. Un compte (`tee.memoire`) dit qui est le plus récent : si la page revient avec un compte plus petit, la copie prend sa place. Une app supprimée puis réinstallée s'ouvre sans l'ancien compte.
- **La vibration du trou** (`VibrationDuTrou.swift`) : dessinée avec Core Haptics. Elle ne se sent que sur un vrai iPhone, pas dans le simulateur.
- **La connexion Apple** (`ConnexionApple.swift`) : « Continuer avec Apple » ouvre la feuille d'Apple, qui reconnaît le joueur (Face ID) et rend un jeton signé ; Supabase le vérifie et ouvre le compte. On ne demande que l'adresse e-mail. Un joueur qui a déjà un compte avec cette adresse y arrive ; s'il la masque, Apple donne une adresse de relais et le compte est neuf. Deux réglages la rendent possible : le droit « Sign in with Apple » de l'app (`App.entitlements`, que Xcode déclare chez Apple en signant) et, dans Supabase (Authentication, Sign In / Providers, Apple), l'identifiant de l'app dans « Client IDs ». Quand un joueur supprime son compte, l'app lui dit où l'effacer aussi chez Apple : l'app ne garde aucun jeton d'Apple, elle ne peut pas le faire pour lui (note technique TN3194 d'Apple).
- **L'écran de lancement** (`LaunchScreen.storyboard`) : le papier et le trait de l'accueil, au point près. Il reste posé sur la page jusqu'à ce qu'elle dise que l'accueil est dessiné, cinq secondes au plus. La page attend pour cela de connaître la place de l'heure (`TeeTel.bords`) : iOS ne la lui donne que quelques images après sa première ligne, et le premier écran se dessinait trop haut. iOS garde en réserve l'ancien écran de lancement : après une mise à jour d'essai, supprimer l'app et redémarrer l'iPhone s'il montre encore l'ancien.
- **Le haut de la page reste net** : iOS 26 et plus floute ce qui passe sous l'heure, donc le bout du trait. L'effet est retiré (`topEdgeEffect`, dans `TeeViewController.swift`).
- **La place des boutons de l'iPad** : l'app est faite pour l'iPhone, mais un iPad l'ouvre aussi, dans une fenêtre de la taille d'un iPhone, et Apple l'essaie dessus. iOS y pose ses ronds : fermer, réduire et agrandir en haut à gauche, plein écran et paysage en bas à droite. L'app agrandit alors ses marges (`degagerLesRonds`, dans `TeeViewController.swift`) et la page se décale, comme elle le fait pour l'heure d'un iPhone. L'iPhone pliant, lui, donne ses marges tout seul (84 points à droite) : c'est la page qui les lit (`--gS`, `--dS`, voir le lot 146 dans `beta/LISEZMOI.md`).

## À savoir

- **iPhone acceptés :** iOS 16.4 au minimum, donc l'iPhone 8 et les suivants. Avant, la page ne comprend pas ses propres modules (« import map ») et reste vide.
- `www/` n'est qu'une copie des fichiers de l'app, refaite à chaque `npm run ios`. La liste des fichiers vient de `sw.js` (`FILES`), seule liste à tenir à jour. À la racine, `index.html` est la vitrine de teeline.eu : la page de l'app est `app.html`, que `outils/www.mjs` copie sous le nom `www/index.html`.
- **Liste des golfs :** `catalogue.json`. L'app emporte celle du jour où elle est construite, puis prend la plus récente sur teeline.eu (`beta/catalogue.js`). Ajouter un golf ne demande donc ni Xcode ni Apple. Une liste abîmée est refusée, la dernière bonne reste, même sans réseau.
- **Parcours emportés, parcours téléchargés :** l'app n'emporte que les parcours de la liste `FILES`. Les autres sont téléchargés sur le site (teeline.eu) la première fois qu'on les ouvre, environ 3 Mo par parcours, puis gardés dans le téléphone : ils se rejouent ensuite sans réseau (`beta/fichiers.js`). Un parcours jamais ouvert a besoin de réseau une fois. Le téléphone peut effacer ces copies s'il manque de place : le parcours est alors téléchargé de nouveau.
- **App d'essai légère :** une app d'essai faite avec la bêta emporte tous les parcours (287 Mo pour 61 parcours). `node outils/www-leger.mjs`, lancé juste avant `npx cap sync`, n'y laisse que les parcours prévus dans `beta/bascule.py` (8 Mo). C'est aussi le moyen d'essayer le téléchargement sur l'iPhone.
- **Règle pour le site :** ne jamais changer le format d'un fichier de parcours déjà en ligne (`data-*.json`, `lidar/`) ni de la liste des golfs (`catalogue.json`) sans garder l'ancien. Les apps déjà installées continuent de le lire.
- **Revue Apple :** l'app marche dès l'installation sans rien télécharger (accueil, Le Phare). Elle ne télécharge que des données de carte, jamais de code.
- **Langue :** l'app s'ouvre dans la langue de l'iPhone, en français, en anglais, en allemand, en espagnol ou en italien (un iPhone dans une autre langue reçoit l'anglais), et la ligne « Langue » des Réglages permet de changer. `npm run ios` déclare aussi ces langues à iOS (`outils/ios-reglages.mjs`) : les fenêtres d'iOS dans l'app suivent alors la langue de l'iPhone, et la ligne « Langue » apparaît dans Réglages › Tee Line. La phrase de demande de position existe dans les cinq langues (`ios/App/App/<code>.lproj/InfoPlist.strings`), inscrites dans le projet Xcode. Elle est posée sous deux clés, « pendant l'utilisation » et « toujours » : l'app ne demande jamais la seconde, mais le module de position en est capable, et Apple réclame alors la phrase.
- **Connexion :** la connexion Apple et le code reçu par e-mail marchent dans l'app iPhone. Face ID (les clés d'accès) est lié à l'adresse du site : le bouton est caché dans l'app iPhone. Pour le rallumer, il faudra un nom de domaine à nous.
- **Identifiant de l'app :** `fr.fls.teeline` (choisi le 17 décembre). Il devient définitif dès que la fiche App Store est créée.
- **Icône :** l'icône actuelle est agrandie depuis la version 512 px. Pour l'App Store, il faudra un original en 1024 px.
- **Jeu à plusieurs :** il reste dans la branche `multijoueur`.
