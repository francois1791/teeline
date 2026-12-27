// Tee Line : « Découvrir », la documentation de l'app (piste 4, puis la documentation complète du 21/12 au soir).
// Chaque grande catégorie est un point du trait ; la toucher l'ouvre sur ses sujets ; toucher un sujet ouvre sa scène animée
// (decouvrir-scenes.js, redessinée à chaque image par decouvrir-toile.js) et son texte. Une seule catégorie et un seul sujet ouverts à la fois.
// Elle s'ouvre comme la liste des parcours : le mot touché remonte le long du trait et devient le titre.
//
// RÈGLE : quand un écran, un geste, une couleur ou un texte de l'app change, le sujet correspondant change dans la même livraison
// (texte ici, scène dans decouvrir-scenes.js, anglais dans langues/en.js). Le tableau « écran → sujet » est dans LISEZMOI.md, lot 91.
//
// PROPORTION : un seul rapport, 1,35. Les mots : 34 (titre), 26 (catégorie), 19 (sujet), 14 (texte). Les cadres : 428 et 317 de haut pour 317 de large.
// Page fermée, les catégories respirent comme les mots de l'accueil et un trou se joue à leur droite ; un point s'ouvre, elles se resserrent.
// Lot 168 (26 déc. au soir, demande de francois : « pareil pour Découvrir, fais-les grands juste avant l'animation ») : les trois catégories ont l'écriture du titre et
// la même largeur. Tant que le trou se joue, elles s'arrêtent juste avant son dessin ; touchées, elles prennent toute la largeur du titre juste avant que la page
// s'ouvre (basculer), et celle qui est ouverte prend son dessin : la couleur de la page, cerclée d'un trait d'encre.
//
// La table DOC : {mot, sujets:[{id = nom de la scène, scenes? = plusieurs scènes, mot, texte:[phrases], defs?:[[terme, sens]], compte? = bouton « Devenir membre »}]}
import {SCENES,CSS,poser as poserScene} from './decouvrir-scenes.js';
import {profilLocal} from './clubs.js';
import {DOUX,calme,sortir,fleche,replier,ouvrirPage,fermerPage,RENTRE} from './fil.js';
// guillemets et ponctuation double ne se séparent jamais de leur mot en fin de ligne
const lie=t=>t.replace(/« /g,'«\u00a0').replace(/ ([»:;?!])/g,'\u00a0$1');
const DOC=()=>[
 {mot:tt('Jouer'),sujets:[
  {id:'parcours',mot:tt('Choisir un parcours'),texte:[tt('Près d’un golf, « Jouer » l’ouvre depuis l’accueil. Dans « Parcours », les plus proches sont en tête, puis tout est rangé par pays et par région.'),tt('Pour garder un parcours en favori, touche l’étoile de son écran de départ, ou glisse sa ligne vers la gauche.'),tt('Pour revenir à l’écran d’avant, tire le trait vers la droite, ou touche la flèche.')]},
  {id:'preparer',mot:tt('Préparer la partie'),texte:[tt('Le nombre de trous, le premier trou, et la couleur des repères d’où tu joues. Les distances suivent cette couleur.')]},
  {id:'ecran',mot:tt('Lire l’écran de jeu'),texte:[tt('Le point bleu, c’est toi. Le grand chiffre, c’est la distance jusqu’au drapeau. À côté, les cases comptent tes coups du trou : la noire est celui que tu vas jouer. Au bout, le score de ta partie. « ··· » ouvre tout le reste.')]},
  {id:'gps',mot:tt('Le GPS et ses couleurs'),texte:[tt('Plus la position est précise, plus la distance est juste. Touche « GPS » pour recentrer la carte sur toi.')]},
  {id:'coup',mot:tt('Marquer un coup'),texte:[tt('Marche jusqu’à ta balle, puis glisse le bouton vers la droite : le coup est noté là où tu es.'),tt('Pendant cinq secondes, glisse le bouton dans l’autre sens pour annuler le coup. Ensuite, touche un coup sur la carte pour le déplacer ou le supprimer.'),tt('Trou fini, un coup oublié ? Touche la carte là où était ta balle.')]},
  {id:'finir',mot:tt('Finir le trou'),texte:[tt('Près du drapeau, le bouton se place au milieu. Vers la droite, un coup de plus. Vers la gauche, la balle est dans le trou.'),tt('Si tu as oublié de le finir, « ··· », puis « Finir le trou », marche de partout.')]},
  {id:'penalites',mot:tt('Pénalités'),texte:[tt('« ··· », puis « Pénalité ». Le coup joué compte, et un coup s’ajoute.')],defs:[[tt('Zone à pénalité, injouable'),tt('Touche le bouton là où est la balle, va au point de drop, puis glisse pour dropper.')],[tt('Hors limites, balle perdue'),tt('Retourne à l’endroit du coup précédent et rejoue.')]]}]},
 {mot:tt('En jeu'),sujets:[
  {id:'carte',mot:tt('La carte de score'),texte:[tt('Le score, les coups, l’heure de fin prévue, le vent, et le temps qu’il reste avant la nuit.'),tt('Dans le tableau, touche un trou pour y aller et le corriger.'),tt('À la fin, chaque trou est dessiné avec tes coups.')]},
  {id:'mesurer',mot:tt('Mesurer'),texte:[tt('Déplace le point au doigt : la distance jusqu’à lui, puis de lui au drapeau.'),tt('Tu peux aussi mesurer depuis le départ, ou entre deux points de ton choix.')]},
  {id:'reperage',mot:tt('Le Repérage'),texte:[tt('Le parcours vu de dessus. Touche un numéro pour descendre sur le trou, avant la partie, pendant, ou depuis chez toi.')]},
  {id:'regles',mot:tt('Les règles du golf'),texte:[tt('« ··· », puis « Règles ». Choisis où tu es, puis ta situation : la fiche dit quoi faire, et combien de coups ça coûte.'),tt('Ce sont nos résumés. Chaque fiche donne le numéro de la règle et mène au texte officiel.')]},
  {id:'style',mot:tt('Le style de la carte'),texte:[tt('Quatre dessins du même terrain. Le choix se change à tout moment.')]}]},
 {mot:tt('Compte'),sujets:[
  {id:'stats',scenes:['impacts','heures','clubs'],mot:tt('Statistiques'),texte:[tt('Chaque coup marqué trouve sa place : les départs sur le trou, les approches sur le green.'),tt('Dans « Parties », touche une partie, puis garde le doigt sur l’heure : elle avance ou recule. Plus la courbe descend, plus tes coups s’écartent de la ligne.'),tt('Touche un coup pour choisir son club : tes distances se précisent à chaque partie. Plus tu joues, plus les statistiques en disent.'),tt('Pas encore de partie ? « Voir un exemple » remplit la page au hasard.')]},
  {id:'devenir',compte:1,mot:tt('Ouvrir un compte'),texte:[window.TeeTel?.apple?tt('Avec Apple, ou par e-mail avec un code à six chiffres. Pas de mot de passe. « Statistiques » arrive sur l’accueil, et tes parties y sont gardées.'):tt('Une adresse e-mail, un code à six chiffres. Pas de mot de passe. « Statistiques » arrive sur l’accueil, et tes parties y sont gardées.'),tt('Sans compte, tu joues partout : la partie reste 24 heures dans le téléphone, « Revoir » la rouvre.')]},
  {id:'message',mot:tt('Problème ou suggestion'),texte:[tt('Un bunker qui a disparu, un départ déplacé : écris-nous quelques mots depuis Réglages, « Signaler un problème ». Nous vérifions, puis la carte est corrigée.'),tt('Le sujet d’abord : un parcours à ajouter, un bug, ou autre chose. Puis ton message.')]},
  {id:'drapeau',mot:tt('Le mode contributeur'),texte:[tt('Le contributeur place les drapeaux et les départs du jour. Nous validons, et ils bougent pour tous les joueurs.'),tt('La demande se fait dans Réglages, « Signaler un problème », puis « Devenir contributeur ».')]}]}];

// déjà membre : « Ouvrir un compte », et son bouton qui ouvre la connexion par-dessus la page, n'ont plus lieu d'être
// a-t-on déjà dit s'il faut garder Découvrir sur l'accueil ? tee.decouvrir : 1 gardé, 0 caché, rien = pas encore demandé (se change aussi dans Réglages)
const repondu=()=>{try{return localStorage.getItem('tee.decouvrir')!==null;}catch(e){return true;}};
const connecte=()=>{const p=profilLocal();return !!p&&!p.anon;};
// une animation et le texte qui la suit ; un sujet peut en enchaîner plusieurs
const corps=s=>{const A=s.scenes||[s.id],p=t=>t?`<p>${lie(t)}</p>`:'';return A.map((a,i)=>`<div class="dScene" data-s="${a}"></div>${p(s.texte[i])}`).join('')+s.texte.slice(A.length).map(p).join('');};

const $=id=>document.getElementById(id);
const motAccueil=()=>document.querySelector('#pickList [data-act="decouvrir"] .hT');

function style(){
  if($('decCss'))return;const s=document.createElement('style');s.id='decCss';
  s.textContent=CSS+`#pick.home{overflow-anchor:none}
#pick.home:has(#pickDec:not([hidden])){scrollbar-width:none}#pick.home:has(#pickDec:not([hidden]))::-webkit-scrollbar{display:none}
.home .hDec .dC,.home .hDec .dU{position:relative;display:flex;align-items:baseline;justify-content:space-between;gap:12px;width:100%;min-height:0!important;margin:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--ik)!important;text-align:left;text-transform:none!important;letter-spacing:0!important;-webkit-tap-highlight-color:transparent}
.home .hDec .dC{padding:7px 0!important;font:600 var(--tB)/52px var(--sf)!important}
/* Les catégories ont la taille et l'écriture du titre (toute la largeur, --tB, le mot au milieu). Page fermée, le trou se joue à leur droite : elles s'arrêtent avant lui,
   toutes à la même largeur. Son dessin commence au plus près à 72 % de la colonne (mesuré du 320 × 568 au 440 × 956, tous les coups posés) : 64 % laisse 24 points au moins.
   Celle qui est ouverte a le dessin du titre ; ses deux ombres répondent à celles du bouton (l'ombre, puis le trait) : elle passe d'un dessin à l'autre d'un fondu
   régulier. Le passage d'une largeur à l'autre est dans basculer */
.hDec .dC>span{display:block;flex:none;box-sizing:border-box;width:100%;height:52px;padding:0 20px;border-radius:26px;background:var(--bt);box-shadow:var(--ob),inset 0 0 0 1px rgba(43,42,38,0);text-align:center;white-space:nowrap;transition:background-color .25s,box-shadow .25s}
.hDec.clos .dC>span{width:64%}
.hDec .dC[aria-expanded="true"]>span{background:var(--pp);box-shadow:0 1px 8px rgba(43,42,38,0),inset 0 0 0 1px var(--ik)}
.hDec .dC:active>span{background:var(--ba);transition:none} /* sous le doigt, tout de suite ; le fondu est pour le lâcher */
@media(max-width:350px){.hDec .dC>span{padding:0 12px}}
.home .hDec .dU{padding:13px 0!important;font:600 calc(var(--tB) - 1px)/1.2 var(--sf)!important;border-top:1px solid var(--ln)!important}
.hDec .dBi{position:absolute;z-index:1;left:30.5px;top:0;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;background:var(--ac);pointer-events:none}
.hDec.loin .hTi .hPt{width:7px;height:7px;margin:-3.5px 0 0 -3.5px;background:var(--pp);border:1px solid var(--ik)}.hDec:not(.loin) .dBi{visibility:hidden}
.hDec .dC .hPt{transition:background .2s}.hDec .dC[aria-expanded="true"] .hPt{background:var(--ik)}
.home .hDec.clos .dC{padding:calc((clamp(66px,(100vh - 352px)/3,88px) - 52px)/2) 0!important}
.hDec .dP{display:none}.hDec .dP.op,.hDec .dP.part{display:block}.hDec .dP.part{position:absolute!important;pointer-events:none}
.hDec .dOuv{position:absolute;left:52px;right:24px;top:calc(max(16px,env(safe-area-inset-top)) + 140px);pointer-events:none;clip-path:inset(0 0 0 100%)} /* sous le titre, qui tient toute la largeur (son bas est à 128) */
.hDec.clos .dOuv{clip-path:inset(0 0 0 0)}
/* pendant qu'un sujet s'ouvre ou se ferme (pas une catégorie : ses mots se rapprochent, l'un couperait l'autre), les lignes du dessous sont pleines : sur iPhone elles vont un peu plus vite que la découpe, et on lisait deux textes l'un sur l'autre */
.home .hDec.gl .dC,.home .hDec.gl .dU,.home .hDec.gl .dGar{background:var(--pp)!important}.hDec .dOuv .dS{border:0;background:none}
.hDec .dG{position:relative;padding:2px 0 22px}
.hDec .dT{padding:5px 0 26px}
.hDec .dScene+p{margin-top:19px!important}.hDec .dT p+.dScene{margin-top:26px}
.hDec .dT p{margin:14px 0 0;font:500 14px/1.6 var(--sf);color:#3d3a34}
.hDec .dT dl{margin:14px 0 0}.hDec .dT dt{margin:14px 0 0;font:600 14px/1.6 var(--sf);color:var(--ik)}.hDec .dT dd{margin:0;font:500 14px/1.6 var(--sf);color:#3d3a34}
.hDec .dFinS{height:34px}
.hDec .dU:focus-visible{outline:2px solid var(--ik);outline-offset:2px}.hDec .dC:focus-visible{outline:0}.hDec .dC:focus-visible>span{outline:2px solid var(--ac);outline-offset:2px}
.home .hDec .dFin{display:flex;align-items:center;justify-content:center;width:100%;height:54px;min-height:0!important;margin:20px 0 0!important;padding:0!important;border:0!important;border-radius:27px!important;background:var(--ik)!important;box-shadow:none!important;color:var(--pp)!important;font:600 17px/1 var(--sf)!important;letter-spacing:0!important;text-transform:none!important;-webkit-tap-highlight-color:transparent}
.home .hDec .dFin:active{opacity:.85}
.hDec{display:flex;flex-direction:column}.hDec>*{flex:none}
.hDec .dGar{display:flex;align-items:center;margin:auto 0 -8px;color:var(--mu);font:500 11px/1 var(--sf)}
.hDec .dGar span{margin-right:auto}
.home .hDec .dGar button{min-width:44px;height:44px;min-height:0!important;margin:0 0 0 20px!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--ik)!important;font:500 11px/1 var(--sf)!important;letter-spacing:0!important;text-transform:none!important;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px;-webkit-tap-highlight-color:transparent;position:relative}
.hDec .dGar button::before{content:"";position:absolute;inset:0 -9px}
.hDec .dGar button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}`;
  document.head.appendChild(s);}

function page(){
  let d=$('pickDec');if(d)return d;
  d=document.createElement('div');d.id='pickDec';d.className='hAll hDec';d.hidden=true;
  $('pickAll').after(d);return d;} // juste après la liste : les liens du bas de l'accueil se cachent tout seuls

// les scènes du sujet ouvert : lancées quand il s'ouvre, chacune arrêtée hors de l'écran, enlevées quand il se ferme
let scenes=[];
function quitterScene(){for(const {s,oeil} of scenes){if(oeil)oeil.disconnect();s.enlever();}scenes=[];}
function lancerScene(p,apres=0){quitterScene();
  for(const ou of p.querySelectorAll('.dScene')){const s=SCENES[ou.dataset.s]&&poserScene(ou,ou.dataset.s,calme());if(!s)continue;
    let oeil=null;const voir=()=>{if(!ou.firstChild)return;if(window.IntersectionObserver){un.oeil=oeil=new IntersectionObserver(E=>{for(const e of E)e.isIntersecting?s.jouer():s.arreter();},{threshold:.15});oeil.observe(ou);}else s.jouer();};
    const un={s,oeil};scenes.push(un);apres?setTimeout(()=>{if(scenes.includes(un))voir();},apres):voir();}}
// l'ouverture : le trou qui se joue à droite des mots, tant qu'aucune catégorie n'est ouverte
let ouv=null;
function poserOuv(){const d=$('pickDec'),ou=d&&d.querySelector('.dOuv');if(ouv){ouv.enlever();ouv=null;}if(!ou)return;
  const h=innerHeight-ou.getBoundingClientRect().top-$('pick').scrollTop-84,k=ou.clientWidth/317;if(h<300||!k)return; // téléphone couché : pas la place
  ouv=poserScene(ou,'ouverture',calme(),Math.min(700,h/k));jouerOuv();}
function jouerOuv(){if(ouv)$('pickDec').classList.contains('clos')?ouv.jouer():ouv.arreter();}
let tR=0;addEventListener('resize',()=>{clearTimeout(tR);tR=setTimeout(()=>{const d=$('pickDec');if(d&&!d.hidden&&d.querySelector('.dOuv'))poserOuv();},200);});

const zone=b=>document.getElementById(b.getAttribute('aria-controls'));
function plier(b,ouvert){zone(b).classList.toggle('op',ouvert);b.setAttribute('aria-expanded',String(ouvert));}
/* Ouvrir ou fermer un point : tout bouge en UN mouvement, sans fondu. On note où est chaque ligne, on change la page et sa hauteur de défilement
   d'un coup, puis chaque ligne glisse de son ancienne place à la nouvelle. Ce qui s'ouvre se découvre derrière la ligne du dessous à mesure qu'elle
   descend, ce qui se ferme se range de la même façon. La balle orange roule le long du trait jusqu'au mot ouvert.
   Les tailles (lot 168, demande de francois : « fais-les grands juste avant l'animation ») : page fermée, les trois catégories s'arrêtent avant le dessin du trou, qui
   se joue à leur droite. Quand l'une s'ouvre, les trois prennent d'abord toute la largeur du titre (TAILLE) et le trou s'efface devant elles, poussé par leur bord ;
   le mouvement de la page attend (il part AVANCE avant la fin, pour que les deux temps s'enchaînent sans arrêt). Quand la dernière se referme, c'est l'inverse :
   la page se range, puis les boutons reprennent leur largeur et le trou revient derrière eux. */
const DUREE=520,TAILLE=260,AVANCE=80;let vols=[],finir=null;
// où est la balle : devant le sujet ouvert, sinon la catégorie, sinon le titre
const place=d=>{const b=[...d.querySelectorAll('.dU[aria-expanded="true"]')].find(e=>!e.closest('.part'))||d.querySelector('.dC[aria-expanded="true"]')||d.querySelector('.hTi'),r=b.getBoundingClientRect();return r.top+r.height/2;};
function basculer(b){
  if(finir)finir();
  const pk=$('pick'),d=$('pickDec'),bi=d.querySelector('.dBi'),cat=b.classList.contains('dC'),etait=d.classList.contains('clos'),ouvrirB=b.getAttribute('aria-expanded')!=='true',net=calme();
  const S=[...d.querySelectorAll('.dC>span')],taille=e=>({width:e.getBoundingClientRect().width+'px',fontSize:getComputedStyle(e).fontSize}),t0=S.map(taille); // les trois boutons, avant : leur largeur (et leur écriture, si elle change avec la page)
  const lignes=()=>[pk.querySelector('.hHd'),...d.querySelectorAll('.hTi,.dC,.dU,.dGar')].filter(e=>e&&e.offsetHeight&&!e.closest('.part')),haut=e=>e.getBoundingClientRect().top,mot=e=>haut(e.classList.contains('dC')?e.firstElementChild:e),avant=new Map(lignes().map(e=>[e,mot(e)])),b0=place(d); // une catégorie est plus haute quand tout est fermé : c'est son mot qui glisse, pas son cadre
  // ce qui se ferme : la catégorie ouverte avec tout ce qu'elle contient, ou le sujet ouvert
  const ferme=[...d.querySelectorAll(cat?'.dC[aria-expanded="true"]':'.dU[aria-expanded="true"]')].map(v=>{const z=zone(v),q=z.getBoundingClientRect();return {v,z,y:q.top,h:q.height};}),vieilles=scenes;scenes=[];
  vieilles.forEach(({s,oeil})=>{if(oeil)oeil.disconnect();s.arreter();});const jeter=()=>vieilles.forEach(({s})=>s.enlever());if(net)jeter();
  ferme.forEach(({v,z,h})=>{plier(v,false);if(!net){z.classList.add('part');z.style.cssText=`top:${v.offsetTop+v.offsetHeight}px;left:${v.offsetLeft}px;width:${v.offsetWidth}px;height:${h}px`;}});
  if(ouvrirB){plier(b,true);if(!cat)lancerScene(zone(b),net?0:DUREE-60);}
  const clos=!d.querySelector('.dC[aria-expanded="true"]');d.classList.toggle('clos',clos);jouerOuv();
  // ce qui se ferme reste sous son mot, là où le mot va : posé à son ancienne place, il restait en travers du bouton qui s'écarte (page refermée), ou du texte qui s'ouvre plus haut
  if(!net)ferme.forEach(({v,z})=>{z.style.top=v.offsetTop+v.offsetHeight+'px';});
  // où s'arrêter : la page tient entière, on reste en haut ; sinon le mot touché vient près du haut ; en fermant, il ne bouge que s'il le faut.
  // « Près du haut » se compte depuis le rond retour, qui reste à l'écran (tS : son haut, sous l'heure et la batterie de l'iPhone) : le mot touché se pose
  // juste sous le fondu du haut de page, et ce qui est au-dessus de lui est tout entier caché derrière. Le premier sujet d'une catégorie garde son bouton au-dessus de lui
  const tS=pk.querySelector('.hHd').offsetTop,chef=!cat&&d.querySelector('.dC[aria-expanded="true"]'),tete=chef&&zone(chef).querySelector('.dU')===b?chef:b;
  const y=haut(tete)+pk.scrollTop,but=tS+61,fond=cat&&ouvrirB?zone(b).getBoundingClientRect().bottom+pk.scrollTop:0;
  pk.scrollTop=ouvrirB?(cat&&fond<innerHeight-24?0:y-but):Math.min(pk.scrollTop,Math.max(0,y-but));
  const b1=place(d);d.classList.add('loin');bi.style.top=b1-haut(d)+'px';const range=()=>{d.classList.remove('gl');d.classList.toggle('loin',!clos);ferme.forEach(({z})=>{z.classList.remove('part');z.style.cssText='';z.querySelectorAll('.dU[aria-expanded="true"]').forEach(v=>plier(v,false));});if(!net)jeter();};
  if(net){range();return;}
  d.classList.toggle('gl',!cat);
  const att=etait?TAILLE-AVANCE:0; // la page s'ouvre : ses lignes attendent que les boutons aient grandi
  const H=innerHeight,dyB=(avant.get(b)??mot(b))-mot(b),L=lignes().map(e=>[e,avant.get(e),mot(e)]),va=(e,dy,A={},Z={})=>vols.push(e.animate([{transform:`translateY(${dy}px)`,...A},{transform:'none',...Z}],{duration:DUREE,delay:att,easing:DOUX,fill:'both'})),plein={clipPath:'inset(0 -30px 0 -60px)'},vide={clipPath:'inset(0 -30px 100% -60px)'};
  for(const [e,de,t] of L)if(de!=null&&Math.abs(de-t)>.5&&(t>-60&&t<H||de>-60&&de<H))va(e,de-t);
  ferme.forEach(({z,y:de})=>va(z,de-haut(z),plein,vide));if(ouvrirB)va(zone(b),dyB,vide,plein);va(bi,b0-b1);
  const apres=clos&&!etait?DUREE-AVANCE:0; // la page se referme : les boutons attendent qu'elle soit rangée
  if(clos!==etait){const t1=S.map(taille),l=M=>Math.max(...M.map(q=>parseFloat(q.width))),p=Math.min(100,100*l(clos?t1:t0)/(l(clos?t0:t1)||1)),O={duration:TAILLE,delay:apres,easing:DOUX,fill:'backwards'};
    // touchée dès qu'elle sort du trait, le trou se découvrait encore de bas en haut (ouvrir) : ce mouvement s'arrête ici et le trou garde son bord du haut. Laissé, il reprenait
    // la main une fois celui-ci fini, et le trou revenait sur la page ouverte
    const ou=d.querySelector('.dOuv'),h0=(getComputedStyle(ou).clipPath.match(/^inset\(([\d.]+%)/)||[])[1]||0;ou.getAnimations().forEach(a=>a.cancel());
    S.forEach((e,i)=>vols.push(e.animate([t0[i],t1[i]],O)));vols.push(ou.animate([clos?100:p,clos?p:100].map(x=>({clipPath:`inset(${h0} 0 0 ${x}%)`})),O));}
  const mes=vols,tm=setTimeout(()=>finir&&finir(),att+DUREE+(apres?TAILLE-AVANCE:0)+30);finir=()=>{finir=null;clearTimeout(tm);mes.forEach(a=>a.cancel());vols=[];if(d.isConnected&&!d.hidden)range();};}

export function ouvrir(net){ // net : tout de suite, sans faire monter le mot (nav.js)
  const pk=$('pick');if(!pk||pk.hidden||pk.classList.contains('all')||pk.classList.contains('busy'))return;
  style();const d=page();
  ouvrirPage(motAccueil(),net===true,()=>{pk.classList.add('all');d.hidden=false;d.classList.add('clos');pk.scrollTop=0;dispatchEvent(new Event('tee:accueil'));
    if(finir)finir();d.classList.remove('loin');d.innerHTML=`<i class="dBi" aria-hidden="true"></i><div class="dOuv"></div>${fleche(tt('Accueil'))}<h1 class="hTi"><i class="hPt on"></i><span>${tt('Découvrir')}</span></h1>`
      +DOC().map((c,i)=>`<button type="button" class="dC" aria-expanded="false" aria-controls="dC${i}"><span><i class="hPt"></i>${c.mot}</span></button><div class="dP" id="dC${i}"><div><div class="dG">${c.sujets.map((s,j)=>s.compte&&connecte()?'':`<button type="button" class="dU" aria-expanded="false" aria-controls="dU${i}-${j}"><span>${s.mot}</span></button><div class="dP" id="dU${i}-${j}"><div><div class="dT">${corps(s)}${s.defs?`<dl>${s.defs.map(([a,b])=>`<dt>${a}</dt><dd>${lie(b)}</dd>`).join('')}</dl>`:''}${s.compte?`<button type="button" class="dFin">${tt('Devenir membre')}</button>`:''}</div></div></div>`).join('')}</div></div></div>`).join('')
      +'<div class="dFinS"></div>'
      +(repondu()?'':`<div class="dGar"><span>${tt('Garder Découvrir ?')}</span><button type="button" data-gar="1">${tt('Garder')}</button><button type="button" data-gar="0">${tt('Cacher')}</button></div>`);
    d.querySelectorAll('.dC,.dU').forEach(b=>b.onclick=()=>basculer(b));
    d.querySelector('.filF').onclick=fermer;
    d.querySelectorAll('[data-gar]').forEach(b=>b.onclick=()=>{try{localStorage.setItem('tee.decouvrir',b.dataset.gar);}catch(e){}dispatchEvent(new Event('tee:accueil'));b.dataset.gar==='0'?ranger():fermer();}); // l'accueil se redessine dessous, puis la page se ferme
    const dm=d.querySelector('.dFin');if(dm)dm.onclick=()=>import('./compte.js').then(m=>m.devenirMembre());
    poserOuv();return d;},
    ms=>{d.querySelector('.dOuv').animate([{clipPath:'inset(100% 0 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:900,delay:ms+100,easing:DOUX,fill:'backwards'});sortir(d.querySelectorAll('.dC,.dGar'),ms,70);});}

RENTRE.pickDec=()=>[...$('pickDec').children].filter(e=>!/hTi|filR/.test(e.className)); // la balle orange aussi
export function fermer(net){
  const pk=$('pick'),d=$('pickDec');if(!pk||!d||d.hidden||net!==true&&pk.classList.contains('busy'))return;if(finir)finir();d.classList.remove('loin');
  fermerPage(d,net===true,RENTRE.pickDec(),motAccueil,()=>{pk.classList.remove('all');quitterScene();if(ouv){ouv.enlever();ouv=null;}d.hidden=true;d.innerHTML='';pk.scrollTop=0;});}
/* « Cacher » : la page se range. De bas en haut, chaque ligne rentre dans le trait, puis le titre dans son point ;
   le point descend jusqu'au premier mot de l'accueil, et les mots ressortent du trait un par un. */
function ranger(){
  const pk=$('pick'),d=$('pickDec'),el=$('pickList');if(finir)finir();d.classList.remove('loin');if(calme()){fermer(true);return;}
  pk.classList.add('busy');const H=innerHeight,ti=d.querySelector('.hTi'),mot=ti.querySelector('span'),pt=ti.querySelector('.hPt'),haut=pk.scrollTop<40;
  const rentre=[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-14px)'}],sort=[{opacity:0,transform:'translateX(-14px)'},{opacity:1,transform:'none'}];
  const L=[...d.querySelectorAll('.dOuv,.dC,.dU,.dT,.dGar')].filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom>0&&r.top<H&&getComputedStyle(e).visibility!=='hidden';}).reverse();
  const X=replier(d);L.forEach((e,k)=>e.animate(rentre,{duration:260,delay:k*50,easing:'ease-in',fill:'forwards'}));
  const t1=260+Math.max(0,L.length-1)*50;
  if(haut)mot.animate([{clipPath:'inset(0 0 0 0)',transform:'none'},{clipPath:'inset(0 100% 0 0)',transform:'translateX(-14px)'}],{duration:340,delay:t1,easing:'ease-in',fill:'forwards'});
  setTimeout(()=>{const y=haut?pt.getBoundingClientRect().top:0; // page descendue : le point part du haut du trait
    X.forEach(a=>a.cancel());fermer(true);const p=el.querySelector('.hPt.on');if(!p){pk.classList.remove('busy');return;}
    const b=p.closest('.hL'),dep=y||pk.querySelector('.hLn').getBoundingClientRect().top,T=760;
    p.animate([{transform:`translateY(${dep-p.getBoundingClientRect().top}px)`,opacity:haut?1:0},{opacity:1,offset:.15},{transform:'none',opacity:1}],{duration:T,easing:DOUX,fill:'backwards'});
    b.querySelectorAll('.hT,s').forEach(e=>e.animate(sort,{duration:420,delay:T-40,easing:'ease-out',fill:'backwards'}));
    [...el.querySelectorAll('.hL,.hAb')].filter(e=>e!==b).forEach((e,k)=>e.animate(sort,{duration:420,delay:T+60+k*90,easing:'ease-out',fill:'backwards'}));
    setTimeout(()=>pk.classList.remove('busy'),T);},t1+(haut?360:40));}
// connecté pendant qu'on lisait : la page se ferme sous la connexion ; quand celle-ci s'en va, « Statistiques » arrive sur l'accueil
addEventListener('tee:compte',()=>{const d=$('pickDec');if(d&&!d.hidden&&d.querySelector('.dFin')&&connecte())fermer(true);});
