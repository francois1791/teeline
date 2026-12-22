# Rapport de nuit du 22 décembre : bugs, ménage, mémoire

J'ai trouvé et corrigé 25 bugs dans la bêta, dont 5 vraiment gênants. J'ai retiré le code qui ne servait plus. La mémoire va bien : rien à payer et rien à déménager aujourd'hui. Rien n'est en ligne, tout attend ton oui : c'est [la mise en ligne 87](https://github.com/francois1791/teeline/pull/87).

## Ce que j'attends de toi

1. Dire oui ou non à la mise en ligne, sur la carte du fil TEST AUDIT.
2. Une fois en ligne, essayer ces points sur ton iPhone :
    - Choisis un parcours dans la liste, puis touche la flèche ‹. Tu retombes sur la liste, comme tu l'avais laissée. Avant, tu retombais sur l'accueil. Dis-moi si tu préférais avant.
    - Ouvre Repérage, puis un trou. La croix en haut à droite est entière.
    - Sur le parcours, en Repérage, touche le trou où tu te trouves. Il s'ouvre.
    - Ouvre un parcours avec du réseau, ferme l'app, passe en mode avion, puis rouvre-le. La carte s'affiche.
    - Sur le parcours, regarde la batterie au début et à la fin d'une partie.
3. Dans Xcode, à la prochaine construction de l'app iPhone : elle est maintenant réglée pour l'iPhone seul, et toujours verticale.

## Les 5 bugs les plus gênants

**L'app pouvait ne plus s'ouvrir juste après une mise en ligne.** Pendant 10 minutes, le navigateur mélangeait des fichiers de l'ancienne version et de la nouvelle, et l'écran restait bloqué. C'était grave : tu mets en ligne plusieurs fois par jour. L'app redemande maintenant son code au site à chaque ouverture. Si un mélange arrive quand même, la page se recharge toute seule.

**Un parcours déjà ouvert ne marchait plus sans réseau après une mise à jour.** Chaque nouvelle version effaçait les cartes gardées dans le téléphone. C'était grave : sur un golf sans réseau, plus de carte. Les cartes sont maintenant gardées à part, et une mise à jour ne les touche plus.

**En Repérage, sur le parcours, toucher le trou où tu te trouves ne faisait rien.** Le GPS choisissait ce trou en silence, donc ton doigt choisissait un trou déjà choisi. Impossible à voir chez toi : ça n'arrivait que sur le golf. Corrigé.

**Un drop effacé n'était pas redemandé.** Tu notes un drop au mauvais endroit, tu l'effaces, tu le refais : l'app comptait un coup de trop. Le score du trou était faux. L'app redemande maintenant le drop.

**Les distances étaient trop courtes.** Il manquait 2 m sur 450 m en France, et 4 m sur les longs trous de Suède. Tu avais raison de dire que ce n'était pas pressé tant qu'on ne connaît pas la place du drapeau. Avec les parcours du nord, l'écart grandissait et la correction tient en deux lignes. Les 161 parcours sont maintenant justes à 1 m près.

## Les 20 autres

**Pendant la partie**

- Un saut du GPS hors du golf déplaçait ta balle si tu touchais la carte. Un point isolé est maintenant ignoré pendant 30 secondes.
- La carte se redessinait environ 18 fois par seconde, même téléphone posé. Elle se redessine quand quelque chose change, sinon une fois par seconde. Une animation cachée tournait aussi sans fin sous l'accueil : arrêtée. C'est de la batterie gagnée.
- Une balle déplacée laissait sa pénalité à l'ancienne place. La pénalité suit.
- « Annuler », juste après un coup, pouvait effacer aussi la pénalité notée entre-temps.
- « Pénalité » ne faisait rien sur un trou fini, sans le dire. Le bouton est grisé.
- Les chiffres de la distance devaient rouler quand tu avances (ta piste 2B). Ils changeaient d'un coup. Ils roulent.

**Dans les écrans**

- La croix de Repérage était coupée sur la plupart des iPhone.
- « Précédent » quittait l'app depuis la liste ou Découvrir. Il ramène à l'accueil.
- La recherche ne trouvait pas « golf national », « paris » ou « st cloud ». Elle cherche maintenant dans le nom du golf, la ville, le département, la région et le pays.
- VoiceOver, la voix de l'iPhone pour les malvoyants, lisait dix chiffres par colonne. Elle lit « 423 mètres ».
- En bas des Réglages, « Confidentialité » passait à la ligne sur un petit iPhone et les liens étaient durs à toucher. Tout tient sur une ligne.

**Compte et parties**

- Une partie refusée par le serveur bloquait l'envoi de toutes les suivantes.
- Après une panne du serveur, l'app ne réessayait pas toute seule. Elle réessaie après 1, 5, puis 15 minutes.
- Une partie supprimée revenait par « Reprendre ». Elle pouvait aussi revenir quand tu la supprimais pendant une panne du serveur.
- Une partie abandonnée restait « en cours » pour toujours dans l'espace membre.
- En revoyant une partie, un trou pas fini montrait « Marquer la balle », un bouton qui ne faisait rien. Il mène maintenant au trou suivant.
- Quand un contributeur place un drapeau, l'écran devait dire « Posé il y a 2 h ». Le texte ne s'affichait jamais.
- « Signaler un problème », depuis l'app iPhone, ne disait pas quelle version tu utilises. Elle est jointe au message.

**App iPhone**

- Elle était déclarée aussi pour l'iPad, et l'heure en haut de l'écran devenait illisible en mode sombre. C'est réglé.

## Le ménage

- **Ancienne interface.** Sous l'interface que tu connais, l'ancienne était encore là, cachée mais chargée à chaque ouverture. Je l'ai retirée. La page principale passe de 586 à 532 Ko, et le code qui dessine la carte de 80 à 17 Ko.
- **Dessins inutiles.** 159 dessins de parcours que plus aucun écran ne lisait : 9,4 Mo.
- **Une erreur de ma part, rattrapée.** En nettoyant, j'avais retiré le grand score affiché à la fin d'un trou. La comparaison des 130 écrans avant et après me l'a montré. Il est remis, et un essai automatique le surveille.
- **Gardé exprès.** Le jeu à plusieurs, mis de côté mais pas abandonné.

L'ouverture d'un parcours est plus rapide, grâce à ce ménage et aux cartes allégées par le fil PARCOURT. Voici le temps en 4G lente, pour une première ouverture :

| Parcours | 21 décembre | 22 décembre |
| --- | --- | --- |
| Le Phare | 16,3 s | 9,8 s |
| Ilbarritz | 14,5 s | 9,3 s |
| Chiberta | 28,9 s | 15,3 s |
| L'Impératrice | 11,2 s | 7,4 s |

## La mémoire

| Où | Utilisé | Limite | Ce que ça veut dire |
| --- | --- | --- | --- |
| Site et cartes (GitHub) | 504 Mo | 1 000 Mo | Place pour environ 150 parcours de plus |
| Base de données (Supabase) | 17 Mo | 500 Mo | Place pour environ 1 000 joueurs réguliers pendant un an (estimation) |
| Téléphone, par parcours ouvert | 3 Mo | | 10 parcours : 30 Mo. Les 161 : 474 Mo |
| Téléphone, pendant une partie | environ 180 Mo | | Stable après deux tours des 18 trous : pas de fuite |
| Historique du code (GitHub) | 541 Mo | 1 000 Mo conseillés | Refaire toutes les cartes ajoute environ 200 Mo à chaque fois |

### Où partent les 504 Mo du site

| Contenu | Poids |
| --- | --- |
| Ancien relief, remplacé par un plus fin | 164 Mo |
| Relief fin, ombres et hachures de pente | 194 Mo |
| Courbes de niveau, arbres, bunkers, étiquettes | 101 Mo |
| Pentes des greens, jamais affichées | 25 Mo |
| Tracés des trous et code de l'app | 20 Mo |

### La prochaine économie : environ 185 Mo

L'ancien relief et les pentes des greens ne servent plus à la bêta de cette nuit. Les retirer ferait descendre le site vers 320 Mo, avec de la place pour environ 330 parcours de plus. Il faut respecter l'ordre, parce que l'app déjà installée sur ton iPhone les lit encore :

1. Mettre en ligne la version de cette nuit.
2. Reconstruire l'app iPhone dans Xcode.
3. Alléger les fichiers (le fil PARCOURT peut le faire).

### Quand payer, quand déménager

- **Aujourd'hui : rien.** Tu es à la moitié de la place sur le site et à 3 % de la base.
- **À l'ouverture au public : Supabase Pro, 25 $ par mois.** La version gratuite n'a pas de sauvegarde et se met en pause après une semaine sans visite. Nous avons monté notre propre sauvegarde. J'ai vérifié : elle réussit chaque matin, et chaque copie est gardée 30 jours.
- **Le site et les cartes : chez OVH, offre Perso, 2,99 € HT par mois pour 100 Go.** À faire avant de vendre quoi que ce soit, car [GitHub interdit d'y héberger un commerce](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), ou quand le site dépassera 800 Mo.

## Ce qui reste

- **Les e-mails de connexion.** Le code n'arrive qu'à ton adresse. C'est toujours bloquant pour ouvrir au public. Tu m'as demandé d'attendre.
- **Des longueurs de trous.** Au Phare surtout, une vingtaine de départs sont à plus de 5 % de la carte de score. Il faut reprendre leur position sur la carte.
- **Le serveur.** Les 7 fonctions du jeu à plusieurs répondent encore, alors que le jeu est éteint. À fermer avant l'ouverture au public. Ça change la vraie base, donc j'attends ton oui.
- **« Devenez membre » en fin de partie.** Le bouton existe mais il est caché depuis ta piste 3C. Maintenant que l'app est gratuite, tu peux vouloir le remettre. À toi de choisir.
- **Premier envoi à Apple.** Xcode demandera si l'app utilise du chiffrement. Réponds qu'elle n'utilise que le HTTPS normal de l'iPhone.

## Comment j'ai vérifié

- 130 écrans photographiés avant et après, comparés point par point.
- Les 161 parcours ouverts un par un : la carte s'affiche, la distance est juste, la balle se marque.
- 496 contrôles automatiques : 490 réussis, 6 échecs déjà connus (les points de « Ce qui reste »), aucun nouveau.
- La mise en ligne jouée pour de vrai : la version d'aujourd'hui ouverte dans un téléphone simulé, une partie en cours, puis la version de cette nuit qui sort. L'app s'ouvre en 3 secondes, la partie continue et les cartes gardées sont là, même sans réseau.
- Nouveau cette nuit : le faux GPS envoie sa position sans arrêt, comme un vrai téléphone. C'est ce qui a révélé le bug de Repérage.
- Nouveau aussi, des chemins jamais essayés de bout en bout : un drapeau relevé par un contributeur, que tu valides, et qui arrive chez un autre joueur ; devenir contributeur ; revoir une partie ; ton sac et tes clubs ; les favoris ; la langue ; le style de carte.
- Les chiffres de l'espace membre (fairways, greens, putts, drive, distance de chaque club), comparés à un calcul fait à part : tous justes.
- Aucun test n'a écrit dans la vraie base, et aucun e-mail n'est parti.
