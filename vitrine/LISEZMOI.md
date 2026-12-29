# La vitrine de teeline.eu

La page d'accueil du site : `index.html` à la racine et ce dossier. C'est « le mur des parcours », choisi par François le 30 décembre 2026 (avant : le film « Repérer, Jouer, Analyser », dans l'historique jusqu'à la PR 158) : **elle ne change qu'à sa demande.**
L'app web, elle, est dans `app.html` (teeline.eu/app) ; c'est `beta/bascule.py` qui l'écrit.

| Fichier | Rôle |
| --- | --- |
| `../index.html` | la page, en français ; en tête, le renvoi vers l'app de ceux qui l'ont installée |
| `textes.js` | les cinq langues et le choix de la langue (le même que dans l'app : `tee.langue`) |
| `mur.js` | le mur : le dessin des golfs, le glissement, le golf qu'on agrandit |
| `golfs-1.json`, `golfs-2.json` | les tracés, écrits par `node outils/vitrine/golfs.mjs` ; le premier suffit à l'arrivée. Base dérivée d'OpenStreetMap, ODbL (voir `../DONNEES.md`) |
| `vitrine.css` | la mise en page |
| `partage.jpg` | l'image qui s'affiche quand on envoie le lien (1200 × 630), faite par `outils/vitrine/partage.cjs` ; la mention des cartes y est écrite |

- **Un parcours ajouté à l'app** n'arrive sur le mur que si on relance `node outils/vitrine/golfs.mjs` (avec `[vitrine]` dans le commit). Ceux de l'île Maurice sont laissés de côté par prudence : relief sans licence, et deux parcours tracés d'après la photo Esri.
- Une seule écriture, celle des boutons de l'app (25 décembre, choix de francois) : San Francisco sur les appareils Apple, Inter ailleurs (`inter-400.woff2`, `inter-500.woff2`, licence OFL dans `inter-licence.txt`). Le nom « tee line » garde Plex Mono (`../fonts/`). Rien ne vient d'un autre site.
- « Carte © OpenStreetMap et autres sources » reste visible (texte de JURISTE, 30 décembre) : le premier lien mène à openstreetmap.org/copyright, le second aux Crédits, qui citent tous les services. Le champ `licence` des deux `golfs-*.json` reste aussi. Jamais de logo de club ni le mot « partenaire ».
- Pas de logo Apple ni de badge avant la sortie. Ensuite, le badge officiel fourni par Apple, sans le modifier.
- Changer la vitrine sur demande de François : écrire `[vitrine]` dans le message du commit, sinon le contrôle « Vitrine protégée » refuse la PR.
- Agrandir un golf dans la console : `mur.ouvrir('Chiberta')`, puis `mur.fermer()`.
- « Plus de 300 parcours » (328 le 25 décembre 2026) : `plus` dans `textes.js`, à relever quand un cap est passé.
