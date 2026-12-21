# Tee Line en plusieurs langues

Le français est écrit dans le code de l'app et reste la référence. Une autre langue est **un seul fichier**,
`beta/langues/<code>.js`, qui donne pour chaque texte français sa traduction. Sans ce fichier, ou pour un texte
qu'il n'a pas, l'app affiche le français : une traduction incomplète ne casse rien.

Langue livrée : l'anglais britannique (`beta/langues/en.js`).

## Comment le joueur change de langue

Sur l'accueil, le globe ouvre un petit menu (FR, EN). Le choix est gardé dans le téléphone (`localStorage`,
clé `tee.langue`) et la page se recharge dans la langue choisie. Sans choix, l'app est en français.
`?langue=en` dans l'adresse fait le même choix, `?langue=fr` revient au français.

L'app ne suit pas encore la langue du téléphone : l'app iPhone ne déclare aujourd'hui que l'anglais, tous les
iPhone passeraient en anglais. Il faudra d'abord déclarer le français et l'anglais dans le projet Xcode.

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
- Distances de jeu : `TeeU.f(m)` (mètres ou yards, voir le réglage de Mon compte).
- Les balises fixes de `index.html` (textes, `aria-label`, `placeholder`, `title`, `alt`) s'écrivent en français,
  sans rien autour : `TeeL.page()` les traduit au démarrage. `translate="no"` met une balise à l'abri (le logo),
  `data-tc="sens"` donne le sens d'un mot qui en a plusieurs.
- La table des parcours (`COURSES`) reste en français brut, dans toutes les langues : c'est avec elle que le code
  range, compare et cherche (zone, région, pays, « 18 trous »). Ce qui s'affiche se traduit là où ça s'affiche :
  `TeeL.nom(c.zone)` pour un nom de lieu (« Île Maurice » → « Mauritius » ; seuls les noms de la liste `lieux`
  du fichier de langue changent), `TeeL.sous(c.sub)` pour le sous-titre (« 18 trous » → « 18 holes »). Les noms
  de golfs et de villes ne se traduisent pas. Les notes « Sources » sont traduites par `TeeL.parcours` avec des
  modèles de phrase (`motifs` à la fin du fichier de langue) : garder les tournures de `outils/parcours/nouveau.py`.

## Les outils

Dans ce dossier, après `npm install` (acorn, parse5) :

| Commande | Ce qu'elle fait |
|---|---|
| `node baliser.mjs` | dit quels textes de `beta/` n'ont pas encore leur balise `tt('…')` |
| `node baliser.mjs --ecrire` | pose les balises et les retouches de `retouches.txt`. Se rejoue sans rien changer. Prouve, pour chaque balise, que le français rendu est le même qu'avant |
| `node recenser.mjs` | compte les textes et les mots à traduire (`--tsv fichier` pour la liste complète) |
| `node controler.mjs` | contrôle chaque langue : texte oublié, valeur `{0}` perdue, pluriel manquant, traduction orpheline, typographie. `--manquants` écrit les lignes à coller dans le fichier de langue, `--notes` montre les notes des parcours traduites, `--longs` les traductions nettement plus longues que le français |
| `node planches.mjs` | parcourt l'app écran par écran dans chaque langue et photographie chaque écran (voir plus bas) |

`reglages.mjs` contient ce que l'outil doit savoir de l'app (noms propres, tables laissées telles quelles, mots
techniques). `retouches.txt` contient les endroits réglés à la main (pluriels, accords, le globe, la grille des
clubs) : chaque retouche est un « avant, après » que l'outil rejoue.

**Après chaque changement de texte dans l'app** : `node baliser.mjs --ecrire`, puis `node controler.mjs`.
Le contrôle doit finir par « Tout est traduit, rien à signaler ».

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
   Le menu du globe gagne sa ligne tout seul.
3. Ajouter le fichier aux listes `APP` et `CACHE` de `beta/bascule.py`.
4. `node controler.mjs`, puis `node planches.mjs --langues fr,<code>` et relire la planche.

## Quand main a bougé (fusion)

Les fichiers de l'app portent des balises : une fusion peut entrer en conflit. La recette, sans rien perdre :

    git merge origin/main            # en cas de conflit sur un fichier de beta/ :
    git checkout origin/main -- beta/index.html beta/clubs.js beta/compte.js beta/mesparties.js beta/statistiques.js beta/styles.js beta/vip.js
    node outils/langues/baliser.mjs --ecrire
    node outils/langues/controler.mjs

L'outil repose toutes les balises et toutes les retouches sur les fichiers de main. Si une retouche ne trouve
plus son « avant » (le code a changé), il s'arrête et dit laquelle : on la met à jour dans `retouches.txt`.
