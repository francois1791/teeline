// Tee Line : « Règles », les Règles de golf en jeu. Une feuille du bas à trois étages : huit lieux, leurs situations, une fiche.
// On y vient par « ··· » puis « Règles », jamais depuis l'accueil, et elle ne s'ouvre jamais seule (choix de francois, 26/12/2026).
//
// LES TEXTES SONT LES NÔTRES : des résumés, pas ceux du R&A, qu'on ne recopie pas (ni ses traductions). Chaque fiche porte le numéro
// de sa règle et mène au texte officiel. Relus le 26/12/2026 contre les Règles de golf 2023 (livre français et randa.org) ; la prochaine édition paraît le 1er janvier 2028.
// Une fiche changée ou ajoutée = ses quatre traductions (langues/en, de, es, it), avec les mots officiels de chaque fédération.
//
// La table LIEUX : {id = le dessin, mot, s:[{mot, r = numéro de la règle, l:[[coût, texte]], n = note}]}
// Coût : '0' gratuit, '+1' ou '+2' coups de pénalité ; '' = une ligne qui explique, sans case.
const OFFICIEL='https://www.randa.org/rog/the-rules-of-golf/rule-';
const perdu=()=>tt('Match play : trou perdu.');
export const LIEUX=()=>[
 {id:'depart',mot:tt('Départ'),s:[
  {mot:tt('Balle tombée du tee'),r:'6.2b',l:[
   ['0',tt('Elle tombe avant ton coup, même touchée à l’essai : repose-la.')],
   ['0',tt('Coup manqué, balle restée dans la zone de départ : tu peux la remettre sur un tee. Le coup compte.')]]},
  {mot:tt('Jouer hors de la zone de départ'),r:'6.1b',l:[
   ['+2',tt('Rejoue de la bonne zone avant le trou suivant, sinon c’est la disqualification. Le coup joué de dehors ne compte pas.')],
   ['',tt('La zone va d’une marque à l’autre, et de leur ligne à deux longueurs de club derrière.')]],
   n:tt('Match play : pas de pénalité, mais ton adversaire peut te faire rejouer.')},
  {mot:tt('Qui joue en premier'),r:'6.4',l:[
   ['',tt('Au départ : le meilleur score du trou d’avant. En match play : celui qui a gagné le dernier trou.')],
   ['',tt('Ensuite : la balle la plus loin du trou.')],
   ['0',tt('En stroke play, qui est prêt peut jouer.')]],
   n:tt('Match play : si tu joues avant ton tour, ton adversaire peut te faire rejouer.')}]},
 {id:'fairway',mot:tt('Fairway et rough'),s:[
  {mot:tt('Balle déplacée'),r:'9',l:[
   ['+1',tt('Par toi ou ton matériel : remets-la en place.')],
   ['0',tt('En la cherchant, par un autre joueur ou par un animal : remets-la en place.')],
   ['0',tt('Par le vent, l’eau ou la pente : joue-la où elle s’arrête.')]],
   n:tt('Si tu venais de la dropper ou de la replacer et qu’elle part dans une autre zone ou hors limites, remets-la en place, sans pénalité.')},
  {mot:tt('Balle enfoncée'),r:'16.3',l:[
   ['0',tt('Elle est dans son propre impact, en partie sous le niveau du sol : droppe à une longueur de club du point juste derrière elle, pas plus près du trou.')]],
   n:tt('Pas dans un bunker, une zone à pénalité ou du sable. Sur le green : marque, relève, répare, replace.')},
  {mot:tt('Balle injouable'),r:'19.2',l:[
   ['+1',tt('Rejouer d’où tu viens.')],
   ['+1',tt('Reculer autant que tu veux, sur la ligne qui va du drapeau à la balle.')],
   ['+1',tt('Dropper à deux longueurs de club de la balle, pas plus près du trou.')]],
   n:tt('Toi seul décides que ta balle est injouable, partout sauf dans une zone à pénalité.')},
  {mot:tt('Mauvaise balle'),r:'6.3c',l:[
   ['+2',tt('Tu as joué une balle qui n’est pas la tienne : retrouve la tienne et joue-la. Les coups joués avec l’autre ne comptent pas.')],
   ['',tt('Corrige avant le trou suivant, sinon c’est la disqualification.')]],n:perdu()},
  {mot:tt('Feuilles, branches, cailloux'),r:'15.1',l:[
   ['0',tt('Enlève-les partout, même dans un bunker ou une zone à pénalité.')],
   ['+1',tt('Ta balle bouge quand tu les enlèves : remets-la en place. Sur le green, c’est gratuit.')]],
   n:tt('Le sable et la terre ne s’enlèvent que sur le green.')},
  {mot:tt('Râteau, bouteille, piquet'),r:'15.2',l:[
   ['0',tt('Enlève tout objet qui se déplace facilement. Ta balle bouge : remets-la en place.')],
   ['0',tt('Balle posée dessus : relève-la, enlève l’objet, droppe juste en dessous.')],
   ['+2',tt('Jouer après avoir enlevé un piquet de hors limites qui te gênait. Remis en place avant ton coup, c’est gratuit.')]],n:perdu()},
  {mot:tt('Chemin, arroseur'),r:'16.1',l:[
   ['0',tt('Il gêne ta balle, tes pieds ou ton swing : trouve le point le plus proche sans gêne, puis droppe à une longueur de club, pas plus près du trou.')]],
   n:tt('Pas de dégagement gratuit s’il gêne seulement ta ligne, ni dans une zone à pénalité.')},
  {mot:tt('Flaque, terrain en réparation'),r:'16.1',l:[
   ['0',tt('Même règle pour un trou d’animal : trouve le point le plus proche sans gêne, puis droppe à une longueur de club, pas plus près du trou.')],
   ['',tt('Zone de jeu interdite : tu dois en sortir.')]],
   n:tt('La rosée n’est pas une flaque. Sur le green, pose la balle au lieu de la dropper. Rien de gratuit dans une zone à pénalité.')},
  {mot:tt('Branche ou herbe qui gêne'),r:'8.1',l:[
   ['+2',tt('Casser, plier, arracher ou aplatir ce qui pousse pour améliorer ton coup.')],
   ['0',tt('Poser légèrement le club derrière la balle. Prendre ta place sans rien forcer.')]],n:perdu()},
  {mot:tt('Balle déviée'),r:'11.1',l:[
   ['0',tt('Elle touche par accident un joueur, un animal ou un sac, même le tien : joue-la où elle s’arrête.')],
   ['0',tt('Ton putt, joué du green, touche un autre joueur ou un animal : rejoue-le, il ne compte pas.')]]}]},
 {id:'perdue',mot:tt('Balle perdue'),s:[
  {mot:tt('Chercher sa balle'),r:'7',l:[
   ['',tt('Tu as trois minutes à partir du début de la recherche.')],
   ['0',tt('Tu la déplaces en la cherchant : remets-la en place.')],
   ['0',tt('Pour l’identifier : marque, relève, regarde, replace. Sans la nettoyer plus qu’il ne faut.')]]},
  {mot:tt('Balle perdue, hors limites'),r:'18.2',l:[
   ['+1',tt('Rejoue de l’endroit de ton dernier coup.')],
   ['+2',tt('Seulement si le club a pris cette règle locale : droppe au bord du fairway, à hauteur de la balle.')]],
   n:tt('Hors limites : toute la balle est dehors. Si elle touche le parcours, elle est bonne.')},
  {mot:tt('Balle provisoire'),r:'18.3',l:[
   ['',tt('Dans le doute, annonce « balle provisoire » et joue-la avant d’aller chercher.')],
   ['0',tt('La première est retrouvée à temps sur le parcours : continue avec elle.')],
   ['+1',tt('Elle est perdue ou hors limites, ou tu as déjà joué la provisoire de plus près du trou : continue avec la provisoire.')]],
   n:tt('Sans l’annonce, la deuxième balle devient la bonne, avec un coup de pénalité. Pas de provisoire si la première ne peut être que dans une zone à pénalité.')}]},
 {id:'bunker',mot:tt('Bunker'),s:[
  {mot:tt('Toucher le sable'),r:'12.2b',l:[
   ['+2',tt('Poser le club juste devant ou derrière la balle. Toucher le sable à l’essai ou à la montée. Tester le sable.')],
   ['0',tt('T’ancrer avec les pieds. Poser tes clubs ou le râteau.')]],n:perdu()},
  {mot:tt('Feuilles, cailloux, râteau'),r:'12.2a',l:[
   ['0',tt('Enlève-les avant de jouer, même en touchant un peu le sable.')],
   ['+1',tt('Ta balle bouge en enlevant une feuille ou un caillou : remets-la en place.')],
   ['0',tt('Elle bouge en enlevant le râteau : remets-la en place.')]]},
  {mot:tt('Balle injouable'),r:'19.3',l:[
   ['+1',tt('Rejouer d’où tu viens.')],
   ['+1',tt('Reculer dans le bunker, sur la ligne qui va du drapeau à la balle.')],
   ['+1',tt('Dropper dans le bunker, à deux longueurs de club, pas plus près du trou.')],
   ['+2',tt('Reculer hors du bunker, sur la même ligne.')]]},
  {mot:tt('Eau dans le bunker'),r:'16.1c',l:[
   ['0',tt('Droppe dans le bunker, à une longueur de club du point le plus proche sans eau, pas plus près du trou.')],
   ['0',tt('De l’eau partout : là où il y en a le moins, dans le bunker.')],
   ['+1',tt('Reculer hors du bunker, sur la ligne qui va du drapeau à la balle.')]]}]},
 {id:'eau',mot:tt('Zone à pénalité'),s:[
  {mot:tt('Jouer la balle dans la zone'),r:'17.1b',l:[
   ['0',tt('Joue-la comme elle est. Tu peux poser le club, toucher l’eau, enlever feuilles et cailloux.')]],
   n:tt('Ici, pas de balle injouable : soit tu la joues, soit tu sors avec un coup de pénalité.')},
  {mot:tt('Piquets jaunes'),r:'17.1d',l:[
   ['0',tt('Jouer la balle comme elle est.')],
   ['+1',tt('Rejouer d’où tu viens.')],
   ['+1',tt('Reculer sur la ligne qui va du drapeau au point d’entrée.')]],
   n:tt('Point d’entrée : là où la balle a franchi la limite pour la dernière fois.')},
  {mot:tt('Piquets rouges'),r:'17.1d',l:[
   ['0',tt('Jouer la balle comme elle est.')],
   ['+1',tt('Rejouer d’où tu viens.')],
   ['+1',tt('Reculer sur la ligne qui va du drapeau au point d’entrée.')],
   ['+1',tt('Dropper à deux longueurs de club du point d’entrée, pas plus près du trou.')]],
   n:tt('Point d’entrée : là où la balle a franchi la limite pour la dernière fois.')},
  {mot:tt('Balle pas retrouvée'),r:'17.1c',l:[
   ['+1',tt('Tu es presque certain qu’elle est dans la zone : fais comme si elle y était, selon la couleur des piquets.')],
   ['+1',tt('Tu n’en es pas sûr : c’est une balle perdue. Rejoue de l’endroit de ton dernier coup.')]]}]},
 {id:'green',mot:tt('Green'),s:[
  {mot:tt('Marquer, relever, nettoyer'),r:'14.1',l:[
   ['0',tt('Pose ta marque juste derrière la balle, relève, nettoie, replace.')],
   ['+1',tt('Relever sans marquer.')],
   ['+1',tt('Jouer en laissant la marque en place.')]]},
  {mot:tt('Réparer le green'),r:'13.1c',l:[
   ['0',tt('Impacts, traces de clous, rayures, anciens trous : répare avant de jouer, sans traîner.')]],
   n:tt('Les trous d’aération et l’usure naturelle ne se réparent pas.')},
  {mot:tt('Le drapeau'),r:'13.2',l:[
   ['0',tt('Laisse-le ou retire-le, comme tu veux. Ta balle peut le toucher.')],
   ['0',tt('Balle coincée contre le drapeau : si une partie est sous le bord du trou, elle est rentrée.')],
   ['+2',tt('Bouger exprès le drapeau laissé dans le trou pendant que la balle roule.')]],n:perdu()},
  {mot:tt('Balle déplacée'),r:'13.1d',l:[
   ['0',tt('Par accident, par toi ou un autre : remets-la en place.')],
   ['0',tt('Par le vent, alors que tu l’avais déjà relevée et replacée : remets-la en place.')],
   ['0',tt('Par le vent, sans l’avoir relevée : joue-la où elle s’arrête.')]]},
  {mot:tt('Balle au bord du trou'),r:'13.3',l:[
   ['',tt('Tu as le temps d’aller jusqu’au trou, puis dix secondes.')],
   ['0',tt('Elle tombe avant la fin : elle est rentrée avec ton dernier coup.')],
   ['+1',tt('Elle tombe après : elle est rentrée, avec un coup de plus.')]]},
  {mot:tt('Toucher une autre balle'),r:'11.1',l:[
   ['+2',tt('En stroke play, les deux balles étaient sur le green avant ton putt.')],
   ['0',tt('Dans tous les autres cas, et en match play.')],
   ['',tt('Joue la tienne où elle s’arrête. L’autre est remise en place.')]]},
  {mot:tt('Mauvais green'),r:'13.1f',l:[
   ['0',tt('Ta balle ou tes pieds sont sur le green d’un autre trou : tu dois en sortir. Droppe à une longueur de club du point le plus proche, pas plus près du trou.')],
   ['+2',tt('Jouer de ce green.')]],n:perdu()}]},
 {id:'drop',mot:tt('Dropper'),s:[
  {mot:tt('Comment dropper'),r:'14.3b',l:[
   ['',tt('Toi-même, tout droit, à hauteur de genou. La balle tombe dans la zone et doit y rester.')],
   ['0',tt('Mal droppée, ou elle te touche avant le sol : recommence.')],
   ['+1',tt('Jouer une balle mal droppée sans recommencer. Hors de la zone, c’est deux coups.')]]},
  {mot:tt('Mesurer la zone'),r:'14.3',l:[
   ['',tt('Avec ton club le plus long, sauf le putter.')],
   ['',tt('Une longueur : dégagement gratuit. Deux longueurs : piquets rouges ou balle injouable.')],
   ['',tt('Si tu recules sur une ligne : droppe sur la ligne, la balle doit rester à une longueur de club de ce point.')]],
   n:tt('La zone n’est jamais plus près du trou.')},
  {mot:tt('La balle roule dehors'),r:'14.3c',l:[
   ['0',tt('Elle sort de la zone : droppe une deuxième fois.')],
   ['0',tt('Elle sort encore : pose-la là où elle a touché le sol la deuxième fois.')]]},
  {mot:tt('Replacer une balle'),r:'14.2',l:[
   ['',tt('À la main, à l’endroit exact. Si tu ne le connais pas, estime-le.')],
   ['0',tt('Elle ne tient pas : essaie encore, puis pose-la au point le plus proche où elle tient, pas plus près du trou.')]]},
  {mot:tt('Jouer du mauvais endroit'),r:'14.7',l:[
   ['+2',tt('Finis le trou avec cette balle.')],
   ['',tt('Tu y as beaucoup gagné : rejoue du bon endroit avant le trou suivant, sinon c’est la disqualification.')]],n:perdu()}]},
 {id:'partie',mot:tt('La partie'),s:[
  {mot:tt('Quatorze clubs'),r:'4.1b',l:[
   ['+2',tt('Par trou joué avec un club de trop, quatre coups au plus dans la partie.')],
   ['',tt('Dis quel club tu retires avant ton coup suivant, sinon c’est la disqualification.')]],
   n:tt('Match play : un trou de moins par trou joué ainsi, deux au plus.')},
  {mot:tt('Téléphone, télémètre'),r:'4.3',l:[
   ['0',tt('Lire une distance. Consulter la météo.')],
   ['+2',tt('Mesurer la pente ou le vent sur place. Suivre un club ou une ligne conseillés par l’appareil. La deuxième fois : disqualification.')]],
   n:tt('Le règlement du jour peut interdire tout appareil : lis-le avant de partir.')},
  {mot:tt('Conseils'),r:'10.2',l:[
   ['+2',tt('Demander ou donner un conseil sur le club, le coup ou la ligne.')],
   ['0',tt('Demander une distance, une règle, la place du drapeau.')],
   ['0',tt('Parler de tout avec ton partenaire ou ton cadet.')]],n:perdu()},
  {mot:tt('S’entraîner'),r:'5.5',l:[
   ['+2',tt('Taper une balle d’entraînement pendant un trou.')],
   ['0',tt('Faire des swings d’essai.')],
   ['0',tt('Entre deux trous, putter ou chipper sur le green fini ou près du départ suivant, sans retarder.')]],n:perdu()},
  {mot:tt('Rythme de jeu'),r:'5.6',l:[
   ['',tt('Joue en quarante secondes au plus quand c’est ton tour.')],
   ['+1',tt('Premier retard injustifié. Le deuxième coûte deux coups, le troisième la disqualification.')]],
   n:tt('Match play : le premier retard coûte un coup, le deuxième le trou.')},
  {mot:tt('Carte de score'),r:'3.3b',l:[
   ['',tt('Ton marqueur et toi, vous signez la carte. Rends-la tout de suite.')],
   ['',tt('Un score trop haut reste. Un score trop bas : disqualification, sauf pour une pénalité que tu ignorais, qui est alors ajoutée.')]]},
  {mot:tt('Un doute sur la règle'),r:'20.1c',l:[
   ['0',tt('En stroke play, finis le trou avec deux balles. Dis avant de jouer laquelle doit compter.')],
   ['',tt('Raconte tout au comité avant de rendre ta carte, sinon c’est la disqualification.')]],
   n:tt('En match play, on ne joue pas deux balles : mettez-vous d’accord, ou demande au comité ensuite.')},
  {mot:tt('Match play'),r:'3.2',l:[
   ['',tt('On compte les trous gagnés. Le moins de coups gagne le trou.')],
   ['',tt('Tu peux donner un coup, un trou ou le match. Ce qui est donné ne se refuse pas et ne se reprend pas.')]]},
  {mot:tt('Stableford'),r:'21.1',l:[
   ['',tt('Bogey : un point. Par : deux. Birdie : trois. Eagle : quatre.')],
   ['',tt('Tu ne peux plus marquer de point : relève ta balle.')]],
   n:tt('En net, retire d’abord tes coups reçus.')},
  {mot:tt('Foursome, quatre balles'),r:'22, 23',l:[
   ['',tt('Foursome : une balle pour deux, chacun son coup. L’un part sur les trous pairs, l’autre sur les impairs.')],
   ['+2',tt('Foursome : jouer à la place de l’autre. Le bon joueur rejoue du même endroit.')],
   ['',tt('Quatre balles : chacun sa balle, le meilleur des deux scores compte.')]]},
  {mot:tt('Joueurs en situation de handicap'),r:'25',l:[
   ['',tt('Un aidant peut placer un joueur aveugle, le guider et relever sa balle sur le green.')],
   ['',tt('En fauteuil, les deux longueurs de club deviennent quatre, et sortir d’un bunker en reculant coûte un coup au lieu de deux.')]]}]}];

// les dessins des huit lieux : trait fin à l'encre, même main que les piquets de la feuille Pénalité
export const dessin=d=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="#2b2a26" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const DESSINS={
 depart:'<path d="M6 38h36" stroke="#6b665a" stroke-width="1"/><rect x="9" y="32" width="6" height="6" fill="#faf7f0"/><rect x="33" y="32" width="6" height="6" fill="#faf7f0"/><path d="M24 38v-9M21 29h6"/><circle cx="24" cy="24.5" r="4.2" fill="#faf7f0"/>',
 fairway:'<path d="M6 38h36" stroke="#6b665a" stroke-width="1"/><circle cx="17" cy="33.6" r="4.2" fill="#faf7f0"/><path d="M28 38v-9M31.5 38v-13M35 38v-10M38.5 38v-7"/>',
 perdue:'<path d="M6 38h36" stroke="#6b665a" stroke-width="1"/><circle cx="24" cy="24" r="4.6" stroke-dasharray="2.4 2.6"/><path d="M9.5 38v-10M13 38v-15M16.5 38v-9M31.5 38v-9M35 38v-15M38.5 38v-10"/>',
 bunker:'<path d="M6 26h8c2 9 6 13 10 13s8-4 10-13h8"/><circle cx="24" cy="30.4" r="4.2" fill="#faf7f0"/><path d="M17.5 30.5h.1M30.5 30.5h.1M20 35.5h.1M28 35.5h.1M24 37h.1" stroke-width="1.6"/>',
 eau:'<path d="M8 40h32" stroke="#6b665a" stroke-width="1"/><path d="M15.5 8h6v25l-3 6-3-6z" fill="#e4572e"/><path d="M26.5 8h6v25l-3 6-3-6z" fill="#f2c230"/>',
 green:'<ellipse cx="24" cy="37" rx="15" ry="4" stroke="#6b665a" stroke-width="1"/><path d="M24 37V9"/><path d="M24 10h13l-3.4 4.6L37 19H24z" fill="#e4572e"/>',
 drop:'<path d="M6 40h36" stroke="#6b665a" stroke-width="1"/><circle cx="24" cy="11" r="4.2" fill="#faf7f0"/><path d="M24 19v15" stroke-dasharray="2 3"/><path d="M20 31l4 5 4-5"/>',
 partie:'<rect x="9" y="12" width="30" height="24" fill="#faf7f0"/><path d="M9 20h30M9 28h30M19 12v24M29 12v24"/><rect x="19" y="20" width="10" height="8" fill="#2b2a26"/>'};
// Le retour du doigt et les tailles suivent la feuille Pénalité ; la feuille elle-même (fond, voile, ouverture) est réglée avec elle dans index.html.
const CSS=`
html:root body #regDlg .sh{display:flex!important;flex-direction:column;max-height:calc(100% - var(--tS,0px) - 12px)!important;overflow:hidden;box-sizing:border-box}
#regDlg .shh{flex:none;height:auto!important;min-height:44px;gap:12px}
#regDlg .rgG{display:flex;align-items:center;gap:12px;min-width:0}
html:root body #regDlg .shh h2{font:600 17px/1.2 var(--sf)!important;outline:none}
html:root body #regDlg .shh button{flex:none;display:grid;place-items:center;width:44px;height:44px;min-height:44px!important;margin:0!important;padding:0!important;border:0!important;border-radius:50%!important;background:var(--bt)!important;box-shadow:var(--ob)!important;color:var(--ik)!important}
html:root body #regDlg #rgRet[hidden]{display:none!important}
#regDlg .rgB.suite{-webkit-mask-image:linear-gradient(#000 calc(100% - 44px),transparent);mask-image:linear-gradient(#000 calc(100% - 44px),transparent)}
#regDlg .rgB{flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;margin-top:12px;scrollbar-width:none}
#regDlg .rgB::-webkit-scrollbar{display:none}
#regDlg .rgTu{display:grid;grid-template-columns:1fr 1fr;gap:10px}
html:root body #regDlg .rgTu button{display:flex;align-items:center;gap:8px;min-width:0;height:64px;min-height:0!important;margin:0!important;padding:0 12px 0 8px!important;border:0!important;border-radius:22px!important;background:var(--bt)!important;box-shadow:none!important;color:var(--ik)!important;font:600 15px/1.15 var(--sf)!important;letter-spacing:0!important;text-transform:none!important;text-align:left}
#regDlg .rgTu svg{flex:none}
#regDlg .rgTu span{min-width:0;overflow-wrap:break-word}
html:root body #regDlg .rgLi button{display:block;width:100%;min-height:0!important;margin:0!important;padding:14px 0!important;border:0!important;border-top:1px solid var(--ln)!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--ik)!important;font:600 17px/1.2 var(--sf)!important;letter-spacing:0!important;text-transform:none!important;text-align:left}
html:root body #regDlg .rgLi button:first-child{border-top-color:var(--ik)!important}
html:root body #regDlg :is(.rgTu,.rgLi) button:active{background:rgba(43,42,38,.08)!important}
#regDlg .rgF{border-top:1px solid var(--ik)}
#regDlg .rgL{display:grid;grid-template-columns:42px 1fr;column-gap:14px;align-items:start;padding:11px 0;border-bottom:1px solid var(--ln)}
#regDlg .rgL.nu{grid-template-columns:1fr}
#regDlg .rgL:last-child{border-bottom-color:var(--ik)}
#regDlg .rgC{display:grid;place-items:center;height:28px;box-sizing:border-box;border:1px solid var(--ik);font:600 15px/1 var(--sf);font-variant-numeric:tabular-nums;color:var(--ik)}
#regDlg .rgC.p{background:var(--ik);color:var(--pp)}
#regDlg .rgT{padding-top:3px;font:500 15px/1.4 var(--sf);color:var(--ik)}
#regDlg .nu .rgT{padding-top:0}
#regDlg .rgN{margin:12px 0 0;font:500 13px/1.45 var(--sf);color:var(--mu)}
#regDlg .rgTu + .rgN{text-align:center}
#regDlg .rgR{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:2px;font:500 13px/1.2 var(--sf);color:var(--mu)}
#regDlg .rgR a{display:inline-flex;align-items:center;gap:5px;min-height:44px;color:var(--ik);text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px}
#regDlg .rgR a svg{flex:none}
@media (max-width:360px){#regDlg .rgTu{gap:8px}html:root body #regDlg .rgTu button{gap:5px;padding:0 6px!important;font-size:13px!important}#regDlg .rgTu svg{width:30px;height:30px}}
`;
// guillemets et ponctuation double ne se séparent jamais de leur mot en fin de ligne
const lie=t=>t.replace(/« /g,'«\u00a0').replace(/ ([»:;?!])/g,'\u00a0$1');
const RETOUR='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>';
const SORTIE='<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4"/></svg>';
const cout=c=>c==='0'?tt('Sans pénalité'):c==='+1'?tt('Un coup de pénalité'):tt('Deux coups de pénalité');
const ligne=([c,t])=>c?`<div class="rgL"><b class="rgC${c==='0'?'':' p'}" role="img" aria-label="${cout(c)}">${c}</b><span class="rgT">${lie(t)}</span></div>`:`<div class="rgL nu"><span class="rgT">${lie(t)}</span></div>`;
const fiche=f=>`<div class="rgF">${f.l.map(ligne).join('')}</div>${f.n?`<p class="rgN">${lie(f.n)}</p>`:''}`+
 `<div class="rgR"><span>${tt('Règle {0}',f.r)}</span><a href="${OFFICIEL}${parseInt(f.r,10)}" target="_blank" rel="noopener">${tt('Texte officiel')}${SORTIE}</a></div>`;

const D=document.getElementById('regDlg');
let table,ou=[],vus=[]; // ou : [] les tuiles, [lieu] les situations, [lieu, situation] la fiche ; vus : où en était la page d'au-dessus
function dessiner(){const [l,s]=ou,L=l==null?null:table[l],titre=!L?tt('Règles'):s==null?L.mot:L.s[s].mot;
 const corps=!L?`<div class="rgTu">${table.map((q,i)=>`<button type="button" data-i="${i}">${dessin(DESSINS[q.id])}<span>${q.mot}</span></button>`).join('')}</div><p class="rgN">${tt('En compétition, le texte officiel et le comité font foi.')}</p>`
  :s==null?`<div class="rgLi">${L.s.map((q,i)=>`<button type="button" data-i="${i}">${q.mot}</button>`).join('')}</div>`:fiche(L.s[s]);
 D.querySelector('#rgRet').hidden=!L;D.querySelector('#regH').textContent=titre;D.querySelector('.rgB').innerHTML=corps;}
// il reste des lignes sous le bord : le bas de la liste s'efface
const suite=()=>{const b=D.querySelector('.rgB');b.classList.toggle('suite',b.scrollHeight-b.clientHeight-b.scrollTop>4);};
// d'un étage à l'autre : la feuille change de hauteur sans sauter, le contenu entre en fondu
function aller(vers){const sh=D.querySelector('.sh'),b=D.querySelector('.rgB'),h0=sh.offsetHeight,descend=vers.length>ou.length;
 if(descend)vus[ou.length]=b.scrollTop;
 ou=vers;dessiner();b.scrollTop=descend?0:vus[ou.length]||0;D.querySelector('#regH').focus({preventScroll:true});
 suite();if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const h1=sh.offsetHeight;if(h1!==h0)sh.animate([{height:h0+'px'},{height:h1+'px'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});
 b.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'});}
export function ouvrir(){if(!table){table=LIEUX();document.head.insertAdjacentHTML('beforeend',`<style>${CSS}</style>`);
  D.querySelector('.shh').insertAdjacentHTML('afterbegin',`<span class="rgG"><button type="button" id="rgRet" aria-label="${tt('Retour')}">${RETOUR}</button><h2 id="regH" tabindex="-1"></h2></span>`);
  D.querySelector('.sh').insertAdjacentHTML('beforeend','<div class="rgB"></div>');D.querySelector('.rgB').addEventListener('scroll',suite,{passive:true});
  D.querySelector('#rgX').onclick=()=>teeFermer(D);
  D.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();teeFermer(D);}};
  D.onclick=e=>{if(e.target===D)return teeFermer(D);if(e.target.closest('#rgRet'))return aller(ou.slice(0,-1));
   const b=e.target.closest('.rgB button');if(b)aller([...ou,+b.dataset.i]);};}
 ou=[];vus=[];dessiner();D.classList.remove('out');D.hidden=false;D.querySelector('.rgB').scrollTop=0;suite();D.querySelector('#regH').focus({preventScroll:true});}
