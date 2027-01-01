# Données de Tee Line : sources et licences

Le code de Tee Line est © FLS, tous droits réservés (fichier `LICENSE`). Ce fichier-ci parle des **données** : les parcours, le relief, les cartes de score.

## Ce qui est partagé, et sous quelle licence

Les fichiers de parcours de ce dépôt forment une base de données dérivée d'OpenStreetMap. Ils sont partagés sous la même licence qu'OpenStreetMap, l'**Open Database License 1.0 (ODbL)** : https://opendatacommons.org/licenses/odbl/1-0/

Cela concerne :

- `data.json` et `data-<parcours>.json` : contours, greens, fairways, bunkers, plans d'eau, lignes de jeu, départs, cartes de score ;
- `traces/<parcours>.svg` : le dessin des lignes de jeu (quatre parcours, pour l'app principale actuelle) ;
- `vitrine/golfs-1.json` et `vitrine/golfs-2.json` : les mêmes tracés, allégés, pour la page d'accueil de teeline.eu (sans l'île Maurice) ;
- `lidar/<parcours>/` : relief, courbes de niveau, arbres, talus des bunkers, découpés sur les contours du parcours ;
- `cartes/` : la base ouverte des cartes de score.

En pratique, la licence ODbL permet de copier, d'utiliser et de modifier ces fichiers, y compris pour un usage commercial, à trois conditions :

1. citer les sources (la mention est plus bas) ;
2. partager sous la même licence toute base de données tirée de ces fichiers ;
3. garder cette base ouverte : si vous la diffusez sous une forme verrouillée, il faut aussi en donner une version libre.

Mention à reprendre : « Données de parcours : Tee Line, © les contributeurs d'OpenStreetMap (ODbL), relief IGN (Licence Ouverte 2.0). »

### Exception : le relief de l'île Maurice

Le relief de `lidar/heritage/`, `lidar/montchoisy/` et `lidar/anahita/` vient du relevé d'altitude 2021 de la Land Drainage Authority de Maurice. Ce relevé est publié sans licence. Ces fichiers ne sont donc **pas** couverts par la licence ODbL ci-dessus : pour les réutiliser, il faut l'accord de la Land Drainage Authority. Ils seront retirés de Tee Line si elle le demande.

## Les sources

| Source | Ce qui en vient | Licence et mention |
|---|---|---|
| OpenStreetMap | Contours des golfs, greens, fairways, bunkers, plans d'eau, lignes de jeu, repères de départ | ODbL 1.0. « © les contributeurs d'OpenStreetMap », https://www.openstreetmap.org/copyright |
| IGN, LiDAR HD (MNT et MNH, maille 0,5 m) | Relief, courbes de niveau, arbres, talus, pour les parcours de France | Licence Ouverte 2.0 (Etalab). « Source : IGN, LiDAR HD, données téléchargées en décembre 2026 » |
| IGN, RGE ALTI | Relief d'origine du Phare, d'Ilbarritz, de Chiberta et de L'Impératrice dans les fichiers `data*.json` | Licence Ouverte 2.0 (Etalab). « Source : IGN, RGE ALTI » |
| IGN, photos aériennes (BD ORTHO) | Tracés faits à la main là où OpenStreetMap était incomplet (Chantaco, Pinsolle, Souraïde, quelques greens et bunkers) | Licence Ouverte 2.0 (Etalab). « Source : IGN, BD ORTHO » |
| Land Drainage Authority, Maurice | Relief de Heritage, Mont Choisy et Anahita | Pas de licence publiée (voir l'exception plus haut) |
| Esri World Imagery | Photo satellite regardée pour tracer à la main à Maurice (Mont Choisy, Anahita, ordre des trous à Heritage). Aucune image n'est copiée dans le dépôt. | Conditions d'utilisation d'Esri |
| Autres pays : relevés d'altitude et photos aériennes des services publics | Relief, courbes de niveau, arbres et contrôle des tracés hors de France | Chaque producteur a sa licence et sa mention exacte : `outils/lidar/sources.py` et la page « Crédits » |
| Clubs de golf | Par, handicaps et longueurs des trous | Voir `cartes/LISEZMOI.md` : la source de chaque carte de score y est notée |
| MET Norway | Vent (lu par l'app dans la base, pas dans ce dépôt) | CC BY 4.0. « Données : MET Norway » |

Chaque fichier `data*.json` rappelle ses propres sources dans son champ `src`. Dans l'app, elles s'affichent en touchant la ligne « © OpenStreetMap · IGN » sous la carte.

## Pour ajouter un parcours

1. Garder la mention des sources dans le champ `src` du fichier de données et dans les `notes` du parcours (`catalogue.json`, écrit par `outils/parcours/brancher.py` d'après la fiche).
2. Si le parcours a d'autres sources que OpenStreetMap et l'IGN, donner sa ligne de crédit dans `outils/lidar/sources.py` (champ `cr`).
3. Noter la carte de score dans `cartes/` avec l'adresse de la page du club et la date du relevé.
4. Ne pas copier de carte de score depuis un annuaire (GolfPass, 1golf.eu et autres) : demander la carte au club ou la relever sur son site.
5. Ne pas télécharger d'images Esri par script : regarder la photo et tracer à la main est permis, l'extraction en masse ne l'est pas.
6. Ajouter le parcours à la table du vent : `python3 outils/parcours/vent_sql.py` écrit la liste à coller dans une nouvelle migration (voir `supabase/LISEZMOI.md`).
7. Faire sa petite carte, celle que l'accueil trace : `python3 outils/parcours/petite_carte.py <id>` écrit `lidar/<id>/trace.json`. À refaire quand ses fairways, ses greens, son eau ou ses lignes de jeu changent.
8. Mettre la liste des golfs au propre, puis la vérifier : `node outils/catalogue.mjs`, `node outils/catalogue.mjs --controle`. Une fois `catalogue.json` en ligne, le golf est chez tous les joueurs, sans nouvelle version de l'app. Même chose après la correction d'un parcours.
