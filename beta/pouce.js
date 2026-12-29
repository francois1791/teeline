// Tee Line : le retour du pouce. On tire le trait : le doigt part du bord gauche ou du trait et glisse vers la droite. Le trait le suit comme une corde, et la page
// y rentre à mesure. Passé le cran (un petit choc, la corde devient orange), lâcher revient à l'écran d'avant, le long du fil ; lâcher plus tôt, ou revenir en
// arrière, et la page ressort. Un écran sans trait (le départ d'un parcours, le détail d'une partie) en reçoit un, tiré du bord.
// À la fin, c'est le bouton de retour de l'écran qui est touché : ce qu'il fait reste dans sa page. Rien pendant une partie ni en Repérage : là, un doigt parti du
// bord déplace la carte. Rien non plus sur ce que « Mode d'emploi » fait glisser (.dPrise, decouvrir-balle.js). Dans Safari et sur Android, le geste du téléphone garde la main : il interrompt celui-ci et passe par l'historique (nav.js).
import {calme,rentrer,replier,tenir,RENTRE,RESTE} from './fil.js';

const $=id=>document.getElementById(id),R=e=>e.getBoundingClientRect(),entre=(v,a,b)=>Math.max(a,Math.min(b,v));
const ZONE=46,BORD=24,PRIS=8,CRAN=72,NS='http://www.w3.org/2000/svg'; // ZONE : du bord jusqu'au trait, largeur du pouce comprise ; BORD : sans trait
const tic=()=>{if(window.teeTic)teeTic();};

/* L'écran d'où l'on peut revenir, si le doigt part du bon endroit : b, son bouton de retour, à l'écran et que rien ne couvre ; t, son trait ; lignes, ce qui y rentre */
const libre=b=>{if(!b||b.hidden)return false;const r=R(b),e=r.width&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!e&&(e===b||b.contains(e));};
function ecran(x){
  const acc=$('acc'),mp=$('mp'),pk=$('pick'),surTrait=p=>{const g=R(p).left;return x>=g&&x<=g+ZONE;}; // p : la page, une colonne au milieu d'un écran large
  if(mp&&!mp.hidden)return x<=BORD&&libre($('mpX'))?{b:$('mpX'),lignes:RENTRE.mp}:null;
  if(!acc.hidden)return surTrait(acc.firstElementChild)&&!/\b(part|glis|bouge)\b/.test(acc.className)&&libre($('accFil'))?{b:$('accFil'),page:acc.firstElementChild,lignes:RENTRE.acc,reste:RESTE.acc}:null;
  if(!pk.hidden){const h=[...pk.querySelectorAll('.hAll')].find(e=>!e.hidden),b=h&&h.querySelector('.filF');return b&&surTrait(h)&&libre(b)?{b,page:h,lignes:RENTRE[h.id]}:null;}
  return x<=BORD&&document.body.classList.contains('menu')&&libre($('chg'))?{b:$('chg')}:null;}

// le trait de la page : son x, ses deux bouts, et le clou d'où la corde part (le point du titre, sinon la flèche).
// Page descendue (classe desc, fil.js) : le point du titre ne sert de clou que s'il est tout entier sous le fondu du haut de page ; plus haut il est caché, la corde part du rond
function trait(q){
  if(!q.page)return {x:-.5,haut:-40,bas:innerHeight+40,ou:null};
  const p=R(q.page),l=q.page.querySelector('.hLn'),v=l?null:getComputedStyle(q.page,'::before'),r=l?R(l):{left:p.left+parseFloat(v.left),top:p.top+parseFloat(v.top),bottom:p.bottom};
  const f=R(q.b),pt=q.page.querySelector('.hTi .hPt,#accTl .hPt'),o=pt&&R(pt),bout=Math.max(r.top,f.top+22),desc=!!q.page.closest('.desc'),pris=!!o&&(desc?o.top>=f.top+58:o.top+o.height/2>bout);
  return {x:r.left+.5,haut:Math.max(r.top,-2),bas:Math.min(r.bottom,innerHeight+30),clou:pris?o.top+o.height/2:bout,pt:pris,ou:l||$('pick').querySelector('.hLn')};}

/* La corde : tendue par le doigt, deux droites et un arrondi sous le pouce ; lâchée, elle vibre et se remet droite */
let svg=null,ch=null,boucle=0;
function corde(T){ranger();svg=document.createElementNS(NS,'svg');svg.setAttribute('class','corde');svg.setAttribute('aria-hidden','true');ch=svg.appendChild(document.createElementNS(NS,'path'));
  T.ou?T.ou.after(svg):document.body.appendChild(svg);document.documentElement.classList.add('tire',...(T.ou?['tendu']:[]),...(T.pt?['clou']:[]));} // tendu : la corde remplace le trait ; clou : elle part du point du titre
function ranger(){cancelAnimationFrame(boucle);if(svg)svg.remove();svg=null;document.documentElement.classList.remove('tire','tendu','clou');}
const n=v=>v.toFixed(1);
function tendre(T,d,y){
  const a=T.clou??T.haut,b=T.bas,s=[T.x+d,entre(y,a+44,b-44)],vers=([X,Y],k)=>{const l=Math.hypot(X-s[0],Y-s[1]),r=Math.min(k,l*.6);return [s[0]+(X-s[0])*r/l,s[1]+(Y-s[1])*r/l];};
  const [p,q]=[vers([T.x,a],26),vers([T.x,b],26)];
  ch.setAttribute('d',`M${n(T.x)} ${n(T.haut)}V${n(a)}L${n(p[0])} ${n(p[1])}Q${n(s[0])} ${n(s[1])} ${n(q[0])} ${n(q[1])}L${n(T.x)} ${n(b)}`);
  T.d=d;T.y=s[1];}
function vibrer(T){
  const a=T.clou??T.haut,b=T.bas,d=T.d||0,k=(T.y-a)/(b-a),t0=performance.now();
  const pas=t=>{const s=Math.max(0,t-t0),A=d*Math.exp(-s/70)*Math.cos(s*Math.PI*2/128),m=Math.min(1,s/70);if(s>400||!svg){ranger();return;}
    const r=T.ou&&!T.ou.closest('.home.all')&&R(T.ou),h=!r||!r.height?T.haut:r.top>T.haut?T.haut+(r.top-T.haut)*Math.min(1,s/200):Math.max(-2,r.top); // vers la bienvenue, le trait s'allonge en même temps vers le haut ; vers l'accueil, son bout redescend sous le logo qui revient
    let c=`M${n(T.x)} ${n(h)}V${n(a)}`;for(let i=1;i<=30;i++){const u=i/30,v=(1-m)*(u<k?u/k:(1-u)/(1-k))+m*Math.sin(Math.PI*u);c+=`L${n(T.x+A*v)} ${n(a+(b-a)*u)}`;}
    ch.setAttribute('d',c);boucle=requestAnimationFrame(pas);};
  boucle=requestAnimationFrame(pas);}

/* La page rentre dans le trait à mesure (p, de 0 à 1) : d'abord les lignes près du doigt, puis les autres */
function avancer(g,p){g.p=p;for(const {a,e} of g.X){const q=entre(p*1.5-.5*e,0,1),t=a.effect.getTiming();a.currentTime=q*(t.delay+t.duration);}}
function mener(g,but,fini){const de=g.p,ms=Math.abs(but-de)*130,t0=performance.now();if(!ms){fini();return;}
  const pas=t=>{const k=Math.min(1,Math.max(0,t-t0)/ms);avancer(g,de+(but-de)*k);k<1?requestAnimationFrame(pas):fini();};requestAnimationFrame(pas);}
const lacherX=g=>{g.X.forEach(({a})=>a.cancel());g.X=[];};

let g=null,muet=0; // g : le geste en cours ; muet : jusqu'à quand un clic ne compte pas (à la souris, lâcher en ferait un)
function prendre(e){
  g.pris=true;g.T=trait(g.q);g.X=[];g.p=0;g.cran=false;g.net=calme();if(g.net)return;
  // page descendue, corde partie du rond : le titre est sous le fondu du haut de page, ou entamé par lui. Il rentre avec les lignes, son point avec lui,
  // comme quand on touche le rond (fermerPage, « loin ») ; resté seul, il laissait son ombre sous le fondu pendant tout le geste (contrôle design, 26 déc.).
  // Dans les réglages, la page donne parfois déjà son titre parmi ses lignes (RENTRE.acc) : on ne le prend pas deux fois
  const ti=!g.T.pt&&g.q.page&&g.q.page.closest('.desc')&&g.q.page.querySelector('.hTi,#accTl'),li=g.q.lignes?[...g.q.lignes()]:[];
  if(ti&&g.q.lignes&&!li.some(x=>x&&ti.contains(x)))li.push(ti);
  corde(g.T);const H=innerHeight,L=li.filter(x=>{const r=x&&R(x);return r&&r.height&&r.bottom>0&&r.top<H;});
  g.X=[...L.flatMap(x=>{const r=R(x),d=entre(Math.max(0,r.top-e.clientY,e.clientY-r.bottom)/H,0,1);return rentrer([x],0,150).map(a=>({a,e:d}));}),...(g.q.page&&!(g.q.reste&&g.q.reste())?replier(g.q.page,0,$('pick').hidden?{logo:false}:{}):[]).map(a=>({a,e:0}))];
  g.X.forEach(({a})=>{a.pause();a.effect.updateTiming({fill:'both'});});} // both : tiré à fond, le geste reste où il est tant que le doigt ne lâche pas
function dessiner(){if(!g||!g.pris)return;g.im=0;const dx=Math.max(0,g.dx-PRIS),c=g.cran?g.dx>CRAN-16:g.dx>=CRAN; // une marge : au bord du cran, la corde n'hésite pas
  if(c!==g.cran){g.cran=c;tic();}if(g.net)return;
  svg.classList.toggle('cran',c);tendre(g.T,96*(1-Math.exp(-dx/96)),g.yy);avancer(g,entre(dx/(CRAN-PRIS),0,1));}
function lacher(revient){
  const h=g;g=null;if(!h||!h.pris)return;cancelAnimationFrame(h.im);muet=performance.now()+80;
  if(h.net){if(revient)h.q.b.click();return;}
  svg.classList.remove('cran');vibrer(h.T);
  mener(h,revient?1:0,()=>{if(revient&&h.q.b.isConnected)tenir(()=>h.q.b.click());lacherX(h);});}

const O={capture:true,passive:true};
addEventListener('pointerdown',e=>{if(g){lacher(false);return;}if(e.button||!e.isPrimary||e.target.closest?.('.dPrise'))return;const q=ecran(e.clientX);if(q)g={id:e.pointerId,q,x:e.clientX,y:e.clientY,dx:0,yy:e.clientY,v:0,t:e.timeStamp};},O);
addEventListener('pointermove',e=>{
  if(!g||e.pointerId!==g.id)return;if(e.pointerType==='mouse'&&!e.buttons){lacher(false);return;}
  const dx=e.clientX-g.x,dy=Math.abs(e.clientY-g.y);
  if(!g.pris){if(dx<-PRIS||dy>PRIS&&dy>=dx){g=null;return;}if(dx<PRIS)return;prendre(e);} // vers le bas, c'est la page qui défile
  e.stopPropagation(); // la carte du départ, dessous, ne tourne pas
  const dt=e.timeStamp-g.t;if(dt>0){g.v=g.v*.4+(dx-g.dx)/dt*.6;g.t=e.timeStamp;}g.dx=dx;g.yy=e.clientY;if(!g.im)g.im=requestAnimationFrame(dessiner);},O);
addEventListener('pointerup',e=>{if(g&&e.pointerId===g.id){if(e.timeStamp-g.t>90)g.v=0;lacher(g.v>-.2&&(g.dx>=CRAN||g.v>.5&&g.dx>30));}},O); // un petit coup sec suffit aussi
addEventListener('pointercancel',e=>{if(g&&e.pointerId===g.id)lacher(false);},O);
addEventListener('blur',()=>lacher(false));addEventListener('resize',()=>lacher(false));
addEventListener('click',e=>{if(e.isTrusted&&performance.now()<muet){e.stopPropagation();e.preventDefault();}},true);
