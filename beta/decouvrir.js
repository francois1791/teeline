// Tee Line : « Découvrir », la documentation de l'app (piste 4, puis la documentation complète du 21/12 au soir).
// Chaque grande catégorie est un point du trait ; la toucher l'ouvre sur ses sujets ; toucher un sujet ouvre sa scène animée
// (decouvrir-scenes.js) et son texte. Une seule catégorie et un seul sujet ouverts à la fois.
// Elle s'ouvre comme la liste des parcours : le mot touché remonte le long du trait et devient le titre.
//
// RÈGLE : quand un écran, un geste, une couleur ou un texte de l'app change, le sujet correspondant change dans la même livraison
// (texte ici, scène dans decouvrir-scenes.js, anglais dans langues/en.js). Le tableau « écran → sujet » est dans LISEZMOI.md, lot 91.
//
// PROPORTION : un seul rapport, 1,35. Les mots : 34 (titre), 26 (catégorie), 19 (sujet), 14 (texte). Les cadres : 428 et 317 de haut pour 317 de large.
// Page fermée, les catégories respirent comme les mots de l'accueil et un trou se joue à leur droite ; un point s'ouvre, elles se resserrent.
//
// La table DOC : {mot, sujets:[{id = nom de la scène, scenes? = plusieurs scènes, mot, etat?, texte:[phrases], defs?:[[terme, sens]], compte? = bouton « Devenir membre »}]}
import {SCENES,CSS,poser as poserScene} from './decouvrir-scenes.js';
import {profilLocal} from './clubs.js';
// guillemets et ponctuation double ne se séparent jamais de leur mot en fin de ligne
const lie=t=>t.replace(/« /g,'«\u00a0').replace(/ ([»:;?!])/g,'\u00a0$1');
const DOC=()=>[
 {mot:tt('Jouer'),sujets:[
  {id:'parcours',mot:tt('Choisir un parcours'),texte:[tt('Les golfs les plus proches sont en tête, puis tout est rangé par pays et par région.'),tt('Glissez une ligne vers la gauche pour l’ajouter à vos favoris.')]},
  {id:'preparer',mot:tt('Préparer la partie'),texte:[tt('Le nombre de trous, le premier trou, et la couleur des repères d’où vous jouez. Les distances suivent cette couleur.')]},
  {id:'ecran',mot:tt('Lire l’écran de jeu'),texte:[tt('Le point bleu, c’est vous. Le grand chiffre, c’est la distance jusqu’au drapeau. « ··· » ouvre tout le reste.')]},
  {id:'gps',mot:tt('Le GPS et ses couleurs'),texte:[tt('Plus la position est précise, plus la distance est juste. Touchez « GPS » pour recentrer la carte sur vous.')]},
  {id:'coup',mot:tt('Marquer un coup'),texte:[tt('Marchez jusqu’à votre balle, puis maintenez le panneau du bas : le coup est noté là où vous êtes.'),tt('« Annuler » reste affiché cinq secondes. Ensuite, touchez un coup sur la carte pour le déplacer ou le supprimer.')]},
  {id:'finir',mot:tt('Finir le trou'),texte:[tt('Chaque putt se marque comme un coup, sauf le dernier : la balle rentrée, glissez le panneau vers la gauche et touchez le drapeau vert.')]},
  {id:'penalites',mot:tt('Pénalités'),texte:[tt('« ··· », puis « Pénalité ». Le coup joué compte, et un coup s’ajoute.')],defs:[[tt('Zone à pénalité, injouable'),tt('Touchez le bouton là où est la balle, allez au point de drop, puis maintenez le panneau pour dropper.')],[tt('Hors limites, balle perdue'),tt('Retournez à l’endroit du coup précédent et rejouez.')]]}]},
 {mot:tt('En jeu'),sujets:[
  {id:'carte',mot:tt('La carte de score'),texte:[tt('Le score, les coups, l’heure de fin prévue, le vent, et le temps qu’il reste avant la nuit.'),tt('Dans le tableau, touchez un numéro pour aller à ce trou.')]},
  {id:'mesurer',mot:tt('Mesurer'),texte:[tt('Déplacez le point au doigt : la distance jusqu’à lui, puis de lui au drapeau.'),tt('Vous pouvez aussi mesurer depuis le départ, ou entre deux points de votre choix.')]},
  {id:'reperage',mot:tt('Le Repérage'),texte:[tt('Le parcours vu de dessus. Touchez un numéro pour descendre sur le trou, avant la partie, pendant, ou depuis chez vous.')]},
  {id:'style',mot:tt('Le style de la carte'),texte:[tt('Quatre dessins du même terrain. Le choix se change à tout moment.')]}]},
 {mot:tt('Compte'),sujets:[
  {id:'stats',scenes:['impacts','clubs'],mot:tt('Statistiques'),texte:[tt('Chaque coup marqué trouve sa place : les départs sur le trou, les approches sur le green.'),tt('Touchez un coup pour choisir son club : vos distances se précisent à chaque partie. Plus vous jouez, plus les statistiques en disent.')]},
  {id:'devenir',compte:1,mot:tt('Ouvrir un compte'),texte:[tt('Une adresse e-mail, un code à six chiffres. Pas de mot de passe. « Statistiques » arrive sur l’accueil, et vos parties y sont gardées.'),tt('Sans compte, vous jouez partout : la partie reste 24 heures dans le téléphone.')]},
  {id:'ameliorer',mot:tt('Améliorer les parcours'),texte:[tt('Un bunker qui a disparu, un départ déplacé, une idée : écrivez-nous dans Réglages, « Signaler un problème ». Nous vérifions, puis la carte est corrigée.')]},
  {id:'drapeau',mot:tt('Le mode contributeur'),texte:[tt('Le contributeur place les drapeaux et les départs du jour. Nous validons, et ils bougent pour tous les joueurs.'),tt('La demande se fait dans Réglages, « Signaler un problème », puis « Devenir contributeur ».')]}]},
 {mot:tt('Fast play'),sujets:[
  {id:'verrou',mot:tt('L’écran verrouillé'),etat:tt('En préparation'),texte:[tt('Sur iPhone, la distance au drapeau, le nombre de coups et le vent se liront sans ouvrir l’app.')]},
  {id:'',mot:tt('Au poignet'),etat:tt('En préparation'),texte:[tt('Lire la distance, marquer un coup, finir le trou, sans sortir le téléphone du sac.')]}]}];

// déjà membre : « Ouvrir un compte », et son bouton qui ouvre la connexion par-dessus la page, n'ont plus lieu d'être
// a-t-on déjà dit s'il faut garder Découvrir sur l'accueil ? tee.decouvrir : 1 gardé, 0 caché, rien = pas encore demandé (se change aussi dans Réglages)
const repondu=()=>{try{return localStorage.getItem('tee.decouvrir')!==null;}catch(e){return true;}};
const connecte=()=>{const p=profilLocal();return !!p&&!p.anon;};
// une animation et le texte qui la suit ; un sujet peut en enchaîner plusieurs
const corps=s=>{const A=s.scenes||[s.id],p=t=>t?`<p>${lie(t)}</p>`:'';return A.map((a,i)=>`<div class="dScene" data-s="${a}"></div>${p(s.texte[i])}`).join('')+s.texte.slice(A.length).map(p).join('');};

const $=id=>document.getElementById(id);
const DOUX='cubic-bezier(.45,0,.25,1)';
const calme=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||!document.body.animate;
const motAccueil=()=>document.querySelector('#pickList [data-act="decouvrir"] .hT');

function style(){
  if($('decCss'))return;const s=document.createElement('style');s.id='decCss';
  s.textContent=CSS+`#pick.home{overflow-anchor:none}
#pick.home:has(#pickDec:not([hidden])){scrollbar-width:none}#pick.home:has(#pickDec:not([hidden]))::-webkit-scrollbar{display:none}
.home .hDec .dC,.home .hDec .dU{position:relative;display:flex;align-items:baseline;justify-content:space-between;gap:12px;width:100%;min-height:0!important;margin:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--ik)!important;text-align:left;text-transform:none!important;letter-spacing:0!important;-webkit-tap-highlight-color:transparent}
.home .hDec .dC{padding:13px 0!important;font:600 26px/1.1 "IBM Plex Sans Condensed",sans-serif!important}
.home .hDec .dU{padding:13px 0!important;font:600 19px/1.2 "IBM Plex Sans Condensed",sans-serif!important;border-top:1px solid var(--ln)!important}
.hDec .dU::before{content:"";position:absolute;left:-22px;top:23px;width:9px;height:1px;background:var(--ik);transition:width .25s}
.hDec .dU[aria-expanded="true"]::before{width:16px;height:2px;background:var(--ac)}
.hDec .dU small{flex:none;font:500 9.5px/1 "IBM Plex Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--mu)}
.hDec .dC .hPt{transition:background .2s}.hDec .dC[aria-expanded="true"] .hPt{background:var(--ik)}
.home .hDec.clos .dC{padding:calc((clamp(54px,(100vh - 352px)/4,113px) - 28.6px)/2) 0!important}
.hDec .dP{display:none}.hDec .dP.op{display:block}
.hDec .dOuv{position:absolute;left:52px;right:24px;top:calc(max(16px,env(safe-area-inset-top)) + 84px);pointer-events:none;opacity:0;transition:opacity .2s}
.hDec.clos .dOuv{opacity:1;transition:opacity .5s .3s}.hDec .dOuv .dS{border:0;background:none}
.hDec .dG{padding:2px 0 22px}
.hDec .dT{padding:5px 0 26px}
.hDec .dScene+p{margin-top:19px!important}.hDec .dT p+.dScene{margin-top:26px}
.hDec .dT p{margin:14px 0 0;font:500 14px/1.6 "IBM Plex Mono",monospace;color:#3d3a34}
.hDec .dT dl{margin:14px 0 0}.hDec .dT dt{margin:14px 0 0;font:600 14px/1.6 "IBM Plex Mono",monospace;color:var(--ik)}.hDec .dT dd{margin:0;font:500 14px/1.6 "IBM Plex Mono",monospace;color:#3d3a34}
.hDec .dFinS{height:34px}
.hDec .dC:focus-visible,.hDec .dU:focus-visible{outline:2px solid var(--ik);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.hDec .dOuv,.hDec.clos .dOuv,.hDec .dU::before{transition:none}}
.home .hDec .dFin{display:flex;align-items:center;justify-content:center;width:100%;height:52px;min-height:0!important;margin:20px 0 0!important;padding:0!important;border:0!important;border-radius:0!important;background:var(--ik)!important;box-shadow:none!important;color:var(--pp)!important;font:500 12px/1 "IBM Plex Mono",monospace!important;letter-spacing:.2em!important;text-transform:uppercase;-webkit-tap-highlight-color:transparent}
.home .hDec .dFin:active{opacity:.85}
.hDec{display:flex;flex-direction:column}.hDec>*{flex:none}
.hDec .dGar{display:flex;align-items:center;margin:auto 0 -8px;color:var(--mu);font:500 11px/1 "IBM Plex Mono",monospace}
.hDec .dGar span{margin-right:auto}
.home .hDec .dGar button{height:44px;min-height:0!important;margin:0 0 0 20px!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--ik)!important;font:500 11px/1 "IBM Plex Mono",monospace!important;letter-spacing:0!important;text-transform:none!important;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px;-webkit-tap-highlight-color:transparent}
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
/* Ouvrir ou fermer un point : tout bouge en UN mouvement. On note où est chaque ligne, on change la page et sa hauteur de défilement d'un coup,
   puis chaque ligne glisse de son ancienne place à la nouvelle ; ce qui est nouveau sort du trait quand le mot touché est arrivé. */
const DUREE=460;let vols=[],part=false;
function basculer(b){ // un sujet est ouvert et va se fermer : il s'efface d'abord, puis tout bouge
  if(part)return;const vieux=calme()?null:[...$('pickDec').querySelectorAll('.dU[aria-expanded="true"]')].map(v=>zone(v).firstChild)[0];
  if(!vieux){bouger(b);return;}
  part=true;const a=vieux.animate([{opacity:1},{opacity:0}],{duration:130,easing:'ease-in',fill:'forwards'});
  setTimeout(()=>{part=false;if(b.isConnected)bouger(b);a.cancel();},130);}
function bouger(b){
  const pk=$('pick'),d=$('pickDec'),cat=b.classList.contains('dC'),ouvrirB=b.getAttribute('aria-expanded')!=='true';
  const lignes=()=>[...d.querySelectorAll('.hTi,.dC,.dU,.dGar')].filter(e=>e.offsetHeight),avant=new Map(lignes().map(e=>[e,e.getBoundingClientRect().top]));
  vols.forEach(a=>a.cancel());vols=[];quitterScene();
  const ici=cat?d:b.closest('.dG');ici.querySelectorAll('.dU[aria-expanded="true"]').forEach(v=>plier(v,false));
  if(cat)d.querySelectorAll('.dC[aria-expanded="true"]').forEach(v=>plier(v,false));
  if(ouvrirB){plier(b,true);if(!cat)lancerScene(zone(b),calme()?0:DUREE);}
  d.classList.toggle('clos',!d.querySelector('.dC[aria-expanded="true"]'));jouerOuv();
  // où s'arrêter : la page tient entière, on reste en haut ; sinon le mot touché vient près du haut ; en fermant, il ne bouge que s'il le faut
  const y=b.getBoundingClientRect().top+pk.scrollTop,but=cat?96:84,fond=cat&&ouvrirB?zone(b).getBoundingClientRect().bottom+pk.scrollTop:0;
  pk.scrollTop=ouvrirB?(cat&&fond<innerHeight-24?0:y-but):Math.min(pk.scrollTop,Math.max(0,y-but));
  if(calme())return;const H=innerHeight;let k=0;
  for(const e of lignes()){const t=e.getBoundingClientRect().top,de=avant.get(e);
    if(de!=null){const dy=Math.max(-H,Math.min(H,de-t));if(Math.abs(dy)>.5&&(t>-60&&t<H||de>-60&&de<H))vols.push(e.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:DUREE,easing:DOUX}));}
    else vols.push(e.animate([{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:320,delay:DUREE-120+k++*36,easing:'ease-out',fill:'backwards'}));}
  if(ouvrirB&&!cat)vols.push(zone(b).firstChild.animate([{opacity:0},{opacity:1}],{duration:320,delay:DUREE-160,easing:'ease-out',fill:'backwards'}));}

export function ouvrir(net){ // net : tout de suite, sans faire monter le mot (nav.js)
  const pk=$('pick');if(!pk||pk.hidden||pk.classList.contains('all')||pk.classList.contains('busy'))return;
  style();const d=page(),el=$('pickList'),m=motAccueil(),de=m&&net!==true&&!calme()?m.getBoundingClientRect():null;
  const poser=()=>{pk.classList.add('all');d.hidden=false;d.classList.add('clos');pk.scrollTop=0;
    d.innerHTML=`<div class="dOuv"></div><button type="button" class="hAllX hTi" aria-label="${tt('Découvrir')} · ${tt('Retour')}"><i class="hPt on"></i><span>${tt('Découvrir')}</span></button>`
      +DOC().map((c,i)=>`<button type="button" class="dC" aria-expanded="false" aria-controls="dC${i}"><span><i class="hPt"></i>${c.mot}</span></button><div class="dP" id="dC${i}"><div><div class="dG">${c.sujets.map((s,j)=>s.compte&&connecte()?'':`<button type="button" class="dU" aria-expanded="false" aria-controls="dU${i}-${j}"><span>${s.mot}</span>${s.etat?`<small>${s.etat}</small>`:''}</button><div class="dP" id="dU${i}-${j}"><div><div class="dT">${corps(s)}${s.defs?`<dl>${s.defs.map(([a,b])=>`<dt>${a}</dt><dd>${lie(b)}</dd>`).join('')}</dl>`:''}${s.compte?`<button type="button" class="dFin">${tt('Devenir membre')}</button>`:''}</div></div></div>`).join('')}</div></div></div>`).join('')
      +'<div class="dFinS"></div>'
      +(repondu()?'':`<div class="dGar"><span>${tt('Garder Découvrir ?')}</span><button type="button" data-gar="1">${tt('Garder')}</button><button type="button" data-gar="0">${tt('Cacher')}</button></div>`);
    d.querySelectorAll('.dC,.dU').forEach(b=>b.onclick=()=>basculer(b));
    d.querySelector('.hAllX').onclick=fermer;
    d.querySelectorAll('[data-gar]').forEach(b=>b.onclick=()=>{try{localStorage.setItem('tee.decouvrir',b.dataset.gar);}catch(e){}dispatchEvent(new Event('tee:accueil'));b.dataset.gar==='0'?ranger():fermer();}); // l'accueil se redessine dessous, puis la page se ferme
    const dm=d.querySelector('.dFin');if(dm)dm.onclick=()=>import('./compte.js').then(m=>m.devenirMembre());
    poserOuv();
    if(!de)return;const ti=d.querySelector('.hTi'),dy=de.top-ti.querySelector('span').getBoundingClientRect().top;
    ti.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:720,easing:DOUX,fill:'backwards'});
    d.querySelector('.dOuv').animate([{opacity:0},{opacity:1}],{duration:600,delay:1000,easing:'ease-out',fill:'backwards'});
    [...d.querySelectorAll('.dC,.dGar')].forEach((e,k)=>e.animate([{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:420,delay:720+k*70,easing:'ease-out',fill:'backwards'}));};
  if(!de){poser();return;}
  pk.classList.add('busy');const autres=[...el.children].filter(e=>!e.contains(m));
  autres.forEach(e=>e.animate([{opacity:1},{opacity:0}],{duration:170,easing:'ease-in',fill:'forwards'}));
  setTimeout(()=>{autres.forEach(e=>e.getAnimations().forEach(a=>a.cancel()));pk.classList.remove('busy');poser();},170);}

export function fermer(net){
  const pk=$('pick'),d=$('pickDec');if(!pk||!d||d.hidden)return;
  const el=$('pickList'),ti=d.querySelector('.hTi span'),de=net!==true&&ti&&!calme()&&pk.scrollTop<40?ti.getBoundingClientRect():null; // page descendue : le titre n'est plus à l'écran, on revient en fondu, sans le faire redescendre
  const doux=net!==true&&!calme();
  const poser=()=>{pk.classList.remove('all');quitterScene();if(ouv){ouv.enlever();ouv=null;}d.hidden=true;d.innerHTML='';pk.scrollTop=0;
    if(!de){if(doux)[...el.children].forEach(e=>e.animate([{opacity:0},{opacity:1}],{duration:380,easing:'ease-out',fill:'backwards'}));return;}const m=motAccueil();if(!m)return;const b=m.closest('.hL'),dy=de.top-m.getBoundingClientRect().top;
    b.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:640,easing:DOUX,fill:'backwards'});
    const autres=[...el.children].filter(e=>e!==b);
    autres.forEach(e=>e.animate([{opacity:0},{opacity:1}],{duration:380,delay:640,easing:'ease-out',fill:'backwards'}));};
  if(!doux){poser();return;}
  [...d.children].filter(e=>!de||!e.classList.contains('hTi')).forEach(e=>e.animate([{opacity:1},{opacity:0}],{duration:150,easing:'ease-in',fill:'forwards'}));
  setTimeout(poser,150);}
/* « Cacher » : la page se range. De bas en haut, chaque ligne rentre dans le trait, puis le titre dans son point ;
   le point descend jusqu'au premier mot de l'accueil, et les mots ressortent du trait un par un. */
function ranger(){
  const pk=$('pick'),d=$('pickDec'),el=$('pickList');if(calme()){fermer(true);return;}
  pk.classList.add('busy');const H=innerHeight,ti=d.querySelector('.hTi'),mot=ti.querySelector('span'),pt=ti.querySelector('.hPt'),haut=pk.scrollTop<40;
  const rentre=[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-14px)'}],sort=[{opacity:0,transform:'translateX(-14px)'},{opacity:1,transform:'none'}];
  const L=[...d.querySelectorAll('.dOuv,.dC,.dU,.dT,.dGar')].filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom>0&&r.top<H&&getComputedStyle(e).visibility!=='hidden';}).reverse();
  L.forEach((e,k)=>e.animate(rentre,{duration:260,delay:k*50,easing:'ease-in',fill:'forwards'}));
  const t1=260+Math.max(0,L.length-1)*50;
  if(haut)mot.animate([{clipPath:'inset(0 0 0 0)',transform:'none'},{clipPath:'inset(0 100% 0 0)',transform:'translateX(-14px)'}],{duration:340,delay:t1,easing:'ease-in',fill:'forwards'});
  setTimeout(()=>{const y=haut?pt.getBoundingClientRect().top:0; // page descendue : le point part du haut du trait
    fermer(true);const p=el.querySelector('.hPt.on');if(!p){pk.classList.remove('busy');return;}
    const b=p.closest('.hL'),dep=y||pk.querySelector('.hLn').getBoundingClientRect().top,T=760;
    p.animate([{transform:`translateY(${dep-p.getBoundingClientRect().top}px)`,opacity:haut?1:0},{opacity:1,offset:.15},{transform:'none',opacity:1}],{duration:T,easing:DOUX,fill:'backwards'});
    b.querySelectorAll('.hT,s').forEach(e=>e.animate(sort,{duration:420,delay:T-40,easing:'ease-out',fill:'backwards'}));
    [...el.querySelectorAll('.hL,.hAb')].filter(e=>e!==b).forEach((e,k)=>e.animate(sort,{duration:420,delay:T+60+k*90,easing:'ease-out',fill:'backwards'}));
    setTimeout(()=>pk.classList.remove('busy'),T);},t1+(haut?360:40));}
// connecté pendant qu'on lisait : la page se ferme sous la connexion ; quand celle-ci s'en va, « Statistiques » arrive sur l'accueil
addEventListener('tee:compte',()=>{const d=$('pickDec');if(d&&!d.hidden&&d.querySelector('.dFin')&&connecte())fermer(true);});
