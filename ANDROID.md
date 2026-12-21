# Tee Line sur Android (Capacitor)

L'app Android emballe la même app web que l'app iPhone : mêmes fichiers, même carte, mêmes comptes. Le dossier `android/` contient le projet Android. Rien de ce dossier ne touche à l'app iPhone ni au site.

## Une seule fois, sur le Mac

1. Installer **Android Studio** (gratuit) : [developer.android.com/studio](https://developer.android.com/studio). C'est l'équivalent de Xcode pour Android.
2. L'ouvrir une fois et accepter ce que l'assistant propose (« Standard », puis « Finish ») : il télécharge les outils Android, quelques minutes.
3. Créer un **téléphone virtuel** (l'émulateur) : sur l'écran d'accueil d'Android Studio, **More Actions**, **Virtual Device Manager**, bouton **+**, choisir un **Pixel** récent, **Next**, **Finish**.

Le dossier `teeline` et Node.js sont déjà là pour l'iPhone.

## Essayer l'app

1. Dans le Terminal, dans le dossier `teeline` :

   ```
   git pull
   npm install
   npm run android
   ```

   Cette commande prépare les fichiers de l'app (la bêta, avec toutes les cartes), les copie dans le projet Android, puis ouvre Android Studio.
2. La première ouverture prend quelques minutes (« Gradle sync » en bas de la fenêtre). Attendre que ce soit fini.
3. En haut de la fenêtre, choisir le téléphone virtuel, puis appuyer sur **▶**. L'émulateur s'ouvre et Tee Line se lance dedans.

**Donner une position à l'émulateur** (il n'a pas de vrai GPS) : dans la barre à côté de l'émulateur, **⋯** (Extended Controls), **Location**, chercher « Golf de Biarritz Le Phare » ou saisir `43.4907` et `-1.5536`, puis **Set Location**.

**Sur un vrai téléphone Android :** sur le téléphone, Paramètres, À propos du téléphone, toucher sept fois « Numéro de build », puis Paramètres, Options pour les développeurs, activer « Débogage USB ». Le brancher au Mac : il apparaît dans la liste en haut d'Android Studio, à la place de l'émulateur.

**Sans Android Studio :** chaque pull request qui touche à l'app Android construit un fichier `.apk` (GitHub, onglet Actions, « App Android », rubrique Artifacts). Ce fichier s'installe directement sur un téléphone Android.

**Après un changement du code :** `git pull`, puis `npm run android`, puis **▶**.

## Ce qui est propre à Android

- **Position :** Android demande « Lors de l'utilisation de l'appli » et « Précise » ; Tee Line ne demande jamais la position « toujours ».
- **Pendant une partie :** une fois le GPS trouvé, Android garde le GPS éveillé même écran éteint, pour que la distance soit juste dès qu'on ressort le téléphone. Android impose alors une notification tant que ça dure : « Partie en cours », sans son. Elle disparaît en quittant la partie. Code : `PartieService.java`, lancé par la page (`TeeNatif.partie`).
- **« · réglages »** (position refusée ou localisation coupée) ouvre les réglages d'Android : la fiche de Tee Line, ou la localisation du téléphone si elle est éteinte.
- **Bouton retour d'Android :** il revient à l'écran précédent, comme la flèche ‹.
- **Icône et écran de lancement :** le symbole sur papier, faits depuis `icon-512.png`.
- **Module maison :** `android/app/src/main/java/fr/fls/teeline/TeeNatifPlugin.java`. La page l'appelle par `window.Capacitor.Plugins.TeeNatif`.

## À savoir

- **Identifiant de l'app :** `fr.fls.teeline`, le même que sur iPhone. Il devient définitif à la création de la fiche Play Store.
- **Taille :** le Play Store limite une app à 200 Mo, et les cartes LiDAR pèsent déjà plus. Pour le Play Store (`npm run android:store`), elles sont rangées dans un paquet à part (`android/cartes`, rempli par `outils/android-cartes.mjs`), que le Play Store installe en même temps que l'app : rien à télécharger ensuite, tout marche sans réseau. L'app seule pèse alors environ 70 Mo. Pour un essai (`npm run android`), les cartes restent dans l'app. Ce paquet a lui aussi un plafond, autour de 1 Go : vers 200 parcours, il faudra télécharger les cartes parcours par parcours.
- **Face ID / empreinte :** comme sur iPhone, la connexion par clé d'accès est cachée dans l'app ; la connexion par code email marche.
- **Pas encore fait :** le bloc d'écran verrouillé (l'équivalent Android de la Live Activity) et l'app de montre Wear OS (Galaxy Watch).
- **Publication :** compte Google Play au nom de la société (25 $ une fois, numéro D-U-N-S demandé). Un compte personnel récent impose un test fermé de 12 testeurs pendant 14 jours avant toute publication.
