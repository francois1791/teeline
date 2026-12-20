# Tests automatiques de Tee Line

Ces tests jouent à Tee Line à votre place, dans un navigateur piloté par un programme.
Un joueur virtuel marche sur les 4 parcours, tape ses coups, coupe le réseau, crée un compte, ferme l'app en pleine partie…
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

Comptez 10 à 15 minutes. La commande lance, dans l'ordre :

1. les règles d'accès de la base de données (sur une base de test, jamais sur le vrai serveur) ;
2. les contrôles des fichiers (données des parcours, secrets, app installable, projet iPhone) ;
3. l'app dans le navigateur : Chromium (le moteur de Chrome), et WebKit (le moteur de Safari) s'il est installé.

Le bilan s'affiche à la fin. `npm run rapport` ouvre ensuite le détail dans le navigateur, avec les captures des tests ratés.

## Lancer seulement une partie

| Commande | Ce qu'elle teste |
| --- | --- |
| `npm run test:base` | les règles d'accès de la base (qui peut lire ou écrire quoi) |
| `npm run test:statique` | les fichiers : données des parcours, secrets, app installable, projet iPhone |
| `npm run test:chromium` | l'app dans Chromium |
| `npm run test:webkit` | l'app dans WebKit, le moteur de l'iPhone (sur le Mac) |
| `npx playwright test e2e/04-partie.spec.mjs` | un seul fichier |
| `npx playwright test -g "partie complète"` | les tests dont le nom contient ces mots |

Par défaut, les tests visent la bêta (`/beta/`). Pour tester l'app principale :

```sh
TEE_CHEMIN=/ npm test
```

Autres réglages : `TEE_WORKERS=3` lance 3 tests en même temps (2 par défaut) ; `TEE_PORT` change le port du petit serveur local (8765 par défaut).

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
| `e2e/01-accueil.spec.mjs` | accueil, polices, recherche de parcours, mode sombre, bouton retour |
| `e2e/02-parcours.spec.mjs` | écran de départ et Repérage des 18 trous, sur chaque parcours |
| `e2e/03-gps.spec.mjs` | GPS simulé : distance au drapeau à 1 m près, coups au bon endroit, GPS imprécis, refusé, perdu, qui saute |
| `e2e/04-partie.spec.mjs` | partie complète de 9 trous, fermeture brutale, appuis répétés, partie de 5 h, fuseau horaire, mode avion |
| `e2e/05-compte.spec.mjs` | compte : code par e-mail, envoi des parties, mode avion, serveur en panne, déconnexion, suppression du compte |
| `e2e/06-vitesse.spec.mjs` | temps de chargement en 4G lente, images par seconde (batterie), mémoire, réseau au repos |
| `e2e/07-hors-ligne.spec.mjs` | l'app sans réseau, y compris un parcours jamais ouvert |
| `e2e/08-ecrans.spec.mjs` | 3 tailles d'iPhone, paysage, 4 styles de carte, captures de tous les écrans |
| `e2e/09-robustesse.spec.mjs` | 300 appuis au hasard en pleine partie (le « singe ») |
| `e2e/10-corrections.spec.mjs` | corrections P-01, P-03 et P-05 du rapport (GPS d'iOS avec un faux iPhone, liens dans l'app, raison du GPS sous la distance) ; sautés tant que l'app testée n'a pas ces corrections |
| `base/` | base de test locale et ses règles d'accès |
| `statique/` | contrôles des fichiers, sans navigateur |
| `outils/` | le petit serveur local, le faux Supabase, les fonctions communes |

Les tests écrivent aussi dans `docs/tests/` :

- `docs/tests/captures/` : captures d'écran (tailles, styles, écrans, problèmes) ;
- `docs/tests/mesures/` : chiffres mesurés (distances, temps de chargement, images par seconde, mémoire).

Ces fichiers sont réécrits à chaque lancement. Les chiffres de vitesse dépendent de l'ordinateur : comparez-les entre deux lancements sur la même machine.

## Sécurité : ce que les tests ne font jamais

- **Le vrai serveur Supabase n'est jamais contacté.** Toute requête vers lui est bloquée.
  À la place, un faux Supabase répond. Derrière lui tourne une vraie base PostgreSQL, en mémoire (PGlite),
  construite avec `supabase/schema.sql` et toutes les migrations du dépôt. Elle est effacée à la fin de chaque test.
- **Aucun e-mail n'est envoyé.** Les adresses de test finissent par `.invalid`, une fin d'adresse qui ne peut pas exister.
  Le code de connexion des tests est toujours `123456`.
- **Le service météo (Open-Meteo) est remplacé** par un vent fixe (14 km/h d'ouest), pour que les tests ne dépendent pas d'Internet.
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
