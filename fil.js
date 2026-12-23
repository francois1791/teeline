// Tee Line : « le fil ». Hors d'une partie, tout ce qui s'ouvre ou se ferme bouge le long du même trait vertical, avec les mêmes gestes :
//   sortir, rentrer   une ligne sort du trait, ou y rentre
//   monter            le mot touché remonte le trait et devient le titre de la page
//   descendre         au retour, le titre redescend à la place de son mot
//   fleche, pousser   le bout du trait tourné vers la gauche, avec le nom de la page d'avant : c'est par là qu'on revient
//   ouvrirPage, fermerPage une page de l'accueil s'ouvre depuis son mot, ou s'y referme (la liste, Statistiques, Découvrir)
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
   RENTRE : pour chaque page, les lignes qui rentrent quand on la quitte (elle les donne elle-même). */
let tenue=false;
export const RENTRE={},tenir=f=>{tenue=true;try{f();}finally{tenue=false;}},enMain=()=>tenue,premier=ms=>tenue?0:ms;

// une page descendue : son titre est passé sous l'en-tête, ou plus haut ; il ne peut plus redescendre, c'est le point seul qui descend, et le mot en sort
export const passe=(titre,entete)=>titre.top<entete.offsetTop+entete.offsetHeight;
// l'en-tête, parti avec la page, revient d'en haut (y : de combien la page était descendue)
export const entete=(e,y)=>{if(y>0)e.animate([{transform:`translateY(${-Math.min(y,e.offsetTop+e.offsetHeight)}px)`},{transform:'none'}],{duration:420,easing:DOUX,fill:'backwards'});};
// la place des lettres d'un mot (sa case peut être plus large que lui) ; coupe : il est coupé par « … »
export function lettres(e){const g=document.createRange();g.selectNodeContents(e);const b=g.getBoundingClientRect(),r=e.getBoundingClientRect(),coupe=e.scrollWidth>e.clientWidth+1;return {left:r.left,top:r.top,height:r.height,width:coupe?r.width:b.width,coupe,t:parseFloat(getComputedStyle(e).fontSize)};}
// plus le chemin est long, plus il prend de temps
export const duree=(d,max=720)=>Math.round(Math.min(max,360+Math.abs(d)*.9));

/* Le mot est devenu le titre : le titre, déjà à sa place, part de celle du mot. de : où étaient les lettres du mot (lettres) */
export function monter(titre,de){
  const T=titre.getBoundingClientRect(),s=getComputedStyle(titre),f=parseFloat(s.fontSize),l=parseFloat(s.lineHeight)||f;
  const k=T.height<l*1.6&&!de.coupe?de.width/T.width:de.t/f,dy=de.top+de.height/2-l*k/2-T.top,ms=duree(dy);
  titre.animate([{transformOrigin:'0 0',transform:`translate(${de.left-T.left}px,${dy}px) scale(${k})`},{transformOrigin:'0 0',transform:'none'}],{duration:ms,easing:DOUX,fill:'backwards'});
  return ms;}
/* Le retour : une copie du titre redescend en rapetissant jusqu'au mot, qui l'attend caché. nom : le texte du titre ; de : où il était */
export function descendre(nom,de,mot){
  const W=lettres(mot),l=34,haut=W.top+W.height/2-l/2,c=document.createElement('span');
  c.className='filV';c.setAttribute('aria-hidden','true');c.textContent=nom;c.style.cssText=`left:${W.left}px;top:${haut}px;font:600 ${l}px/1 "IBM Plex Sans Condensed",sans-serif`;
  (mot.closest('#acc')||document.body).appendChild(c);
  const k0=de.height<l*1.6?de.height/l:1,k1=W.coupe?W.t/l:W.width/c.offsetWidth,dy=de.top+de.height/2-haut-l/2,ms=duree(dy,640);
  c.animate([{transform:`translate(${de.left-W.left}px,${dy}px) scale(${k0})`},{transform:`scale(${k1})`}],{duration:ms,easing:DOUX,fill:'both'}).onfinish=()=>c.remove();
  mot.animate([{opacity:0},{opacity:0}],{duration:ms,fill:'backwards'});
  return ms;}

/* La flèche du retour : elle tient au bout du trait et reste à l'écran quand on fait défiler ; le nom de la page d'avant, lui, s'en va avec la page.
   mot : ce nom ; at : ce qu'on ajoute aux deux boutons (data-a, pour Statistiques). */
export const fleche=(mot,at='')=>`<div class="filR"><button type="button" class="filF"${at} aria-label="${tt('Retour')} · ${mot}"><svg viewBox="0 0 17 9" width="17" height="9" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><path d="M17 4.5H1M5 1L1 4.5L5 8"/></svg></button></div><button type="button" class="filM"${at} tabindex="-1" aria-hidden="true">${mot}</button>`;
// elle pousse hors du trait une fois le titre arrivé, et y rentre la première quand on s'en va
const FL=[{clipPath:'inset(0 0 0 100%)'},{clipPath:'inset(0 0 0 0)'}];
export function pousser(ou,delai=0){const f=ou.querySelector('.filF svg'),m=ou.querySelector('.filM');
  if(f)f.animate(FL,{duration:340,delay:delai,easing:DOUX,fill:'backwards'});if(m)sortir([m],delai+80);}
export function replier(ou,delai=0){const f=ou.querySelector('.filF svg'),m=ou.querySelector('.filM');
  return [...(f?[f.animate([...FL].reverse(),{duration:premier(170),delay:premier(delai),easing:'ease-in',fill:'forwards'})]:[]),...(m?rentrer([m],0,150,delai):[])];}

/* ---------- les pages de l'accueil ---------- */
const $=id=>document.getElementById(id),tic=ms=>{if(window.teeTic)setTimeout(teeTic,ms);},ARRIVE=720;
// pendant que la page rentre dans le trait, rien ne se touche ; Précédent peut passer devant (net) : ce qui attendait est alors oublié
let tour=0,occupe=false;
const occuper=o=>{if(o!==occupe){occupe=o;$('pick').classList.toggle('busy',o);}};
/* S'ouvrir : les autres mots rentrent dans le trait, le mot touché le remonte et devient le titre ; une fois le point arrivé, pas avant, la page sort du trait.
   mot : ce mot (.hT) ; net : tout de suite, sans mouvement (Précédent, Suivant) ; poser() écrit la page et la rend ; suite(ms) : ce qui sort, et quand. */
export function ouvrirPage(mot,net,poser,suite){
  const n=++tour;if(!mot||net||calme()){occuper(false);poser();return;}
  const de=mot.getBoundingClientRect().top,X=rentrer([...$('pickList').children].filter(e=>!e.contains(mot)));occuper(true);
  setTimeout(()=>{X.forEach(a=>a.cancel());if(n!==tour)return;occuper(false);const page=poser(),ti=page.querySelector('.hTi');
    ti.animate([{transform:`translateY(${de-ti.querySelector('span').getBoundingClientRect().top}px)`},{transform:'none'}],{duration:ARRIVE,easing:DOUX,fill:'backwards'});
    pousser(page,ARRIVE);tic(ARRIVE);suite(ARRIVE);},170);}
// le point du titre est orange ; en redescendant il le reste, et ne redevient un petit rond vide qu'une fois à sa place
const orange=(p,ms)=>{if(p.classList.contains('on'))return;const o={backgroundColor:'#e4572e',borderColor:'#e4572e',scale:'1.28'};p.animate([o,{...o,offset:.86},{}],{duration:ms,fill:'backwards'});};
/* Se refermer : la page rentre dans le trait (lignes), le titre redescend à la place de son mot (trouver), puis les autres mots ressortent. poser() range la page. */
export function fermerPage(page,net,lignes,trouver,poser){
  const pk=$('pick'),ti=page.querySelector('.hTi span'),n=++tour;if(!ti||net||calme()){occuper(false);poser();return;}
  const de=ti.getBoundingClientRect(),y=pk.scrollTop,hd=pk.querySelector('.hHd'),loin=passe(de,hd);
  occuper(true);const X=[...replier(page),...rentrer(lignes,0,150)];
  setTimeout(()=>{X.forEach(a=>a.cancel());if(n!==tour)return;occuper(false);poser();entete(hd,y);const mot=trouver();if(!mot)return;
    const b=mot.closest('.hL'),p=b.querySelector('.hPt'),autres=[...$('pickList').children].filter(e=>e!==b);let ms=640;
    if(loin){const d=pk.querySelector('.hLn').getBoundingClientRect().top-p.getBoundingClientRect().top;ms=duree(d,640);
      p.animate([{transform:`translateY(${d}px)`,opacity:0},{opacity:1,offset:.12},{transform:'none',opacity:1}],{duration:ms,easing:DOUX,fill:'backwards'});sortir(b.querySelectorAll('.hT,s'),ms-40);}
    else b.animate([{transform:`translateY(${de.top-mot.getBoundingClientRect().top}px)`},{transform:'none'}],{duration:ms,easing:DOUX,fill:'backwards'});
    orange(p,ms);tic(ms);sortir(autres,ms,70);},premier(170));}
