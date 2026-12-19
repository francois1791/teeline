# Longueurs des trous : carte de Tee Line contre carte de score

Mesuré par `tests/statique/donnees.test.mjs` : longueur depuis le repère de départ de la couleur, le long de la ligne de jeu, jusqu’au drapeau. Écart toléré : 5 %. Version testée : main du 19 décembre 2026 (f14aa24).

## Le Phare (23 écarts)

| Trou | Départ | Carte Tee Line | Carte de score | Écart |
| --- | --- | --- | --- | --- |
| 1 | bleu | 462 m | 415 m | +11 % |
| 1 | jaune | 414 m | 444 m | -7 % |
| 5 | bleu | 109 m | 119 m | -9 % |
| 7 | bleu | 357 m | 289 m | +23 % |
| 7 | rouge | 381 m | 282 m | +35 % |
| 8 | bleu | 145 m | 169 m | -14 % |
| 8 | rouge | 150 m | 161 m | -7 % |
| 8 | jaune | 169 m | 188 m | -10 % |
| 9 | bleu | 222 m | 246 m | -10 % |
| 9 | jaune | 261 m | 278 m | -6 % |
| 11 | blanc | 324 m | 341 m | -5 % |
| 12 | rouge | 100 m | 87 m | +15 % |
| 12 | jaune | 116 m | 109 m | +7 % |
| 13 | rouge | 299 m | 279 m | +7 % |
| 14 | bleu | 91 m | 101 m | -10 % |
| 14 | rouge | 99 m | 91 m | +9 % |
| 15 | rouge | 351 m | 332 m | +6 % |
| 15 | blanc | 361 m | 401 m | -10 % |
| 16 | rouge | 484 m | 411 m | +18 % |
| 16 | blanc | 460 m | 499 m | -8 % |
| 17 | blanc | 157 m | 167 m | -6 % |
| 17 | jaune | 152 m | 161 m | -6 % |
| 18 | rouge | 328 m | 309 m | +6 % |

## Ilbarritz (8 écarts)

| Trou | Départ | Carte Tee Line | Carte de score | Écart |
| --- | --- | --- | --- | --- |
| 1 | jaune | 291 m | 274 m | +6 % |
| 4 | blanc | 102 m | 116 m | -12 % |
| 4 | jaune | 87 m | 101 m | -14 % |
| 5 | bleu | 143 m | 160 m | -11 % |
| 5 | rouge | 129 m | 142 m | -9 % |
| 6 | blanc | 170 m | 181 m | -6 % |
| 6 | jaune | 148 m | 161 m | -8 % |
| 8 | bleu | 338 m | 357 m | -5 % |

## Chiberta (22 écarts)

| Trou | Départ | Carte Tee Line | Carte de score | Écart |
| --- | --- | --- | --- | --- |
| 1 | bleu | 428 m | 406 m | +5 % |
| 2 | blanc | 294 m | 322 m | -9 % |
| 2 | jaune | 269 m | 301 m | -10 % |
| 4 | blanc | 125 m | 135 m | -7 % |
| 4 | jaune | 120 m | 129 m | -7 % |
| 4 | bleu | 107 m | 121 m | -12 % |
| 4 | rouge | 102 m | 111 m | -8 % |
| 6 | blanc | 137 m | 147 m | -6 % |
| 6 | bleu | 137 m | 120 m | +15 % |
| 7 | rouge | 241 m | 255 m | -6 % |
| 8 | blanc | 184 m | 207 m | -11 % |
| 8 | rouge | 136 m | 156 m | -13 % |
| 9 | blanc | 357 m | 398 m | -10 % |
| 9 | rouge | 284 m | 312 m | -9 % |
| 10 | blanc | 131 m | 140 m | -6 % |
| 10 | jaune | 131 m | 140 m | -6 % |
| 12 | rouge | 377 m | 412 m | -9 % |
| 14 | bleu | 148 m | 135 m | +10 % |
| 14 | rouge | 143 m | 130 m | +10 % |
| 15 | rouge | 328 m | 356 m | -8 % |
| 17 | rouge | 196 m | 214 m | -8 % |
| 18 | rouge | 271 m | 298 m | -9 % |

## L’Impératrice (12 écarts)

| Trou | Départ | Carte Tee Line | Carte de score | Écart |
| --- | --- | --- | --- | --- |
| 1 | jaune | 210 m | 240 m | -12 % |
| 1 | rouge | 183 m | 220 m | -17 % |
| 1 | orange | 79 m | 90 m | -13 % |
| 3 | jaune | 142 m | 150 m | -6 % |
| 3 | rouge | 93 m | 105 m | -11 % |
| 3 | orange | 47 m | 50 m | -6 % |
| 5 | jaune | 102 m | 110 m | -7 % |
| 5 | rouge | 75 m | 85 m | -11 % |
| 5 | orange | 42 m | 45 m | -7 % |
| 7 | rouge | 205 m | 219 m | -6 % |
| 7 | orange | 178 m | 90 m | +98 % |
| 9 | rouge | 118 m | 130 m | -9 % |

## Autres manques dans les données

- **Le Phare, départs absents** : trou 2 bleu et rouge, trou 3 bleu et rouge, trou 4 bleu et rouge, trou 10 bleu, trou 17 bleu et rouge.
  L'app prend alors le début de la ligne de jeu comme départ : la distance du premier coup et les statistiques partent du mauvais endroit.
- **Chiberta, trou 5** : le drapeau n'est dans aucun green (le green manque dans les données).

## Comment lire ces écarts

- Un trou où **une seule couleur** est fausse (ex. : Le Phare 7 rouge +35 %, L'Impératrice 7 orange +98 %) : le repère de départ est sans doute mal placé, ou rattaché au mauvais trou.
- Un trou où **deux couleurs sont inversées** (ex. : Le Phare 1, bleu trop long et jaune trop court ; Le Phare 16, rouge plus long que blanc) : les deux repères ont sans doute été échangés.
- Un écart régulier de quelques mètres sur toutes les couleurs d'un même trou : le drapeau moyen n'est pas au même endroit que celui de la carte de score (centre du green contre entrée du green), ce n'est pas forcément une erreur.
