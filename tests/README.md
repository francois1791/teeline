# Tests automatiques de Tee Line

Ces tests jouent à Tee Line à votre place, dans un navigateur piloté par un programme.
Un joueur virtuel marche sur les 4 premiers parcours, marque ses balles, coupe le réseau, crée un compte, ferme l'app en pleine partie…
Puis il ouvre un par un tous les parcours du catalogue (54 le 21 décembre) et y joue un coup.
À la fin, un bilan en français dit ce qui marche et ce qui ne marche pas.

Le rapport complet (problèmes trouvés, gravité, pistes de correction) est dans
[`docs/tests/rapport-test-complet.md`](../docs/tests/rapport-test-complet.md).

## Installer (une seule fois)

Il faut Node 22 ou plus récent (`node -v` pour vérifier).

```sh
cd tests
npm install
npx playwright install chromium
```

Sur le Mac, ajoutez le moteur de Safari (WebKit), le même que sur l'iPhone :

```sh
npx playwright install webkit
```

## Tout lancer : une seule commande

```sh
cd tests
npm test
```

Comptez 20 minutes pour 54 parcours sur la machine de test en ligne, moins sur le Mac (le 19 décembre, avec 4 parcours : 11 minutes). La commande lance, dans l'ordre :

1. les règles d'accès de la base de données et le vent de chaque parcours (sur une base de test, jamais sur le vrai serveur) ;
2. les contrôles des fichiers (données de tous les parcours, secrets, app installable, projet iPhone) ;
3. l'app dans le navigateur : Chromium (le moteur de Chrome), et WebKit (le moteur de Safari) s'il est installé.

Le bilan s'affiche à la fin. `npm run rapport` ouvre ensuite le détail dans le navigateur, avec les captures des tests ratés.

## Lancer seulement une partie

| Commande | Ce qu'elle teste |
| --- | --- |
| `npm run test:base` | les règles d'accès de la base (qui peut lire ou écrire quoi), le vent de chaque parcours |
| `npm run test:statique` | les fichiers : données de tous les parcours, secrets, app installable, projet iPhone |
| `node --test statique/catalogue.test.mjs` | tous les parcours du catalogue, en une seconde, sans navigateur (à lancer après chaque parcours ajouté) |
| `npx playwright test e2e/11-catalogue.spec.mjs --project=chromium` | tous les parcours ouverts un par un dans le navigateur (7 minutes pour 161 parcours, trois à la fois) |
| `npm run test:chromium` | l'app dans Chromium |
| `npm run test:webkit` | l'app dans WebKit, le moteur de l'iPhone (sur le Mac) |
| `npx playwright test e2e/04-partie.spec.mjs` | un seul fichier |
| `npx playwright test -g "partie complète"` | les tests dont le nom contient ces mots |

Par défaut, les tests visent la bêta (`/beta/`). Pour tester l'app principale :

```sh
TEE_CHEMIN=/ npm test
```

Autres réglages : `TEE_WORKERS=3` lance 3 tests en même temps (2 par défaut) ; `TEE_PORT` change le port du petit serveur local (8765 par défaut).
`TEE_GPS=continu` : le faux GPS renvoie sa position deux fois par seconde, à 2 cm près, comme un vrai téléphone. Sans lui, un seul point est envoyé
et les bugs que chaque nouveau point provoque ne se voient pas. `TEE_ANIM=1` : garde les animations
(coupées d'habitude, pour aller plus vite). `TEE_GARDE` : pendant combien de secondes le navigateur peut garder un fichier
sans le redemander (600 par défaut, comme GitHub Pages).

### Tester une autre copie de l'app

Par défaut, les tests visent l'app rangée dans la même copie du dépôt qu'eux. Pour tester une autre copie (par exemple une branche de correction pas encore fusionnée), sans y copier les tests :

```sh
TEE_APP=/chemin/complet/vers/cette/copie npm test
```

Le serveur local sert alors cette copie, et les contrôles de fichiers et de base la lisent. Les captures et les mesures s'écrivent toujours ici, dans `docs/tests/`.

## Lire les résultats

- `✓` vert : le test est passé.
- `✘` vert, ou une ligne `# TODO` : **échec attendu**. C'est un problème connu, noté dans le rapport avec son numéro (par exemple « Rapport P-04 »). Il ne fait pas échouer le bilan.
- `✘` rouge : **nouveau problème**. Le bilan affiche « ÉCHEC ».

Quand vous corrigez un problème du rapport, son test « échec attendu » passe… et Playwright le signale en rouge (« expected to fail but passed »).
C'est voulu : il suffit alors d'enlever la ligne `test.fail(…)` (ou l'option `{ todo: … }`) qui porte ce numéro. Le test devient un test normal et surveille que le problème ne revient pas.

## Ce que contient chaque dossier

| Dossier ou fichier | Rôle |
| --- | --- |
| `e2e/01-accueil.spec.mjs` | accueil, polices, liste des parcours (les plus proches, puis par région), recherche, mode sombre, bouton retour |
| `e2e/02-parcours.spec.mjs` | écran de départ et Repérage des 18 trous, sur chaque parcours |
| `e2e/03-gps.spec.mjs` | GPS simulé : distance au drapeau à 1 m près, coups au bon endroit, mètres ou yards, GPS imprécis, refusé, perdu, qui saute |
| `e2e/04-partie.spec.mjs` | partie complète de 9 trous, gestes du panneau (touchers courts et bulle d'aide, appui long, « Annuler », glissé, double toucher), fermeture brutale, partie de 5 h, fuseau horaire, mode avion |
| `e2e/05-compte.spec.mjs` | compte : code par e-mail, envoi des parties, mode avion, serveur en panne, déconnexion, suppression du compte |
| `e2e/06-vitesse.spec.mjs` | temps de chargement en 4G lente, images par seconde (batterie), mémoire, réseau au repos |
| `e2e/07-hors-ligne.spec.mjs` | l'app sans réseau : parcours jamais ouvert (message « Pas de réseau »), parcours déjà ouvert (gardé avec sa carte), liste hors ligne de la future bascule, mises en ligne pendant qu'on joue (`outils/site-modifiable.mjs`) |
| `e2e/08-ecrans.spec.mjs` | 3 tailles d'iPhone, paysage, 4 styles de carte, captures de tous les écrans |
| `e2e/09-robustesse.spec.mjs` | 300 gestes au hasard en pleine partie : touchers, appuis longs, glissés (le « singe ») |
| `e2e/10-corrections.spec.mjs` | corrections P-01, P-03 et P-05 du rapport (GPS d'iOS avec un faux iPhone, liens dans l'app, raison du GPS sous la distance) ; sautés tant que l'app testée n'a pas ces corrections |
| `e2e/11-catalogue.spec.mjs` | chaque parcours du catalogue : il s'ouvre avec sa carte, la partie démarre, la distance est juste, la balle se marque |
| `e2e/12-app-legere.spec.mjs` | l'app iPhone ou Android légère (faux téléphone) : parcours absent de l'app téléchargé à la première ouverture, gardé, rejoué sans réseau, mis à jour quand le site change ; site web inchangé |
| `e2e/13-reperage-gps.spec.mjs` | avec un GPS qui n'arrête pas : Repérage, Mesurer, un coup qu'on déplace ; rien ne bouge tout seul |
| `e2e/14-penalites.spec.mjs` | balle perdue, zone à pénalité, drop (compté, effacé, redemandé), balle déplacée avec sa pénalité |
| `e2e/15-releves-revoir.spec.mjs` | à plusieurs téléphones : un drapeau relevé par un contributeur, validé ou refusé par le master, reçu par un joueur ; devenir contributeur ; revoir une partie sur la carte |
| `e2e/16-chiffres.spec.mjs` | les chiffres de l'espace membre (fairways, greens, putts, drive, clubs) comparés à un calcul indépendant |
| `e2e/17-reglages.spec.mjs` | mon sac et le club d'un coup, favoris, langue, style de la carte |
| `e2e/18-mise-a-jour.spec.mjs` | la vraie mise à jour : la version en ligne (`origin/main`, à rafraîchir avec `git fetch origin main`) est ouverte avec une partie en cours, puis la version testée sort ; l'app s'ouvre, la partie et les cartes gardées sont là. Sauté si les deux versions sont les mêmes |
| `base/` | base de test locale : ses règles d'accès et la liste exacte des fonctions qu'un joueur peut appeler (`regles-acces`), une ligne de vent par parcours (`vent`), chaque demande de l'app comparée au schéma (`demandes-app`) |
| `statique/` | contrôles des fichiers, sans navigateur : les 4 premiers parcours en détail (`donnees`), tous les parcours du catalogue (`catalogue`), secrets, projet iPhone |
| `outils/` | le petit serveur local, le faux Supabase, le catalogue des parcours (`catalogue.mjs`), les fonctions communes (`aide.mjs`) |

Les tests écrivent aussi dans `docs/tests/` :

- `docs/tests/captures/` : captures d'écran (tailles, styles, écrans, problèmes) ;
- `docs/tests/mesures/` : chiffres mesurés (distances, temps de chargement, images par seconde, mémoire).

Ces fichiers sont réécrits à chaque lancement. Les chiffres de vitesse dépendent de l'ordinateur : comparez-les entre deux lancements sur la même machine.

Le rapport du 19 décembre s'appuie sur les captures et les mesures de ce jour-là. Pour les garder après un lancement :

```sh
git checkout -- docs/tests/captures docs/tests/mesures
```

Pour garder les chiffres d'une nouvelle série de tests, copiez-les avant dans un dossier daté. Exemple : `docs/tests/mesures/2026-12-21/`
(54 parcours, nouveau panneau de jeu).

## Quand l'app change

Deux choses changent souvent dans Tee Line. Les tests sont écrits pour suivre sans retouche.

- **Le nombre de parcours.** Les tests ne connaissent pas la liste par cœur : `outils/catalogue.mjs` la lit dans la page de l'app
  (le bloc `const COURSES={…}` de `index.html`). Un parcours ajouté dans l'app est donc contrôlé tout seul : sa fiche contre son
  fichier de données, « Mes parties », ses drapeaux, sa carte LiDAR, sa ligne de vent dans la base, puis son ouverture dans le navigateur.
  L'accueil (nombre de parcours, régions, recherche) est vérifié contre ce même catalogue.
- **Les gestes de partie.** Ils sont écrits une seule fois, dans `outils/aide.mjs` : `coup()` (appui long sur le panneau du bas : la balle
  est marquée), `dansLeTrou()` (panneau glissé à gauche, puis drapeau vert), `appuiPanneau()` et `glisserPanneau()` pour les cas particuliers,
  `rappelDuGeste()` (après un simple toucher, la bulle d'aide rappelle le geste).
  Si le geste change dans l'app, c'est le seul endroit à reprendre ; tous les tests de partie suivent.

## Pièges déjà rencontrés

- `page.waitForFunction` avec une fonction `async` rend la main tout de suite : utiliser `expect.poll`.
- `context.route` coupe la copie des fichiers par le navigateur : les bugs de mise à jour sont alors invisibles. Pour eux, `outils/site-modifiable.mjs`,
  dont la copie de l'app ne contient plus l'adresse du vrai serveur.
- Un deuxième `goto` à la même adresse, ou un rechargement, rouvre le dernier écran (historique de `nav.js`).
- Un lancement interrompu laisse son petit serveur ouvert. Le suivant refuse alors de partir (« port already used ») : fermer l'ancien, ou changer `TEE_PORT`.
  Avant, il s'en servait sans le dire, et testait parfois une autre copie de l'app.
- Lire ce qui se voit (`toBeVisible`), jamais un élément caché : des tests ont vérifié pendant des jours des textes que personne ne voyait.
- Comparer les photos avant et après un ménage (`outils/langues/planches.mjs`, même échelle des deux côtés), et pas seulement les textes.
- Pour compter les images de la carte, compter les passages où WebGL dessine, pas les effacements (deux par image).
- Dans Chromium sans écran, le haut de la carte paraît coupé sur les captures seulement.

## Sécurité : ce que les tests ne font jamais

- **Le vrai serveur Supabase n'est jamais contacté.** Toute requête vers lui est bloquée.
  À la place, un faux Supabase répond. Derrière lui tourne une vraie base PostgreSQL, en mémoire (PGlite),
  construite avec `supabase/schema.sql` et toutes les migrations du dépôt. Elle est effacée à la fin de chaque test.
- **Aucun e-mail n'est envoyé.** Les adresses de test finissent par `.invalid`, une fin d'adresse qui ne peut pas exister.
  Le code de connexion des tests est toujours `123456`.
- **Aucun service météo n'est appelé.** Depuis le 20 décembre, l'app lit le vent dans la base (table `vent`, remplie côté serveur par MET Norway).
  Comme le vrai serveur est coupé pendant les tests, l'app joue sans vent, comme sans réseau. La présence d'une ligne de vent pour chaque parcours
  est vérifiée dans la base de test (`base/vent.test.mjs`). L'ancien service (Open-Meteo), s'il était encore appelé, recevrait un vent fixe.
- **Rien n'est publié** : ni site, ni App Store Connect, ni TestFlight.
- **Aucun fichier de l'app n'est modifié.** Les tests lisent l'app ; ils n'écrivent que dans `tests/` et `docs/tests/`.
- Les identifiants éventuels de comptes de test iraient dans un fichier `tests/.env`, que Git ignore. Les tests actuels n'en ont pas besoin.

## Outils ajoutés (dépendances de développement)

Ajoutés **seulement** dans `tests/package.json`. Le `package.json` de l'app n'a pas changé.

| Outil | À quoi il sert |
| --- | --- |
| `@playwright/test` 1.63.0 | pilote Chromium et WebKit comme un vrai joueur (toucher, GPS, réseau coupé…) |
| `@electric-sql/pglite` | une vraie base PostgreSQL qui tourne en mémoire, pour la base de test |
| `geographiclib-geodesic` | calcule la vraie distance entre deux points GPS sur la Terre, pour vérifier celle de l'app |

## Limites

- **WebKit ne s'installe pas dans le serveur de test en ligne** : il tourne sur le Mac. Le 19 décembre, sous WebKit :
  29 réussis, 9 échecs attendus, 0 vrai échec, en 2 min 34 s. Les fichiers 06, 07 et 08 (vitesse, hors ligne, captures)
  se sautent exprès sous WebKit : ils utilisent des outils propres à Chrome.
- Un navigateur sur ordinateur ne remplace pas un iPhone. Le vrai GPS, la vraie batterie, le soleil, l'app iPhone installée :
  voir la liste « À tester par François » dans le rapport.
