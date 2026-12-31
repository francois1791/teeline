// Tee Line : « Mode d'emploi », la documentation de l'app (« Découvrir » jusqu'au lot 177 ; le fichier et ses clés ont gardé ce nom).
// Tous les sujets, rangés en trois chapitres sur le trait ; toucher un sujet déroule dessous sa scène animée (decouvrir-scenes.js, redessinée à chaque image par
// decouvrir-toile.js) et son texte, un seul à la fois. Le mot touché sur l'accueil remonte le long du trait et devient le titre, puis la liste se déroule vers le bas.
//
// RÈGLE : quand un écran, un geste, une couleur ou un texte de l'app change, le sujet correspondant change dans la même livraison
// (texte ici, scène dans decouvrir-scenes.js, quatre langues). Le tableau « écran → sujet » est dans LISEZMOI.md, lot 91.
//
// PROPORTION : un seul rapport, 1,35. Les mots : 26 (chapitre), 19 (sujet), 14 (texte). Les cadres : 428 et 317 de haut pour 317 de large.
// Lot 178 (30 déc., francois : « on voit un bouton jouer, on comprend pas de suite que c'est un menu explicatif ») : un chapitre n'est plus un bouton, il a perdu son
// cadre et ne se replie plus. « Jouer », le mot du bouton de l'accueil, est devenu « La partie ».
//
// La table DOC : {mot, sujets:[{id = nom de la scène, scenes? = plusieurs scènes, mot, texte:[phrases], defs?:[[terme, sens]], compte? = bouton « Devenir membre »}]}
import {SCENES,CSS,poser as poserScene} from './decouvrir-scenes.js';
import {profilLocal} from './clubs.js';
import {DOUX,calme,fleche,replier,ouvrirPage,fermerPage,RENTRE} from './fil.js';
// guillemets et ponctuation double ne se séparent jamais de leur mot en fin de ligne
const lie=t=>t.replace(/« /g,'«\u00a0').replace(/ ([»:;?!])/g,'\u00a0$1');
const DOC=()=>[
 {mot:ttc('chapitre','La partie'),sujets:[
  {id:'parcours',mot:tt('Choisir un parcours'),texte:[tt('Près d’un golf, « Jouer » l’ouvre depuis l’accueil. Dans « Parcours », les plus proches sont en tête, puis tout est rangé par pays et par région.'),tt('Pour garder un parcours en favori, touche l’étoile de son écran de départ, ou glisse sa ligne vers la gauche.'),tt('Pour revenir à l’écran d’avant, tire le trait vers la droite, ou touche la flèche.')]},
  {id:'preparer',mot:tt('Préparer la partie'),texte:[tt('Le nombre de trous, le premier trou, et la couleur des repères d’où tu joues. Les distances suivent cette couleur.')]},
  {id:'ecran',mot:tt('Lire l’écran de jeu'),texte:[tt('Le point bleu, c’est toi. Le grand chiffre, c’est la distance jusqu’au drapeau. À côté, les cases comptent tes coups du trou : la noire est celui que tu vas jouer. Au bout, le score de ta partie. « ··· » ouvre tout le reste.')]},
  {id:'gps',mot:tt('Le GPS et ses couleurs'),texte:[tt('Plus la position est précise, plus la distance est juste. Touche « GPS » pour recentrer la carte sur toi.')]},
  {id:'coup',mot:tt('Marquer un coup'),texte:[tt('Marche jusqu’à ta balle, puis glisse le bouton vers la droite : le coup est noté là où tu es.'),tt('Pendant cinq secondes, glisse le bouton dans l’autre sens pour annuler le coup. Ensuite, touche un coup sur la carte pour le déplacer ou le supprimer.'),tt('Trou fini, un coup oublié ? Touche la carte là où était ta balle.'),tt('Hors du golf, tu peux jouer aussi : touche la carte pour poser ta balle, puis glisse le bouton.')]},
  {id:'finir',mot:tt('Finir le trou'),texte:[tt('Près du drapeau, le bouton se place au milieu. Vers la droite, un coup de plus. Vers la gauche, la balle est dans le trou.'),tt('Si tu as oublié de le finir, « ··· », puis « Finir le trou », marche de partout.')]},
  {id:'penalites',mot:tt('Pénalités'),texte:[tt('« ··· », puis « Pénalité ». Le coup joué compte, et un coup s’ajoute.')],defs:[[tt('Zone à pénalité, injouable'),tt('Touche le bouton là où est la balle, va au point de drop, puis glisse pour dropper.')],[tt('Hors limites, balle perdue'),tt('Retourne à l’endroit du coup précédent et rejoue.')]]}]},
 {mot:ttc('chapitre','Les outils'),sujets:[
  {id:'carte',mot:tt('La carte de score'),texte:[tt('Le score, les coups, l’heure de fin prévue, le vent, et le temps qu’il reste avant la nuit.'),tt('Dans le tableau, touche un trou pour y aller et le corriger.'),tt('À la fin, chaque trou est dessiné avec tes coups.'),tt('L’icône de partage, en haut, fait une image de ta partie : glisse pour changer de style, puis choisis le fond et la couleur. Dans « Statistiques », elle est à droite du nom du parcours.')]},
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
// a-t-on déjà dit s'il faut garder le mode d'emploi sur l'accueil ? tee.decouvrir : 1 gardé, 0 caché, rien = pas encore demandé (se change aussi dans Réglages)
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
.home .hDec .dU{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:0!important;margin:0!important;padding:13px 0!important;border:0!important;border-top:1px solid var(--ln)!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--ik)!important;font:600 calc(var(--tB) - 1px)/1.2 var(--sf)!important;text-align:left;text-transform:none!important;letter-spacing:0!important;-webkit-tap-highlight-color:transparent}
.hDec .dU svg{flex:none;width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round}.hDec .dU .v{transform-origin:50% 50%;transition:transform .3s cubic-bezier(.45,0,.25,1)}.hDec .dU[aria-expanded="true"] .v{transform:scaleY(0)}
/* un chapitre : son nom, sans cadre, et un point plein sur le trait. Rien ne s'y touche */
.hDec .dCh{position:relative;margin:0;padding:22px 0 8px;font:600 26px/34px var(--sf);letter-spacing:-.005em;color:var(--ik)}
.hDec .dCh .hPt{top:39px;background:var(--ik)}
.hDec .dBi{position:absolute;z-index:1;left:30.5px;top:0;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;background:var(--ac);pointer-events:none}.hDec:not(.loin) .dBi{visibility:hidden}
.hDec .dL{display:flex;flex-direction:column;flex:1 0 auto!important}.hDec .dL>*{flex:none}
.hDec.loin .hTi .hPt{width:7px;height:7px;margin:-3.5px 0 0 -3.5px;background:var(--pp);border:1px solid var(--ik)}
.hDec .dP{display:none}.hDec .dP.op,.hDec .dP.part{display:block}.hDec .dP.part{position:absolute!important;pointer-events:none}
/* pendant qu'un sujet s'ouvre ou se ferme, les lignes du dessous sont pleines : sur iPhone elles vont un peu plus vite que la découpe, et on lisait deux textes l'un sur l'autre */
.hDec.gl .dCh,.home .hDec.gl .dU,.hDec.gl .dU+.dP,.home .hDec.gl .dGar{background:var(--pp)!important}
.hDec .dG{position:relative;padding:2px 0 22px}
.hDec .dT{padding:5px 0 26px}
.hDec .dScene+p{margin-top:19px!important}.hDec .dT p+.dScene{margin-top:26px}
.hDec .dT p{margin:14px 0 0;font:500 14px/1.6 var(--sf);color:#3d3a34}
.hDec .dT dl{margin:14px 0 0}.hDec .dT dt{margin:14px 0 0;font:600 14px/1.6 var(--sf);color:var(--ik)}.hDec .dT dd{margin:0;font:500 14px/1.6 var(--sf);color:#3d3a34}
.hDec .dFinS{height:34px}
.hDec .dU:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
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
    const un={s,oeil,ou};scenes.push(un);apres?setTimeout(()=>{if(scenes.includes(un))voir();},apres):voir();}}
const zone=b=>document.getElementById(b.getAttribute('aria-controls'));
function plier(b,ouvert){zone(b).classList.toggle('op',ouvert);b.setAttribute('aria-expanded',String(ouvert));}
/* Ouvrir ou fermer un sujet : tout bouge en UN mouvement, sans fondu. On note où est chaque ligne, on change la page et sa hauteur de défilement
   d'un coup, puis chaque ligne glisse de son ancienne place à la nouvelle. Ce qui s'ouvre se découvre derrière la ligne du dessous à mesure qu'elle
   descend, ce qui se ferme se range de la même façon. La balle orange du trait roule jusqu'au sujet ouvert ; fermé, elle remonte au titre. */
const DUREE=520;let vols=[],finir=null;
const ouvert=d=>d.querySelector('.dU[aria-expanded="true"]');
// où est la balle : devant le sujet ouvert, sinon le titre
const place=d=>{const r=(ouvert(d)||d.querySelector('.hTi')).getBoundingClientRect();return r.top+r.height/2;};
function basculer(b){
  if(finir)finir();
  const pk=$('pick'),d=$('pickDec'),bi=d.querySelector('.dBi'),ouvrirB=b.getAttribute('aria-expanded')!=='true',net=calme();
  const lignes=()=>[pk.querySelector('.hHd'),...d.querySelectorAll('.hTi,.dCh,.dU,.dGar')].filter(e=>e&&e.offsetHeight),haut=e=>e.getBoundingClientRect().top,avant=new Map(lignes().map(e=>[e,haut(e)])),b0=place(d);
  const ferme=[...d.querySelectorAll('.dU[aria-expanded="true"]')].map(v=>{const z=zone(v),q=z.getBoundingClientRect();return {v,z,y:q.top,h:q.height};}),vieilles=scenes;scenes=[];
  vieilles.forEach(({s,oeil})=>{if(oeil)oeil.disconnect();s.arreter();});const jeter=()=>vieilles.forEach(({s})=>s.enlever());if(net)jeter();
  ferme.forEach(({v,z,h})=>{plier(v,false);if(!net){z.classList.add('part');z.style.cssText=`top:${v.offsetTop+v.offsetHeight}px;left:${v.offsetLeft}px;width:${v.offsetWidth}px;height:${h}px`;}});
  if(ouvrirB){plier(b,true);lancerScene(zone(b),net?0:DUREE-60);}
  // ce qui se ferme reste sous son mot, là où le mot va : posé à son ancienne place, il restait en travers du texte qui s'ouvre plus haut
  if(!net)ferme.forEach(({v,z})=>{z.style.top=v.offsetTop+v.offsetHeight+'px';});
  // où s'arrêter. La ligne touchée reste sous le doigt et le sujet se déroule vers le bas ; la page ne monte que de ce qu'il faut pour voir tout le dessin et le début
  // du texte (120), puis se cale sur la première ligne entière sous le fondu du haut de page : rien n'y reste coupé en deux. Jamais plus haut que la ligne touchée, ou que
  // le nom du chapitre pour son premier sujet. Tout se compte depuis le rond retour, qui reste à l'écran (tS : son haut, sous l'heure et la batterie de l'iPhone).
  // En fermant, on ne bouge que s'il le faut
  const tS=pk.querySelector('.hHd').offsetTop,y0=pk.scrollTop,cale=e=>Math.max(0,haut(e)+y0-tS-61),sa=b.closest('.dG'),y=cale(sa.querySelector('.dU')===b?sa.previousElementSibling:b);let va0=Math.min(y0,y);
  if(ouvrirB){const ici=haut(b)+y0-(avant.get(b)??0),faut=zone(b).querySelector('.dScene').getBoundingClientRect().bottom+y0+120-innerHeight;
    va0=Math.min(y,faut<=ici?ici:Math.min(...[...d.querySelectorAll('.dCh,.dU')].map(cale).filter(v=>v>=faut),y));}
  pk.scrollTop=va0;
  const b1=place(d);d.classList.add('loin');bi.style.top=b1-haut(d)+'px';
  const range=()=>{d.classList.remove('gl');ferme.forEach(({z})=>{z.classList.remove('part');z.style.cssText='';});d.classList.toggle('loin',!!ouvert(d));if(!net)jeter();};
  if(net){range();return;}
  d.classList.add('gl');
  const H=innerHeight,dyB=(avant.get(b)??haut(b))-haut(b),L=lignes().map(e=>[e,avant.get(e),haut(e),e.offsetHeight]),va=(e,dy,A={},Z={})=>vols.push(e.animate([{transform:`translateY(${dy}px)`,...A},{transform:'none',...Z}],{duration:DUREE,easing:DOUX,fill:'both'})),plein={clipPath:'inset(0 -30px 0 -60px)'},vide={clipPath:'inset(0 -30px 100% -60px)'};
  for(const [e,de,t,h] of L)if(de!=null&&Math.abs(de-t)>.5&&(t>-h&&t<H||de>-h&&de<H))va(e,de-t);
  ferme.forEach(({z,y:de})=>va(z,de-haut(z),plein,vide));if(ouvrirB)va(zone(b),dyB,vide,plein);va(bi,b0-b1);
  const mes=vols,tm=setTimeout(()=>finir&&finir(),DUREE+30);finir=()=>{finir=null;clearTimeout(tm);mes.forEach(a=>a.cancel());vols=[];if(d.isConnected&&!d.hidden)range();};}
/* La page arrive : la liste se déroule vers le bas depuis le titre, comme un sujet sous sa ligne. Le bord qui descend ne va que jusqu'au bas de l'écran */
const derouler=(d,delai)=>{const l=d.querySelector('.dL'),r=l.getBoundingClientRect(),vu=Math.min(r.height,innerHeight-r.top+30);
  l.animate([{clipPath:`inset(0 -30px ${r.height}px -60px)`},{clipPath:`inset(0 -30px ${r.height-vu}px -60px)`}],{duration:760,delay:delai,easing:DOUX,fill:'backwards'});};
const PLUS='<svg viewBox="0 0 15 15" aria-hidden="true"><path d="M1 7.5h13"/><path class="v" d="M7.5 1v13"/></svg>';

export function ouvrir(net){ // net : tout de suite, sans faire monter le mot (nav.js)
  const pk=$('pick');if(!pk||pk.hidden||pk.classList.contains('all')||pk.classList.contains('busy'))return;
  style();const d=page();
  ouvrirPage(motAccueil(),net===true,()=>{pk.classList.add('all');d.hidden=false;pk.scrollTop=0;dispatchEvent(new Event('tee:accueil'));
    if(finir)finir();d.classList.remove('loin');d.innerHTML=`<i class="dBi" aria-hidden="true"></i>${fleche(tt('Accueil'))}<h1 class="hTi"><i class="hPt on"></i><span>${tt('Mode d’emploi')}</span></h1><div class="dL">`
      +DOC().map((c,i)=>`<h2 class="dCh"><i class="hPt"></i>${c.mot}</h2><div class="dG" id="dC${i}">${c.sujets.map((s,j)=>s.compte&&connecte()?'':`<button type="button" class="dU" aria-expanded="false" aria-controls="dU${i}-${j}"><span>${s.mot}</span>${PLUS}</button><div class="dP" id="dU${i}-${j}"><div><div class="dT">${corps(s)}${s.defs?`<dl>${s.defs.map(([a,b])=>`<dt>${a}</dt><dd>${lie(b)}</dd>`).join('')}</dl>`:''}${s.compte?`<button type="button" class="dFin">${tt('Devenir membre')}</button>`:''}</div></div></div>`).join('')}</div>`).join('')
      +'<div class="dFinS"></div>'
      +(repondu()?'':`<div class="dGar"><span>${tt('Garder le mode d’emploi ?')}</span><button type="button" data-gar="1">${tt('Garder')}</button><button type="button" data-gar="0">${tt('Cacher')}</button></div>`)+'</div>';
    d.querySelectorAll('.dU').forEach(b=>b.onclick=()=>basculer(b));
    d.querySelector('.filF').onclick=fermer;
    d.querySelectorAll('[data-gar]').forEach(b=>b.onclick=()=>{try{localStorage.setItem('tee.decouvrir',b.dataset.gar);}catch(e){}dispatchEvent(new Event('tee:accueil'));b.dataset.gar==='0'?ranger():fermer();}); // l'accueil se redessine dessous, puis la page se ferme
    const dm=d.querySelector('.dFin');if(dm)dm.onclick=()=>import('./compte.js').then(m=>m.devenirMembre());
    return d;},
    ms=>derouler(d,ms-60));}

RENTRE.pickDec=()=>[...$('pickDec').querySelectorAll('.dBi,.dL>*')]; // la balle orange aussi
export function fermer(net){
  const pk=$('pick'),d=$('pickDec');if(!pk||!d||d.hidden||net!==true&&pk.classList.contains('busy'))return;if(finir)finir();d.classList.remove('loin');
  fermerPage(d,net===true,RENTRE.pickDec(),motAccueil,()=>{pk.classList.remove('all');quitterScene();d.hidden=true;d.innerHTML='';pk.scrollTop=0;});}
/* « Cacher » : la page se range. De bas en haut, chaque ligne rentre dans le trait, puis le titre dans son point ;
   le point descend jusqu'au premier mot de l'accueil, et les mots ressortent du trait un par un. */
function ranger(){
  const pk=$('pick'),d=$('pickDec'),el=$('pickList');if(finir)finir();d.classList.remove('loin');if(calme()){fermer(true);return;}
  pk.classList.add('busy');const H=innerHeight,ti=d.querySelector('.hTi'),mot=ti.querySelector('span'),pt=ti.querySelector('.hPt'),haut=pk.scrollTop<40;
  const rentre=[{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-14px)'}],sort=[{opacity:0,transform:'translateX(-14px)'},{opacity:1,transform:'none'}];
  const L=[...d.querySelectorAll('.dCh,.dU,.dT,.dGar')].filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom>0&&r.top<H&&getComputedStyle(e).visibility!=='hidden';}).reverse();
  const X=replier(d);X.forEach(a=>a.effect.updateTiming({fill:'both'})); // le logo, revenu, attend que la page soit rangée
  const pas=Math.min(50,420/L.length);L.forEach((e,k)=>e.animate(rentre,{duration:260,delay:k*pas,easing:'ease-in',fill:'forwards'})); // tout ouvert, une douzaine de lignes : le tout ne dure pas plus qu'avant
  const t1=260+Math.max(0,L.length-1)*pas;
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
