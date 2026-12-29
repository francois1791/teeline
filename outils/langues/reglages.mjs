// Tee Line, outils de langue : les réglages. C'est ici qu'on corrige l'outil quand l'app change.

// fichiers de beta/ sans texte pour le joueur (jamais balisés)
// decouvrir-carte.js, decouvrir-trou.js : des tracés (écrits par outils/decouvrir/carte.py et trou.py), aucun mot
export const FICHIERS_SANS_TEXTE = ['sw.js', 'config.js', 'langue.js', 'parcours.js', 'parties.js', 'nav.js', 'decouvrir-carte.js', 'decouvrir-trou.js'];
// fichiers chargés par <script src> sans type="module"
export const SCRIPTS_CLASSIQUES = ['nav.js', 'langue.js'];
// tables de données laissées telles quelles dans le code. COURSES : ses textes sont traduits à l'affichage (TeeL.parcours,
// TeeL.nom, TeeL.sous dans langue.js). COURT : des noms de parcours. Le fil des nouveaux parcours les écrit avec son outil
// (outils/parcours/brancher.py). REGIONS : les départements de chaque région, avec lesquels le code range la liste des parcours.
export const OBJETS_HORS_BALISES = ['COURSES', 'COURT', 'REGIONS'];
// fonctions dont les textes ne s'affichent jamais dans l'app (essais, études) : aucune aujourd'hui
export const FONCTIONS_HORS_BALISES = [];
// valeurs techniques comparées dans le code, qui s'écrivent comme un texte affiché ailleurs (genre d'un coup : 'coup', 'drop')
export const COMPARAISONS_TECHNIQUES = ['coup', 'drop', 'DR', 'PT'];

// noms propres : jamais traduits, jamais balisés
export const NOMS_PROPRES = /^(Tee Line( β)?|Face ID|MET Norway|© OpenStreetMap( · IGN)?|OpenStreetMap|Apple|VIP|Master|GPS|Driver|Putter|(Pitching|Gap|Sand|Lob) wedge)$/;
// lettres du logo et autres dessins faits de texte
export const DECOR = new Set(['tee l', 'ne', 'km/h']);
// chaînes techniques qui ressemblent à du texte (identifiants, CSS, codes des clubs…)
export const TECHNIQUES = /^(#|\.)[A-Za-z]|^(mailto|tel):|^[a-z]+[A-Z][A-Za-z0-9]*$|^[a-z]{1,3}[A-Z]\w*( s)?$|^golf[A-Z]|\{position:|^float |^varying |^#ifdef|IBM Plex|^Bearer$|^HTTP$|^NFD$|^currentColor$|^translate|^scale[XY]?\(|^(id|href)="|^inset\(|^calc\(|^50% |^800 |^(DR|PT|PW|GW|SW|LW|KM|Dr|Pt|[BHF]\d)$/;
// textes tout en minuscules sans accent : ils ressemblent à des chaînes techniques, il faut les nommer un à un
export const MINUSCULES_VUES = new Set(['+1 coup', '1 an', '1er trou', '3 mois', '6 mois', 'au drapeau', 'aucun refus', 'dans le dos', 'de droite', 'de face', 'de gauche',
  'encre seule, talus au trait', 'encre verte, liseré de couleur', 'hors du golf', 'hors du golf · km', 'il y a h', 'il y a min', 'le contributeur', 'le drapeau',
  'le plus lisible au soleil', 'par défaut · relief vert sauge', 'GPS approximatif', 'pour le prochain coup.', 'touchez la carte', 'trou pas fini',
  'haut · bas · cm', 'moy. % · 90 % sous %', 'coups sur trou']);
// Un seul mot en minuscules sans accent ('coup', 'drapeau', 'par'…) : l'outil ne le balise jamais, car le même mot sert le plus
// souvent de valeur technique. Quand il est affiché, on le balise à la main (retouches.txt). L'outil tient la liste des mots
// déjà regardés (mots-techniques.txt) et signale les nouveaux.
// chaînes de plusieurs mots en minuscules reconnues comme techniques (la liste « à classer » ne garde ainsi que les nouveautés)
// « st ste » : abréviations de « saint » ajoutées au texte où la recherche des parcours cherche, jamais affichées
export const MINUSCULES_TECHNIQUES = /[="()]|^\?|^, km$|^data-|^stroke-|^tee[.:]|^st ste$/;
// endroits du code à ne pas baliser : { fichier, cle } ou { fichier, cle, extrait } (extrait = bout de code autour)
export const IGNORER = [
  // rangement de la liste des parcours : le pays d'un parcours est une étiquette que le code compare, comme la table des parcours.
  // Son nom se traduit là où il s'affiche (TeeL.nom, par une retouche).
  { fichier: 'index.html', cle: 'Île Maurice', extrait: 'const HORS=' }, { fichier: 'index.html', cle: 'France', extrait: 'HORS.includes(c.zone)' },
  // force de la vibration demandée au téléphone (module Haptics de l'app iPhone ou Android)
  { fichier: 'index.html', cle: 'MEDIUM', extrait: 'impact({style:' }, { fichier: 'index.html', cle: 'LIGHT', extrait: 'impact({style:' },
  // classes du point qui vole vers le trait, à l'ouverture des Réglages
  { fichier: 'compte.js', cle: 'hPt filV filP' },
];
