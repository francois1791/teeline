# Les pages d'information

Crédits, Mentions légales, Confidentialité et Conditions sont écrites par un outil. On ne corrige jamais une page à la main.

    python3 outils/pages/pages_info.py              écrit les pages, à la racine et dans beta/
    python3 outils/pages/pages_info.py --controle   n'écrit rien : dit si les pages sont à refaire ou s'il manque une traduction

## Changer un texte

1. Le français s'écrit dans `pages_info.py`, à l'intérieur de `T('…')`. C'est la référence.
2. Ses traductions sont dans `pages_en.py`, `pages_de.py`, `pages_es.py` et `pages_it.py` : d'abord le texte français, exactement
   comme dans `T('…')`, puis la traduction. Un texte changé se retraduit dans les quatre fichiers.
3. Relancer l'outil. Il écrit les pages et dit, à la fin, ce qui manque à chaque langue, ce qui n'y sert plus et ce qui y est mal écrit.
4. Changer la date de la page touchée (`MAJ`, une date par page), puis monter la version du cache (`sw.js` et `beta/sw.js`).

Un texte français changé sans sa traduction reste en français dans la page de cette langue : il n'y a jamais de traduction périmée en ligne.
`node outils/langues/controler.mjs` lance aussi ce contrôle.

## Comment une page choisit sa langue

Une page porte toutes ses langues, chacune dans son bloc (`data-lg`), et n'en montre qu'une : celle de l'app. Elle charge
`langue.js`, le même fichier que l'app : elle suit donc la langue choisie dans les Réglages, sinon ce que l'app décide seule. Sans script,
elle montre le français.

À la racine, tant que la bêta n'y est pas basculée, `langue.js` n'existe pas : les pages y sortent en français seul, comme avant.
`beta/bascule.py` copie ensuite les pages de la bêta avec `langue.js`.

## Les trois pages qui engagent

Mentions légales, Confidentialité et Conditions disent, en tête de leur traduction, qu'elles sont traduites du français.
Seules les Conditions, qui sont un contrat, ajoutent que le français l'emporte si les deux versions diffèrent : une page
d'information doit être comprise de qui la lit, on ne lui dit pas que seule une autre langue compte (relecture juridique
du 21 décembre 2026). Un lien y montre le français sans changer la langue choisie dans l'app, et un autre en revient
(`NOTES`, `VOIR`, `RETOUR` dans chaque `pages_<code>.py`). Les Crédits n'ont pas cette ligne.

La page allemande des mentions légales s'appelle « Impressum » et nomme le président après « Vertreten durch », comme le
veut l'usage allemand (relecture juridique du 21 décembre 2026). Le texte reste le même : la société est française.
Dans ces trois pages, l'allemand, l'espagnol et l'italien vouvoient le lecteur (« Sie », « usted », « Lei »).

Un seul texte pour tous les pays : chaque langue traduit le français, sans version par pays. Un changement du français de
ces trois pages passe par le fil juridique du projet, et la date de la page (`MAJ`) devient celle du jour de la mise en ligne.

## Ajouter une langue

Créer `pages_<code>.py` sur le modèle de `pages_en.py`, ajouter le code à `LANGUES` dans `pages_info.py`, et ses règles
d'écriture à `REGLES`.
