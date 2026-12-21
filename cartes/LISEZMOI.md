# Cartes de score

La base ouverte des cartes de score de Tee Line. Un fichier par parcours, relevé sur la carte du club lui-même.

## Pourquoi cette base

Une carte de score est une suite de faits que le club publie pour ses joueurs : le par, le handicap et la longueur de chaque trou. Les annuaires de golf recopient ces cartes, souvent avec des années de retard et parfois en yards, et leurs conditions interdisent de reprendre leurs pages. Tee Line relève donc chaque carte à la source, écrit d'où elle vient et quel jour, et partage le résultat.

## Licence

Ces fichiers sont partagés sous la licence ODbL 1.0, comme les autres données de parcours (voir [DONNEES.md](../DONNEES.md)). Chacun peut les reprendre, à condition de citer « Tee Line » et de partager ses corrections sous la même licence. Les longueurs, les pars et les handicaps restent ceux des clubs.

## Les règles

1. Une carte vient du club : sa page, son PDF, sa carte en papier photographiée sur place, ou un message du club. Jamais d'un annuaire ni d'une autre app.
2. On recopie ce qui est imprimé. Quand la carte se contredit (un nombre qui ne colle pas avec son total), on garde la valeur que le total confirme et la note le dit.
3. On écrit le jour du relevé : les clubs déplacent leurs départs et refont leurs cartes.
4. Les longueurs sont en mètres. Une carte en yards est convertie (1 yard = 0,9144 m) et la note le dit.

## Un fichier

`cartes/<id>.json`, où `<id>` est le nom du parcours dans l'app (celui de `data-<id>.json` ; `phare` pour `data.json`).

| Champ | Ce qu'il contient |
|---|---|
| `parcours` | le nom du parcours dans l'app |
| `nom`, `lieu` | le club (et le parcours, quand le club en a plusieurs), la commune |
| `site` | le site officiel du club |
| `etat` | `officielle`, `à confirmer` ou `à relever` (voir plus bas) |
| `source.genre` | `site du club`, `message du club` ou `carte papier` |
| `source.page` | la page où la carte se trouve |
| `source.document` | le lien direct vers l'image ou le PDF de la carte, quand il y en a un |
| `source.releve_le` | le jour du relevé, écrit AAAA-MM-JJ |
| `source.note` | ce qu'il faut savoir : une coquille de la carte, une autre carte plus ancienne sur le même site |
| `unite` | `m` |
| `reperes` | les couleurs de départ relevées, de l'arrière vers l'avant : `black`, `white`, `yellow`, `blue`, `red`, `orange`, `green` |
| `totaux_imprimes` | par couleur, les totaux de l'aller et du retour imprimés sur la carte. Ils servent à contrôler la saisie |
| `slope`, `sss` | par couleur, quand la carte les donne. Quand elle donne des valeurs messieurs et des valeurs dames pour la même couleur, ce sont les valeurs messieurs |
| `slope_dames`, `sss_dames` | les valeurs dames, quand la carte les donne à part |
| `trous` | une ligne par trou : `n`, `par`, `hcp` (le handicap du trou), puis une longueur par couleur |

## Les trois états

- **officielle** : relevée sur la carte du club, sans doute connu.
- **à confirmer** : relevée chez le club, mais un doute reste (deux cartes différentes sur le même site, carte ancienne). La note dit lequel.
- **à relever** : le club ne publie pas sa carte, ou elle n'est pas encore saisie. Le fichier donne quand même le site du club.

## Ajouter ou corriger une carte

1. Écrire ou corriger `cartes/<id>.json`, en partant d'un fichier voisin.
2. Lancer `python3 outils/parcours/cartes.py -v`. L'outil contrôle chaque carte (numéros des trous, pars, handicaps tous différents, longueurs plausibles, totaux imprimés), la compare aux données de l'app et réécrit le tableau ci-dessous.
3. Pour mettre la carte dans l'app : `python3 outils/parcours/cartes.py --appliquer <id>`. L'outil refuse quand une longueur change de plus de 3 m, parce que les repères de départ de la carte de l'app sont placés d'après les longueurs : il faut alors les replacer aussi.

Une carte relevée sur place vaut mieux qu'une page de site : la photo de la carte en papier, avec sa date, suffit.

## État des cartes

« Dans l'app » compare la carte au fichier de données du parcours : « identique », ou « écarts » suivi du nombre de valeurs qui diffèrent.

<!-- tableau : écrit par outils/parcours/cartes.py -->
| Parcours | Club | Carte | Relevée le | Dans l'app |
|---|---|---|---|---|
| `aigle` | Le Golf National · L'Aigle, [golf-national.com](https://www.golf-national.com) | à confirmer : par 71, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `airial` | Golf de Moliets, parcours Airial, [golfmoliets.com](https://www.golfmoliets.com/) | officielle : par 31, 9 trous (blanc, jaune, bleu, rouge) | 19/12/2026 | identique |
| `aixmarseille` | Golf Club d'Aix-Marseille, [golfaixmarseille.com](https://www.golfaixmarseille.com) | à confirmer : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `albatros` | Le Golf National · L'Albatros, [golf-national.com](https://www.golf-national.com/) | officielle : par 71, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `albi` | UGOLF Albi Château de Lasbordes, [jouer.golf](https://jouer.golf/) | officielle : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `anahita` | Anahita Golf Club, [yoursunlife.com/anahitagolf](https://www.yoursunlife.com/anahitagolf/) | à relever |  | pas de carte |
| `arcachon` | Golf International d'Arcachon, [golfarcachon.org](https://www.golfarcachon.org/) | officielle : par 72, 18 trous (blanc, jaune, bleu, rouge, orange) | 20/12/2026 | identique |
| `arcangues` | Golf d'Arcangues, [golfdarcangues.com](https://www.golfdarcangues.com/) | officielle : par 72, 18 trous (noir, blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `ariege` | Ecogolf Ariège-Pyrénées, [ecogolf-ariege.fr](https://www.ecogolf-ariege.fr/) | officielle : par 71, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `artiguelouve` | Golf Bluegreen Pau-Artiguelouve, [bluegreen.fr/pau](https://bluegreen.fr/pau/) | officielle : par 71, 18 trous (blanc, jaune, bleu, rouge, orange) | 20/12/2026 | identique |
| `bondueshawtree` | Golf de Bondues · Hawtree, [golfdebondues.com](https://www.golfdebondues.com) | à confirmer : par 73, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `bonduestj` | Golf de Bondues · Trent Jones, [golfdebondues.com](https://www.golfdebondues.com) | à confirmer : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `bordeauxetangs` | Golf Bluegreen Bordeaux-Lac · Les Étangs, [bluegreen.fr](https://bluegreen.fr/) | officielle : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `bordeauxjalle` | Golf Bluegreen Bordeaux-Lac · La Jalle, [bluegreen.fr](https://bluegreen.fr/) | officielle : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `bouliefore` | Racing Club de France La Boulie · La Forêt, [racingclubdefrancelaboulie.com](https://racingclubdefrancelaboulie.com) | à confirmer : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | parcours absent de l'app |
| `boulievallee` | Racing Club de France La Boulie · La Vallée, [racingclubdefrancelaboulie.com](https://racingclubdefrancelaboulie.com) | à confirmer : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | parcours absent de l'app |
| `chantaco` | Golf de Chantaco, [chantaco.com](https://chantaco.com/) | officielle : par 70, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | écarts (82) |
| `chiberta` | Golf de Chiberta, [golfchiberta.com](https://www.golfchiberta.com/) | officielle : par 70, 18 trous (noir, blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `fontainebleau` | Golf de Fontainebleau, [golfdefontainebleau.org](https://www.golfdefontainebleau.org) | à confirmer : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `hardelotdunes` | Golf d'Hardelot · Les Dunes, [hardelotgolfclub.com](https://www.hardelotgolfclub.com) | à confirmer : par 70, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `hardelotpins` | Golf d'Hardelot · Les Pins, [hardelotgolfclub.com](https://www.hardelotgolfclub.com) | à confirmer : par 71, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `heritage` | Heritage Golf Club, parcours Le Château, [heritagegolfclub.mu](https://heritagegolfclub.mu/) | à confirmer : par 72, 18 trous (noir, blanc, jaune, bleu, rouge) | 20/12/2026 | écarts (84) |
| `hossegor` | Golf Club d'Hossegor, [golfhossegor.com](https://www.golfhossegor.com/) | officielle : par 71, 18 trous (noir, blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `ilbarritz` | Golf d'Ilbarritz, [golfilbarritz.com](https://www.golfilbarritz.com/) | officielle : par 32, 9 trous (noir, blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `ileauxcerfs` | Île aux Cerfs Golf Club, [yoursunlife.com/resorts/ile-aux-cerfs](https://www.yoursunlife.com/resorts/ile-aux-cerfs/) | officielle : par 72, 18 trous (noir, blanc, jaune, rouge) | 20/12/2026 | écarts (1) |
| `imperatrice` | Golf de Chiberta, parcours de L'Impératrice, [golfchiberta.com](https://www.golfchiberta.com/) | officielle : par 29, 9 trous (jaune, rouge, orange) | 20/12/2026 | identique |
| `lourdes` | Lourdes Pyrénées Golf Club, [lpgc.fr](https://www.lpgc.fr/) | officielle : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `makila` | Makila Golf Club, [makilagolfclub.com](https://www.makilagolfclub.com/) | officielle : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `medocchateaux` | Cabot Bordeaux (Golf du Médoc), parcours Les Châteaux, [cabot.com/fr/bordeaux](https://cabot.com/fr/bordeaux/) | officielle : par 71, 18 trous (noir, blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `medocvignes` | Cabot Bordeaux (Golf du Médoc), parcours Les Vignes, [cabot.com/fr/bordeaux](https://cabot.com/fr/bordeaux/) | officielle : par 71, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `moliets` | Golf de Moliets, parcours Forêt et Océan, [golfmoliets.com](https://www.golfmoliets.com/) | officielle : par 72, 18 trous (blanc, jaune, bleu, rouge) | 19/12/2026 | identique |
| `montauban` | Golf de Montauban l'Estang, [golfdemontauban.fr](https://www.golfdemontauban.fr/) | officielle : par 72, 18 trous (noir, blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `montchoisy` | Mont Choisy Le Golf, [montchoisy.com/fr/golf-fr](https://www.montchoisy.com/fr/golf-fr/) | officielle : par 72, 18 trous (blanc, jaune, bleu, rouge, vert) | 20/12/2026 | identique |
| `nantes` | Golf de Nantes, [golfclubdenantes.com](https://www.golfclubdenantes.com) | à confirmer : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `pau` | Pau Golf Club 1856, [paugolfclub.com](https://paugolfclub.com/) | officielle : par 69, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `phare` | Golf de Biarritz Le Phare, [golfbiarritz.com](https://golfbiarritz.com/) | officielle : par 69, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | écarts (3) |
| `pinsolle` | Golf de Pinsolle, [golfdepinsolle.com](https://www.golfdepinsolle.com/) | officielle : par 36, 9 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `planchetorte` | Golf de Brive Planchetorte, [golf.brive.fr](https://golf.brive.fr/) | officielle : par 72, 18 trous (noir, blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `saintcloudjaune` | Golf de Saint-Cloud · Le Jaune, [golfdesaintcloud.com](https://www.golfdesaintcloud.com/) | officielle : par 68, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `saintcloudvert` | Golf de Saint-Cloud · Le Vert, [golfdesaintcloud.com](https://www.golfdesaintcloud.com/) | officielle : par 71, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `saintes` | Golf de Saintes Louis Rouyer-Guillet, [golf-saintes.fr](https://www.golf-saintes.fr/) | officielle : par 68, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `saintgermain` | Golf de Saint-Germain · Grand Parcours, [golfstg.org](https://www.golfstg.org) | à confirmer : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | parcours absent de l'app |
| `seignosse` | Golf de Seignosse, [seignosse-golf.com](https://www.seignosse-golf.com/) | à confirmer : par 73, 18 trous (noir, blanc, jaune, bleu, rouge) | 20/12/2026 | écarts (5) |
| `souraide` | Golf Epherra, [golf-basque.com](https://www.golf-basque.com/) | à relever |  | pas de carte |
| `terreblanchechateau` | Terre Blanche · Le Château, [terre-blanche.com](https://www.terre-blanche.com) | à confirmer : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `terreblancheriou` | Terre Blanche · Le Riou, [terre-blanche.com](https://www.terre-blanche.com) | à confirmer : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `touquetforet` | Golf du Touquet · La Forêt, [resonance.golf](https://www.resonance.golf/) | officielle : par 72, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `touquetmanoir` | Golf du Touquet · Le Manoir, [resonance.golf](https://www.resonance.golf/) | officielle : par 34, 9 trous (jaune, rouge) | 20/12/2026 | parcours absent de l'app |
| `touquetmer` | Golf du Touquet · La Mer, [resonance.golf](https://www.resonance.golf/) | officielle : par 71, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |
| `vieilletoulouse` | Golf Club de Toulouse, [golfclubdetoulouse.fr](https://www.golfclubdetoulouse.fr/) | officielle : par 70, 18 trous (blanc, jaune, bleu, rouge) | 20/12/2026 | identique |

Ce qui reste à relever ou à confirmer :

- **Le Golf National · L'Aigle** (`aigle`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Golf Club d'Aix-Marseille** (`aixmarseille`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Anahita Golf Club** (`anahita`, à relever) : Le site donne le nom et le par de chaque trou (4, 5, 4, 5, 3, 4, 4, 3, 4, puis 4, 4, 3, 5, 4, 4, 4, 3, 5 : par 72), pas les longueurs ni les handicaps. Carte à demander au club.
- **Golf de Bondues · Hawtree** (`bondueshawtree`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club. Les handicaps diffèrent d'une page à l'autre.
- **Golf de Bondues · Trent Jones** (`bonduestj`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Racing Club de France La Boulie · La Forêt** (`bouliefore`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Racing Club de France La Boulie · La Vallée** (`boulievallee`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Golf de Fontainebleau** (`fontainebleau`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Golf d'Hardelot · Les Dunes** (`hardelotdunes`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Golf d'Hardelot · Les Pins** (`hardelotpins`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Heritage Golf Club, parcours Le Château** (`heritage`, à confirmer) : Carte de score 2021 du club (PDF), identique au guide du parcours auquel le site du club renvoie (ecaddy.co.za/gcl/courses/lechateau). La page du club annonce aujourd'hui d'autres noms de repères (Gold, White, Blue, Green, Red) et des totaux voisins (6 498, 6 121, 5 740, 5 214, 4 761 m) : demander au club sa carte en cours.
- **Golf de Nantes** (`nantes`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Golf de Saint-Germain · Grand Parcours** (`saintgermain`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Golf de Seignosse** (`seignosse`, à confirmer) : Carte de score 2022 du club (PDF) : c'est elle qui est saisie ici, ses totaux tombent juste. Le trou 18 est un par 6 (666 m des noirs), le parcours un par 73. La page « Parcours 18 trous » du même site affiche d'autres longueurs, jusqu'à 12 m d'écart par trou (trou 18 : 635, 561, 529 et 457 m) : demander au club laquelle des deux est en cours. La carte a aussi des repères violets et orange (école de golf), pas repris ici. SSS et slope recopiés tels qu'imprimés.
- **Golf Epherra** (`souraide`, à relever) : Le site du club n'a pas de carte de score : il annonce seulement 18 trous, par 67, 4 500 m. À demander au club ou à relever sur place.
- **Terre Blanche · Le Château** (`terreblanchechateau`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
- **Terre Blanche · Le Riou** (`terreblancheriou`, à confirmer) : Carte relevée sur une page publique d'annuaire (le club ne publie pas de carte en ligne). À confirmer avec la carte du club.
<!-- fin du tableau -->
