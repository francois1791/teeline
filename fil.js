// Tee Line : « le fil ». Hors d'une partie, tout ce qui s'ouvre ou se ferme bouge le long du même trait vertical, avec les mêmes gestes :
//   sortir, rentrer   une ligne sort du trait, ou y rentre
//   fleche, pousser   le bouton retour, un rond dans le coin en haut à gauche : c'est par là qu'on revient
//   place, porter     un bouton va d'une place à une autre : le bouton touché monte et devient le titre de sa page, puis redescend
//   ouvrirPage, fermerPage une page de l'accueil s'ouvre depuis son bouton, ou s'y referme (la liste, Statistiques, Découvrir)
// L'accueil et la liste (index.html), Statistiques (membre.js), Découvrir (decouvrir.js) et les Réglages (compte.js) s'en servent.
// Un téléphone qui demande moins d'animations (calme) n'en voit aucune : l'écran change d'un coup.
export const DOUX='cubic-bezier(.45,0,.25,1)';
export const calme=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||!document.body.animate;
export const attends=ms=>new Promise(ok=>setTimeout(ok,ms));
const LA={},DANS={opacity:0,transform:'translateX(-10px)'}; // LA : comme la page l'a écrite (un bouton éteint reste pâle)
const TAB=['inset(0 100% 0 0)','inset(0 0 0 0)'].map(c=>({clipPath:c})); // un tableau se tire hors du trait, avec ses filets
const tableau=e=>e.classList.contains('accT');
const BAS={opacity:0,transform:'translateY(36px)'}; // une ligne posée tout en bas (Crédits, Mentions…) vient du bas de l'écran, et y repart

const ROND=[{transform:'translateX(10px) scale(0)'},{transform:'none'}]; // le petit rond d'un mot, lui, ne quitte pas le trait : il y grossit, ou s'y efface

// les lignes sortent du trait l'une après l'autre, ou y rentrent (pas : l'écart entre deux lignes)
function bouger(E,sens,o,pas){return [...E].flatMap((e,k)=>{const t={...o,delay:o.delay+Math.min(k,16)*pas},p=e.querySelector('.hPt'),va=(x,K)=>x.animate(sens?K:[...K].reverse(),t);
  return [va(e,tableau(e)?TAB:[e.classList.contains('bas')?BAS:DANS,LA]),...(p?[va(p,ROND)]:[])];});}
export const sortir=(E,delai=0,pas=40,ms=420)=>bouger(E,1,{duration:ms,delay:delai,easing:'ease-out',fill:'backwards'},pas);
export const rentrer=(E,pas=0,ms=170,delai=0)=>bouger(E,0,{duration:premier(ms),delay:premier(delai),easing:'ease-in',fill:'forwards'},premier(pas));

/* Le retour du pouce (pouce.js) : la page est déjà rentrée dans le trait, sous le doigt. Pendant tenir(f), le premier temps d'un retour ne dure donc rien.
   RENTRE : pour chaque page, les lignes qui rentrent quand on la quitte (elle les donne elle-même).
   RESTE : la page dit si le rond retour reste après le retour (d'une page des réglages à une autre) ; sinon il s'en va avec la page, sous le pouce aussi. */
let tenue=false;
export const RENTRE={},RESTE={},tenir=f=>{tenue=true;try{f();}finally{tenue=false;}},enMain=()=>tenue,premier=ms=>tenue?0:ms;

/* La petite carte de l'accueil (petitecarte.js, qui remplit ces gestes) est le haut du fil : elle y rentre quand une page s'ouvre, et elle en
   ressort quand la page se referme. coupe : de combien le fil de l'accueil est raccourci sous elle (0 : pas de carte, le fil est entier). */
export const PETITE={poser(){},entrer:()=>Promise.resolve(),rentrer:()=>Promise.resolve(),ressortir:()=>Promise.resolve(),coupe:()=>0};

// une page descendue : son titre est passé sous l'en-tête, ou plus haut ; il ne peut plus redescendre, c'est le point seul qui descend, et le mot en sort.
// « Sous l'en-tête » va jusqu'au bas du fondu du haut de page (14 points sous l'en-tête, index.html) : un titre que le fondu entame rentre avec les lignes,
// il ne repart pas à moitié caché
export const passe=(titre,entete)=>titre.top<entete.offsetTop+entete.offsetHeight+14;
// l'en-tête, parti avec la page, revient d'en haut (y : de combien la page était descendue)
export const entete=(e,y)=>{if(y>0)e.animate([{transform:`translateY(${-Math.min(y,e.offsetTop+e.offsetHeight)}px)`},{transform:'none'}],{duration:420,easing:DOUX,fill:'backwards'});};
// plus le chemin est long, plus il prend de temps
export const duree=(d,max=720)=>Math.round(Math.min(max,360+Math.abs(d)*.9));

/* Le bouton retour (lot 157, 25 déc.) : un rond d'iPhone dans le coin en haut à gauche, à la place du logo. Le trait de la page monte jusqu'à lui, et il reste
   à l'écran quand on fait défiler. mot : le nom de la page d'avant, pour VoiceOver ; at : ce qu'on ajoute au bouton (data-a, pour Statistiques). */
/* Une page descendue : fil.js le dit à ce qui défile (classe desc), et le haut de l'écran reçoit un fondu couleur de page (index.html) : les lignes y passent
   au lieu de frôler le rond. Tenu à jour quand la page défile, et quand elle revient à l'écran (cachée, elle a pu perdre sa place). */
for(const id of ['pick','acc']){const e=document.getElementById(id);if(!e)continue;const maj=()=>e.classList.toggle('desc',e.scrollTop>0);
  e.addEventListener('scroll',maj,{passive:true});new MutationObserver(maj).observe(e,{attributes:true,attributeFilter:['hidden']});}
export const fleche=(mot,at='')=>`<div class="filR"><button type="button" class="filF"${at} aria-label="${tt('Retour')} · ${mot}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button></div>`;
/* Le logo devient ce bouton (lot 177, choix de francois du 29 déc. : « B, il devient la flèche »). Dès l'appui, le nom s'efface, les trois cercles tournent et se referment
   au milieu du rond, qui grandit autour, et la flèche s'y ouvre : le geste des deux ronds de droite quand ils deviennent la croix (glisser, compte.js). Au retour, l'inverse.
   Avant, le logo attendait que toute la page soit arrivée, seul en haut, puis disparaissait. Le centre du logo est à 13 points de son coin, celui du rond 7 points plus à gauche.
   fill 'backwards' à l'aller, et les trois finissent ensemble : le geste fini, c'est la page qui cache le logo (index.html) ; rien ne doit rester posé sur lui, la bienvenue le remontre. */
const TOURNE=(x,a,s)=>({transform:`translate(${x}px,13px) rotate(${a}deg) scale(${s}) translate(-13px,-13px)`}),FERME=[TOURNE(13,0,1),TOURNE(6,-90,0)],NOM=[{},{opacity:0,transform:'translateX(-8px)'}],LA_VU={opacity:1,visibility:'visible'};
const FL_OUVRE=[{transform:'rotate(90deg) scale(0)'},{transform:'none'}],RD=[{opacity:0,scale:'.5'},{opacity:1,scale:'1'}],env=K=>[...K].reverse();
const $=id=>document.getElementById(id);
const montrer=(logo,ms,delai,fill)=>logo.animate([LA_VU,LA_VU],{duration:ms,delay:delai,fill});
export const logoPart=(logo,delai=0)=>[montrer(logo,300,delai,'backwards'),logo.firstElementChild.animate(FERME,{duration:300,delay:delai,easing:DOUX,fill:'backwards'}),logo.lastElementChild.animate([{easing:'ease-in'},{...NOM[1],offset:.6},NOM[1]],{duration:300,delay:delai,fill:'backwards'})];
export const logoVient=(logo,delai=0,ms=420,fill='both')=>[montrer(logo,premier(ms),premier(delai),fill),logo.firstElementChild.animate(env(FERME),{duration:premier(ms),delay:premier(delai),easing:DOUX,fill}),
  logo.lastElementChild.animate(env(NOM),{duration:premier(ms*.62),delay:premier(delai+ms*.38),easing:'ease-out',fill})];
const rondVient=(f,delai)=>[f.animate(RD,{duration:300,delay:delai,easing:DOUX,fill:'backwards'}),f.firstElementChild.animate(FL_OUVRE,{duration:420,delay:delai+180,easing:DOUX,fill:'backwards'})];
// lent : l'accueil reste dessous tout le temps du ruban des réglages, le rond a le temps de se défaire ; sinon il s'en va avec les lignes de sa page
const rondPart=(f,delai,lent)=>{const [a,b,c]=lent?[260,300,200]:[130,110,40],o=(ms,d)=>({duration:premier(ms),delay:premier(delai+d),easing:DOUX,fill:'both'});return [f.firstElementChild.animate(env(FL_OUVRE),o(a,0)),f.animate(env(RD),o(b,c))];};

// Sans logo à remplacer, il grossit à sa place. Avec lui, le trait monte jusqu'au coin (HAUT : de combien).
// Le trait d'une page de l'accueil est dessiné par la page (::before) ; celui des réglages est un trait à lui (.hLn).
// monte:false : le trait vient déjà de plus haut que le rond (la bienvenue, où il part du bord de l'écran) : il n'a pas à monter, ni à redescendre.
// logo:false : l'écran d'où l'on vient n'a pas de logo (les réglages ouverts par-dessus une partie) : il ne passe pas à l'écran le temps que le rond arrive.
/* L'accueil sans golf à proposer (classe nu, index.html) : pas de petit logo en haut, et son fil descend du bord de l'écran. Quand une page s'ouvre par-dessus lui, ou s'y referme,
   le trait de la page ne bouge donc pas : c'est le bout de fil au-dessus du rond (bout) qui se retire jusqu'à lui (sens 1), ou qui remonte (-1). ou : la page ; y : d'où il part. */
export const nu=ou=>{const p=$('pick'),c=p.classList;return c.contains('nu')&&!p.hidden&&(ou.matches('.hAll')||!c.contains('all')&&!$('acc').classList.contains('bv'));};
export const bout=(sens,o,y=$('pick').querySelector('.hHd').offsetTop+22)=>{const p=$('pick'),bas=p.classList.contains('all')?`calc(100% - ${y}px)`:'0px',K=[0,y].map(h=>({clipPath:`inset(${h}px 0px ${bas} 0px)`}));
  return p.querySelector('.hLn').animate(sens>0?K:K.reverse(),{easing:DOUX,...o});};
export const LOGO=[{opacity:1,visibility:'visible'},{opacity:0,visibility:'visible'}];
const FL=[{opacity:0,scale:'.4'},{opacity:1,scale:'1'}],HAUT=40,COUPE=[`inset(${HAUT}px 0 0 0)`,'inset(0 0 0 0)'].map(c=>({clipPath:c}));
const trait=ou=>ou.matches('.hAll')?[ou,{pseudoElement:'::before'}]:[ou.querySelector('.hLn'),{}];
// Les réglages ouverts par-dessus une page de l'accueil (Découvrir, la liste…) : le rond est déjà dans le coin, il y reste, à l'aller comme au retour
const deja=ou=>{const p=$('pick');return !ou.matches('.hAll')&&!p.hidden&&p.classList.contains('all')&&!$('acc').classList.contains('bv');};
const leLogo=ou=>(ou.matches('.hAll')?$('pick'):ou).querySelector('.hHd .tlLogo');
// delai : quand le rond arrive ; fil : quand le trait monte jusqu'à lui. Dans une page de l'accueil, le logo est déjà parti de son côté (ouvrirPage).
// Rend ce qu'il faudra effacer à la fin du ruban des réglages (compte.js) : l'accueil, dessous, reste à l'écran jusque-là
export function pousser(ou,delai=0,{monte=!nu(ou),logo=!nu(ou),fil=delai}={}){const f=ou.querySelector('.filF');if(!f||f.hidden||deja(ou))return [];const [t,o]=monte?trait(ou):[],X=[],page=ou.matches('.hAll');
  if(logo)X.push(...(page?[]:logoPart(leLogo(ou),delai)),...rondVient(f,delai+(page?0:80)));
  else X.push(f.animate(FL,{duration:320,delay:delai+110,easing:'cubic-bezier(.3,1.45,.5,1)',fill:'backwards'}));
  if(t)X.push(t.animate(COUPE,{...o,duration:240,delay:fil+40,easing:DOUX,fill:'backwards'}));
  if(nu(ou))X.push(bout(1,{duration:240,delay:delai+(page?40:-200),fill:page?'backwards':'both'}));
  return X;}
// lent : voir rondPart. Le logo d'une page de l'accueil finit son geste après elle : ses mouvements s'arrêtent d'eux-mêmes (fermerPage, estLogo)
export function replier(ou,delai=0,{monte=!nu(ou),logo=!nu(ou),lent=false}={}){const f=ou.querySelector('.filF');if(!f||f.hidden||deja(ou))return [];const [t,o]=monte?trait(ou):[],O={duration:premier(150),delay:premier(delai),fill:'forwards'};
  return [...(logo?rondPart(f,delai,lent):[f.animate(env(FL),{...O,easing:'ease-in'})]),...(t?[t.animate(env(COUPE),{...o,...O,easing:DOUX})]:[]),
    ...(!logo?[]:lent?logoVient(leLogo(ou),delai+260):ou.matches('.hAll')?logoVient(leLogo(ou),delai+60,420,tenue?'both':'backwards'):logoVient(leLogo(ou),delai+100,170)),...(nu(ou)?[bout(-1,{...O,fill:'both'})]:[])];}
const estLogo=a=>a.effect.target.closest('.tlLogo');

// le temps que la petite carte rentre ou ressorte, le trait de la page (ou) s'arrête où s'arrêtait celui de l'accueil : le bout qui manque, c'est elle qui le dessine
export function couper(ou,C){const [t,o]=trait(ou),c={clipPath:`inset(${HAUT+C}px 0 0 0)`};return t.animate([c,c],{...o,duration:1e6});}

/* Un bouton va d'une place à une autre (25 déc., choix de francois : « le bouton entier » reste en titre). Une copie posée sur l'écran (.filE) fait le chemin ;
   le vrai l'attend, caché, à l'arrivée. place(e) note où est un bouton et de quoi il a l'air, avant que la page change : la copie passe d'une largeur,
   d'une écriture et d'une teinte à l'autre. Un mot nu (une ligne de tableau) n'a ni fond ni ombre : la capsule se forme autour de lui en route. */
const px=x=>x+'px';
export const place=e=>{let r=e.getBoundingClientRect();const s=getComputedStyle(e);
  if(/^(transparent|rgba\(0, 0, 0, 0\))$/.test(s.backgroundColor)){const g=document.createRange();g.selectNodeContents(e);const b=g.getBoundingClientRect();if(b.width)r={left:b.left,top:r.top,width:b.width,height:r.height};} // un mot nu : la place de ses lettres, sa case peut être plus large que lui
  return {left:r.left,top:r.top,width:r.width,height:r.height,texte:e.textContent,
  fontSize:s.fontSize,fontWeight:s.fontWeight,fontFamily:s.fontFamily,letterSpacing:s.letterSpacing,backgroundColor:s.backgroundColor,color:s.color,boxShadow:s.boxShadow};};
const boite=q=>({left:px(q.left),top:px(q.top),width:px(q.width),height:px(q.height),lineHeight:px(q.height),borderRadius:px(q.height/2),fontSize:q.fontSize,fontWeight:q.fontWeight}),teinte=q=>({backgroundColor:q.backgroundColor,color:q.color,boxShadow:q.boxShadow});
export function copie(ou,q){const c=document.createElement('i');c.className='filE';c.setAttribute('aria-hidden','true');c.textContent=q.texte;
  Object.assign(c.style,{position:'fixed',zIndex:6,pointerEvents:'none',boxSizing:'border-box',fontStyle:'normal',fontFamily:q.fontFamily,letterSpacing:q.letterSpacing,textAlign:'center',whiteSpace:'nowrap',overflow:'hidden'},boite(q),teinte(q));
  ou.appendChild(c);return c;}
// la copie c va de « de » à « a » ; cache : le vrai bouton de l'arrivée, qu'on ne voit pas avant. La teinte ne change qu'en fin de chemin : un fondu de bout en bout passerait par du gris
export function mener(c,de,a,ms,delai=0,cache=null){
  c.animate([boite(de),boite(a)],{duration:ms,delay:delai,easing:DOUX,fill:'both'}).onfinish=()=>c.remove();
  c.animate([teinte(de),{...teinte(de),offset:.6},teinte(a)],{duration:ms,delay:delai,easing:'linear',fill:'both'});
  if(cache)cache.animate([{opacity:0},{opacity:0}],{duration:ms+delai,fill:'backwards'});return ms;}
export const porter=(ou,de,a,ms,delai=0,cache=null)=>mener(copie(ou,de),de,a,ms,delai,cache);

/* ---------- les pages de l'accueil ---------- */
const tic=ms=>{if(window.teeTic)setTimeout(teeTic,ms);};
// pendant que la page rentre dans le trait, rien ne se touche ; Précédent peut passer devant (net) : ce qui attendait est alors oublié
let tour=0,occupe=false;
const occuper=o=>{if(o!==occupe){occupe=o;$('pick').classList.toggle('busy',o);}};
const milieu=r=>r.top+r.height/2,MONTE=480;
/* S'ouvrir : les autres boutons rentrent dans le trait et le logo devient le bouton retour ; le bouton touché reste seul, puis monte tout droit à la place du titre, son point
   avec lui, et y reste : le titre de la page EST ce bouton. Le bouton retour arrive dans le coin, et la page sort du trait.
   mot : la capsule du bouton (.hT) ; net : tout de suite, sans mouvement (Précédent, Suivant) ; poser() écrit la page et la rend ; suite(ms) : ce qui sort, et quand. */
export function ouvrirPage(mot,net,poser,suite){
  const n=++tour;if(!mot||net||calme()){occuper(false);poser();return;}
  const pk=$('pick'),p0=milieu(mot.closest('.hL').querySelector('.hPt').getBoundingClientRect()),B=place(mot),logo=!pk.classList.contains('nu')&&pk.querySelector('.hHd .tlLogo');
  const X=rentrer([...$('pickList').children].filter(e=>!e.contains(mot)),0,110),V=logo?logoPart(logo):[],C=PETITE.coupe(),carte=PETITE.rentrer();occuper(true);
  setTimeout(()=>{X.forEach(a=>a.cancel());if(n!==tour){V.forEach(a=>a.cancel());return;}occuper(false); // le logo finit de se refermer sur la page
    const page=poser(),ti=page.querySelector('.hTi'),t=ti.querySelector('span'),p=ti.querySelector('.hPt'),ms=MONTE;
    porter(pk,B,place(t),ms,0,t);p.animate([{translate:`0 ${p0-milieu(p.getBoundingClientRect())}px`},{translate:'0 0'}],{duration:ms,easing:DOUX,fill:'backwards'});
    pousser(page,logo?0:ms-160,{fil:ms-160});if(C){const k=couper(page,C);carte.then(()=>k.cancel());} // la carte rentre dans le fil, qui repousse devant le point
    tic(ms);suite(ms-120);},110);}
// le point du titre est orange ; en redescendant il le reste, et ne redevient un petit rond vide qu'une fois à sa place.
// Il grossit (scale) : le point se déplace donc par « translate », qu'un « scale » n'allonge pas, jamais par « transform »
const orange=(p,ms)=>{if(p.classList.contains('on'))return;const o={backgroundColor:'#e4572e',borderColor:'#e4572e',scale:'1.28'};p.animate([o,{...o,offset:.86},{}],{duration:ms,fill:'backwards'});};
/* Se refermer : le bouton retour s'en va, la page rentre dans le trait (lignes) ; le titre redescend à la place de son bouton (trouver), son point avec lui :
   c'est de nouveau le bouton. Les autres boutons ressortent, et le bouton retour redevient le logo. Page descendue (loin) : le titre n'est plus à l'écran, il rentre avec
   les lignes ; le point descend seul depuis le haut du trait, et le bouton en sort. poser() range la page. */
export function fermerPage(page,net,lignes,trouver,poser){
  const pk=$('pick'),ti=page.querySelector('.hTi'),t=ti&&ti.querySelector('span'),pouce=enMain(),n=++tour;if(!t||net||calme()){occuper(false);poser();PETITE.ressortir({net:true});return;}
  const hd=pk.querySelector('.hHd'),y=pk.scrollTop,loin=passe(t.getBoundingClientRect(),hd);
  occuper(true);const X=[...replier(page),...rentrer(loin?[t,...lignes]:lignes,0,150)];
  setTimeout(()=>{X.forEach(a=>{if(pouce||n!==tour||!estLogo(a))a.cancel();});if(n!==tour)return;occuper(false);
    const T=place(t),yT=milieu(ti.querySelector('.hPt').getBoundingClientRect());
    poser();entete(hd,y);const mot=trouver();if(!mot)return;
    const b=mot.closest('.hL'),p=b.querySelector('.hPt'),autres=[...$('pickList').children].filter(e=>!e.contains(mot)),p0=milieu(p.getBoundingClientRect());let ms=MONTE;
    if(loin){const d=pk.querySelector('.hLn').getBoundingClientRect().top-p0;ms=duree(d,640);
      p.animate([{translate:`0 ${d}px`,opacity:0},{opacity:1,offset:.12},{translate:'0 0',opacity:1}],{duration:ms,easing:DOUX,fill:'backwards'});sortir([mot],ms-40,0,300);}
    else{porter(pk,T,place(mot),ms,0,mot);p.animate([{translate:`0 ${yT-p0}px`},{translate:'0 0'}],{duration:ms,easing:DOUX,fill:'backwards'});}
    PETITE.ressortir({delai:pouce?380:0}); // la carte ressort du fil derrière le point ; revenu du pouce, une fois la corde calmée
    orange(p,ms);tic(ms);sortir(autres,loin?ms+60:ms-160,50,320); // page descendue : le bouton sort du point d'abord, les autres après lui
  },premier(150));}
