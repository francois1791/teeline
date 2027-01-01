# Tee Line en plusieurs langues

Le français est écrit dans le code de l'app et reste la référence. Une autre langue est **un seul fichier**,
`beta/langues/<code>.js`, qui donne pour chaque texte français sa traduction. Sans ce fichier, ou pour un texte
qu'il n'a pas, l'app affiche le français : une traduction incomplète ne casse rien.

Langues de l'app, en plus du français : l'anglais britannique (`en.js`), l'allemand (`de.js`), l'espagnol d'Espagne
(`es.js`) et l'italien (`it.js`), dans `beta/langues/`. Un téléphone réglé dans une autre langue reçoit l'anglais.

## Comment l'app choisit sa langue

1. **Le choix du joueur.** Dans les Réglages (le rond de droite, en haut de l'accueil), la première ligne, « Langue »,
   dit la langue en cours et ouvre sur place le menu des langues de l'app, une par ligne, chacune écrite
   dans sa langue. Le choix est gardé dans le téléphone
   (`localStorage`, clé `tee.langue`, le français aussi) et la page se recharge dans la langue choisie. Il passe
   avant tout. `?langue=en` ou `?langue=fr` dans l'adresse fait le même choix ; `?langue=auto` l'oublie.
2. **Sinon, la langue du téléphone** : la première de ses langues qui est le français ou une langue traduite ;
   aucune des deux, l'anglais.

**L'app iPhone et l'app Android font de même.** Leur navigateur reçoit les langues du téléphone. Sur iPhone, ce sont
les langues préférées des réglages, ou la langue choisie pour Tee Line dans Réglages › Tee Line (dans le code de
WebKit : le réglage `AppleLanguages` de l'app, `AuxiliaryProcessProxyCocoa.mm`) ; un iPhone ne donne souvent que la
première. `outils/ios-reglages.mjs`, lancé à chaque construction (`npm run ios`), déclare en plus les langues de
l'app à iOS (`CFBundleLocalizations` dans Info.plist) : c'est ce qui fait suivre les fenêtres d'iOS dans l'app
(les boutons de la demande de position) et apparaître la ligne « Langue » dans Réglages › Tee Line. La phrase de
la demande de position a un fichier par langue, `ios/App/App/<code>.lproj/InfoPlist.strings` ; le même outil
inscrit dans le projet Xcode ceux des langues venues après l'anglais.

**Les unités suivent la région du téléphone** (`TeeL.region`, `TeeL.yards`). Sans choix du joueur dans les Réglages,
les distances partent en yards au Royaume-Uni, en Irlande et aux États-Unis. Le vent et les grandes distances
suivent le même réglage : mph et miles avec les yards, km/h et km avec les mètres (`TeeU`, dans `index.html`).

**Un outil qui ouvre l'app dans un navigateur** (tests, captures d'écran) : un navigateur d'essai se dit souvent
anglais (Playwright : `en-US`), l'app s'y ouvre donc en anglais et en yards. Lui donner `locale: 'fr-FR'`, ou
ouvrir l'app une fois avec `?langue=fr` (les unités, elles, suivent toujours la région du navigateur).

## Écrire un texte dans l'app

Tout texte vu ou entendu par le joueur passe par l'une de ces quatre fonctions (définies dans `beta/langue.js`,
chargé avant tout le reste) :

| Écriture | Usage |
|---|---|
| `tt('Trou fini')` | un texte |
| `tt('Coup enregistré avec : {0}.', club)` | un texte et ses valeurs : `{0}`, `{1}`… |
| `ttn(n, '{n} coup', '{n} coups')` | un texte qui s'accorde avec un nombre |
| `ttc('lancer', 'Départ')` | un mot français qui a plusieurs sens : le premier argument dit lequel |
| `ttcn('club', n, '{n} coup', '{n} coups')` | les deux à la fois |

Règles :

- Le texte est écrit **en clair entre guillemets**, jamais dans une variable : c'est ce que lisent les outils.
- Une phrase reste entière, avec ses valeurs dedans (`{0}`), pour que chaque langue les place où elle veut.
  Pas de phrase collée par morceaux (`'Il reste ' + n + ' trous'`).
- Jamais de pluriel bricolé (`'coup' + (n > 1 ? 's' : '')`) : `ttn`.
- Dates et nombres : `toLocaleDateString(TeeL.loc, …)`, `TeeL.dec(3.5)` pour la virgule.
- Un mot glissé au milieu d'une phrase perd sa majuscule avec `TeeL.bas(mot)`, jamais avec `.toLowerCase()` :
  en allemand les noms gardent la leur.
- Distances de jeu : `TeeU.f(m)` (mètres ou yards, voir la ligne « Distances » des Réglages).
- Les balises fixes de `index.html` (textes, `aria-label`, `placeholder`, `title`, `alt`) s'écrivent en français,
  sans rien autour : `TeeL.page()` les traduit au démarrage. `translate="no"` met une balise à l'abri (le logo),
  `data-tc="sens"` donne le sens d'un mot qui en a plusieurs.
- La liste des golfs (`catalogue.json`, `COURSES` dans le code) reste en français brut, dans toutes les langues : c'est avec elle que le code
  range, compare et cherche (zone, région, pays, « 18 trous »). Ce qui s'affiche se traduit là où ça s'affiche :
  `TeeL.nom(c.zone)` pour un nom de lieu (« Île Maurice » → « Mauritius » ; seuls les noms de la liste `lieux`
  du fichier de langue changent), `TeeL.sous(c.sub)` pour le sous-titre (« 18 trous » → « 18 holes »). Les noms
  de golfs et de villes ne se traduisent pas. Les notes « Sources » sont traduites par `TeeL.parcours` avec des
  modèles de phrase (`motifs` à la fin du fichier de langue) : garder les tournures de `outils/parcours/brancher.py`.
  Après une traduction de note ou de lieu ajoutée ici : `node outils/catalogue.mjs`. La liste emporte ces traductions avec elle, pour les
  apps déjà installées.

## Les outils

Dans ce dossier, après `npm install` (acorn, parse5) :

| Commande | Ce qu'elle fait |
|---|---|
| `node baliser.mjs` | dit quels textes de `beta/` n'ont pas encore leur balise `tt('…')` |
| `node baliser.mjs --ecrire` | pose les balises et les retouches de `retouches.txt`. Se rejoue sans rien changer. Prouve, pour chaque balise, que le français rendu est le même qu'avant |
| `node recenser.mjs` | compte les textes et les mots à traduire (`--tsv fichier` pour la liste complète) |
| `node controler.mjs` | contrôle chaque langue : texte oublié, valeur `{0}` perdue, pluriel manquant, traduction orpheline, typographie. `--manquants` écrit les lignes à coller dans le fichier de langue, `--notes` montre les notes des parcours traduites, `--longs` les traductions nettement plus longues que le français |
| `node planches.mjs` | parcourt l'app écran par écran dans chaque langue et photographie chaque écran (voir plus bas) |
| `node essai-telephone.mjs` | ouvre l'app sur des téléphones simulés (français, britannique, allemand, espagnol, italien, néerlandais, app iPhone, app Android…) et vérifie la langue et les unités qu'elle prend toute seule. À relancer après tout changement du choix de la langue dans `langue.js` |

`reglages.mjs` contient ce que l'outil doit savoir de l'app (noms propres, tables laissées telles quelles, mots
techniques). `retouches.txt` garde les endroits réglés à la main lors du premier balisage (pluriels, accords, le
menu de langue, la grille des clubs) : chaque retouche est un « avant, après », aujourd'hui déjà posé dans `main`.

**Après chaque changement de texte dans l'app** : `node baliser.mjs --ecrire`, puis `node controler.mjs`.
Le contrôle doit finir par « Tout est traduit, rien à signaler » **pour chaque langue** : un texte nouveau se traduit
dans les quatre fichiers de `beta/langues/`. `node controler.mjs --manquants` écrit les lignes à coller dans chacun.
L'en-tête de chaque fichier donne ses règles (tutoiement, guillemets, mots des Règles de golf) ; le tableau
« Le vocabulaire » plus bas les réunit.

**Les quatre pages d'information** (Crédits, Mentions légales, Confidentialité, Conditions) ne s'écrivent pas dans
`beta/` : leur français est dans `outils/pages/pages_info.py`, chaque traduction dans `outils/pages/pages_<code>.py`, et
`node controler.mjs` les contrôle aussi (« pages d'information »). Mode d'emploi : `outils/pages/LISEZMOI.md`.

## Les planches : chaque écran, dans chaque langue

`node planches.mjs` sert l'app en local, joue les gestes d'un joueur (`planches-ecrans.mjs`) et photographie
chaque écran en français puis dans l'autre langue. Rien ne sort de l'ordinateur : le serveur des comptes est un
décor (`planches-serveur.mjs`, joueurs inventés, code de connexion 123456), l'heure est fixe, le GPS est simulé.
Il faut Playwright et son Chromium sur la machine.

Il écrit dans le dossier de sortie `planche.html` (français et autre langue côte à côte), `rapport.json`, et
affiche :

- les textes demandés à la traduction et absents du fichier de langue ;
- les erreurs JavaScript ;
- les débordements : texte coupé, qui dépasse de sa case, sorti de l'écran, ou sur une ligne de plus qu'en français ;
- les textes restés identiques dans les deux langues. Une fois relus (noms propres, unités), on les range dans
  `planches-pareils.txt` ;
- les traductions qu'aucun écran n'a montrées (`jamais-vus-<code>.txt`) : ce qui reste à relire à la main.

Options utiles : `--langues fr`, `--ecrans accueil,partie`, `--sortie dossier`, `--echelle 1` (photos légères),
`--app <autre copie du dépôt>`, `--bilan` (refait le contrôle et la planche d'un passage déjà fait, en quelques
secondes : après avoir complété `planches-pareils.txt`, par exemple).

D'ordinaire le téléphone simulé est français, et l'autre langue est celle que le joueur aurait choisie dans les Réglages.
`--telephone en-GB` fait le passage de l'anglais sur un téléphone britannique qui n'a rien choisi : l'app doit
prendre l'anglais toute seule, avec les yards, les miles et les mph. Avec un téléphone dans une langue que l'app
n'a pas (`--telephone nl-NL`), c'est encore le passage de l'anglais qui se fait sur ce téléphone : anglais et mètres.

**Prouver que le français n'a pas bougé** : un passage sur main, un passage sur la branche, puis la comparaison.

    node planches.mjs --langues fr --app <copie de main> --sortie /tmp/avant
    node planches.mjs --langues fr --sortie /tmp/apres
    node planches.mjs --langues fr --sortie /tmp/apres --comparer /tmp/avant

Un nouvel écran dans l'app : ajouter ses gestes dans `planches-ecrans.mjs` (par identifiants, jamais par
textes), relancer.

## Ajouter une langue

1. Copier `beta/langues/en.js` en `beta/langues/<code>.js`, traduire la colonne de droite, puis à la fin les `motifs`
   et les `mots` (notes des parcours) et les `lieux` (pays et régions qui ont un nom dans cette langue).
2. Dans `beta/langue.js` : ajouter le code à `LANGUES` (avec sa région, pour les dates) et son nom à `NOMS`.
   La ligne « Langue » des Réglages gagne la sienne toute seule. Ajouter le même code à `LANGUES` dans `outils/ios-reglages.mjs`
   et écrire la phrase de la demande de position dans `ios/App/App/<code>.lproj/InfoPlist.strings` : l'app iPhone
   déclarera la langue à iOS et inscrira ce fichier dans le projet Xcode à sa prochaine construction.
3. Ajouter le fichier aux listes `APP` et `CACHE` de `beta/bascule.py`.
4. Les pages d'information : créer `outils/pages/pages_<code>.py` sur le modèle de `pages_en.py` et ajouter le code à
   `LANGUES` dans `outils/pages/pages_info.py` (voir `outils/pages/LISEZMOI.md`).
5. Les règles d'écriture de la langue (guillemets, espaces, ponctuation) : `REGLES` dans `controler.mjs`. Les phrases
   attendues dans `essai-telephone.mjs` (un téléphone dans cette langue la reçoit).
6. `node controler.mjs`, `node essai-telephone.mjs`, puis `node planches.mjs --langues fr,<code>` et relire la planche.

## Le vocabulaire

Les mots sont ceux des Règles de golf publiées dans chaque langue (R&A et fédérations, lues le 22 décembre 2026).
Dans l'app on tutoie le joueur ; les pages d'information le vouvoient (« Sie », « usted », « Lei »), comme le français.

| Français | English | Deutsch | Español | Italiano |
|---|---|---|---|---|
| parcours | course | Platz | campo | campo |
| partie | round | Runde | vuelta | giro |
| trou | hole | Loch | hoyo | buca |
| départ (le lieu) | tee | Abschlag | salida | partenza, tee |
| repères blancs, jaunes… | White, Yellow tees | Abschlag Weiß, Gelb | barras blancas, amarillas | tee bianchi, gialli |
| drapeau | flag | Fahne | bandera | bandiera |
| coup | shot | Schlag | golpe | colpo |
| pénalité | penalty | Strafschlag | penalización | penalità |
| zone à pénalité | penalty area | Penalty Area | área de penalización | area di penalità |
| hors limites | out of bounds | Aus | fuera de límites | fuori limite |
| dropper | drop | droppen | dropar | droppare |
| carte de score | scorecard | Scorekarte | tarjeta | scorecard |
| club | club | Schläger | palo | bastone |
| bois, hybrides, fers | woods, hybrids, irons | Hölzer, Hybrids, Eisen | maderas, híbridos, hierros | legni, ibridi, ferri |
| Repérage | Course preview | Platzübersicht | Reconocimiento | Ricognizione |
| relevé (du contributeur) | reading | Messung | medición | rilievo |
| contributeur | contributor | Mitwirkender | colaborador | contributore |
| Réglages | Settings | Einstellungen | Ajustes | Impostazioni |
| clé d'accès | passkey | Passkey | llave de acceso | passkey |

Les clubs s'abrègent dans chaque langue (fer 7 : `F7`, `7i`, `E7`, `H7`, `F7` ; hybride 3 : `H3`, `3H`, `Hy3`, `Hb3`, `Ib3`).
Les départements français restent en français ; les pays, les régions et les lieux étrangers qui ont un nom d'usage
dans la langue sont dans la liste `lieux` de son fichier.

## Depuis que les balises sont dans main

Depuis le 21 décembre 2026 (commit `cb22b5d`), les fichiers de l'app portent leurs balises dans `main` : on les modifie
directement, comme n'importe quel code. Un texte nouveau s'écrit en français, en clair ou tout de suite dans `tt('…')` ;
`node baliser.mjs --ecrire` pose les balises oubliées, `node controler.mjs` dit ce qui manque dans chaque langue
(`--manquants` donne les lignes à coller dans le fichier de langue). En attendant sa traduction, un texte s'affiche en
français.

Ce que l'outil peut dire, et quoi faire :

- **Il veut baliser une valeur technique** (`'LIGHT'`, un nom de style) : l'ajouter à `IGNORER` dans `reglages.mjs`.
- **« À régler à la main »** (un pluriel bricolé, une valeur collée à un mot) : réécrire la ligne avec `ttn` ou une
  phrase entière dans `tt`, comme dans le tableau plus haut.
- **« le code de cette retouche a changé »** : `retouches.txt` garde les endroits balisés à la main lors du premier
  balisage (pluriels, accords, la liste des parcours). Si l'on réécrit une de ces lignes, l'outil s'arrête et
  nomme le bloc. Vérifier que la nouvelle ligne garde son texte dans `tt`, `ttn`, `ttc` ou `TeeL`, puis retirer le bloc
  de `retouches.txt` (ou y mettre le nouveau code).

Une fusion de `main` en conflit sur un fichier de `beta/` se résout comme d'habitude, en gardant les balises et son
propre changement ; puis `node baliser.mjs --ecrire` et `node controler.mjs`.

Une branche partie d'avant les balises : fusionner d'abord `8fed1ed` (main juste avant les balises), puis `cb22b5d`.
En cas de conflit à cette seconde fusion, garder sa propre version des sept fichiers de l'app
(`git checkout --ours -- beta/index.html beta/clubs.js beta/compte.js beta/mesparties.js beta/statistiques.js beta/styles.js beta/vip.js`)
et lancer `node outils/langues/baliser.mjs --ecrire`, qui repose toutes les balises et toutes les retouches sur ces
fichiers. Fusionner ensuite le reste de `main`.

Sans `beta/langue.js`, l'app ne démarre pas (`tt` n'existe plus) : il reste dans toute liste de fichiers de l'app
(`bascule.py`, copie vers l'app iPhone ou Android).
