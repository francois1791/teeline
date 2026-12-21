// Tee Line : « Découvrir », la documentation de l'app (piste 4, puis la documentation complète du 21/12 au soir).
// Chaque grande catégorie est un point du trait ; la toucher l'ouvre sur ses sujets ; toucher un sujet ouvre sa scène animée
// (decouvrir-scenes.js) et son texte. Une seule catégorie et un seul sujet ouverts à la fois.
// Elle s'ouvre comme la liste des parcours : le mot touché remonte le long du trait et devient le titre.
//
// RÈGLE : quand un écran, un geste, une couleur ou un texte de l'app change, le sujet correspondant change dans la même livraison
// (texte ici, scène dans decouvrir-scenes.js, anglais dans langues/en.js). Le tableau « écran → sujet » est dans LISEZMOI.md, lot 91.
//
// La table DOC : {mot, note?, sujets:[{id = nom de la scène, mot, etat?, texte:[phrases], defs:[[terme, sens]], lien?}]}
import {SCENES,CSS,poser as poserScene} from './decouvrir-scenes.js';
// guillemets et ponctuation double ne se séparent jamais de leur mot en fin de ligne
const lie=t=>t.replace(/« /g,'«\u00a0').replace(/ ([»:;?!])/g,'\u00a0$1');
const DOC=()=>[
 {mot:tt('Jouer'),sujets:[
  {id:'parcours',mot:tt('Choisir un parcours'),texte:[tt('Les golfs les plus proches sont en tête. En dessous, tout est rangé par pays, puis par région. La recherche trouve un golf, une ville ou une région.'),tt('Glissez une ligne vers la gauche pour l’ajouter à vos favoris. L’icône téléphone appelle le golf.')]},
  {id:'preparer',mot:tt('Préparer la partie'),texte:[tt('Choisissez 18 ou 9 trous, le premier trou, puis la couleur des repères d’où vous jouez. Les distances suivent cette couleur.'),tt('« Départ » lance la partie.')]},
  {id:'ecran',mot:tt('Lire l’écran de jeu'),texte:[tt('En haut, le trou, son par et le GPS. Au centre, la carte du trou en relief : le point bleu, c’est vous. En bas, la distance jusqu’au drapeau.'),tt('« ··· » ouvre les autres fonctions.')]},
  {id:'gps',mot:tt('Le GPS et ses couleurs'),texte:[tt('Le rond à côté de « GPS » donne la précision de votre position. En orange et en rouge, elle s’écrit en mètres à la place du mot GPS.'),tt('Touchez « GPS » pour recentrer la carte sur vous.')]},
  {id:'coup',mot:tt('Marquer un coup'),texte:[tt('Marchez jusqu’à votre balle, puis maintenez le panneau du bas. Il se remplit : le coup est noté là où vous êtes, et un trait le relie au précédent.'),tt('« Annuler » reste affiché cinq secondes. Ensuite, touchez un coup sur la carte pour le déplacer ou le supprimer.')]},
  {id:'finir',mot:tt('Finir le trou'),texte:[tt('Sur le green, chaque putt se marque comme un coup. Quand la balle est rentrée, glissez le panneau vers la gauche et touchez le drapeau vert : ce dernier coup est compté.'),tt('Le résultat s’affiche, puis le trou suivant. Au dernier trou, la partie se termine sur son résumé.')]},
  {id:'penalites',mot:tt('Pénalités'),texte:[tt('« ··· », puis « Pénalité ». Le coup joué compte, et un coup s’ajoute.')],defs:[[tt('Hors limites, balle perdue'),tt('Retournez à l’endroit du coup précédent et rejouez.')],[tt('Zone à pénalité, injouable'),tt('Touchez le bouton là où est la balle, allez au point de drop, puis maintenez le panneau pour dropper.')]]}]},
 {mot:tt('En jeu'),sujets:[
  {id:'carte',mot:tt('La carte de score'),texte:[tt('Le score par rapport au par, les coups, le temps de jeu et l’heure de fin prévue. Puis la force et le sens du vent, et le temps qu’il reste avant la nuit.'),tt('Dans le tableau, touchez un numéro pour aller à ce trou.')]},
  {id:'mesurer',mot:tt('Mesurer'),texte:[tt('Déplacez le point au doigt. Deux distances suivent : jusqu’au point, puis du point au drapeau. Maintenez le point pour tracer des arcs tous les 50 mètres.')],defs:[[tt('Moi'),tt('Depuis votre position.')],[tt('Départ'),tt('Depuis le départ du trou.')],[tt('Libre'),tt('Entre deux points de votre choix.')]]},
  {id:'reperage',mot:tt('Le Repérage'),texte:[tt('Le parcours entier vu de dessus, avec le par et la longueur de chaque trou. Touchez un numéro pour descendre sur le trou, glissez pour passer au suivant.'),tt('Il s’ouvre avant la partie, pendant, ou depuis chez vous.')]},
  {id:'style',mot:tt('Le style de la carte'),texte:[tt('Quatre dessins du même terrain. Le choix se change à tout moment et reste gardé dans le téléphone.')]},
  {id:'quitter',mot:tt('Quitter, reprendre, abandonner'),texte:[tt('« Menu principal » quitte l’écran et garde la partie. « Reprendre » apparaît alors sur l’accueil et ramène au même trou.'),tt('« Abandonner » arrête la partie pour de bon.')]}]},
 {mot:tt('Statistiques'),sujets:[
  {id:'resume',mot:tt('Résumé'),texte:[tt('Sept chiffres, calculés à partir des coups que vous marquez.')],defs:[[tt('Fairways touchés'),tt('Sur les par 4 et les par 5, le premier coup finit sur le fairway.')],[tt('Greens en régulation'),tt('La balle est sur le green avec deux putts d’avance sur le par.')],[tt('Putts par trou'),tt('La moyenne des coups joués depuis le green.')],[tt('Pars sauvés'),tt('Le green est manqué, et le trou finit quand même en par ou mieux.')],[tt('Drive moyen, plus long drive'),tt('La distance du premier coup sur les par 4 et les par 5.')],[tt('Pénalités par partie'),tt('Ramenées à 18 trous.')]]},
  {id:'clubs',mot:tt('Clubs'),etat:tt('Abonnés'),texte:[tt('Chaque club est posé sur une règle, à sa distance moyenne. Un grand écart entre deux clubs voisins s’affiche en orange : c’est une distance que le sac ne couvre pas.'),tt('En dessous, un club choisi montre ses coups un par un.')]},
  {id:'choisir',mot:tt('Choisir son club'),etat:tt('Abonnés'),texte:[tt('C’est ce qui remplit la page Clubs. En partie, touchez un coup sur la carte : la grille s’ouvre, choisissez le club.'),tt('Touchez-le une seconde fois pour l’enlever.')]},
  {id:'trous',mot:tt('Trous'),etat:tt('Abonnés'),texte:[tt('Un parcours, un trou, et tout votre passé dessus : moyenne, meilleur score, fairways, greens, putts et drive. La carte montre où sont tombés vos coups de départ.')]},
  {id:'evolution',mot:tt('Évolution'),etat:tt('Abonnés'),texte:[tt('L’écart au par, partie après partie, et la moyenne des cinq dernières. Vous choisissez le parcours et la période.'),tt('En dessous, vos records.')]}]},
 {mot:tt('Fast play'),sujets:[
  {id:'verrou',mot:tt('L’écran verrouillé'),etat:tt('En préparation'),texte:[tt('Sur iPhone, la distance au drapeau, le nombre de coups et le vent se liront sans ouvrir l’app.')]},
  {id:'',mot:tt('Au poignet'),etat:tt('En préparation'),texte:[tt('Jouer sans sortir le téléphone du sac : lire la distance, marquer un coup, finir le trou. Ce mode sera expliqué ici quand il sera prêt.')]}]},
 {mot:tt('Espace membre'),sujets:[
  {id:'sans',mot:tt('Jouer sans être membre'),texte:[tt('Tous les parcours et toute la partie sont ouverts sans compte. La partie reste 24 heures dans le téléphone ; créez un compte pendant ce temps et elle est gardée.')]},
  {id:'devenir',mot:tt('Devenir membre'),texte:[tt('Une adresse e-mail, un code à six chiffres, un pseudo. Pas de mot de passe.'),tt('Vos parties sont gardées, et vous pouvez aider à améliorer les parcours.')]},
  {id:'historique',mot:tt('L’historique'),texte:[tt('Toutes vos parties, la plus récente en tête. Ouvrez-en une pour voir chaque trou et chaque coup ; touchez un trou pour le revoir sur la carte.')]},
  {id:'ameliorer',mot:tt('Améliorer les parcours'),texte:[tt('Un bunker qui a disparu, un départ déplacé, une idée : dans Mon compte, « Signaler un problème » nous l’envoie directement.')]},
  {id:'drapeau',mot:tt('Contributeur : le mode drapeau'),texte:[tt('Le contributeur place les drapeaux et les départs du jour. Au drapeau, le téléphone relève sa position en vingt secondes. Nous validons, et le drapeau bouge pour tous les joueurs.'),tt('La demande se fait dans Mon compte, « Signaler un problème », puis « Devenir contributeur ».')]}]},
 {mot:tt('Réglages et sources'),sujets:[
  {id:'reglages',mot:tt('Les réglages'),texte:[tt('Dans Mon compte : le style de la carte, le survol au début des trous, et les distances en mètres ou en yards.'),tt('La langue se choisit sur l’accueil, avec le globe.')]},
  {id:'sources',mot:tt('D’où viennent les cartes'),texte:[tt('De données publiques, assemblées et vérifiées trou par trou. Le vent vient des prévisions de MET Norway.')],lien:['credits.html',tt('Crédits et licences')]},
  {id:'',mot:tt('Vos données'),texte:[tt('Pas de publicité, pas de suivi, pas de revente.')],defs:[[tt('Sans compte'),tt('Vos parties et votre position restent dans le téléphone.')],[tt('Avec un compte'),tt('Votre e-mail, votre pseudo, vos parties et la position de chaque coup marqué sont gardés sur un serveur à Paris.')],[tt('Tout effacer'),tt('« Supprimer mon compte » efface tout, tout de suite.')]],lien:['confidentialite.html',tt('Confidentialité')]}]}];

const $=id=>document.getElementById(id);
const DOUX='cubic-bezier(.45,0,.25,1)';
const calme=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||!document.body.animate;
const motAccueil=()=>document.querySelector('#pickList [data-act="decouvrir"] .hT');

function style(){
  if($('decCss'))return;const s=document.createElement('style');s.id='decCss';
  s.textContent=CSS+`#pick.home{overflow-anchor:none}
.home .hDec .dC,.home .hDec .dU{position:relative;display:flex;align-items:baseline;justify-content:space-between;gap:12px;width:100%;min-height:0!important;margin:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--ik)!important;text-align:left;text-transform:none!important;letter-spacing:0!important;-webkit-tap-highlight-color:transparent}
.home .hDec .dC{padding:13px 0!important;font:600 28px/1.1 "IBM Plex Sans Condensed",sans-serif!important}
.home .hDec .dU{padding:13px 0!important;font:600 19px/1.2 "IBM Plex Sans Condensed",sans-serif!important;border-top:1px solid var(--ln)!important}
.hDec .dU::before{content:"";position:absolute;left:-22px;top:23px;width:9px;height:1px;background:var(--ik);transition:width .25s}
.hDec .dU[aria-expanded="true"]::before{width:16px;height:2px;background:var(--ac)}
.hDec .dU small{flex:none;font:500 9.5px/1 "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--mu)}
.hDec .dC .hPt{transition:background .2s}.hDec .dC[aria-expanded="true"] .hPt{background:var(--ik)}
.hDec .dP{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .36s ${DOUX},visibility 0s .36s}
.hDec .dP.op{grid-template-rows:1fr;visibility:visible;transition:grid-template-rows .36s ${DOUX}}
.hDec .dP.net{transition:none}
.hDec .dP>div{min-height:0;overflow:hidden;margin-left:-30px;padding-left:30px}
.hDec .dG{padding:2px 0 22px}
.hDec .dT{padding:4px 0 22px}
.hDec .dT p{margin:16px 0 0;font:500 13px/1.6 "IBM Plex Mono",monospace;color:#3d3a34}
.hDec .dT dl{margin:14px 0 0}.hDec .dT dt{margin:12px 0 0;font:600 13px/1.5 "IBM Plex Mono",monospace;color:var(--ik)}.hDec .dT dd{margin:0;font:500 13px/1.6 "IBM Plex Mono",monospace;color:#3d3a34}
.hDec .dT a{display:inline-block;margin:16px 0 0;padding:4px 0;font:500 11px/1.4 "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--ik);text-decoration:underline;text-underline-offset:4px}
.hDec .dFinS{height:34px}
.hDec .dC:focus-visible,.hDec .dU:focus-visible{outline:2px solid var(--ik);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.hDec .dP,.hDec .dP.op,.hDec .dU::before{transition:none}}
.home .hDec .dFin{display:flex;align-items:center;justify-content:center;width:100%;height:52px;min-height:0!important;margin:0 0 12px!important;padding:0!important;border:0!important;border-radius:0!important;background:var(--ik)!important;box-shadow:none!important;color:var(--pp)!important;font:500 12px/1 "IBM Plex Mono",monospace!important;letter-spacing:.2em!important;text-transform:uppercase;-webkit-tap-highlight-color:transparent}
.home .hDec .dFin:active{opacity:.85}
.home .hDec .dRet{display:block;width:100%;height:48px;min-height:0!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--mu)!important;font:500 11px/1 "IBM Plex Mono",monospace!important;letter-spacing:.18em!important;text-transform:uppercase;text-align:center;-webkit-tap-highlight-color:transparent}`;
  document.head.appendChild(s);}

function page(){
  let d=$('pickDec');if(d)return d;
  d=document.createElement('div');d.id='pickDec';d.className='hAll hDec';d.hidden=true;
  $('pickAll').after(d);return d;} // juste après la liste : les liens du bas de l'accueil se cachent tout seuls

// la scène en cours : lancée quand son sujet s'ouvre, arrêtée hors de l'écran, enlevée quand il se ferme
let scene=null,oeil=null;
function quitterScene(){if(oeil){oeil.disconnect();oeil=null;}if(scene){scene.enlever();scene=null;}}
function lancerScene(p){quitterScene();const ou=p.querySelector('.dScene');if(!ou||!SCENES[ou.dataset.s])return;
  const s=scene=poserScene(ou,ou.dataset.s,calme());if(!s)return;
  if(!window.IntersectionObserver){s.jouer();return;}
  oeil=new IntersectionObserver(E=>{for(const e of E)e.isIntersecting?s.jouer():s.arreter();},{threshold:.15});oeil.observe(ou);}

const zone=b=>document.getElementById(b.getAttribute('aria-controls'));
function plier(b,ouvert,net){const p=zone(b);p.classList.toggle('net',!!net);p.classList.toggle('op',ouvert);b.setAttribute('aria-expanded',String(ouvert));if(net){void p.offsetHeight;p.classList.remove('net');}}
// ouvrir un point ferme son voisin ; le mot touché ne bouge pas sous le doigt, puis monte s'il est trop bas pour voir la suite
function basculer(b){
  const pk=$('pick'),d=$('pickDec'),cat=b.classList.contains('dC'),ouvrirB=b.getAttribute('aria-expanded')!=='true',y=b.getBoundingClientRect().top;
  if(ouvrirB){const ici=cat?d:b.closest('.dG');
    ici.querySelectorAll('.dU[aria-expanded="true"]').forEach(v=>{if(v!==b)plier(v,false,true);});
    if(cat)ici.querySelectorAll('.dC[aria-expanded="true"]').forEach(v=>plier(v,false,true));
    quitterScene();pk.scrollTop+=b.getBoundingClientRect().top-y;
    if(!cat)lancerScene(zone(b));plier(b,true);
    const haut=b.getBoundingClientRect().top;setTimeout(()=>{const but=cat?innerHeight*.45:84;if(b.isConnected&&haut>but)pk.scrollBy({top:b.getBoundingClientRect().top-(cat?96:84),behavior:calme()?'auto':'smooth'});},calme()?0:380);
  }else{plier(b,false);if(cat)zone(b).querySelectorAll('.dU[aria-expanded="true"]').forEach(v=>plier(v,false));setTimeout(()=>{if(scene&&!d.querySelector('.dU[aria-expanded="true"]'))quitterScene();},380);}}

export function ouvrir(){
  const pk=$('pick');if(!pk||pk.hidden||pk.classList.contains('all')||pk.classList.contains('busy'))return;
  style();const d=page(),el=$('pickList'),m=motAccueil(),de=m&&!calme()?m.getBoundingClientRect():null;
  const poser=()=>{pk.classList.add('all');d.hidden=false;pk.scrollTop=0;
    d.innerHTML=`<button type="button" class="hAllX hTi" aria-label="${tt('Découvrir')} · ${tt('Retour')}"><i class="hPt on"></i><span>${tt('Découvrir')}</span></button>`
      +DOC().map((c,i)=>`<button type="button" class="dC" aria-expanded="false" aria-controls="dC${i}"><span><i class="hPt"></i>${c.mot}</span></button><div class="dP" id="dC${i}"><div><div class="dG">${c.sujets.map((s,j)=>`<button type="button" class="dU" aria-expanded="false" aria-controls="dU${i}-${j}"><span>${s.mot}</span>${s.etat?`<small>${s.etat}</small>`:''}</button><div class="dP" id="dU${i}-${j}"><div><div class="dT"><div class="dScene" data-s="${s.id}"></div>${s.texte.map(t=>`<p>${lie(t)}</p>`).join('')}${s.defs?`<dl>${s.defs.map(([a,b])=>`<dt>${a}</dt><dd>${lie(b)}</dd>`).join('')}</dl>`:''}${s.lien?`<a href="${s.lien[0]}">${s.lien[1]}</a>`:''}</div></div></div>`).join('')}</div></div></div>`).join('')
      +'<div class="dFinS"></div>'
      +`<button type="button" class="dFin">${tt('Les parcours')}</button><button type="button" class="dRet">${tt('Retour')}</button>`;
    d.querySelectorAll('.dC,.dU').forEach(b=>b.onclick=()=>basculer(b));
    d.querySelector('.hAllX').onclick=fermer;
    d.querySelector('.dRet').onclick=fermer;
    d.querySelector('.dFin').onclick=()=>{fermer(true);document.querySelector('#pickList [data-act="all"]')?.click();};
    if(!de)return;const ti=d.querySelector('.hTi'),dy=de.top-ti.querySelector('span').getBoundingClientRect().top;
    ti.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:720,easing:DOUX,fill:'backwards'});
    [...d.querySelectorAll('.dC')].forEach((e,k)=>e.animate([{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:420,delay:300+k*70,easing:'ease-out',fill:'backwards'}));};
  if(!de){poser();return;}
  pk.classList.add('busy');const autres=[...el.children].filter(e=>!e.contains(m)),hl=pk.querySelector('.hLeg');if(hl)autres.push(hl);
  autres.forEach(e=>e.animate([{opacity:1},{opacity:0}],{duration:170,easing:'ease-in',fill:'forwards'}));
  setTimeout(()=>{autres.forEach(e=>e.getAnimations().forEach(a=>a.cancel()));pk.classList.remove('busy');poser();},170);}

export function fermer(net){
  const pk=$('pick'),d=$('pickDec');if(!pk||!d||d.hidden)return;
  const el=$('pickList'),ti=d.querySelector('.hTi span'),de=net!==true&&ti&&!calme()&&pk.scrollTop<40?ti.getBoundingClientRect():null; // page descendue : le titre n'est plus à l'écran, on revient sans le faire redescendre
  const poser=()=>{pk.classList.remove('all');quitterScene();d.hidden=true;d.innerHTML='';pk.scrollTop=0;
    if(!de)return;const m=motAccueil();if(!m)return;const b=m.closest('.hL'),dy=de.top-m.getBoundingClientRect().top;
    b.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:640,easing:DOUX,fill:'backwards'});
    const autres=[...el.children].filter(e=>e!==b),hl=pk.querySelector('.hLeg');if(hl)autres.push(hl);
    autres.forEach(e=>e.animate([{opacity:0},{opacity:1}],{duration:380,delay:320,easing:'ease-out',fill:'backwards'}));};
  if(!de){poser();return;}
  const reste=[...d.children].filter(e=>!e.classList.contains('hTi'));reste.forEach(e=>e.animate([{opacity:1},{opacity:0}],{duration:150,easing:'ease-in',fill:'forwards'}));
  setTimeout(poser,150);}
