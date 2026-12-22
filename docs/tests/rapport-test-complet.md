# Rapport de test complet de Tee Line

19 décembre 2026. Version testée : `main` au commit `f14aa24`, c'est-à-dire la bêta v34 (teeline.eu/beta) et l'app principale v60 (teeline.eu), celle que l'app iPhone emporte.
Tests et rapport : branche `test/complet`. Aucun fichier de l'app n'a été modifié.

**Mise à jour du 21 décembre.** Depuis ce rapport, P-01, P-03, P-05 et P-10 sont corrigés, P-07 en partie, et l'app est passée de 4 à 54 parcours. Le point à jour est dans la partie qui suit. Le reste du rapport décrit l'app du 19 décembre ; chaque problème corrigé y porte une ligne « Corrigé ».

**Mise à jour du 22 décembre.** Nuit de contrôle sur la bêta v120 (161 parcours) : 25 corrections, en ligne depuis le 22 décembre (PR 87, bêta v122, lot 101), ménage et état de la mémoire. Le jeu à plusieurs est fermé sur le serveur (PR 88). Le rapport est dans [rapport-nuit-2026-12-22.md](rapport-nuit-2026-12-22.md).

| État au 22 décembre | Points |
| --- | --- |
| Corrigés avec la PR 87 | P-04, P-06, P-08, P-09, P-11, P-14 (sauf la question du chiffrement, au premier envoi), P-16, P-17, P-18, P-22 |
| Corrigé avec la PR 88 | P-13 (le jeu à plusieurs, sur le serveur) |
| Corrigés avant | P-01, P-03, P-05, P-10, P-12 (la page « Découvrir »), P-23 (réponse donnée), P-24 |
| Mieux | P-15 : Le Phare en 4G lente, de 16,3 à 9,8 s |
| Fermé | P-20 : le dessin des pentes, jamais allumé, est retiré |
| Restent | P-02 (e-mails), P-07 (longueurs des trous), P-21 (serveur), P-19 (choix de François) |

## Mise à jour du 21 décembre 2026

Version relue : `main` au commit `1611276`, bêta v66 (nuit du 20 au 21 décembre). Ce qui a changé dans l'app depuis le 19 décembre : 54 parcours dans 21 régions (4 avant), un nouveau panneau de jeu (appui long pour marquer la balle, panneau glissé pour finir le trou, une bulle d'aide qui rappelle le geste), les distances en mètres ou en yards, le vent lu dans la base, les pages légales.

### Où en est-on, en 4 lignes

1. **Deux des trois bloquants sont corrigés** (P-01 et P-03). Il reste P-02, les e-mails de connexion, que vous avez reporté à juste avant le lancement.
2. **Le jeu reste solide avec 54 parcours et le nouveau panneau.** Dernier passage complet du banc, sur l'app de cette nuit : 234 contrôles, 217 réussis, 17 échecs attendus (les problèmes déjà connus), aucun vrai échec. Les 54 parcours s'ouvrent, la partie démarre et la distance du trou 1 est juste, à l'écart connu de P-04 près. Aucune erreur, même après 300 gestes au hasard.
3. **Un nouveau sujet est à trancher avant l'App Store** : le poids des cartes dans l'app iPhone (P-24, plus bas).
4. **Trois vérifications vous attendent sur votre iPhone**, pour confirmer P-01, P-03 et P-05 (liste « À tester par François », points 1 et 2).

### Ce qui est corrigé

| N° | Ce qui a changé | Comment c'est vérifié |
| --- | --- | --- |
| P-01 | Dans l'app iPhone, la position passe par le GPS d'iOS : une seule demande, celle d'iOS, avec votre phrase. En cas de refus, le panneau écrit « position refusée · réglages » ; un toucher court dessus ouvre les réglages de l'app. Bêta v58, 20 décembre. | 6 tests avec un faux iPhone (`10-corrections`). **À confirmer sur votre iPhone.** |
| P-03 | Dans l'app iPhone, « Vos données », Crédits, Mentions légales et Conditions s'ouvrent dans l'app, et ‹ ramène à Tee Line. Bêta v58. | 2 tests. **À confirmer sur votre iPhone.** |
| P-05 | En partie, la raison s'écrit sous la distance, avec un carré vermillon devant : « position approximative », « hors du golf · 650 km », « position refusée », « GPS indisponible ». Bêta v58. | 9 tests (`03-gps`, `10-corrections`). |
| P-07, en partie | Les 9 repères de départ qui manquaient au Phare et le green du trou 5 de Chiberta sont dans les données. Les longueurs à plus de 5 % de la carte de score restent à reprendre. | Contrôles des fichiers (`statique/donnees`). |
| P-10 | La page « Vos données » a été réécrite le 20 décembre : raison de chaque usage, hébergeurs (Supabase, GitHub), transferts hors de l'Union européenne, durées, droits, CNIL. Les pages Mentions légales, Conditions et Crédits existent. Il restera à y nommer Brevo quand les e-mails seront branchés (P-02). | Lecture de la page. |

### Ce qui reste du rapport du 19 décembre

- **Bloquant** : P-02 (e-mails de connexion), reporté par vous.
- **Importants** : P-06 (saut de GPS), P-07 (longueurs des trous), P-08 (3D redessinée au repos), P-09 (app déclarée pour l'iPad).
- **Mineurs** : P-04, P-11 à P-18. **Idées** : P-19 à P-21.

Chacun garde son test « échec attendu », qui passera au rouge le jour où il sera corrigé.

Trois précisions sur des points déjà connus :

- **P-04 (distances un peu courtes).** Avec les parcours du nord, l'écart atteint 0,6 %, comme annoncé : à Bondues, au Touquet et à Hardelot, 2,7 m sur 450 m. Toujours mineur tant que l'app ne connaît pas le drapeau du jour. Le banc accepte cet écart sur tous les parcours et signale tout ce qui le dépasse.
- **P-15 (premier chargement lourd).** Tous les parcours ont maintenant leur carte LiDAR, de 1,5 à 5,8 Mo. Conséquence, mesurée en 4G lente à la première ouverture : Ilbarritz passe de 5,9 à 14,5 s (2,2 Mo à charger), Chiberta de 7,4 à 28,9 s (4,8 Mo), L'Impératrice de 5,4 à 11,2 s (1,6 Mo). Le Phare ne change pas (16,3 s). Cela ne touche que le site web, et la première ouverture : ensuite, la carte vient du téléphone. Alléger les cartes (P-24, piste 1) règle aussi ce point. Mesures : [chargement-4g-lente.json](mesures/2026-12-21/chargement-4g-lente.json).
- **P-16 (boutons un peu petits).** Les liens arrivés avec les pages légales sont sous les 44 points conseillés par Apple pour le doigt : « Crédits », « Mentions légales » et « Confidentialité », en bas de l'accueil, font 34 points de haut ; « Sources de la carte », sur l'écran de départ, 22. On les touche rarement : mineur. Sur le nouveau panneau sombre, la distance et les textes sont très lisibles : contraste de 11 pour 1, pour 4,5 demandé. Mesures : [ecrans.json](mesures/2026-12-21/ecrans.json).

### Nouveaux constats

| N° | Gravité | Ce qui se passe | Piste de correction |
| --- | --- | --- | --- |
| P-22 | Mineur | La recherche de parcours ne connaît pas le nom du club, et un trait d'union oublié suffit à ne rien trouver. | `beta/index.html`, fonction `liste()` : chercher aussi dans le nom du club ; traiter tirets et apostrophes comme des espaces. |
| P-23 | Mineur | Sur le site web, un parcours ne marche sans réseau qu'après une première ouverture avec du réseau. | Le dire sur l'écran du parcours, ou garder d'avance les parcours proches. |
| P-24 | Important | Les 54 parcours pèsent 260 Mo, cartes et données. L'app iPhone est trop lourde si elle les emporte tous ; sinon, les parcours non emportés ne s'ouvrent pas. | À décider : alléger les cartes, ou les télécharger à la première ouverture. Mettre `beta/bascule.py` et `outils/www.mjs` d'accord avec ce choix. |

#### P-22 · Mineur · La recherche ne connaît pas le nom du club

**Ce qui se passe.** Dans la liste des parcours, la recherche regarde le nom court, le nom du parcours, la ville et la région. Elle ne regarde pas le nom du club. Essais faits dans l'app du 21 décembre (bêta v66) :

| Texte tapé | Résultat |
| --- | --- |
| « golf national » | « Golf National Aigle » seulement. L'Albatros, le grand parcours du Golf National, ne sort pas : il est rangé sous « Albatros », à Guyancourt. |
| « national » | Arcachon (« Golf International d'Arcachon ») et Golf National Aigle. Toujours pas l'Albatros. |
| « golf du médoc », « golf du touquet », « golf de bondues », « golf d'hardelot », « golf de saint-cloud » | Aucun parcours. « médoc », « touquet », « bondues », « hardelot » marchent. |
| « saint cloud », « vieille toulouse » (sans trait d'union) | Aucun parcours. Avec le trait d'union, ça marche. |
| « limperatrice », « l imperatrice » | Aucun parcours. « l'imperatrice » marche. |
| « paris » | Les trois parcours du Touquet (« Le Touquet-Paris-Plage »), aucun parcours de la région parisienne. |

**Pourquoi c'est gênant.** Avec 54 parcours, et 100 bientôt, la recherche devient la porte d'entrée. Un golfeur tape le nom qu'il connaît : « Golf National », « Golf du Médoc ». « Aucun parcours » lui fait croire que le parcours n'est pas dans l'app.

**Comment corriger.** Dans `beta/index.html`, fonction `liste()` (vers la ligne 1946), ajouter le nom du club (`COURSES[i].full`) au texte cherché. Dans `plat()`, juste au-dessus, remplacer les traits d'union et les apostrophes par des espaces, pour le texte tapé comme pour les noms. Le test « recherche : le nom du club et les mots sans trait d'union » (`01-accueil`) est un échec attendu : il passera au rouge une fois corrigé.

#### P-23 · Mineur · Site web : un parcours ne marche sans réseau qu'après une première ouverture

**Ce qui se passe.** Sur teeline.eu, l'app garde dans le téléphone ce qu'elle a déjà chargé. Un parcours ouvert une fois avec du réseau s'ouvre ensuite sans réseau, avec sa carte : c'est testé. Un parcours jamais ouvert affiche « Pas de réseau », avec « Réessayer » et « Accueil » : le message est clair, c'est testé aussi. Le 19 décembre, j'écrivais « app complète hors ligne » : c'était vrai avec 4 parcours, ça ne l'est plus avec 54.

Pour la bascule (le jour où la bêta devient l'app principale), la liste des fichiers gardés d'avance (`beta/bascule.py`) contient l'accueil, la carte du Phare et les données de 4 parcours. Rien du code de l'app n'y manque : c'est testé.

**Pourquoi c'est gênant.** Un golfeur qui découvre un parcours sans réseau au départ du 1 n'a pas de carte. Sur le site web seulement.

**Comment corriger.** Garder d'avance tous les parcours pèserait 260 Mo : ce n'est pas une solution. Deux pistes simples : écrire sur l'écran du parcours « carte gardée pour jouer sans réseau » une fois le chargement fini ; garder d'avance les trois parcours les plus proches du joueur, à l'accueil.

#### P-24 · Important · Les cartes de 54 parcours : trop lourdes si l'app iPhone les emporte toutes, absentes sinon

**Ce qui se passe.** Chaque parcours pèse 4,7 Mo en moyenne : 3,7 Mo de carte LiDAR et 1 Mo de données.

| | Aujourd'hui, 54 parcours | À 100 parcours (au même poids) |
| --- | --- | --- |
| Fichiers sur le téléphone | 260 Mo | environ 480 Mo |
| À télécharger (estimation, fichiers compressés) | environ 150 Mo | environ 270 Mo |

L'app d'essai de votre iPhone emporte toutes les cartes (son outil de construction, `www-beta.mjs`, copie tout le dossier `lidar/`) : 17 parcours le 20 décembre, 260 Mo si vous la reconstruisez aujourd'hui. À l'inverse, l'outil de construction du dépôt (`outils/www.mjs`) n'emporte que la liste hors ligne de `sw.js`. Après la bascule, cette liste ne contiendra que la carte du Phare et les données de 4 parcours. Or l'app iPhone lit ses fichiers en elle-même : elle ne va pas les chercher sur teeline.eu. D'après le code, les 50 autres parcours y afficheraient « Pas de réseau », même avec du réseau. Non essayé sur iPhone.

**Pourquoi c'est important.** L'App Store limite la taille des apps qu'on peut installer sur le réseau mobile. Au-dessus (200 Mo d'après l'annonce d'Apple de 2019), l'iPhone demande une confirmation ou le Wi-Fi. Un golfeur qui installe l'app sur le parking du golf peut renoncer. App Store Connect affiche le poids exact de l'app et prévient si la limite est dépassée. À ce poids par parcours, la limite est franchie entre 70 et 75 parcours.

**Comment corriger.** C'est un choix à faire avant l'App Store.

1. **Alléger les cartes.** Relief en 16 bits au lieu de 32 (77 Mo deviennent 39) et ombrage en JPEG ou WebP au lieu de PNG (50 Mo deviennent une douzaine). Environ 30 % de poids en moins. Déjà proposé en P-15.
2. **Télécharger la carte à la première ouverture.** L'app n'emporte que l'accueil et quelques parcours ; les autres se téléchargent depuis teeline.eu quand on les ouvre, puis restent dans le téléphone. C'est ce que fait déjà le site web. Il faut l'écrire pour l'app iPhone.
3. **Dans les deux cas**, mettre `beta/bascule.py` et `outils/www.mjs` d'accord avec ce choix avant la bascule, puis le vérifier sur l'iPhone en mode avion.

**Mon conseil.** La piste 2, parce que l'objectif est de dépasser 100 parcours : à ce nombre, même allégée de 30 %, une app qui emporte tout reste à la limite. La piste 1 en complément : elle raccourcit aussi le premier chargement (P-15).

Sources : [Reducing your app's size](https://developer.apple.com/documentation/xcode/reducing-your-app-s-size) (Apple, la limite sur le réseau mobile et l'avertissement d'App Store Connect) ; [Maximum build file sizes](https://developer.apple.com/help/app-store-connect/reference/maximum-build-file-sizes/) (Apple, 4 Go au plus) ; [annonce des 200 Mo](https://www.macrumors.com/2019/05/31/app-store-download-limit-upped-to-200mb/) (MacRumors, 2019).

### Le banc de tests, remis à jour

- **Il suit le nombre de parcours tout seul.** Il lit le catalogue dans la page de l'app. Pour chaque parcours, sans navigateur : la fiche de l'accueil contre le fichier de données (trous, par, longueur, couleurs de départ), « Mes parties », un drapeau dans chaque green, l'échelle de la carte, la carte LiDAR, la ligne de vent dans la base. Puis, dans le navigateur : le parcours s'ouvre, la partie démarre, la distance est juste au milieu du trou 1, la balle se marque. Les 54 parcours passent.
- **Il connaît le nouveau panneau.** Appui long pour marquer la balle, « Annuler » pendant 5 secondes, panneau glissé puis drapeau vert pour finir le trou. Nouveaux tests : six touchers courts ne notent rien et font revenir la bulle d'aide 4 secondes ; un appui long note un seul coup ; « Annuler » retire le coup ; le panneau glissé revient seul au bout de 4 secondes ; un double toucher sur le drapeau vert ne saute pas le trou suivant. Le test des 300 gestes au hasard fait maintenant aussi des appuis longs et des glissés.
- **Nouveaux tests** : distances en yards (1 yard = 0,9144 m), liste des parcours par région, parcours jamais ouvert sans réseau.
- **La mesure des contrastes connaît le panneau sombre.** Le fond de la distance est maintenant un bouton sombre posé sous le texte. La mesure lit donc le fond réellement peint derrière chaque texte, et ne compte plus les chiffres cachés des rouleaux. Résultat : 0 texte trop pâle sur l'accueil, l'écran de départ et la partie.
- **Dernier passage complet, le 21 décembre, sur la bêta v66** (Chromium, 19 minutes sur la machine de test) : base 13 réussis et 1 échec attendu ; fichiers 84 réussis et 8 échecs attendus ; navigateur 120 réussis et 8 échecs attendus. Bilan : OK. Les 17 échecs attendus sont les problèmes connus : P-04, P-06, P-07, P-08, P-09, P-11, P-12, P-13, P-14 et P-22.
- **L'app a bougé pendant ce travail** : de 45 à 54 parcours dans la nuit du 20 au 21, et une seule bulle d'aide. Les 9 parcours ajoutés sont passés sans aucune retouche du banc. La bulle d'aide a demandé de reprendre 3 tests : un simple toucher ne lance plus un message en bas de l'écran, il fait revenir la bulle 4 secondes.
- **WebKit (le moteur de l'iPhone) n'a pas été relancé** depuis le 19 décembre : il ne tourne que sur votre Mac. À refaire avant l'envoi à Apple (`npm run test:webkit`).
- **Les captures et les mesures du 19 décembre restent en place**, parce que le rapport d'origine s'y réfère. Les mesures du 21 décembre sont à part, dans `docs/tests/mesures/2026-12-21/`.

## Verdict en 5 lignes

1. **Le jeu lui-même est solide.** Partie complète, reprise après une fermeture brutale, mode avion, compte et suppression du compte : tout marche, sans aucune erreur, même après 300 appuis au hasard.
2. **Pas encore prêt pour l'App Store : 3 problèmes bloquants**, tous autour de l'app iPhone. La position est demandée deux fois (la 2e en anglais, avec le mot « localhost ») et un refus fige l'écran. Les codes de connexion par e-mail n'arrivent qu'à vous. Les liens « Vos données » ne s'ouvrent pas dans l'app.
3. **En partie, le GPS peut tromper le joueur sans le dire** : avec une position approximative, loin du golf ou après un saut du GPS, l'app affiche une distance fausse ou laisse un toucher déplacer la balle.
4. **Les données des parcours ont des trous** : 9 repères de départ absents au Phare, un green absent à Chiberta, 65 longueurs à plus de 5 % de la carte de score.
5. Après les 10 corrections de la fin de ce rapport et les essais sur le parcours (liste « À tester par François »), Tee Line peut être envoyé à Apple.

## Les mots techniques de ce rapport

| Mot | Ce qu'il veut dire |
| --- | --- |
| Bêta | La version d'essai (teeline.eu/beta), où chaque changement arrive d'abord. |
| App principale | teeline.eu. C'est elle que l'app iPhone emporte. |
| App iPhone | L'app web emballée avec Capacitor, un outil qui met un site dans une vraie app iPhone. |
| Chromium, WebKit | Les moteurs de Chrome et de Safari. WebKit est le moteur de tous les iPhone. |
| Playwright | L'outil qui pilote ces navigateurs comme un joueur : toucher, GPS, réseau coupé. |
| GPS simulé | On donne au navigateur une fausse position, point par point, comme si on marchait. |
| Supabase | Le serveur des comptes et des parties. |
| Règles d'accès (RLS) | Les règles de la base qui disent qui peut lire ou écrire chaque ligne. |
| Service worker | Le petit programme qui garde l'app dans le téléphone, pour qu'elle marche sans réseau. |
| SMTP | Le service qui envoie les e-mails, ici les codes de connexion. |
| Relecteur d'Apple | La personne d'Apple (App Review) qui teste l'app avant de l'accepter. |
| Info.plist | La fiche d'identité de l'app iPhone : langue, orientation, autorisations. |
| Mode démo | Quand l'app n'a pas de bonne position GPS, elle pose la balle au départ et un toucher sur la carte la déplace. |
| Échec attendu | Un test qui décrit le bon comportement et qui échoue tant que le problème n'est pas corrigé. |

## Comment j'ai testé

- **Dans le navigateur, automatiquement.** 52 tests Playwright, à la taille d'un iPhone 15, en français, à l'heure de Paris. Un joueur virtuel marche sur les 4 parcours. Tous ont tourné sous Chromium. Sous WebKit (le moteur de l'iPhone), sur votre Mac, tous sauf les mesures de vitesse, le hors-ligne et les captures : aucun problème propre à Safari.
- **Base de test.** Une vraie base PostgreSQL en mémoire, construite avec le schéma et toutes les migrations du dépôt, derrière un faux Supabase. Le vrai serveur n'a reçu aucune écriture : je l'ai seulement lu (conseils de sécurité de Supabase).
- **App iPhone.** Construite et lancée dans le simulateur iPhone de Xcode, sur votre Mac.
- **Lecture.** Le code, les données des 4 parcours, les règles d'Apple, la page de confidentialité.
- **Une seule commande relance tout** : `cd tests && npm install && npm test` (mode d'emploi : [`tests/README.md`](../../tests/README.md)).

## Tableau des problèmes

Gravité : **Bloquant** = Apple refusera, ou le joueur ne peut pas jouer. **Important** = à corriger avant la sortie. **Mineur** = gêne réelle mais rare. **Idée** = amélioration.
« Bêta l. » donne la ligne dans `beta/index.html` ; « l. » seule, la ligne dans `index.html` (app principale).

| N° | Gravité | Zone | Étapes pour reproduire | Résultat attendu | Résultat obtenu | Capture | Piste de correction (fichier · idée) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P-01 | Bloquant, **corrigé le 20 décembre** | App iPhone · position | Ouvrir l'app iPhone, lancer un parcours, accepter la demande d'iOS. Relancer l'app. Puis tout refuser. | Une seule demande, en français. Si refus : un message et un lien vers Réglages. | 2e demande en anglais : « “localhost” would like to use your current location », à chaque lancement. Si refus : « — m · ATTENTE DU GPS » sans fin. | [2e demande](captures/iphone/2-deuxieme-demande-localhost-en-anglais.png), [refus](captures/iphone/3-refus-ecran-attente-du-gps.png) | `index.html` `startGps()` l. 1987 (bêta l. 2201) · dans l'app iPhone, passer par le GPS natif (`@capacitor/geolocation`) ; message de refus + bouton Réglages. |
| P-02 | Bloquant | Compte · App Store | Espace membre, une adresse hors de l'équipe Supabase, « Recevoir le code ». | Le code arrive en moins d'une minute, pour toute adresse. | Expéditeur de test de Supabase : membres de l'équipe seulement, 2 e-mails par heure (`supabase/LISEZMOI.md`). Non envoyé en vrai (règle du test). | — | Supabase › Authentication › Emails › SMTP Settings : brancher Brevo avec une adresse @teeline.eu ; compte de démonstration pour Apple. |
| P-03 | Bloquant, **corrigé le 20 décembre** | App iPhone · confidentialité | App iPhone, Espace membre, « Vos données » ; ou Mon compte, « Confidentialité ». | La politique de confidentialité s'ouvre. | Rien ne se passe. | [lien](captures/iphone/4-lien-vos-donnees-sans-effet.png) | `compte.js` l. 130 et 187 (bêta 131 et 192) · ouvrir `https://teeline.eu/confidentialite.html` avec `@capacitor/browser`, ou ouvrir la page dans l'app sans `target="_blank"`. |
| P-04 | Mineur (pour l'instant) | GPS · distances | Test `03-gps` : un joueur marche sur chaque trou, 5 points par trou, comparés à un calcul géodésique exact. | La distance au drapeau à 1 m près. | 23 mesures sur 270 trop courtes de plus de 1 m. Pire : −2,0 m (Chiberta 12, 448 m). Peu gênant tant que le drapeau du jour n'est pas connu. | [mesures](mesures/) `distances-*.json` | `data*.json` : `proj.my` = 110 574, la valeur de l'équateur · une seule fonction de distance juste, utilisée partout. |
| P-05 | Important, **corrigé le 20 décembre** | GPS · partie | En partie : « Position exacte » coupée, ou joueur loin du golf, ou position refusée. | Un message dit pourquoi la distance est fausse. | Aucun message. La balle est posée au départ et l'écran affiche par exemple « 444 m AU DRAPEAU ». | [P-05](captures/problemes/P-05-position-approximative-444m-au-drapeau.png) | l. 1270 (bêta l. 1295) `body.game #gpsPill{display:none!important}` · afficher la raison sous la distance en mode démo. |
| P-06 | Important | GPS · partie | En partie avec un bon GPS, un seul point arrive hors du golf, puis on touche la carte. | Le point aberrant est ignoré ; la balle ne bouge pas. | Mode démo ; le toucher déplace la balle : 227 m puis 66 m au drapeau. | — | `startGps()` bêta l. 2211 · après un bon point, ignorer les points hors du golf qui ne durent pas. |
| P-07 | Important, **corrigé en partie** | Données | `npm run test:statique` | Un repère par couleur, un drapeau dans un green, longueurs à 5 % de la carte de score. | Phare : 9 repères absents (trous 2, 3, 4, 10, 17). Chiberta 5 : pas de green. 65 longueurs hors tolérance (pire : Impératrice 7 orange, 178 m contre 90 m). | [liste](mesures/longueurs-des-trous.md) | `data*.json` · replacer les repères, sur place avec l'outil de relevé VIP ; garder ce test pour chaque nouveau parcours. |
| P-08 | Important | Batterie | Partie lancée, téléphone posé, 20 s sans toucher. | Aucune image dessinée quand rien ne bouge. | Environ 18 images par seconde, même carte de score ouverte. Sur le Mac : 20 % d'un cœur du processeur. | [mesures](mesures/images-par-seconde.json) | `renderer.setAnimationLoop` l. 3056 (bêta l. 3356) · dessiner seulement quand quelque chose change. |
| P-09 | Important | App Store | Ouvrir le projet iPhone dans Xcode. | App pour iPhone seulement. | Déclarée pour iPhone et iPad (`TARGETED_DEVICE_FAMILY = "1,2"`). | — | Xcode › General › Supported Destinations : retirer l'iPad. |
| P-10 | Important, **corrigé le 20 décembre** | RGPD | Lire teeline.eu/confidentialite.html | Base légale, hébergeurs, mentions légales, contact clair. | Pas de base légale, pas d'hébergeur du site (GitHub), pas de mentions légales ; « contact ci-dessus » alors qu'il est en dessous. | — | `confidentialite.html` · compléter (détail plus bas). |
| P-11 | Mineur | Navigation (bêta) | Accueil, PARCOURS (la liste), puis le geste ou le bouton « retour ». | Retour à l'accueil. | On quitte Tee Line (Chromium et WebKit). | — | `nav.js` · inscrire la liste dans l'historique, comme les autres écrans. |
| P-12 | Mineur | Premier lancement | Ouvrir l'app pour la première fois. | Un carton de bienvenue : « Visite guidée » ou « Plus tard ». | Rien. | — | à créer (les planches du tutoriel en bulles existent). |
| P-13 | Corrigé le 22 décembre | Sécurité | Appeler `creer_salon` avec un compte connecté (test `base/`). | Fonctions du jeu à plusieurs fermées tant qu'il est en pause. | Elles répondaient encore. | — | fait : migration `20261224010000_fermer_multijoueur.sql` (PR 88). |
| P-14 | Mineur | App iPhone | Lire `ios/App/App/Info.plist` | Langue française, chiffrement déclaré, portrait seulement. | Langue `en`, pas de `ITSAppUsesNonExemptEncryption`, paysage autorisé, `armv7` demandé. | — | `outils/ios-reglages.mjs` · poser ces clés à chaque construction. |
| P-15 | Mineur | Vitesse | 1re ouverture du Phare en 4G lente. | Moins de 8 s. | 16,5 s pour 2,4 Mo (relief LiDAR 1 Mo, ombrage 587 Ko). L'accueil charge aussi la 3D (169 Ko) sans s'en servir. | [mesures](mesures/chargement-4g-lente.json) | `lidar/phare/` · relief en 16 bits, ombrage en JPEG ou WebP ; three.js chargé à l'ouverture d'un parcours. |
| P-16 | Mineur | Accessibilité | VoiceOver sur la distance ; boutons de l'écran de départ. | « 444 mètres » lu ; boutons d'au moins 44 points. | La distance contient 10 chiffres par colonne (risque de lecture « 0 1 2 3… », à vérifier) ; 5 boutons à 43 points, pastille GPS à 42. | [mesures](mesures/ecrans.json) | `rouleau()` bêta l. 2181 · cacher les rouleaux à VoiceOver et ajouter un texte caché ; 1 point de plus aux boutons. |
| P-17 | Mineur | Mises à jour (web) | Garder l'app ouverte pendant une mise en ligne, puis ouvrir Compte. | Toujours la même version. | La nouvelle version prend la main tout de suite : la page ancienne peut charger un module nouveau. | — | `sw.js` · ne plus forcer la relève (`skipWaiting`) ; recharger au prochain lancement. |
| P-18 | Mineur | Envoi des parties | Serveur en panne à l'envoi, téléphone allumé sans rien toucher. | Nouvel essai tout seul quelques minutes après. | Nouvel essai seulement au retour du réseau, au réveil de l'app ou au coup suivant. | — | `parties.js` · ajouter un nouvel essai à 1, 5 puis 15 minutes. |
| P-19 | Idée | Fin de partie | Finir une partie sans compte. | Le bouton « Devenez membre Tee Line ». | Il existe mais il est masqué (règle « 3C » de la feuille de style). | — | décider : 3C (sans bouton) ou F2 (avec). |
| P-20 | Idée | Repérage | — | — | L'écran des pentes du green est éteint (`beta/carte.js` l. 101, `const MES=false`). | — | décider s'il revient. |
| P-21 | Idée | Base | Conseils de Supabase (lecture seule du vrai serveur). | — | 12 règles d'accès qui recalculent l'utilisateur à chaque ligne, 3 liens sans index, 3 index jamais utilisés. | — | `(select auth.uid())` dans les règles ; 3 index. |

## Le détail de chaque problème

### P-01 · Bloquant · La position est demandée deux fois, la 2e en anglais, et un refus fige l'écran

> **Corrigé le 20 décembre (bêta v58).** L'app iPhone demande la position au GPS d'iOS. En cas de refus : « position refusée · réglages » sous la distance, et un toucher ouvre les réglages. À confirmer sur votre iPhone. Voir « Mise à jour du 21 décembre ».

**Ce qui se passe.** Dans l'app iPhone, iOS demande d'abord la position avec votre phrase en français. Puis le moteur web de l'app en redemande une seconde, en anglais : « “localhost” would like to use your current location. This website will use your precise location because “Tee Line” currently has access to your precise location. » Cette 2e demande revient à chaque lancement. Si on refuse, l'écran de partie reste sur « — m » et « ATTENTE DU GPS », sans explication ni porte de sortie.

**Pourquoi c'est grave.** Le relecteur d'Apple voit « localhost », un mot de développeur, et comprend que c'est un site emballé (règle 4.2 : l'app doit faire plus qu'un site). Il teste presque toujours le refus de la position : un écran figé est un motif de refus (règle 2.1).

**Comment corriger.** Dans l'app iPhone, demander la position au GPS natif d'iOS (module `@capacitor/geolocation`, une nouvelle dépendance de l'app, à valider par vous). La seule demande sera celle d'iOS, avec votre phrase. Dans `startGps()`, prévoir aussi : un message clair en cas de refus, avec un bouton « Ouvrir les Réglages » ; un message si aucun point n'arrive après 15 secondes. La déclaration de la langue française (P-14) mettra aussi en français les textes d'iOS.

### P-02 · Bloquant · Les codes de connexion n'arrivent qu'à vous

**Ce qui se passe.** Le compte se crée avec un code reçu par e-mail. D'après `supabase/LISEZMOI.md`, l'expéditeur d'e-mails fourni par Supabase n'écrit qu'aux membres de l'équipe du projet, et 2 fois par heure au maximum. L'app prévoit d'ailleurs le message « Cette adresse ne peut pas encore recevoir d'email (phase de test) ». Je n'ai envoyé aucun e-mail réel (règle du test) : à vérifier dans Supabase.

**Pourquoi c'est grave.** Apple exige un compte de démonstration qui marche (règle 2.1) et veut tester « Supprimer mon compte » (règle 5.1.1 v). Sans code, le relecteur ne peut faire ni l'un ni l'autre : refus quasi certain. Et aucun joueur ne pourra créer de compte.

**Comment corriger.** Brancher Brevo (français, 300 e-mails par jour gratuits) dans Supabase › Authentication › Emails › SMTP Settings, avec une adresse @teeline.eu. Déclarer Brevo chez OVHcloud (enregistrements SPF et DKIM), sinon les e-mails partent en indésirables. Relever la limite d'envoi dans Supabase. Créer une boîte e-mail pour le relecteur (par exemple revue@teeline.eu) et donner son mot de passe dans les notes pour Apple. Profitez-en pour passer la durée du code de 1 heure à 15 minutes (prévu dans l'audit du 14 décembre).

### P-03 · Bloquant · Les liens vers la confidentialité ne s'ouvrent pas dans l'app iPhone

> **Corrigé le 20 décembre (bêta v58).** Dans l'app iPhone, ces liens ouvrent la page dans l'app, et ‹ ramène à Tee Line. À confirmer sur votre iPhone.

**Ce qui se passe.** « Vos données » (sous l'adresse e-mail) et « Confidentialité » (Mon compte) ouvrent `confidentialite.html` dans un nouvel onglet. L'app iPhone n'a pas d'onglets : le toucher ne fait rien.

**Pourquoi c'est grave.** Apple exige que la politique de confidentialité soit accessible dans l'app (règle 5.1.1 i).

**Comment corriger.** Dans `compte.js` (lignes 130 et 187 ; bêta 131 et 192), quand l'app tourne dans l'iPhone, ouvrir `https://teeline.eu/confidentialite.html` avec le module `@capacitor/browser` (une fenêtre Safari dans l'app). Plus simple : ouvrir la page dans l'app, sans `target="_blank"` ; son bouton ‹ ramène déjà à l'app.

### P-04 · Mineur pour l'instant · Les distances sont un peu trop courtes

**Ce qui se passe.** Le joueur virtuel a marché sur les 54 trous ; à chaque point, la distance affichée a été comparée à un calcul exact sur la Terre (bibliothèque GeographicLib). 23 mesures sur 270 sont trop courtes de plus de 1 m, toutes dans le même sens. Pire écart : 2,0 m sur 448 m (Chiberta 12). Détail dans « Mesures » plus bas.

**Pourquoi.** Pour passer des coordonnées GPS aux mètres, l'app compte 110 574 m par degré de latitude : c'est la valeur à l'équateur. À Biarritz, c'est 111 103 m. Les distances nord-sud sont donc 0,48 % trop courtes, et les distances est-ouest 0,16 %. À Lille, l'écart serait de 0,6 %. Un golfeur avec un télémètre laser verra la différence.

**Est-ce important ?** Pas aujourd'hui (remarque de François, 19 décembre). Le drapeau de l'app est un point fixe, souvent le milieu du green ; le trou du jour peut être 10 à 15 m devant ou derrière, et le GPS du téléphone est précis à 3 à 5 m. Les 2 m se perdent dans ces écarts. Cela comptera quand l'app connaîtra le drapeau du jour : corriger à ce moment-là.

**Comment corriger.** Ne pas toucher à la carte 3D : elle est juste les points entre eux. Écrire une seule fonction qui convertit un écart de carte en vrais mètres, et l'utiliser pour toutes les distances affichées : au drapeau (`updateDist`, bêta l. 2187), bornes 100/200 m, outil Mesurer, distance de chaque coup (bêta l. 2777), `statistiques.js`, `vip.js` l. 472. Corriger aussi l'outil qui fabrique les données des prochains parcours.

```js
// mètres par degré sur l'ellipsoïde WGS84, à la latitude du parcours
const R = Math.PI / 180, A = 6378137, E2 = 0.00669438, S = Math.sin(proj.lat0 * R);
const KX = A * Math.cos(proj.lat0 * R) / Math.sqrt(1 - E2 * S * S) * R / proj.mx; // ≈ 1,0016 à Biarritz
const KZ = A * (1 - E2) / Math.pow(1 - E2 * S * S, 1.5) * R / proj.my;          // ≈ 1,0048 à Biarritz
const metres = (dx, dz) => Math.hypot(dx * KX, dz * KZ);
```

Le test `03-gps` vérifiera la correction : il passera à 1 m près sur les 4 parcours.

### P-05 · Important · En partie, les messages du GPS sont invisibles

> **Corrigé le 20 décembre (bêta v58).** La raison s'écrit sous la distance, dans le panneau sombre, avec un carré vermillon devant.

**Ce qui se passe.** L'app sait dire « Activez la position exacte », « GPS à 650 km du golf : touchez la carte » ou « Localisation refusée ». Mais ces messages sont dans la pastille GPS, cachée pendant la partie (`body.game #gpsPill{display:none!important}`, l. 1270 ; bêta l. 1295). L'app passe en mode démo sans rien dire : la balle est posée au départ, et l'écran affiche une vraie distance, par exemple « 444 m AU DRAPEAU », alors que le joueur est ailleurs.

**Pourquoi c'est grave.** Le joueur croit que la distance est la sienne. Le relecteur d'Apple, qui teste loin de Biarritz, voit une app qui semble fausse.

**Comment corriger.** En mode démo, remplacer « AU DRAPEAU » par la raison, en une ligne : « Position approximative », « Hors du golf · touchez la carte », « Position refusée · Réglages ». Et l'expliquer dans les notes pour Apple (voir « App Store Connect » plus bas).

### P-06 · Important · Un saut du GPS peut déplacer la balle

**Ce qui se passe.** En pleine partie, il suffit d'un seul point GPS hors du golf (reflet sur un immeuble, iPhone qui sort de veille) pour que l'app passe en mode démo (`startGps()`, bêta l. 2211). Le toucher suivant sur la carte pose la balle à cet endroit. Dans le test, la distance est passée de 227 m à 66 m.

**Pourquoi c'est grave.** Le coup suivant est enregistré au mauvais endroit : distances et statistiques fausses, sans que le joueur le sache.

**Comment corriger.** Une fois qu'un bon point est arrivé, ignorer les points hors du golf tant qu'ils ne durent pas, par exemple 30 secondes. La règle « juste après le réveil », deux lignes plus haut, fait déjà ce genre de tri.

```js
if (x < x0 || x > x1 || z < z0 || z > z1) {
  if (gpsFix && Date.now() - gpsFix < 30000) return; // un saut isolé : on garde la dernière bonne position
  // … suite actuelle (mode démo)
}
```

### P-07 · Important · Des repères de départ manquent ou sont mal placés

> **Corrigé en partie (relevé le 21 décembre).** Les 9 repères du Phare et le green du trou 5 de Chiberta sont maintenant dans les données. Les longueurs à plus de 5 % de la carte de score restent.

**Ce qui se passe.** Au Phare, 9 repères manquent : trou 2 bleu et rouge, trou 3 bleu et rouge, trou 4 bleu et rouge, trou 10 bleu, trou 17 bleu et rouge. L'app prend alors le début de la ligne de jeu, souvent le départ du fond. À Chiberta, le trou 5 n'a pas de green dans les données. Et 65 longueurs mesurées sur la carte s'écartent de plus de 5 % de la carte de score : 23 au Phare, 22 à Chiberta, 12 à L'Impératrice, 8 à Ilbarritz. Les pires : L'Impératrice 7 orange (178 m contre 90 m), Le Phare 7 rouge (381 m contre 282 m), Le Phare 16 rouge (484 m contre 411 m). Liste complète : [`mesures/longueurs-des-trous.md`](mesures/longueurs-des-trous.md).

**Pourquoi c'est grave.** La distance du premier coup et les statistiques (longueur des drives, coups gagnés) partent du mauvais endroit. Certains repères semblent échangés (Le Phare 1 : bleu trop long, jaune trop court) ou rattachés au mauvais trou.

**Comment corriger.** Replacer les repères faux, idéalement sur place avec l'outil de relevé des contributeurs VIP. Pour l'objectif de 100 parcours, garder ce test comme contrôle obligatoire avant de publier chaque nouveau parcours.

### P-08 · Important · La 3D se redessine sans arrêt, même au repos

**Ce qui se passe.** Téléphone posé en pleine partie, l'app dessine environ 18 images par seconde (elle est réglée pour ne pas dépasser 15 au repos). Elle continue quand la carte de score couvre l'écran. En Repérage, sans rien toucher, elle dessine aussi en continu, aussi vite que la machine le permet. Sur le Mac, la partie occupe environ 20 % d'un cœur du processeur, contre 0 % à l'accueil.

**Pourquoi c'est important.** Une partie dure 4 à 5 heures, écran allumé et GPS actif. Chaque image dessinée pour rien coûte de la batterie. C'est à mesurer sur un vrai iPhone (liste « À tester par François »).

**Comment corriger.** Dans la boucle de dessin (`renderer.setAnimationLoop`, l. 3056 ; bêta l. 3356), ne dessiner que si quelque chose a changé : la caméra bouge, un point GPS arrive, un doigt touche l'écran, une animation est en cours. Arrêter l'ondulation du drapeau au repos, et ne rien dessiner sous la carte de score.

### P-09 · Important · L'app est déclarée pour l'iPad

**Ce qui se passe.** Le projet iPhone déclare l'app pour iPhone et iPad (`TARGETED_DEVICE_FAMILY = "1,2"` dans `ios/App/App.xcodeproj/project.pbxproj`).

**Pourquoi c'est important.** Apple demandera des captures d'écran d'iPad et testera l'app sur iPad. Or Tee Line est dessinée pour un téléphone tenu en vertical.

**Comment corriger.** Dans Xcode, cible App › General › Supported Destinations : retirer l'iPad. L'app restera installable sur iPad, en format iPhone.

### P-10 · Important · La page de confidentialité est incomplète

> **Corrigé le 20 décembre.** La page a été réécrite et les pages Mentions légales, Conditions et Crédits ajoutées. Reste à y nommer Brevo quand les e-mails seront branchés (P-02).

**Ce qui se passe.** La page (mise à jour le 17 décembre) est claire et honnête, mais il lui manque :

- la **base légale** de chaque traitement (pour le compte et les parties : le service que le joueur demande) ;
- l'**hébergeur du site** : GitHub Pages (société américaine), qui voit l'adresse IP des visiteurs ;
- **Supabase** est une société américaine, même si ses serveurs sont dans l'UE : le dire, avec ses garanties (clauses contractuelles types) ;
- les **mentions légales** (loi pour la confiance dans l'économie numérique) : qui édite, qui héberge ;
- « en écrivant au contact **ci-dessus** » : le contact est en dessous ;
- quand Brevo sera branché (P-02) : le nommer comme expéditeur des e-mails ;
- la durée de conservation des messages « Signaler un problème ».

**Pourquoi c'est important.** C'est la page que le relecteur d'Apple et la CNIL liront. Elle doit aussi correspondre aux « étiquettes de confidentialité » remplies dans App Store Connect.

**Comment corriger.** Compléter `confidentialite.html` (et sa copie dans `beta/`), puis la faire relire par quelqu'un du métier.

### P-11 à P-21 · Mineurs et idées

- **P-11 · Retour depuis la liste des parcours.** Dans la bêta, le geste « retour » depuis la liste quitte Tee Line au lieu de revenir à l'accueil, sous Chromium comme sous WebKit. `nav.js` doit inscrire la liste dans l'historique, comme les autres écrans.
- **P-12 · Pas de carton de bienvenue.** Au tout premier lancement, rien n'explique l'app. Un carton « Visite guidée » ou « Plus tard » aiderait le joueur, et le relecteur d'Apple. Les planches du tutoriel en bulles existent déjà.
- **P-13 · Jeu à plusieurs encore ouvert côté serveur : fermé le 22 décembre**, à la demande de François (PR 88, migration `20261224010000_fermer_multijoueur.sql`). Ses 7 fonctions, les 2 qui ne servent qu'à elles et la lecture de ses 2 tables sont refusées à tout le monde. Rien n'est effacé ; les lignes pour le rallumer sont dans `supabase/LISEZMOI.md`, et un test de `base/regles-acces` les joue.
- **P-14 · Fiche d'identité de l'app iPhone.** Langue déclarée : anglais (`CFBundleDevelopmentRegion = en`), d'où des textes d'iOS en anglais. Chiffrement non déclaré (`ITSAppUsesNonExemptEncryption` absent : App Store Connect posera la question à chaque envoi). Paysage autorisé alors que l'app est faite pour le vertical. Processeur `armv7` demandé (ancien ; `arm64` suffit). Le projet n'a pas son propre fichier de confidentialité (`PrivacyInfo.xcprivacy`) et ceux de Capacitor sont vides : à vérifier avec la page « Privacy Manifest » de la documentation Capacitor. Tout cela se pose dans `outils/ios-reglages.mjs`, qui passe à chaque construction.
- **P-15 · Le Phare est lourd au premier chargement.** 2,4 Mo et 16,5 s en 4G lente (20 s sur un téléphone 4 fois plus lent). Le relief LiDAR (`dem_mesh.f32`, 1 Mo) peut passer en 16 bits, et l'ombrage (`ao.png`, 587 Ko) en JPEG ou WebP. L'accueil charge aussi la 3D (`three.module.min.js`, 169 Ko) sans s'en servir. Les fois suivantes, tout vient du téléphone.
- **P-16 · Accessibilité.** Chaque chiffre de la distance est un rouleau qui contient les 10 chiffres. L'étiquette « 444 mètres » est posée sur un élément que VoiceOver peut ignorer : risque de lecture « 0 1 2 3 4… » (à vérifier sur l'iPhone). Cacher les rouleaux à VoiceOver (`aria-hidden`) et ajouter un texte caché. 5 boutons de l'écran de départ font 43 points de haut et la pastille GPS 42, pour 44 conseillés par Apple. Les contrastes sont bons sur tous les écrans mesurés.
- **P-17 · Mélange de versions pendant une mise en ligne (app web).** Le service worker de l'app principale prend la main dès qu'une nouvelle version arrive (`skipWaiting`). Une page encore ouverte peut alors charger un module de la nouvelle version (`compte.js`, `mesparties.js`) avec son code ancien. Rare, mais difficile à comprendre si ça arrive. Mieux : passer à la nouvelle version au prochain lancement. L'app iPhone n'est pas concernée.
- **P-18 · Envoi des parties après une panne.** Si le serveur répond par une erreur, la partie attend dans le téléphone (rien n'est perdu, c'est testé). Mais le nouvel essai n'a lieu qu'au retour du réseau, au réveil de l'app ou au coup suivant. Ajouter un nouvel essai minuté dans `parties.js`.
- **P-19 · « Devenez membre » masqué en fin de partie.** Le bouton existe mais la règle « 3C » de la feuille de style le cache. C'est peut-être voulu : à confirmer (3C sans bouton, ou F2 avec).
- **P-20 · Pentes du green éteintes.** L'écran existe dans `beta/carte.js` mais il est coupé (`const MES=false`, l. 101). À décider.
- **P-21 · Conseils de Supabase.** 12 règles d'accès appellent `auth.uid()` pour chaque ligne : écrire `(select auth.uid())`, plus rapide. 3 liens sans index (`parties.invite`, `retours.auteur`, `salons.hote`), 3 index jamais utilisés. Les droits `TRUNCATE`, `TRIGGER` et `REFERENCES` donnés par défaut aux joueurs peuvent être retirés. Les connexions anonymes sont coupées : les laisser ainsi.

## Couverture : ce qui a été testé

| Zone | Ce qui a été testé | Comment | Résultat |
| --- | --- | --- | --- |
| 1. Parcours du joueur | accueil, recherche de parcours, départ 9 ou 18 trous, Repérage, partie de 9 trous jusqu'au score final, carte de score, fin de partie, historique | automatique (Chromium et WebKit) | bon, sauf P-11, P-12, P-19 |
| 2. GPS à 1 m près | 270 positions sur les 4 parcours, coup au bon endroit, 1er coup trop près du départ, GPS imprécis, perdu, refusé, loin, qui saute | automatique (Chromium et WebKit), calcul exact indépendant | P-04, P-05, P-06 |
| 3. Données des parcours | structure, repères, greens, longueurs contre les cartes de score, relief IGN, relief LiDAR | automatique (fichiers) | P-07 |
| 4. Vitesse et batterie | 4G lente, processeur 4 fois plus lent, images par seconde, mémoire, réseau au repos | automatique (Chromium) et Mac | P-08, P-15 ; vraie batterie : à tester sur iPhone |
| 5. Hors ligne | app principale après une 1re visite (même un parcours jamais ouvert), rechargement en mode avion en pleine partie, liste hors ligne de la future bascule | automatique | bon |
| 6. Écrans | iPhone SE, 15 et 15 Pro Max, paysage, 4 styles de carte, contrastes, taille des boutons, mode sombre | automatique, avec captures | bon, sauf P-16 |
| 7. App web installée | manifeste, icônes, service worker, liens internes | automatique | bon, sauf P-17 |
| 8. App iPhone | construction, simulateur, position, liens, arrière-plan, app tuée et rouverte, Mesurer, paysage, mode sombre | simulateur Xcode sur le Mac, et lecture du projet | P-01, P-03, P-09, P-14 |
| 9. Sécurité | 11 règles d'accès sur la base de test, suppression de compte, secrets dans tout l'historique Git, clé publique, conseils de Supabase | base de test, et lecture seule du vrai serveur | bon, sauf P-21 (P-13 corrigé le 22 décembre) |
| 10. App Store et RGPD | règles d'Apple 2.1, 2.3, 4.2, 4.8, 5.1.1, 5.1.5 ; page de confidentialité ; obligations européennes (DSA) | lecture | P-02, P-03, P-09, P-10, P-14 |
| 11. Robustesse | 300 appuis au hasard, fermeture brutale, appuis répétés, trous changés très vite, partie de 5 heures, changement de fuseau, mode avion, serveur en panne | automatique (Chromium et WebKit) | bon, sauf P-18 |

Pas couvert ici (voir la liste suivante) : un vrai iPhone sur un vrai parcours, la vraie batterie, le soleil, VoiceOver, les e-mails réels.

**Ce qui marche bien.** Partie complète juste (27 coups, −2 à L'Impératrice). Partie retrouvée après une fermeture brutale ou 5 heures de pause. Un seul coup enregistré malgré des appuis répétés. Aucune erreur après 300 appuis au hasard. Partie gardée en mode avion puis envoyée au retour du réseau ; idem après une panne du serveur. Partie sans compte rangée dans le compte créé le jour même. Suppression de compte complète (compte, profil, parties, coups) sans toucher aux autres joueurs. Règles d'accès solides : un joueur ne voit ni ne modifie rien d'un autre. Aucun secret dans tout l'historique du dépôt. Aucun traceur, aucune requête inutile. Mémoire stable. App complète hors ligne. Connexion Apple non exigée (règle 4.8), puisque Tee Line n'utilise aucune connexion d'un réseau social.

## Mesures

### Distance au drapeau (GPS simulé, calcul exact WGS84)

| Parcours | Mesures | Écart > 1 m | Pire écart | Écart moyen (au-delà de 100 m) |
| --- | --- | --- | --- | --- |
| Le Phare | 90 | 6 | −1,85 m (trou 18, 347 m) | −0,28 % |
| Ilbarritz | 45 | 1 | −1,1 m (trou 2, 214 m) | −0,22 % |
| Chiberta | 90 | 16 | −2,0 m (trou 12, 448 m) | −0,35 % |
| L'Impératrice | 45 | 0 | −0,87 m (trou 1, 160 m) | −0,30 % |

L'app affiche des mètres entiers : l'arrondi ajoute jusqu'à 0,5 m. Détail : `docs/tests/mesures/distances-*.json`.

### Premier chargement en 4G lente (150 ms de latence, 1,6 Mbit/s)

| Écran | Temps | Téléphone 4 fois plus lent | Données | Fichiers |
| --- | --- | --- | --- | --- |
| Accueil | 2,5 s | 2,6 s | 368 Ko | 17 |
| Le Phare (relief LiDAR) | 16,5 s | 20,1 s | 2 454 Ko | 27 |
| Ilbarritz | 5,9 s | 8,8 s | 526 Ko | 18 |
| Chiberta | 7,4 s | 11,9 s | 729 Ko | 18 |
| L'Impératrice | 5,4 s | 8,4 s | 432 Ko | 18 |

### Images dessinées par seconde (batterie)

| Situation | Images par seconde | Souhaité |
| --- | --- | --- |
| Partie, téléphone posé, GPS immobile | 18,3 | 0 |
| Partie, carte de score ouverte | 18,0 | 0 |
| Repérage, sans toucher | 6,3 (autant que la machine de test peut) | 0 |
| Écran de départ, parcours qui tourne | 5,8 (autant que la machine de test peut) | animation voulue |

La machine de test n'a pas de carte graphique : en Repérage et sur l'écran de départ, un iPhone dessinerait 60 à 120 images par seconde. Une seule demande de suivi GPS est ouverte (pas de doublon).

### Autres mesures

- **Mémoire** : 9,3 Mo au départ, 10,3 Mo après un tour des 18 trous, 10,4 Mo après deux tours. Pas de fuite.
- **Réseau au repos** : 0 requête en 20 secondes de partie.
- **Écrans** : rien ne déborde sur les 3 tailles ; « Coup » et la distance restent visibles ; chiffres de la distance à 104 pixels ; 0 texte trop pâle. Captures : `docs/tests/captures/`.
- **App iPhone (Mac)** : construction en 14 s ; app de 10 Mo, dont 6,1 Mo de fichiers web ; Capacitor 8.7.1 ; `npm audit` : 0 faille connue.
- **Tests automatiques (dernier lancement complet, 11 minutes)** : base 11 réussis et 1 échec attendu ; fichiers 27 réussis et 10 échecs attendus ; Chromium 42 réussis et 10 échecs attendus. Bilan : OK.
- **Sous WebKit, sur votre Mac (2 min 34 s)** : 29 réussis, 9 échecs attendus, 0 vrai échec ; 14 tests sautés exprès (vitesse, hors ligne et captures se mesurent avec Chromium).

## App Store Connect : ce qui se remplit hors de l'app

- **Étiquettes de confidentialité** : adresse e-mail, identifiant du compte, parties et coups, position de chaque coup enregistré, messages « Signaler un problème », relevés des contributeurs. Tout est lié au compte ; rien ne sert au pistage publicitaire.
- **Statut de commerçant (DSA)** : Apple le demande pour publier dans l'Union européenne. Aujourd'hui l'app est gratuite et non commerciale ; avec des abonnements, ce sera « commerçant », et vos coordonnées seront affichées sur l'App Store.
- **Notes pour le relecteur** : la boîte e-mail de démonstration (P-02), et une phrase sur le GPS : « Loin d'un parcours, l'app passe en mode démo : touchez la carte pour placer la balle. »
- **Captures d'écran** : format iPhone 6,9 pouces. Pas d'iPad si P-09 est corrigé.

## À tester par François

Ce qu'un navigateur ne peut pas vérifier. Chaque point prend quelques minutes sur le parcours ou avec l'iPhone.

1. **Demande de position (P-01 corrigé, à confirmer)** : ouvrir l'app iPhone et lancer un parcours. Il ne doit plus y avoir de demande avec le mot « localhost ». Puis, dans Réglages › Tee Line › Position, choisir « Jamais » et revenir dans la partie : le panneau doit écrire « position refusée · réglages ». Un toucher court dessus doit ouvrir les réglages. Remettre « Lorsque l'app est active » : la distance doit revenir.
2. **Pages d'information (P-03 corrigé, à confirmer)** : dans l'app iPhone, Espace membre, « Vos données », puis Crédits. Chaque page doit s'ouvrir dans l'app, et ‹ doit ramener à Tee Line.
3. **Distances contre un télémètre ou les plaques** : un trou nord-sud long (Chiberta 12, Le Phare 18), un trou est-ouest, un dogleg. Noter l'écart.
4. **Batterie** : 18 trous complets, écran allumé. Noter le pourcentage au départ et à l'arrivée.
5. **Soleil** : lire la distance en plein soleil avec les 4 styles de carte.
6. **Une main, avec un gant** : l'appui long sur le panneau pour marquer la balle (0,7 seconde), puis le panneau glissé à gauche et le drapeau vert pour finir le trou. À essayer aussi juste après avoir marqué une balle : pendant 5 secondes, « Annuler » occupe le bas du panneau, et glisser en partant de ce bouton ne découvre pas le drapeau.
7. **Mode avion** sur les trous 3 à 6, puis réseau revenu : la partie part-elle toute seule dans Mes parties ?
8. **Écran verrouillé 10 minutes, puis app en arrière-plan 30 minutes** : la partie et la position reviennent-elles ?
9. **Sous les arbres** : le GPS perd-il le signal, et la balle reste-t-elle en place ?
10. **Code par e-mail** vers une adresse extérieure (Gmail, Outlook), une fois Brevo branché : délai, dossier indésirables.
11. **Le parcours du relecteur** : depuis chez vous, loin du golf, ouvrir l'app comme un inconnu, créer un compte, jouer en mode démo, supprimer le compte.
12. **VoiceOver** : la distance est-elle lue « 444 mètres » ?

## Les 10 corrections à faire en premier

1. **P-01** · GPS natif dans l'app iPhone : une seule demande, en français, et un message en cas de refus. **Fait le 20 décembre.**
2. **P-02** · Brancher Brevo et le domaine teeline.eu pour les e-mails ; préparer le compte de démonstration d'Apple. Reporté par vous à avant le lancement.
3. **P-03** · Liens vers la confidentialité qui s'ouvrent dans l'app iPhone. **Fait le 20 décembre.**
4. **P-05** · En mode démo, dire pourquoi sous la distance. **Fait le 20 décembre.**
5. **P-06** · Ignorer les sauts de GPS hors du golf.
6. **P-07** · Replacer les 9 repères absents du Phare, le green du trou 5 de Chiberta, puis les longueurs les plus fausses. **Repères et green faits ; restent les longueurs.**
7. **P-08** · Ne plus dessiner la 3D quand rien ne bouge.
8. **P-09 et P-14** · App iPhone : iPhone seulement, français, chiffrement déclaré, portrait.
9. **P-10** · Compléter la page de confidentialité ; puis, dans App Store Connect, les étiquettes de confidentialité, le statut de commerçant et les notes pour le relecteur. **Page faite le 20 décembre ; reste App Store Connect.**
10. **P-13** · Fermer côté serveur les fonctions du jeu à plusieurs, tant qu'il est en pause. *Fait le 22 décembre.*

Ajouté le 21 décembre : **P-24** · Décider comment l'app iPhone reçoit les cartes des parcours (les alléger, ou les télécharger à la première ouverture), avant la bascule.

La correction des distances (P-04) viendra avec le drapeau du jour.

Après chaque correction, `npm test` dans `tests/` : l'échec attendu correspondant passe au rouge (« expected to fail but passed »). C'est le signe que c'est corrigé : retirer alors sa ligne `test.fail` ou `todo` (voir [`tests/README.md`](../../tests/README.md)).

## Annexe : captures du simulateur iPhone

Prises dans le simulateur de Xcode, sur votre Mac, avec l'app iPhone construite depuis `main`.

| Capture | Ce qu'elle montre |
| --- | --- |
| [1-premiere-demande-de-position-ios.png](captures/iphone/1-premiere-demande-de-position-ios.png) | La demande d'iOS, en français, à l'ouverture du Phare. |
| [2-deuxieme-demande-localhost-en-anglais.png](captures/iphone/2-deuxieme-demande-localhost-en-anglais.png) | Juste après, la 2e demande, en anglais, avec « localhost » (P-01). |
| [3-refus-ecran-attente-du-gps.png](captures/iphone/3-refus-ecran-attente-du-gps.png) | Après un refus : « — m / ATTENTE DU GPS », encore 25 s plus tard. Même écran si la position est coupée dans les Réglages (P-01). |
| [4-lien-vos-donnees-sans-effet.png](captures/iphone/4-lien-vos-donnees-sans-effet.png) | L'Espace membre et son lien « Vos données » : le toucher ne fait rien (P-03). |
| [5-paysage-message-vertical.png](captures/iphone/5-paysage-message-vertical.png) | En paysage : « Tournez votre téléphone en vertical pour jouer ». Bon comportement. |
| [6-relance-demande-localhost-a-nouveau.png](captures/iphone/6-relance-demande-localhost-a-nouveau.png) | À la relance de l'app, la demande « localhost » revient, en pleine partie (P-01). |
| [7-distance-444-m-pour-445-m-reels.png](captures/iphone/7-distance-444-m-pour-445-m-reels.png) | Départ blanc du trou 1 du Phare : 444 m affichés pour 444,95 m réels (P-04, ici sous 1 m). |

## Sources

- Règles d'Apple pour l'App Store (2.1, 2.3, 4.2, 4.8, 5.1.1, 5.1.5) : https://developer.apple.com/app-store/review/guidelines/
- Statut de commerçant dans l'UE (DSA) : https://developer.apple.com/news/?id=einwn76m
- Double demande de position dans une vue web d'app iPhone : https://developer.apple.com/forums/thread/129742
- Expéditeur d'e-mails de Supabase et SMTP personnalisé : https://supabase.com/docs/guides/auth/auth-smtp
- Fichier de confidentialité des apps Capacitor : https://capacitorjs.com/docs/ios/privacy-manifest
- Calcul exact des distances sur la Terre : GeographicLib (C. Karney), https://geographiclib.sourceforge.io/
