# La vitrine de teeline.eu

La page d'accueil du site : `index.html` à la racine et ce dossier. François l'a choisie le 23 décembre 2026 : **elle ne change qu'à sa demande.**
L'app web, elle, est dans `app.html` (teeline.eu/app) ; c'est `beta/bascule.py` qui l'écrit.

| Fichier | Rôle |
| --- | --- |
| `../index.html` | la page, en français ; en tête, le renvoi vers l'app de ceux qui l'ont installée |
| `textes.js` | les cinq langues et le choix de la langue (le même que dans l'app : `tee.langue`) |
| `film.js` | le film de 34 secondes, dessiné à chaque image d'après l'heure `t` |
| `toile.js` | les outils de dessin, repris de `decouvrir-toile.js` |
| `carte.js` | Le Phare en traits : terrain, arbres, relief, tracé des trous |
| `vitrine.css` | la mise en page |
| `partage.jpg` | l'image qui s'affiche quand on envoie le lien (1200 × 630) ; la mention des cartes y est écrite |

- Les polices viennent de `../fonts/` : « Carte gravée » comme dans la bêta (Newsreader pour les titres et les grands chiffres, Plex Sans Condensed pour le reste, Plex Mono pour le nom « tee line » seulement). Rien ne vient d'un autre site, aucune mesure d'audience, aucun cookie : la page Confidentialité le promet.
- « Carte © OpenStreetMap · IGN » reste visible et mène aux Crédits : les licences des cartes le demandent.
- Pas de logo Apple ni de badge avant la sortie. Ensuite, le badge officiel fourni par Apple, sans le modifier.
- Changer la vitrine sur demande de François : écrire `[vitrine]` dans le message du commit, sinon le contrôle « Vitrine protégée » refuse la PR.
- Voir une image précise du film, dans la console : `film.aller(14.2)`.
- « Plus de 300 parcours » (328 le 25 décembre 2026) : `plus` dans `textes.js`, à relever quand un cap est passé.
