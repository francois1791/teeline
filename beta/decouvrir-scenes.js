// Tee Line : les scènes animées de « Découvrir ». Une scène = un petit écran dessiné en code (317 points de large) et son film.
// Rien n'est filmé : la carte est une vraie image de l'app (img/decouvrir/*.jpg, sans texte), tout le reste est du HTML.
// Une seule scène sert donc à toutes les langues et aux deux unités.
//
// Écrire une scène : SCENES.nom = () => ({h: hauteur, T: durée en secondes, fixe: instant montré si les animations sont
// coupées, alt: ce qu'on voit, html, film(f)}). Dans film, tous les temps sont en secondes depuis le début de la boucle :
//   f('.a', [[1,{o:0}],[1.3,{o:1}]])   images clés ; x, y, s, sx, sy = déplacement et échelle, o = opacité, le reste = CSS.
//                                      Ce qui n'est pas répété garde sa valeur.
//   f.vu('.a', [[2,5]])                visible de 2 à 5 s
//   f.doigt([{t:3,x:80,y:120}])        un toucher ; h = durée de l'appui, x2 / y2 = où le doigt glisse
//   f.pas('.a', [t0,t1,…], hauteur)    une colonne de nombres qui avance d'un cran à chaque temps
import {court} from './clubs.js';
const W=317,IK='#2b2a26',PP='#ece4d2',AC='#e4572e',MU='#6b665a',LN='rgba(43,42,38,.28)',VERT='#3f6b3a',GRIS='#aaa392';
const n=m=>TeeU.n(m),u=()=>TeeU.u,IMG='img/decouvrir/';
const CHV='<svg width="9" height="14" viewBox="0 0 9 14" fill="none" stroke="#6b665a" stroke-width="1.3"><path d="M1.5 1.5 7 7l-5.5 5.5"/></svg>';

/* ---------- briques ---------- */
const B=(x,y,w,h,c='',st='',html='')=>`<div class="${c}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${st}">${html}</div>`;
// un texte : s taille, c couleur, k interlettrage, w graisse, r = calé à droite sur x, m = centré sur x, f = police des titres
const X=(x,y,html,{s=13,c=IK,k=0,w=500,r,m,f,cl='',l=1.2,st=''}={})=>`<div class="${cl}" style="${r?`right:${W-x}px`:`left:${x}px`};top:${y}px;font-size:${s}px;line-height:${l};color:${c};font-weight:${w};white-space:nowrap;${k?`letter-spacing:${k}em;`:''}${m?'transform:translateX(-50%);':''}${f?'font-family:\'IBM Plex Sans Condensed\',sans-serif;font-weight:600;':''}${st}">${html}</div>`;
const CAP=(x,y,html,o={})=>X(x,y,`<span style="text-transform:uppercase">${html}</span>`,{s:10,k:.16,c:MU,...o});
const L=(x,y,w,c=LN,h=1)=>B(x,y,w,h,'',`background:${c}`);
const V=(x,y,h,c=LN)=>B(x,y,1,h,'',`background:${c}`);
const DBL=(x,y,w)=>L(x,y,w,IK)+L(x,y+3,w,IK);
const BTN=(x,y,w,h,txt,noir,cl='')=>B(x,y,w,h,cl,`border:1px solid ${IK};background:${noir?IK:'transparent'};color:${noir?PP:IK};font-size:11px;letter-spacing:.18em;text-transform:uppercase;display:flex;align-items:center;justify-content:center;text-align:center`,`<span>${txt}</span>`);
const TAG=(x,y,cells,cl='')=>`<div class="dTag ${cl}" style="left:${x}px;top:${y}px">${cells.map(c=>`<span>${c}</span>`).join('')}</div>`;
const GPS=(c='#4f8a3c')=>`<b style="background:${c};border-color:${c}"></b>GPS`;
const PLUS=(y=10,html='···')=>B(W-46,y,34,34,'dPl',`border:1px solid ${IK};background:${PP}`,html);
const CROIX='<svg width="12" height="12" viewBox="0 0 12 12" stroke="#2b2a26" stroke-width="1.2"><path d="M1 1l10 10M11 1 1 11"/></svg>';
const JOUEUR='<div class="dJo"></div>',BALLE='<div class="dBa"></div>';
const DRAP=(x,y,cl='',c=AC)=>`<svg class="${cl}" width="26" height="36" viewBox="0 0 26 36" style="left:${x-4}px;top:${y-32}px"><ellipse cx="4" cy="32" rx="3" ry="1.4" fill="${IK}"/><path d="M4 32V3" stroke="${IK}" stroke-width="1.4"/><path d="M4.6 3c4-2 7 2 13 0v9c-6 2-9-2-13 0z" fill="${c}"/></svg>`;
const PIQUET=(x,y,cl,c)=>`<svg class="${cl}" width="16" height="30" viewBox="0 0 16 30" style="left:${x-8}px;top:${y-27}px"><path d="M1 27h14" stroke="${MU}"/><path d="M4.5 1h7v21L8 27l-3.5-5z" fill="${c}" stroke="${IK}" stroke-width="1.1" stroke-linejoin="round"/></svg>`;
const P0=(cl,html,x=0,y=0)=>`<div class="${cl}" style="left:${x}px;top:${y}px;width:0;height:0">${html}</div>`;
const POINT=(x,y,num,cl,g)=>`<div class="dPt ${cl}" style="left:${x-4}px;top:${y-4}px"><b style="${g?'right:14px':'left:14px'}">${num}</b></div>`;
const TRAIT=(a,b,cl,h=440)=>`<svg width="${W}" height="${h}" style="left:0;top:0;overflow:visible"><line class="${cl}" pathLength="1" stroke-dasharray="1" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${IK}" stroke-width="1.5"/></svg>`;
const COL=(vals,cl,h)=>`<div class="${cl}" style="left:0;top:0">${vals.map(v=>`<div style="position:static;height:${h}px;white-space:nowrap">${v}</div>`).join('')}</div>`;
// une colonne de nombres vue par une fenêtre
const NB=(x,y,vals,cl,{s=58,h=Math.round(s*.9),w=150,c=PP}={})=>B(x,y,w,h,'',`overflow:hidden;font-size:${s}px;line-height:${h}px;letter-spacing:-.03em;color:${c}`,COL(vals,cl,h));
const FEN=(x,y,w,h,html,cl='',st='')=>B(x,y,w,h,cl,'overflow:hidden;'+st,html);

/* ---------- la carte du trou 4 du Phare, et ses repères ---------- */
const HT=438,BAS=44,TEE=[130.6,416.3],BAL=[161,197.7],PIN=[131,40.5],PXM=1.054;
const TROU=`<img src="${IMG}trou.jpg" width="${W}" height="${HT}" alt="">`;
const entre=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
const metres=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])/PXM;
const doux=k=>k*k*(3-2*k);
const pasA=(t0,t1,N=16)=>Array.from({length:N+1},(_,i)=>[t0+(t1-t0)*i/N,doux(i/N)]);
const xy=p=>({x:p[0],y:p[1]});
// le vol d'une balle de a à b, vu de dessus : elle grossit en montant et dévie un peu
const vol=(a,b,t0,d,dev=-30)=>Array.from({length:11},(_,i)=>{const k=i/10,s=Math.sin(Math.PI*k);return [t0+d*(1-(1-k)**1.6),{x:a[0]+(b[0]-a[0])*k+dev*s,y:a[1]+(b[1]-a[1])*k,s:1+.5*s}];});
// l'unité, collée au nombre qui défile
const UN={toString:()=>`<span style="font-size:18px;letter-spacing:0;color:${GRIS};margin-left:9px">${u()}</span>`};
// le panneau sombre du bas : la distance, le remplissage de l'appui long, puis « coup noté »
const PANNEAU=(y,h,vals,{note,fin}={})=>B(0,y,W,h,'dPan',`background:${IK};color:${PP};overflow:hidden`,
  B(0,0,W,h,'f',`background:${AC};transform-origin:left;transform:scaleX(0)`)
  +B(0,0,W,h,'av','',NB(18,22,vals.map(v=>v+UN),'nb',{w:240})+CAP(19,88,tt('au drapeau'),{c:GRIS}))
  +(note?B(0,0,W,h,'ap','opacity:0',CAP(19,17,note,{c:PP})+X(18,38,`<span style="letter-spacing:-.03em">${fin}</span>`,{s:38,c:PP,l:1})+X(22+String(fin).length*22,52,u(),{s:14,c:GRIS})+CAP(W-18,58,tt('au drapeau'),{c:GRIS,r:1})
    +B(18,h-50,W-36,34,'',`border:1px solid ${PP}`,CAP(12,10,ttc('défaire','Annuler'),{c:PP})+B(0,31,W-38,2,'re',`background:${AC};transform-origin:left`))):''));
const appui=(f,t,{reste=5,T}={})=>{f('.f',[[t,{sx:0,o:1}],[t+.7,{sx:1}],[t+.86,{o:0}],[t+.9,{sx:0}]]);f('.av',[[t+.7,{o:1}],[t+.72,{o:0}]]);f('.ap',[[t+.7,{o:0}],[t+.72,{o:1}]]);f('.re',[[t+.7,{sx:1}],[t+.7+reste,{sx:0}]]);};

/* ---------- les scènes ---------- */
export const SCENES={};

/* 1 · Jouer */
SCENES.parcours=()=>{const R=40,lig=(y,t,cl,{cap,in:i=0,s,chv=1}={})=>B(0,y,W,R,cl,'',(cap?CAP(20+i,13,t,{c:IK,s:12}):X(20+i,s?5:10,t,{f:1,s:17})+(s?CAP(20+i,24,s,{s:9}):''))+(chv?B(W-29,13,9,14,'','',CHV):'')+L(20,R-1,W-40));
  return {h:384,T:10,fixe:7.6,alt:tt('La liste s’ouvre de pays en région jusqu’à un golf, puis une ligne glisse et l’étoile des favoris apparaît.'),
  html:B(20,18,W-40,42,'',`border:1px solid ${IK}`,`<svg width="14" height="14" viewBox="0 0 14 14" style="left:14px;top:13px" fill="none" stroke="${IK}" stroke-width="1.3"><rect x="1" y="1" width="8" height="8"/><path d="m9 9 4 4"/></svg>`+X(40,12,tt('Golf, ville, région'),{c:'#8f897b'}))
   +L(20,76,W-40,IK)+FEN(0,77,W,307,
     lig(0,TeeL.nom('France'),'',{cap:1})
     +B(0,R,W,R*3,'reg','opacity:0',lig(0,TeeL.nom('Bretagne'),'',{in:14})+lig(R,TeeL.nom('Nouvelle-Aquitaine'),'',{in:14})
        +B(0,R*2,W,R*2,'gol','opacity:0',B(W-76,0,56,R-1,'','',`<svg width="20" height="20" viewBox="0 0 20 20" style="left:18px;top:10px"><path class="et" d="m10 1.8 2.5 5.3 5.8.7-4.3 4 1.1 5.8L10 14.7l-5.1 2.9L6 11.8l-4.3-4 5.8-.7z" fill="${PP}" stroke="${AC}" stroke-width="1.3" stroke-linejoin="round"/></svg>`)
          +lig(0,'Le Phare','ph',{in:28,s:'Biarritz',chv:0})+lig(R,'L’Impératrice','',{in:28,s:'Biarritz',chv:0}))
        +B(0,R*2,W,R,'occ','',lig(0,TeeL.nom('Occitanie'),'',{in:14})))
     +B(0,R,W,R*3,'aut','',lig(0,TeeL.nom('Allemagne'),'',{cap:1})+lig(R,TeeL.nom('Espagne'),'',{cap:1})+lig(R*2,TeeL.nom('Île Maurice'),'',{cap:1})))
   +'<div class="dDo"></div>',
  film(f){f('.aut',[[1.6,{y:0}],[2,{y:R*3}],[3.6,{y:R*3}],[4,{y:R*5}]]);f('.reg',[[1.7,{o:0}],[2.1,{o:1}]]);f('.occ',[[3.6,{y:0}],[4,{y:R*2}]]);f('.gol',[[3.7,{o:0}],[4.1,{o:1}]]);
    f('.ph',[[5.6,{x:0}],[6.1,{x:-58}],[7.9,{x:-58}],[8.2,{x:0}]]);f('.et',[[6.95,{fill:PP}],[7.05,{fill:AC}]]);
    f.doigt([{t:1.5,x:120,y:97},{t:3.5,x:130,y:177},{t:5.6,x:200,y:217,h:.5,x2:142},{t:6.9,x:269,y:217}]);}};};

SCENES.preparer=()=>{const c=[['#fff',tt('Blancs')],['#f2c230',tt('Jaunes')],['#2b6fd6',tt('Bleus')],['#d6362b',tt('Rouges')]],q=(W-136)/4;
  return {h:404,T:10,fixe:7.2,alt:tt('Le nombre de trous, le premier trou et la couleur des repères se choisissent, puis « Départ » lance la partie.'),
  html:FEN(0,0,W,196,`<img src="${IMG}parcours.jpg" width="${W}" height="424" alt="" class="im" style="top:-8px">`)+L(0,196,W,IK)
   +DBL(18,208,W-36)
   +CAP(18,225,tt('Trous'))+X(158,224,'18',{m:1})+X(256,224,'9',{m:1})+L(18,248,W-36)
   +CAP(18,263,tt('1er trou'))+X(158,262,'1',{m:1})+X(256,262,'10',{m:1})+L(18,286,W-36)
   +B(110,210,97,39,'t18',`border:2px solid ${IK}`)+B(110,248,97,39,'t1',`border:2px solid ${IK}`)
   +CAP(18,306,tt('Repères'))
   +c.map(([k,t],i)=>B(118+q*i,292,q,44,'','',B(q/2-6,6,12,12,'',`background:${k};border:1px solid ${IK}`)+CAP(0,26,t,{s:7.5,k:.04,st:`width:${q}px;text-align:center;`}))).join('')
   +B(118,289,q,47,'rp',`border:2px solid ${IK}`)+DBL(18,338,W-36)+BTN(18,350,W-36,42,ttc('lancer','Départ'),1,'go')+'<div class="dDo"></div>',
  film(f){f('.im',[[0,{y:0}],[4.4,{y:0}],[5.6,{y:-190}]]);
    f('.t18',[[1.75,{x:0}],[2,{x:97}],[3.05,{x:97}],[3.3,{x:0}]]);f('.t1',[[4.35,{x:0}],[4.6,{x:97}]]);f('.rp',[[5.85,{x:0}],[6.1,{x:q}]]);f('.go',[[7.9,{o:1}],[8,{o:.7}],[8.15,{o:1}]]);
    f.doigt([{t:1.7,x:256,y:230},{t:3,x:158,y:230},{t:4.3,x:256,y:268},{t:5.8,x:118+q*1.5,y:312},{t:7.85,x:158,y:371}]);}};};

SCENES.ecran=()=>{const Z=[[1,3,10,8,121,38,tt('Le trou et son par')],[3,5,130,8,62,38,tt('La précision du GPS')],[5,7,143,182+BAS,36,32,tt('Vous')],[7,9,116,4+BAS,46,46,tt('Le drapeau')],[9,11,8,306,176,96,tt('La distance au drapeau')],[11,13,W-50,6,42,42,tt('Les autres fonctions')]];
  return {h:470,T:13.6,fixe:10,alt:tt('Chaque élément de l’écran de jeu est entouré à son tour, avec son nom.'),
  html:FEN(0,0,W,300,`<div style="left:0;top:${BAS}px">${TROU}${P0('',JOUEUR,...BAL)}${DRAP(...PIN)}</div>`)+TAG(12,10,[tt('Trou {0}',4),tt('Par {0}',4),GPS()],'tg')+PLUS()+PANNEAU(300,124,[n(metres(BAL,PIN))])
   +B(0,0,W,424,'vl','background:rgba(236,228,210,.0)')+`<div class="cad" style="left:0;top:0;border:2px solid ${AC}"></div>`
   +B(0,424,W,46,'',`background:${PP};border-top:1px solid ${IK}`,Z.map((z,i)=>X(W/2,14,z[6],{m:1,s:14,cl:'n'+i,st:'opacity:0;'})).join('')),
  film(f){const K=[];Z.forEach(([a,b,x,y,w,h],i)=>{const v={left:x+'px',top:y+'px',width:w+'px',height:h+'px'};K.push([a+(i?.3:0),v],[b,v]);f.vu('.n'+i,[[a+.05,b-.15]],.2);});
    f('.cad',[[0,{o:0,...K[0][1]}],[.8,{o:0}],[1.1,{o:1}],...K.slice(1),[13.1,{o:1}],[13.3,{o:0}]]);}};};

SCENES.gps=()=>{const E=[['','±18 m','#b0281e'],['','±7 m','#d99a2b'],['','GPS','#4f8a3c']],lg=[['transparent',tt('Pas de position sur ce golf')],['#b0281e',tt('Plus de 10 m')],['#d99a2b',tt('Entre 5 et 10 m')],['#4f8a3c',tt('5 m ou mieux')]];
  const cel=(c,t)=>`<b style="background:${c};border-color:${c==='transparent'?'#8f897b':c}"></b>${t}`;
  return {h:404,T:10.4,fixe:8.4,alt:tt('Le rond du GPS passe du vide au rouge, à l’orange, puis au vert, pendant que la position se précise sur la carte.'),
  html:FEN(0,0,W,230,`<div style="left:0;top:-60px">${TROU}${P0('ce',`<div class="dPr"></div>`,...BAL)}${P0('jo',JOUEUR,...BAL)}</div>`)
   +[cel('transparent','GPS'),...E.map(e=>cel(e[2],e[1]))].map((g,i)=>TAG(12,12,[tt('Trou {0}',4),tt('Par {0}',4),g],'e'+i)).join('')
   +L(0,230,W,IK)+lg.map(([c,t],i)=>B(0,238+i*40,W,40,'','',B(22,14,12,12,'',`border-radius:50%;background:${c};border:1.4px solid ${c==='transparent'?'#8f897b':c}`)+X(48,12,t,{})+(i<3?L(20,39,W-40):''))).join('')
   +B(12,240,W-24,37,'cd',`border:2px solid ${IK}`),
  film(f){const t=[0,2.4,4.8,7.2,10.4];for(let i=0;i<4;i++)f.vu('.e'+i,[[t[i],t[i+1]]],.01);
    f('.cd',t.slice(0,4).flatMap((a,i)=>[[a+(i?.25:0),{y:i*40}],[t[i+1],{y:i*40}]]));
    f('.jo',[[2.4,{o:0}],[2.7,{o:1}],[4.8,{x:-9,y:7}],[5.1,{x:4,y:-3}],[7.2,{x:4,y:-3}],[7.5,{x:0,y:0}]]);f('.ce',[[2.4,{o:0,s:3.6}],[2.7,{o:1}],[4.8,{s:3.6,x:-9,y:7}],[5.2,{s:1.8,x:4,y:-3}],[7.2,{s:1.8}],[7.6,{s:.8,x:0,y:0}]]);}};};

SCENES.coup=()=>{const m=pasA(1.9,4.7),v=m.map(([,k])=>n(metres(entre(TEE,BAL,k),PIN))),c0=-(HT-300);
  return {h:450,T:12,fixe:8,alt:tt('Le joueur marche jusqu’à sa balle, maintient le panneau du bas, et le coup est noté.'),
  html:FEN(0,0,W,300,B(0,0,W,HT,'cam','',TROU+TRAIT(TEE,BAL,'tr')+P0('jo',JOUEUR)+P0('ba',BALLE)+POINT(...BAL,1,'p1',1)+DRAP(...PIN)))
   +PANNEAU(300,150,v,{note:tt('{0}{1} coup noté',1,'er'),fin:v.at(-1)})+'<div class="dDo cl"></div>',
  film(f){f('.jo',[[0,xy(TEE)],...m.map(([t,k])=>[t,xy(entre(TEE,BAL,k))])]);f('.cam',[[0,{y:c0}],...m.map(([t,k])=>[t,{y:c0*(1-k)}])]);f.pas('.nb',m.map(e=>e[0]),52);
    f('.ba',[[0,{...xy(TEE),o:0,s:1}],[.69,{o:0}],[.7,{o:1}],...vol(TEE,BAL,.7,1),[5.9,{o:1}],[5.95,{o:0}]]);appui(f,5.2);
    f('.tr',[[5.95,{o:0,strokeDashoffset:1}],[6,{o:1}],[6.7,{strokeDashoffset:0}]]);f('.p1',[[5.95,{o:0}],[6.2,{o:1}]]);f.doigt([{t:5.2,x:238,y:372,h:.7}]);}};};

const VPX=[158,175],K2=W/786;
SCENES.finir=()=>{const PU=[164,226],h=285,GREEN=`<img src="${IMG}green.jpg" width="${W}" height="${h}" alt="">`;
  return {h:435,T:13,fixe:10.8,alt:tt('Un putt est marqué, le panneau glisse vers la gauche, le drapeau vert est touché, puis le résultat du trou s’affiche.'),
  html:FEN(0,0,W,h,GREEN+TRAIT([176,h],PU,'t2',h)+TRAIT(PU,VPX,'t3',h)+DRAP(...VPX)+POINT(...PU,3,'p3')+P0('jo',JOUEUR)+P0('ba',BALLE))
   +B(0,h,W,150,'fi',`background:${VERT};overflow:hidden`,`<svg width="30" height="38" viewBox="0 0 26 36" style="right:33px;top:54px"><path d="M4 33V3" stroke="${PP}" stroke-width="1.6"/><path d="M4.6 3c4-2 7 2 13 0v10c-6 2-9-2-13 0z" fill="${PP}"/></svg>`)
   +B(0,h,W,150,'gl','',PANNEAU(0,150,[n(15),n(10),n(5),n(3),n(1)],{note:tt('{0}{1} coup noté',3,'e'),fin:n(15)}))
   +B(0,h,W,150,'rs',`background:${PP};border-top:1px solid ${IK};opacity:0`,X(18,18,'4',{s:58,l:.9})+CAP(74,48,tt('Par'),{s:14,c:IK})+BTN(18,88,W-36,46,`${tt('Trou {0}',5)} <svg width="26" height="10" viewBox="0 0 26 10" fill="none" stroke="${PP}" style="position:static;margin-left:8px"><path d="M0 5h24M20 1l4 4-4 4"/></svg>`,1))
   +B(0,0,W,435,'nx',`background:${PP};opacity:0`)+'<div class="dDo cl"></div>',
  film(f){f('.jo',[[0,xy(PU)],[4.2,xy(PU)],[5.4,xy([VPX[0]+9,VPX[1]+9])]]);f('.t2',[[0,{strokeDashoffset:0}]]);f('.p3',[[1.75,{o:0}],[2,{o:1}]]);
    f('.f',[[1.05,{sx:0,o:1}],[1.75,{sx:1}],[1.9,{o:0}]]);f('.av',[[1.75,{o:1}],[1.77,{o:0}],[4,{o:0}],[4.15,{o:1}]]);f('.ap',[[1.75,{o:0}],[1.77,{o:1}],[4,{o:1}],[4.1,{o:0}]]);f('.re',[[1.75,{sx:1}],[6.75,{sx:0}]]);
    f('.ba',[[0,{...xy(PU),o:0,s:1}],[2.7,{o:0}],[2.75,{o:1}],[3.7,xy(VPX)],[3.8,{o:0}]]);
    f.pas('.nb',[0,4.45,4.7,4.95,5.3],52);f('.gl',[[6.2,{x:0}],[6.7,{x:-96}]]);f('.t3',[[8.2,{strokeDashoffset:1,o:1}],[8.8,{strokeDashoffset:0}]]);
    f('.rs',[[8.1,{o:0}],[8.35,{o:1}]]);f('.nx',[[11.6,{o:0}],[12,{o:1}]]);f.doigt([{t:1.05,x:238,y:350,h:.7},{t:6.2,x:250,y:350,h:.5,x2:160},{t:7.9,x:268,y:358},{t:11.3,x:158,y:396}]);}};};

SCENES.penalites=()=>{const O=[52,120],Z=[196,112],D=[176,150],y0=250,tu=(x,a,b,s)=>B(x,y0+42,(W-36)/2,92,'',`border:1px solid ${IK}`,s+CAP(0,54,a,{s:9.5,k:.08,c:IK,st:`width:${(W-38)/2}px;text-align:center;`})+CAP(0,70,b,{s:8.5,k:.08,st:`width:${(W-38)/2}px;text-align:center;`}));
  return {h:434,T:14.4,fixe:4.8,alt:tt('Les deux pénalités : on rejoue du même endroit, ou on avance jusqu’au point de drop. À chaque fois le compte des coups monte de deux.'),
  html:FEN(0,0,W,y0,`<div style="left:0;top:-4px">${TROU}${TRAIT(TEE,BAL,'')}${PIQUET(BAL[0]-15,BAL[1]+4,'q1','#faf7f0')}${PIQUET(Z[0],Z[1],'q2',AC)}${TRAIT(BAL,Z,'tz')}${POINT(...BAL,1,'')}${POINT(...D,tt('Drop'),'pd')}${P0('jo',JOUEUR)}${P0('ba',BALLE)}${DRAP(...PIN)}</div>`)
   +B(0,y0,W,184,'',`background:${PP};border-top:1px solid ${IK}`)+CAP(18,y0+16,tt('Pénalité'))+CAP(W-50,y0+16,tt('Coups'),{r:1})+NB(W-40,y0+11,[1,2,3],'nb',{s:20,h:22,w:26,c:IK})
   +tu(18,tt('Hors limites'),tt('Balle perdue'),PIQUET((W-38)/4,42,'','#faf7f0'))+tu(17+(W-36)/2,tt('Zone à pénalité'),tt('Injouable'),PIQUET((W-38)/4-9,42,'',AC)+PIQUET((W-38)/4+9,42,'','#f2c230'))
   +B(18,y0+42,(W-36)/2,92,'c1',`border:2px solid ${AC};opacity:0`)+B(17+(W-36)/2,y0+42,(W-36)/2,92,'c2',`border:2px solid ${AC};opacity:0`)
   +X(18,y0+146,tt('On rejoue du même endroit.'),{cl:'m1',s:12,st:'opacity:0;'})+X(18,y0+146,tt('On va au point de drop.'),{cl:'m2',s:12,st:'opacity:0;'})+'<div class="dDo"></div>',
  film(f){f('.jo',[[0,xy(BAL)],[10.6,xy(BAL)],[11.8,xy(D)]]);
    f('.ba',[[0,{...xy(BAL),o:0,s:1}],[.75,{o:0}],[.8,{o:1}],...vol(BAL,O,.8,1,-6),[2.6,{o:1}],[2.9,{o:0}],[7.5,{o:0,...xy(BAL)}],[7.6,{o:1}],...vol(BAL,Z,7.6,1,6),[9.9,{o:1}],[10.2,{o:0}]]);
    f.pas('.nb',[0,3.4,3.9,6.8,9.9,10.4],22,[0,1,2,0,1,2]);f('.q1',[[3.4,{o:0,y:-8}],[3.7,{o:1,y:0}],[6.4,{o:1}],[6.7,{o:0}]]);f('.q2',[[9.9,{o:0,y:-8}],[10.2,{o:1,y:0}]]);f('.tz',[[9.9,{o:0,strokeDashoffset:1}],[10,{o:1}],[10.4,{strokeDashoffset:0}]]);
    f('.pd',[[11.9,{o:0}],[12.2,{o:1}]]);f.vu('.c1',[[3.3,6.4]]);f.vu('.c2',[[9.8,13.9]]);f.vu('.m1',[[3.8,6.4]]);f.vu('.m2',[[10.3,13.9]]);f.doigt([{t:3.2,x:88,y:y0+88},{t:9.7,x:228,y:y0+88}]);}};};

/* 2 · En jeu */
SCENES.carte=()=>{const PA=[5,3,5,4,3,4,4,3,4],CO=[5,3,6,4],cw=22,x0=68,cx=i=>x0+cw*i+cw/2,cel=(x,t,v,cl='',c=IK)=>CAP(x,30,t,{s:9,k:.1})+X(x,56,v,{cl,c});
  return {h:330,T:11,fixe:8,alt:tt('La carte de score : le score, le temps, le vent, la nuit, puis un trou se remplit dans le tableau.'),
  html:DBL(18,18,W-36)+cel(18,tt('Score'),'')+NB(18,54,['<span style="color:#b0281e">+1</span>',tt('Par')],'sc',{s:13,h:18,w:50,c:IK})+V(88,22,60)+cel(98,tt('Coups'),'')+NB(98,54,['18','20'],'co',{s:13,h:18,w:40,c:IK})+V(158,22,60)+cel(168,tt('Temps'),'0:52')+V(232,22,60)+cel(240,tt('Fin vers'),'18:10')+L(18,48,W-36)+DBL(18,82,W-36)
   +B(18,102,W-36,66,'ve','',L(0,0,W-36,IK)+CAP(0,11,tt('Vent · dans le dos'),{s:9,k:.1})+X(0,36,`<span style="color:${AC}">↑</span> ${TeeU.v(19)} ${TeeU.uv}`,{})+V(158,0,66)+CAP(168,11,tt('Nuit dans {0}','2 h 20'),{s:9,k:.1})+X(168,36,'18:42',{})+L(0,28,W-36)+L(0,65,W-36,IK))
   +DBL(18,190,W-36)+[[tt('Trou'),PA.map((_,i)=>i+1),MU],[tt('Par'),PA,IK],[tt('Coups'),PA.map((_,i)=>CO[i]||'·'),IK]].map(([t,v,c],r)=>CAP(18,204+r*36,t,{s:9,k:.1})+v.map((k,i)=>X(cx(i),202+r*36,i===4&&r===2?'':k,{m:1,c})).join('')+(r<2?L(18,228+r*36,W-36):'')).join('')
   +X(cx(4),274,'·',{m:1,cl:'v0'})+X(cx(4),274,'2',{m:1,cl:'v1',c:'#3a6e2c',w:600,st:'opacity:0;'})+Array.from({length:9},(_,i)=>V(x0+cw*i,194,106)).join('')+DBL(18,302,W-36)
   +B(cx(4)-12,266,24,34,'cu',`border:2px solid ${IK}`)+B(12,12,W-24,80,'k0',`border:2px solid ${AC};opacity:0`)+B(12,96,W-24,78,'k1',`border:2px solid ${AC};opacity:0`)+'<div class="dDo"></div>',
  film(f){f.vu('.k0',[[.8,2.6]]);f.vu('.k1',[[3,4.8]]);f('.v0',[[5.7,{o:1}],[5.8,{o:0}]]);f('.v1',[[5.8,{o:0}],[6.1,{o:1}]]);f.pas('.co',[0,5.8],18);f.pas('.sc',[0,5.8],18);f('.cu',[[6.6,{x:0}],[6.9,{x:cw}],[8.5,{x:cw}],[8.7,{x:cw*3}]]);f.doigt([{t:8.4,x:cx(7),y:209}]);}};};

SCENES.mesurer=()=>{const h=374,k=.87,c=q=>[W*(1-k)+q[0]*k,q[1]*k+2],mm=(a,b)=>n(metres(a,b)/k)+' '+u(),tee=c(TEE),pin=c(PIN),me=c(BAL),p0=entre(me,pin,.45),p1=[me[0]-8,me[1]-90],p2=entre(tee,pin,.42),o3=[206,244],p3=[150,140],seg=[tt('Moi'),tt('Départ'),tt('Libre')],w=(W-36)/3;
  // une suite de moments : [temps, origine, point]
  const M=[[0,me,p0],[1.6,me,p0],[3,me,p1],[4.6,me,p1],[5,tee,p2],[7.4,tee,p2],[7.8,o3,p2],[8.4,o3,p2],[9.6,o3,p3],[13,o3,p3]],N=[];
  for(let i=1;i<M.length;i++)for(let j=0;j<6;j++){const k=j/6;N.push([M[i-1][0]+(M[i][0]-M[i-1][0])*k,entre(M[i-1][1],M[i][1],k),entre(M[i-1][2],M[i][2],k)]);}
  const pt=[pin[0],pin[1]];
  return {h:h+58,T:13,fixe:4,alt:tt('Un point glisse sur la carte ; la distance jusqu’à lui et la distance jusqu’au drapeau changent. Puis l’origine passe au départ, puis à un point libre.'),
  html:FEN(0,0,W,h,`<div style="left:${W*(1-k)}px;top:2px;width:${W}px;height:${HT}px;transform:scale(${k});transform-origin:0 0">${TROU}</div>`+P0('',JOUEUR,...me)+`<svg width="${W}" height="${h}" style="left:0;top:0"><g class="ar" fill="none" stroke="${IK}" stroke-opacity=".45" stroke-dasharray="2 4"><circle cx="0" cy="0" r="${50*PXM*k}"/><circle cx="0" cy="0" r="${100*PXM*k}"/></g></svg>`
     +'<div class="l1 dLi"></div><div class="l2 dLi"></div>'+DRAP(...pin)+P0('or',`<div class="dOr"></div>`)+P0('po',`<div class="dVi"></div>`)
     +P0('e1',`<div class="dEt">${COL(N.map(q=>mm(q[1],q[2])),'n1',22)}</div>`)+P0('e2',`<div class="dEt">${COL(N.map(q=>mm(q[2],pt)),'n2',22)}</div>`))
   +L(0,h,W,IK)+B(18,h+10,W-36,38,'',`border:1px solid ${IK}`)+seg.map((t,i)=>CAP(18+w*i+w/2,h+23,t,{m:1,c:IK})).join('')+B(18,h+10,w,38,'sg',`border:2px solid ${IK}`)+'<div class="dDo"></div>',
  film(f){const T=N.map(q=>q[0]),ligne=(cl,a,b)=>f(cl,N.map(q=>{const s=a(q),e=b(q),L=Math.hypot(e[0]-s[0],e[1]-s[1]);return [q[0],{transform:`translate(${s[0]}px,${s[1]}px) rotate(${Math.atan2(e[1]-s[1],e[0]-s[0])}rad)`,width:L+'px'}];}));
    ligne('.l1',q=>q[1],q=>q[2]);ligne('.l2',q=>q[2],()=>pt);f('.or',[...N.map(q=>[q[0],{...xy(q[1]),o:q[0]<4.6?0:1}])]);f('.po',N.map(q=>[q[0],xy(q[2])]));
    f('.e1',N.map(q=>[q[0],xy(entre(q[1],q[2],.5))]));f('.e2',N.map(q=>[q[0],xy(entre(q[2],pt,.5))]));f.pas('.n1',T,22);f.pas('.n2',T,22);
    f('.sg',[[4.6,{x:0}],[4.8,{x:w}],[7.4,{x:w}],[7.6,{x:w*2}]]);f('.ar',[[0,{x:p3[0],y:p3[1],o:0,s:.3}],[10.9,{o:0,s:.3}],[11.5,{o:1,s:1}]]);
    f.doigt([{t:1.6,...xy(p0),h:1.4,x2:p1[0],y2:p1[1]},{t:4.55,x:18+w*1.5,y:h+29},{t:7.35,x:18+w*2.5,y:h+29},{t:8.4,...xy(p2),h:1.2,x2:p3[0],y2:p3[1]},{t:10.6,...xy(p3),h:.8}]);}};};

SCENES.reperage=()=>{const LO=[459,171,425,367,148,315,350,201,286],PA=[5,3,5,4,3,4,4,3,4],cw=(W-36-44)/9,x0=62,cx=i=>x0+cw*i+cw/2;
  return {h:436,T:11,fixe:6.5,alt:tt('Du parcours entier vu de dessus, on descend sur un trou en touchant son numéro.'),
  html:FEN(0,0,W,300,`<div class="vu" style="left:0;top:0;width:${W}px;height:424px;transform-origin:130px 110px"><img src="${IMG}parcours.jpg" width="224" height="300" style="left:46px" alt=""></div>`+B(0,0,W,300,'tr','opacity:0',`<div class="tm" style="left:0;top:0">${TROU}${DRAP(...PIN)}</div>`))+L(0,300,W,IK)
   +B(0,301,W,135,'t1','',DBL(18,12,W-36)+[[tt('Trou'),PA.map((_,i)=>i+1),IK],[tt('Par'),PA,MU],[u(),LO.map(v=>n(v)),MU]].map(([t,v,c],r)=>CAP(18,25+r*33,t,{s:9,k:.1})+v.map((k,i)=>X(cx(i),24+r*33,k,{m:1,c,s:r===2?10.5:12,w:r?500:600})).join('')+(r<2?L(18,46+r*33,W-36):'')).join('')+DBL(18,116,W-36)+B(cx(3)-cw/2,14,cw+1,104,'c4',`border:2px solid ${IK};opacity:0`))
   +B(0,301,W,135,'t2','opacity:0',X(18,18,n(367),{s:58,l:.9})+X(128,46,u(),{s:18,c:MU})+CAP(19,82,tt('Longueur'))+CAP(W-18,30,tt('Trou {0}',4),{r:1,c:IK})+CAP(W-18,50,tt('Par {0}',4),{r:1}))+'<div class="dDo"></div>',
  film(f){f('.c4',[[2.3,{o:0}],[2.4,{o:1}]]);f('.vu',[[2.7,{s:1,o:1}],[3.5,{s:2.4,o:1}],[3.8,{s:2.8,o:0}],[8.9,{s:2.8,o:0}],[9.2,{s:2.4,o:1}],[9.9,{s:1}]]);f('.tr',[[3.3,{o:0,s:.8}],[3.8,{o:1,s:1}],[8.8,{o:1,s:1}],[9.2,{o:0,s:.8}]]);
    f('.tm',[[4.4,{y:0}],[6.2,{y:-(HT-300)}],[6.8,{y:-(HT-300)}],[8.4,{y:0}]]);f('.t1',[[2.8,{o:1}],[3.1,{o:0}],[9,{o:0}],[9.4,{o:1}]]);f('.t2',[[3.1,{o:0}],[3.5,{o:1}],[8.8,{o:1}],[9.1,{o:0}]]);
    f.doigt([{t:2.2,x:cx(3),y:333},{t:4.6,x:240,y:200,h:1.2,y2:100}]);}};};

SCENES.style=()=>{const S=[['sauge',tt('Sauge complet')],['carnet',tt('Carnet de parcours')],['lisere',tt('Liseré aquarelle')],['talus',tt('Talus et lèvres')]],w=134,h=97,X0=i=>18+(i%2)*147,Y0=i=>18+(i>>1)*142;
  return {h:302,T:9.6,fixe:3,alt:tt('Les quatre styles de carte, choisis l’un après l’autre.'),
  html:S.map(([k,t],i)=>`<img src="img/styles/${k}.jpg" width="${w}" height="${h}" alt="" style="left:${X0(i)}px;top:${Y0(i)}px">`+X(X0(i),Y0(i)+h+9,t,{f:1,s:15})).join('')
   +B(X0(0)-1,Y0(0)-1,w+2,h+2,'cd',`border:2px solid ${IK}`,B(6,6,9,9,'',`background:${AC}`))+'<div class="dDo"></div>',
  film(f){const o=[0,1,3,2,0],t=[0,2,4,6,8],K=[];o.forEach((i,j)=>{const v={x:X0(i)-X0(0),y:Y0(i)-Y0(0)};K.push([t[j]+(j?.12:0),v],[Math.min(9.6,(t[j+1]||9.55)),v]);});f('.cd',K);f.doigt([1,2,3,4].map(j=>({t:t[j],x:X0(o[j])+70,y:Y0(o[j])+50})));}};};

SCENES.quitter=()=>{const mot=(t,cl,y,on)=>B(0,y,W,44,cl,'',B(on?26:27,on?18:19,on?9:7,on?9:7,'',on?`border-radius:50%;background:${AC}`:`border-radius:50%;background:${PP};border:1px solid ${IK}`)+X(52,4,t,{f:1,s:30}));
  return {h:420,T:12,fixe:7,alt:tt('« Menu principal » ramène à l’accueil. Le point « Reprendre » descend la ligne ; le toucher rouvre la partie au même trou.'),
  html:FEN(0,0,W,300,`<div style="left:0;top:${BAS}px">${TROU}${TRAIT(TEE,BAL,'')}${POINT(...BAL,1,'',1)}${P0('',JOUEUR,...BAL)}${DRAP(...PIN)}</div>`)+TAG(12,10,[tt('Trou {0}',4),tt('Par {0}',4),GPS()])+PLUS()+PANNEAU(300,120,[n(metres(BAL,PIN))])
   +B(0,0,W,420,'me','opacity:0;background:rgba(236,228,210,.82)',B(18,140,W-36,138,'',`background:${PP};border:1px solid ${IK}`,[[tt('Menu principal'),IK],[tt('Abandonner'),'#b0281e'],[tt('Retour à la partie'),IK]].map(([t,c],i)=>CAP(22,17+i*46,t,{c,s:11})+(i?L(0,i*46,W-38):'')).join('')))
   +B(0,0,W,420,'ac',`opacity:0;background:${PP}`,V(30,20,400,IK)+B(0,0,W,60,'rp','',B(26,18,9,9,'pt',`border-radius:50%;background:${AC}`)+B(0,0,W,60,'rm','',X(52,4,tt('Reprendre'),{f:1,s:30})+CAP(52,42,`Le Phare · ${tt('Trou {0}',4)}`)))+mot(tt('Les parcours'),'lp',160)+mot(tt('Découvrir'),'de',290))+'<div class="dDo"></div>',
  film(f){f.vu('.me',[[1.4,3.05]],.12);f('.ac',[[3.12,{o:0}],[3.35,{o:1}],[9.3,{o:1}],[9.7,{o:0}]]);f('.rp',[[3.6,{y:0}],[5.3,{y:120}]]);f('.rm',[[5.2,{o:0,x:-8}],[5.6,{o:1,x:0}]]);f('.lp',[[3.6,{y:0}],[5.3,{y:60}]]);f('.de',[[3.6,{y:0}],[5.3,{y:20}]]);
    f.doigt([{t:1.2,x:W-29,y:27},{t:3,x:130,y:164},{t:9.1,x:110,y:144}]);}};};

/* 3 · Statistiques */
SCENES.resume=()=>{const R=[[tt('Fairways touchés'),tt('{0} %',66)],[tt('Greens en régulation'),tt('{0} %',34)],[tt('Putts par trou'),TeeL.dec('1.6')],[tt('Pars sauvés'),tt('{0} %',39)],[tt('Drive moyen'),TeeU.f(218)],[tt('Plus long drive'),TeeU.f(327)],[tt('Pénalités par partie'),TeeL.dec('1.1')]],A=[28,64],F=[150,56],G=[262,58],H=[272,66],r=34;
  return {h:126+7*r+22,T:12,fixe:10.5,alt:tt('Un trou se joue en haut ; chaque statistique s’allume au moment où elle compte.'),
  html:`<svg width="${W}" height="118" style="left:0;top:0"><path d="M78 40C120 22 190 30 222 40c14 6 10 34-6 38-40 8-100 12-136 2-20-6-18-32-2-40z" fill="#d5dabf"/><ellipse cx="270" cy="62" rx="27" ry="24" fill="#b6c8a5" stroke="#7d9a72"/><rect x="18" y="54" width="20" height="20" fill="#d5dabf" stroke="#7d9a72" stroke-width=".8"/><path d="M28 64 150 56l112 2" fill="none" stroke="${IK}" stroke-dasharray="1.5 4"/></svg>`
   +DRAP(...H)+P0('ba',BALLE)+DBL(18,120,W-36)+R.map(([a,b],i)=>B(18,126+i*r,W-36,r-1,'r'+i,'opacity:.42',X(0,9,a)+`<div style="right:0;top:9px;font-size:13px;line-height:1.2;font-weight:600;white-space:nowrap">${b}</div>`)+(i<6?L(18,125+(i+1)*r,W-36):'')).join('')+DBL(18,126+7*r,W-36),
  film(f){f('.ba',[[0,{...xy(A),s:1,o:1}],...vol(A,F,.8,1.1,0),[3.4,xy(F)],...vol(F,G,3.6,1,0),[6,xy(G)],[6.9,xy([270,63])],[7.6,xy([270,63])],[8,{...xy(H),o:1}],[8.1,{o:0}]]);
    const al=(i,a,b)=>f('.r'+i,[[a,{o:.42}],[a+.25,{o:1}],[b,{o:1}],[b+.3,{o:.42}],[9.2,{o:.42}],[9.5,{o:1}]]);al(0,2,3.4);al(4,2,3.4);al(5,2,3.4);al(1,4.7,6);al(2,6,8.4);al(3,6.9,8.4);f('.r6',[[9.2,{o:.42}],[9.5,{o:1}]]);}};};

SCENES.clubs=()=>{const C=[[tt('Driver'),223],[tt('Bois 3'),195],[tt('Fer 5'),155],[tt('Fer 7'),139],[tt('Fer 9'),122],['Pitching wedge',106]],y=v=>40+(230-v)*2.35,un=n(1000)/1000,CO=[190,201,196,186,199,194,198];
  return {h:372,T:11,fixe:8.4,alt:tt('Les coups d’un club tombent sur la règle, leur moyenne se pose, et l’écart trop grand entre deux clubs s’allume.'),
  html:V(66,24,336,IK)+Array.from({length:16},(_,i)=>100+i*10).filter(g=>g/un>=100&&g/un<=232).map(g=>L(g%50?60:54,y(g/un),g%50?6:12,g%50?MU:IK)+(g%50?'':X(46,y(g/un)-7,g,{r:1,s:11,c:MU}))).join('')
   +C.map(([t,v],i)=>B(0,y(v)-9,W,18,'c'+i,'',L(66,9,16,IK)+X(90,1,t,{s:12.5})+X(W-18,1,TeeU.f(v),{r:1,s:12.5,w:600}))).join('')
   +CO.map((v,i)=>P0('b'+i,BALLE,66,y(v))).join('')
   +[[195,155,'k0'],[223,195,'k1']].map(([a,b,cl])=>B(64,y(a),5,y(b)-y(a),cl,`background:${AC};transform-origin:top`)+CAP(90,(y(a)+y(b))/2-6,`${tt('écart')} ${n(a-b)} ${u()}`,{c:'#b0281e',s:9.5,cl:cl+'t'})).join(''),
  film(f){f('.c1',[[4.3,{o:0}],[4.7,{o:1}]]);CO.forEach((v,i)=>f('.b'+i,[[0,{o:0,x:150-i*8,y:-60}],[1+i*.38,{o:0,x:150-i*8,y:-60}],[1.1+i*.38,{o:1}],[1.5+i*.38,{x:0,y:0}],[4.1,{o:1,x:0,y:0}],[4.5,{o:0,y:y(195)-y(v)}]]));
    f('.k0',[[5.4,{sy:0}],[5.9,{sy:1}]]);f('.k0t',[[5.8,{o:0}],[6.1,{o:1}]]);f('.k1',[[6.2,{sy:0}],[6.7,{sy:1}]]);f('.k1t',[[6.6,{o:0}],[6.9,{o:1}]]);}};};

SCENES.choisir=()=>{const G=['DR','B3','B5','B7','H3','H4','H5','F4','F5','F6','F7','F8','F9','PW','GW','SW','LW','PT'],cw=(W-36)/6,y0=276;
  return {h:430,T:9.4,fixe:5,alt:tt('Un coup est touché sur la carte, la grille des clubs s’ouvre, le club est choisi.'),
  html:FEN(0,0,W,430,`<div class="cam" style="left:0;top:0">${TROU}${TRAIT(TEE,BAL,'')}${POINT(...BAL,1,'p1',1)}<div class="dSe se" style="left:${BAL[0]-13}px;top:${BAL[1]-13}px"></div>${DRAP(...PIN)}</div>`)
   +P0('cl',`<div class="dEt" style="padding:0 8px;height:22px;line-height:20px">DR</div>`,BAL[0]-2,BAL[1])
   +B(0,y0-26,W,180,'fe',`background:${PP};border-top:1px solid ${IK}`,CAP(18,14,`${tt('Coup {0}',1)} · ${TeeU.f(207)}`,{c:IK})+B(18,40,W-36,102,'',`border:1px solid ${IK}`)+G.map((c,i)=>X(18+cw*(i%6)+cw/2,49+34*(i/6|0),c==='DR'||c==='PT'?c:court(c),{m:1,s:12})).join('')+[1,2].map(i=>L(18,40+34*i,W-36)).join('')+[1,2,3,4,5].map(i=>V(18+cw*i,40,102)).join('')+B(18,40,cw+1,35,'dr',`border:2px solid ${IK};opacity:0`))+'<div class="dDo"></div>',
  film(f){f('.se',[[1.3,{o:0,s:.6}],[1.55,{o:1,s:1}],[6.1,{o:1}],[6.3,{o:0}]]);f('.fe',[[1.6,{y:190}],[2.1,{y:0}],[5.8,{y:0}],[6.3,{y:190}]]);f('.dr',[[3.55,{o:0}],[3.6,{o:1}]]);f('.cl',[[6.2,{o:0}],[6.5,{o:1}]]);f.doigt([{t:1.3,...xy(BAL)},{t:3.5,x:18+cw/2,y:y0+31}]);}};};

SCENES.trous=()=>{const D=[[165,214,1],[158,190,1],[171,204,1],[132,206,0],[186,196,0],[163,232,1]],k=.62,w=150,cw=(W-36)/9;
  const R=[[tt('Par'),'4'],[tt('Moyenne'),TeeL.dec('4.7')],[tt('Meilleur'),'3'],[tt('Fairway'),tt('{0} sur {1}',4,6)],[tt('Green en rég.'),tt('{0} sur {1}',2,6)],[tt('Putts'),TeeL.dec('1.8')],[tt('Drive'),TeeU.f(210)]];
  return {h:388,T:9.6,fixe:7,alt:tt('Un trou est choisi ; ses coups de départ apparaissent un par un sur la carte, à côté de vos moyennes.'),
  html:B(18,18,W-36,60,'',`border:1px solid ${IK}`)+Array.from({length:18},(_,i)=>X(18+cw*(i%9)+cw/2,26+30*(i/9|0),i+1,{m:1,s:12,c:MU})).join('')+L(18,48,W-36)+B(18,18,cw+1,31,'cu',`border:2px solid ${IK}`)
   +FEN(18,92,w-6,262,`<div style="left:-4px;top:-2px;width:${W}px;height:${HT}px;transform:scale(${k});transform-origin:0 0">${TROU}${DRAP(...PIN)}${D.map(([x,y,f],i)=>P0('d'+i,`<div style="left:-6px;top:-6px;width:12px;height:12px;border-radius:50%;background:${f?IK:AC}"></div>`,x,y)).join('')}</div>`,'ca',`border:1px solid ${IK}`)
   +B(174,92,W-192,262,'ta','',R.map(([a,b],i)=>`<div style="left:0;right:0;top:${i*37}px;height:37px;border-bottom:1px solid ${LN}">${CAP(0,13,a,{s:8,k:0})}<div style="right:0;top:11px;font-size:12px;line-height:1.2;font-weight:600;white-space:nowrap;background:${PP};padding-left:4px">${b}</div></div>`).join('')+`<div style="left:0;right:0;top:0;height:1px;background:${IK}"></div>`)
   +B(18,364,8,8,'',`border-radius:50%;background:${IK}`)+CAP(32,363,tt('Fairway'),{s:9,k:.1})+B(110,364,8,8,'',`border-radius:50%;background:${AC}`)+CAP(124,363,tt('à côté'),{s:9,k:.1})+'<div class="dDo"></div>',
  film(f){f('.cu',[[.95,{x:0}],[1.2,{x:cw*3}]]);f('.ca',[[1.2,{o:0}],[1.6,{o:1}]]);f('.ta',[[1.2,{o:0}],[1.6,{o:1}]]);D.forEach((_,i)=>f('.d'+i,[[2.6+i*.45,{o:0,s:2.2}],[2.95+i*.45,{o:1,s:1}]]));f.doigt([{t:.9,x:18+cw*3.5,y:33}]);}};};

SCENES.evolution=()=>{const V9=[9,5,7,4,2,9,4,4,7],px=i=>52+i*30,py=v=>40+(10-v)*13.5,moy=V9.map((_,i)=>{const a=V9.slice(Math.max(0,i-4),i+1);return a.reduce((x,y)=>x+y)/a.length;}),d=A=>A.map((v,i)=>`${i?'L':'M'}${px(i)} ${py(v)}`).join('');
  const R=[[tt('Meilleure carte {0} trous',18),'+4'],[tt('Plus long drive'),TeeU.f(327)],[tt('Birdies ou mieux'),'22'],[tt('Plus long putt rentré'),TeeU.f(10)]];
  return {h:356,T:10,fixe:8,alt:tt('La courbe de l’écart au par se trace partie après partie, puis les records s’inscrivent.'),
  html:CAP(18,14,tt('Écart au par · 18 trous'),{s:9.5})+[10,5,0].map(v=>L(48,py(v),W-66)+X(38,py(v)-7,(v?'+':'')+v,{r:1,s:10.5,c:MU})).join('')
   +`<svg width="${W}" height="190" style="left:0;top:0" fill="none"><path class="a" pathLength="1" stroke-dasharray="1" d="${d(V9)}" stroke="#8f897b"/><path class="b" pathLength="1" stroke-dasharray="1" d="${d(moy)}" stroke="${IK}" stroke-width="2"/>${V9.map((v,i)=>`<rect class="q${i}" x="${px(i)-3}" y="${py(v)-3}" width="6" height="6" fill="${i===8?AC:MU}"/>`).join('')}</svg>`
   +B(18,187,6,6,'',`background:${MU}`)+CAP(30,185,tt('Partie'),{s:9,k:.1})+L(98,190,14,IK,2)+CAP(118,185,tt('Moyenne sur 5'),{s:9,k:.1})
   +DBL(18,206,W-36)+R.map(([a,b],i)=>B(18,210+i*34,W-36,34,'r'+i,'',X(0,10,a,{s:12.5})+`<div style="right:0;top:10px;font-size:12.5px;line-height:1.2;font-weight:600;white-space:nowrap">${b}</div>`+(i<3?L(0,33,W-36):''))).join('')+DBL(18,346,W-36),
  film(f){f('.a',[[.7,{strokeDashoffset:1}],[3.6,{strokeDashoffset:0}]]);f('.b',[[3.7,{strokeDashoffset:1}],[5.3,{strokeDashoffset:0}]]);V9.forEach((_,i)=>f('.q'+i,[[.65+i*.36,{o:0}],[.75+i*.36,{o:1}]]));R.forEach((_,i)=>f('.r'+i,[[5.5+i*.35,{o:0,x:-8}],[5.9+i*.35,{o:1,x:0}]]));}};};

/* 4 · Fast play */
SCENES.verrou=()=>{const m=pasA(1.4,6.4,18),v=m.map(([,k])=>n(237-83*k));
  return {h:330,T:9,fixe:5,alt:tt('L’écran verrouillé de l’iPhone : la distance au drapeau descend pendant que le joueur marche.'),
  html:B(0,0,W,330,'','background:linear-gradient(#33506f,#4c6c83)',X(W/2,34,'10:24',{m:1,s:62,c:'#f3efe4',f:1,l:1})
    +B(12,176,W-24,118,'','background:#2b2a26;border-radius:26px;overflow:hidden',NB(20,18,v,'nb',{s:52,h:48,w:104,c:'#f3efe4'})+X(118,45,u(),{s:17,c:'#b9b2a2'})+CAP(20,86,tt('au drapeau'),{c:'#b9b2a2',s:9})+V(170,18,82,'rgba(243,239,228,.28)')
     +X(186,16,'1',{s:22,c:'#f3efe4'})+CAP(186,42,tt('Coups'),{c:'#b9b2a2',s:9})+X(186,60,`${TeeU.v(12)}<span style="font-size:10px;color:#b9b2a2;margin-left:4px;text-transform:uppercase">${TeeU.uv}</span>`,{s:22,c:'#f3efe4'})+CAP(186,86,tt('Vent de face'),{c:'#b9b2a2',s:8.5,k:.08}))),
  film(f){f.pas('.nb',m.map(e=>e[0]),48);}};};

/* 5 · Espace membre */
SCENES.sans=()=>{const o='<svg width="14" height="11" viewBox="0 0 14 11" fill="none" stroke="#2b2a26" stroke-width="1.7"><path d="m1 5.5 4 4L13 1"/></svg>',R=[[tt('Tous les parcours'),o,o,o],[tt('Jouer et marquer ses coups'),o,o,o],[tt('Mesurer, repérer'),o,o,o],[tt('Carte de score'),o,o,o],[tt('Parties gardées'),tt('24 h'),o,o],[tt('Signaler un défaut'),'',o,o],[tt('Club de chaque coup'),'','',o],[tt('Statistiques complètes'),'','',o]],x=[196,238,284],r=34;
  return {h:64+R.length*r+16,T:11,fixe:9,alt:tt('Ce qui est ouvert sans compte, avec un compte, et avec l’abonnement.'),
  html:[tt('Sans compte'),tt('Membre'),tt('Abonné')].map((t,i)=>`<div style="left:${x[i]-24}px;top:14px;width:48px;text-align:center;font-size:${t.length>8&&!t.includes(' ')?7.6:8.5}px;line-height:1.35;letter-spacing:${t.length>8&&!t.includes(' ')?0:.03}em;text-transform:uppercase;color:${MU}">${t}</div>`).join('')+DBL(18,48,W-36)
   +R.map(([t,...c],i)=>B(0,54+i*r,W,r,'','',`<div style="left:18px;top:0;width:148px;height:${r}px;display:flex;align-items:center;font-size:11.5px;line-height:1.2">${t}</div>`+c.map((v,j)=>v?`<div class="c${j} i${i}" style="left:${x[j]-20}px;top:0;width:40px;height:${r}px;display:flex;align-items:center;justify-content:center;font-size:11px;white-space:nowrap">${v.replace('<svg','<svg style="position:static"')}</div>`:B(x[j]-4,r/2,8,1,'',`background:${LN}`)).join('')+(i<R.length-1?L(18,r-1,W-36):''))).join('')+DBL(18,54+R.length*r,W-36)
   +B(x[0]-24,8,48,54+R.length*r,'cd',`border:2px solid ${AC};opacity:0`),
  film(f){for(let j=0;j<3;j++)for(let i=0;i<R.length;i++)if(R[i][j+1])f(`.c${j}.i${i}`,[[.8+j*2.7+i*.2,{o:0,s:.6}],[1.05+j*2.7+i*.2,{o:1,s:1}]]);f('.cd',[[.5,{o:0,x:0}],[.8,{o:1}],[3.2,{x:0}],[3.5,{x:x[1]-x[0]}],[5.9,{x:x[1]-x[0]}],[6.2,{x:x[2]-x[0]}],[8.7,{o:1}],[9,{o:0}]]);}};};

SCENES.devenir=()=>{const M='nora@exemple.fr',C='481926',P='Nora',cw=40,lettres=(s,cl)=>[...s].map((c,i)=>`<span class="${cl}${i}">${c}</span>`).join('');
  return {h:300,T:12.4,fixe:6.4,alt:tt('Une adresse e-mail, un code à six chiffres, un pseudo : le compte est ouvert et la partie est gardée.'),
  html:B(0,0,W,300,'s1','',CAP(18,56,tt('E-mail'))+B(18,76,W-36,48,'',`border:1px solid ${IK}`,X(14,15,lettres(M,'m'),{s:14}))+BTN(18,136,W-36,46,tt('Recevoir le code'),1))
   +B(0,0,W,300,'s2','opacity:0',X(18,56,tt('Code envoyé'),{s:18})+[...C].map((c,i)=>B(18+i*48,94,cw,48,'',`border:1px solid ${IK};background:rgba(43,42,38,.06)`,X(14.5,14,c,{s:18,cl:'k'+i}))).join(''))
   +B(0,0,W,300,'s3','opacity:0',X(18,56,tt('Pseudo'),{s:18})+B(18,94,W-36,48,'',`border:1px solid ${IK}`,X(14,15,lettres(P,'p'),{s:14}))+BTN(18,154,W-36,46,tt('Enregistrer'),1))
   +B(0,0,W,300,'s4','opacity:0',X(18,40,tt('Historique des parties'),{s:16})+DBL(18,78,W-36)+B(18,84,W-36,44,'li','',X(0,14,tt('21 déc.'))+X(92,14,'Le Phare')+`<div style="right:0;top:14px;font-weight:600;font-size:13px;line-height:1.2">76</div>`)+DBL(18,130,W-36))+'<div class="dDo"></div>',
  film(f){[...M].forEach((_,i)=>f('.m'+i,[[.8+i*.1,{o:0}],[.81+i*.1,{o:1}]]));f('.s1',[[3.3,{o:1}],[3.6,{o:0}]]);f('.s2',[[3.6,{o:0}],[3.9,{o:1}],[6.5,{o:1}],[6.8,{o:0}]]);[...C].forEach((_,i)=>f('.k'+i,[[4.4+i*.26,{o:0}],[4.42+i*.26,{o:1}]]));
    f('.s3',[[6.8,{o:0}],[7.1,{o:1}],[9.4,{o:1}],[9.7,{o:0}]]);[...P].forEach((_,i)=>f('.p'+i,[[7.5+i*.16,{o:0}],[7.51+i*.16,{o:1}]]));f('.s4',[[9.7,{o:0}],[10,{o:1}]]);f('.li',[[10.1,{o:0,x:-10}],[10.6,{o:1,x:0}]]);f.doigt([{t:3,x:158,y:160},{t:9.1,x:158,y:178}]);}};};

SCENES.historique=()=>{const R=[[tt('18 déc.'),'Le Phare',76],[tt('11 déc.'),'Chiberta',74],[tt('4 déc.'),'Le Phare',73],[tt('27 nov.'),'Le Phare',78]],H=[[1,4,['DR','F5','PW','PT']],[2,4,['H4','SW','PT','PT']],[3,6,['B3','B3','GW','SW','PT','PT']],[4,4,['DR','F7','PT','PT']]],PO=[TEE,BAL,[126,58],[129,47],PIN];
  return {h:400,T:12,fixe:9.6,alt:tt('Une partie s’ouvre depuis l’historique, puis un trou se rejoue sur la carte, coup après coup.'),
  html:B(0,0,W,400,'a','',CAP(18,20,tt('Historique des parties'))+DBL(18,46,W-36)+R.map(([d,p,s],i)=>B(18,52+i*46,W-36,46,'','',X(0,15,d,{c:MU})+X(82,15,p)+X(W-70,15,s,{w:600,r:1,st:`right:${40}px;`})+B(W-46,16,9,14,'','',CHV)+(i<3?L(0,45,W-36):''))).join('')+DBL(18,238,W-36))
   +B(0,0,W,400,'b','opacity:0',CAP(18,20,'Le Phare')+CAP(W-18,20,tt('18 déc.'),{r:1})+X(18,48,'76',{s:62,l:1})+X(100,86,'+7',{s:15,c:'#b0281e',w:600})+L(18,122,W-36)+H.map(([t,s,c],i)=>B(18,122+i*62,W-36,62,'','',X(0,22,t,{c:MU})+X(30,22,s,{w:600})+c.map((k,j)=>`<div style="left:${58+j*37}px;top:14px;width:32px;height:32px;border:1px solid ${IK};border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600">${court(k)}</div>`).join('')+(i<3?L(0,61,W-36):''))).join(''))
   +B(0,0,W,400,'c',`opacity:0;background:${PP}`,`<div style="left:0;top:${BAS}px">${TROU}${PO.slice(1).map((p,i)=>TRAIT(PO[i],p,'t'+i)).join('')}${DRAP(...PIN)}${POINT(...PO[1],1,'q0',1)}${POINT(...PO[2],2,'q1',1)}${P0('ba',BALLE)}</div>`+TAG(12,12,[tt('Trou {0}',4),tt('Par {0}',4)])+PLUS(12,CROIX))+'<div class="dDo"></div>',
  film(f){f('.a',[[2,{o:1}],[2.3,{o:0}]]);f('.b',[[2.3,{o:0}],[2.6,{o:1}],[5,{o:1}],[5.3,{o:0}]]);f('.c',[[5.2,{o:0}],[5.6,{o:1}]]);
    f('.ba',[[0,{...xy(PO[0]),s:1,o:1}],...vol(PO[0],PO[1],6.2,1,0),...vol(PO[1],PO[2],7.7,.8,0),[9,xy(PO[2])],[9.4,xy(PO[3])],[9.9,xy(PO[3])],[10.2,xy(PO[4])],[10.3,{o:0}]]);[[6.2,1],[7.7,.8],[9,.4],[9.9,.3]].forEach(([t,d],i)=>f('.t'+i,[[t-.01,{o:0,strokeDashoffset:1}],[t,{o:1}],[t+d,{strokeDashoffset:0}]]));f('.q0',[[7.1,{o:0}],[7.3,{o:1}]]);f('.q1',[[8.5,{o:0}],[8.7,{o:1}]]);
    f.doigt([{t:1.7,x:140,y:76},{t:4.7,x:60,y:340}]);}};};

SCENES.ameliorer=()=>{const M=tt('Trou 12 : le bunker de droite a disparu.').split(' ');
  return {h:316,T:9,fixe:3.9,alt:tt('Un défaut de carte est écrit puis envoyé.'),
  html:X(18,24,tt('Signaler un problème'),{s:17})+B(18,60,W-36,112,'',`border:2px solid ${IK}`,`<div style="left:12px;top:12px;width:${W-64}px;font-size:14px;line-height:1.5">${M.map((m,i)=>`<span class="w${i}">${m} </span>`).join('')}</div>`)+BTN(18,188,W-36,46,tt('Envoyer'),1)+X(18,254,tt('Merci, c’est envoyé.'),{c:'#b0281e',cl:'ok',w:600})+'<div class="dDo"></div>',
  film(f){M.forEach((_,i)=>f('.w'+i,[[.9+i*.28,{o:0}],[1+i*.28,{o:1}]]));f('.ok',[[4.9,{o:0}],[5.2,{o:1}]]);f.doigt([{t:4.5,x:158,y:211}]);}};};

SCENES.drapeau=()=>{const h=285,N=[128,214],pr=['±6,0','±4,2','±3,1','±2,6'].map(v=>TeeL.dec(v.replace(',','.')));
  return {h:h+150,T:15,fixe:7.4,alt:tt('Au drapeau du jour, le téléphone relève sa position, le relevé est envoyé et validé, puis le drapeau se déplace pour tous les joueurs.'),
  html:FEN(0,0,W,h,`<img src="${IMG}green.jpg" width="${W}" height="${h}" alt=""><svg width="${W}" height="${h}" style="left:0;top:0;overflow:visible"><path class="arc" pathLength="1" stroke-dasharray="1" d="M${VPX[0]} ${VPX[1]}Q130 180 ${N[0]} ${N[1]}" fill="none" stroke="${AC}" stroke-width="1.6"/><circle class="tour" cx="${N[0]}" cy="${N[1]}" r="24" fill="none" stroke="${AC}" stroke-width="2.5" pathLength="1" stroke-dasharray="1" transform="rotate(-90 ${N[0]} ${N[1]})"/></svg>`+P0('jo',JOUEUR)+DRAP(...VPX,'dr'))
   +TAG(12,10,[tt('Trou {0}',4),tt('Drapeau')])+B(0,h,W,150,'',`background:${PP};border-top:1px solid ${IK}`)
   +B(0,h,W,150,'e1','',CAP(18,28,tt('Drapeau du jour'),{c:IK})+BTN(18,84,W-36,46,tt('Placer le drapeau'),1))
   +B(0,h,W,150,'e2','opacity:0',NB(18,18,pr.map(v=>v+`<span style="font-size:14px;letter-spacing:0;color:${MU};margin-left:7px">m</span>`),'pr',{s:28,h:32,w:150,c:IK})+CAP(18,56,tt('Précision'),{s:9})+NB(W-62,20,['20 s','15 s','10 s','5 s','0 s'],'se',{s:14,h:20,w:50,c:IK})+BTN(18,84,W-36,46,tt('Envoyer'),1,'en'))
   +B(0,h,W,150,'e3','opacity:0',CAP(18,28,tt('Envoyé'),{c:IK,s:12})+X(18,56,tt('Réponse dans Mes relevés.'),{c:MU}))
   +B(0,h,W,150,'e4','opacity:0',`<div style="left:18px;top:24px;background:${IK};color:${PP};font-size:10px;letter-spacing:.16em;line-height:1;padding:7px 9px;text-transform:uppercase">${tt('Validé')}</div>`+`<div style="left:18px;top:64px;width:${W-36}px;font-size:13px;line-height:1.5">${tt('Le drapeau bouge pour tous les joueurs.')}</div>`)+'<div class="dDo"></div>',
  film(f){f('.jo',[[0,xy([196,250])],[.8,xy([196,250])],[2.2,xy(N)]]);f('.e1',[[3,{o:1}],[3.2,{o:0}]]);f('.e2',[[3.2,{o:0}],[3.4,{o:1}],[8.3,{o:1}],[8.5,{o:0}]]);f('.e3',[[8.5,{o:0}],[8.7,{o:1}],[10.4,{o:1}],[10.6,{o:0}]]);f('.e4',[[10.6,{o:0}],[10.9,{o:1}]]);
    f('.tour',[[3.39,{o:0,strokeDashoffset:1}],[3.4,{o:1}],[7,{strokeDashoffset:0}],[10.8,{o:1}],[11.1,{o:0}]]);f('.en',[[3.4,{o:.3}],[7,{o:.3}],[7.2,{o:1}]]);f.pas('.pr',[3.4,4.4,5.4,6.6],32);f.pas('.se',[3.4,4.3,5.2,6.1,7],20);
    f('.arc',[[11.1,{strokeDashoffset:1}],[12,{strokeDashoffset:0}],[13,{o:1}],[13.3,{o:0}]]);f('.dr',[[11.3,{x:0,y:0}],[12.2,{x:N[0]-VPX[0],y:N[1]-VPX[1]}]]);f.doigt([{t:2.9,x:158,y:h+107},{t:8,x:158,y:h+107}]);}};};

/* 6 · Réglages et sources */
SCENES.reglages=()=>{const r=54,sw=(cl,y)=>B(W-58,y+15,40,22,cl,`border:1px solid ${IK};overflow:hidden`,B(0,0,40,22,cl+'f',`background:${IK}`)+B(3,3,14,14,cl+'b',`background:${PP}`));
  return {h:58+3*r+130,T:11,fixe:3,alt:tt('Dans Mon compte, les distances passent de mètres en yards et le survol des trous s’éteint. La langue se choisit sur l’accueil.'),
  html:CAP(18,20,tt('Mon compte'))+L(18,46,W-36,IK)+X(18,64,tt('Style de la carte'))+X(W-18,64,tt('Sauge complet'),{r:1,w:600})+L(18,46+r,W-36)+`<div style="left:18px;top:${46+r}px;width:206px;height:${r}px;display:flex;align-items:center;font-size:13px;line-height:1.3">${tt('Survol au début des trous')}</div>`+sw('su',46+r)+L(18,46+r*2,W-36)
   +X(18,64+r*2,tt('Distances'))+X(W-18,64+r*2,tt('Mètres'),{r:1,w:600,cl:'m'})+X(W-18,64+r*2,tt('Yards'),{r:1,w:600,cl:'y',st:'opacity:0;'})+L(18,46+r*3,W-36,IK)
   +B(0,46+r*3+18,W,120,'','',FEN(18,0,W-36,104,NB(18,20,[367,401],'nb',{s:58})+X(128,45,'m',{s:18,c:GRIS,cl:'m'})+X(128,45,'yd',{s:18,c:GRIS,cl:'y',st:'opacity:0;'}),'',`background:${IK}`))+'<div class="dDo"></div>',
  film(f){const B2=[2.4,5];f('.m',[[B2[0],{o:1}],[B2[0]+.05,{o:0}],[B2[1],{o:0}],[B2[1]+.05,{o:1}]]);f('.y',[[B2[0],{o:0}],[B2[0]+.05,{o:1}],[B2[1],{o:1}],[B2[1]+.05,{o:0}]]);f.pas('.nb',[0,B2[0],B2[1]],52,[0,1,0]);
    f('.sub',[[7.4,{x:18}],[7.6,{x:0}],[9.4,{x:0}],[9.6,{x:18}]]);f('.suf',[[7.4,{o:1}],[7.6,{o:.35}],[9.4,{o:.35}],[9.6,{o:1}]]);f.doigt([{t:2.3,x:270,y:54+r*2.4},{t:4.9,x:270,y:54+r*2.4},{t:7.3,x:W-38,y:72+r},{t:9.3,x:W-38,y:72+r}]);}};};

SCENES.sources=()=>{const E=[tt('Le relief : relevés publics, LiDAR'),tt('Les trous : OpenStreetMap'),tt('Les bosquets : photo aérienne')],m=[[0,0],[1,1],[2,2]];
  return {h:372,T:11,fixe:9,alt:tt('La carte se construit : le relief, puis les trous, puis les bosquets.'),
  html:FEN(0,0,W,260,`<svg width="${W}" height="260" style="left:0;top:0" fill="none">
    <g class="g0" stroke="#8a8471" stroke-width="1">${[0,1,2,3,4,5,6,7].map(i=>`<path d="M-10 ${50+i*30}C60 ${20+i*30} 110 ${84+i*26} 170 ${52+i*28}S270 ${26+i*30} 330 ${66+i*26}"/>`).join('')}</g>
    <g class="g1"><path d="M120 236C108 190 120 150 138 118c10-18 18-34 42-34 26 0 34 20 26 44-10 34-30 62-34 108z" fill="#d5dabf" stroke="#8fa27d"/><ellipse cx="186" cy="54" rx="26" ry="20" fill="#b6c8a5" stroke="#5f7f57" stroke-width="1.3"/><ellipse cx="226" cy="70" rx="10" ry="7" fill="#e4dac4" stroke="#8a8471"/><rect x="134" y="240" width="24" height="16" fill="#d5dabf" stroke="#8fa27d"/><path d="M146 248C142 190 160 140 186 56" stroke="${IK}" stroke-dasharray="2 4"/></g>
    <g class="g2" fill="#bcc3b2"><path d="M60 90c14-14 34-8 32 10s8 26-4 40-34 6-32-12-8-26 4-38z"/><path d="M50 176c16-10 34 0 30 18s-10 34-26 30-18-38-4-48z"/><path d="M246 116c18-10 36 2 32 22s4 34-12 42-32-6-28-24-8-32 8-40z"/><path d="M226 196c14-8 30 0 28 16s-10 26-24 22-16-32-4-38z"/></g></svg>`+DRAP(186,58,'dr'))
   +L(0,260,W,IK)+E.map((t,i)=>B(0,268+i*32,W,32,'r'+i,'',B(18,11,9,9,'',`border:1px solid ${IK};background:${['#ece4d2','#b6c8a5','#bcc3b2'][i]}`)+X(38,8,t,{s:11}))).join(''),
  film(f){m.forEach(([i])=>{const t=.7+i*2.5;f('.g'+i,[[t,{o:0}],[t+.9,{o:1}]]);f('.r'+i,[[t,{o:0,x:-8}],[t+.5,{o:1,x:0}]]);});f('.dr',[[8,{o:0,y:-10}],[8.4,{o:1,y:0}]]);}};};

/* ---------- le film ---------- */
const CLE=['x','y','s','sx','sy'];
function film(root,T){
  const an=[];
  const f=(sel,K)=>{const e={x:0,y:0,s:1,sx:1,sy:1};let tr=false,op=false;for(const [,p] of K){if(CLE.some(c=>c in p))tr=true;if('o' in p)op=true;}
    // la première image clé donne aussi la valeur de départ de ce qui n'y est pas écrit
    const pre={};for(const [,p] of K)for(const c in p)if(!(c in pre))pre[c]=p[c];Object.assign(e,pre);
    const im=K.map(([t,p])=>{Object.assign(e,p);const k={offset:Math.min(1,Math.max(0,t/T))};if(tr)k.transform=`translate(${e.x}px,${e.y}px) scale(${e.s*e.sx},${e.s*e.sy})`;if(op)k.opacity=e.o;for(const c in e)if(!CLE.includes(c)&&c!=='o')k[c]=e[c];return k;});
    if(im[0].offset>0)im.unshift({...im[0],offset:0});if(im.at(-1).offset<1)im.push({...im.at(-1),offset:1});
    root.querySelectorAll(sel).forEach(el=>{const a=el.animate(im,{duration:T*1000,iterations:Infinity});a.pause();an.push(a);});};
  f.vu=(sel,Z,d=.25)=>{const K=[];for(const [a,b] of Z){if(a<=0)K.push([0,{o:1}]);else K.push([a,{o:0}],[a+d,{o:1}]);K.push([b,{o:1}]);if(b<T)K.push([Math.min(T,b+d),{o:0}]);}f(sel,K);};
  f.pas=(sel,ts,h,rang)=>{const K=[];ts.forEach((t,i)=>{const y=-h*(rang?rang[i]:i);if(i&&t>0)K.push([t,{y:-h*(rang?rang[i-1]:i-1)}]);K.push([t,{y}]);});f(sel,K);};
  f.doigt=(D,sel='.dDo')=>{const K=[];let pe=-9;D.forEach((d,i)=>{const {t,x,y,h=.14}=d,x2=d.x2??x,y2=d.y2??y;
      if(t-pe>1.7)K.push([t-.5,{x,y,s:1.25,o:0}],[t-.22,{o:1,s:1.1}]);else K.push([t-.2,{x,y,s:1.1}]);
      K.push([t,{x,y,s:.82}],[t+h,{x:x2,y:y2,s:.82}]);pe=t+h+.14;K.push([pe,{s:1.1}]);
      const s=D[i+1];if(!s||s.t-pe>1.7)K.push([pe+.3,{o:0,s:1.25}]);});f(sel,K);};
  return {f,an};}

// pose une scène dans « ou » ; rend de quoi la lancer, l'arrêter et l'enlever
export function poser(ou,nom,calme){
  const s=SCENES[nom]&&SCENES[nom]();if(!s)return null;
  ou.innerHTML=`<div class="dS" role="img" aria-label="${s.alt.replace(/"/g,'&quot;')}"><div class="dSi" aria-hidden="true" style="height:${s.h}px">${s.html}<div class="dVo"></div></div></div>`;
  const cadre=ou.firstChild,dedans=cadre.firstChild,taille=()=>{const k=cadre.clientWidth/W;dedans.style.transform=k===1?'':`scale(${k})`;cadre.style.height=s.h*k+2+'px';};
  taille();const ro=window.ResizeObserver?new ResizeObserver(taille):null;if(ro)ro.observe(ou);
  if(!dedans.animate)return {jouer(){},arreter(){},enlever(){ro&&ro.disconnect();ou.innerHTML='';}};
  const {f,an}=film(dedans,s.T);s.film(f);f('.dVo',[[0,{o:1}],[.35,{o:0}],[s.T-.45,{o:0}],[s.T-.05,{o:1}]]);
  const aller=t=>an.forEach(a=>{a.currentTime=t*1000;});aller(calme?s.fixe:0);
  return {duree:s.T,aller,jouer(){if(!calme)an.forEach(a=>a.play());},arreter(){an.forEach(a=>a.pause());},enlever(){an.forEach(a=>a.cancel());ro&&ro.disconnect();ou.innerHTML='';}};}

export const CSS=`.dS{position:relative;overflow:hidden;border:1px solid var(--ik);background:var(--pp);box-sizing:border-box;-webkit-user-select:none;user-select:none}
.dSi{position:absolute;left:0;top:0;width:${W}px;transform-origin:0 0;overflow:hidden;font-family:"IBM Plex Mono",monospace;font-weight:500;color:${IK};line-height:1.2}
.dSi div,.dSi svg,.dSi img{position:absolute;box-sizing:border-box}.dSi img{display:block;max-width:none}
.dSi .dTag{display:flex;height:34px;border:1px solid ${IK};background:${PP}}.dSi .dTag span{display:flex;align-items:center;padding:0 10px;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:${MU};white-space:nowrap}.dSi .dTag span+span{border-left:1px solid ${IK}}
.dSi .dTag b{width:9px;height:9px;margin-right:6px;border-radius:50%;border:1.4px solid}
.dSi .dPl{display:flex;align-items:center;justify-content:center;font-size:12px;letter-spacing:.1em}.dSi .dPl svg{position:static}
.dSi .dJo{left:-10px;top:-10px;width:20px;height:20px;border-radius:50%;background:rgba(43,100,176,.22);border:1px solid rgba(43,100,176,.7)}.dSi .dJo::after{content:"";position:absolute;left:3px;top:3px;width:12px;height:12px;border-radius:50%;background:#2b64b0}
.dSi .dPr{left:-20px;top:-20px;width:40px;height:40px;border-radius:50%;background:rgba(43,100,176,.14);border:1px solid rgba(43,100,176,.5)}
.dSi .dBa{left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:#fff;border:1.2px solid ${IK}}
.dSi .dPt{width:8px;height:8px;border-radius:50%;background:${IK}}.dSi .dPt b{position:absolute;top:-5px;font:600 12px/18px "IBM Plex Mono",monospace;color:#4a463d;white-space:nowrap}
.dSi .dSe{width:26px;height:26px;border-radius:50%;border:2px solid ${AC};background:rgba(236,228,210,.5)}.dSi .dSe::after{content:"";position:absolute;left:7px;top:7px;width:8px;height:8px;border-radius:50%;background:${AC}}
.dSi .dOr{left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:${IK}}.dSi .dVi{left:-10px;top:-10px;width:20px;height:20px;border-radius:50%;border:1.4px solid ${IK};background:rgba(236,228,210,.6)}.dSi .dVi::after{content:"";position:absolute;left:7px;top:7px;width:4px;height:4px;border-radius:50%;background:${IK}}
.dSi .dLi{left:0;top:0;height:0;border-top:1.6px dotted ${IK};transform-origin:0 0}
.dSi .dEt{left:14px;top:-12px;width:62px;height:24px;overflow:hidden;border:1px solid ${IK};background:${PP};font-size:12px;line-height:22px;text-align:center}.dSi .dEt>div{left:0;right:0}
.dSi .dDo{left:-20px;top:-20px;width:40px;height:40px;border-radius:50%;background:rgba(43,42,38,.2);border:1.5px solid rgba(43,42,38,.55);opacity:0}.dSi .dDo.cl{background:rgba(236,228,210,.45);border-color:${PP}}
.dSi .dVo{inset:0;background:${PP};pointer-events:none}
.dSi g,.dSi .d{transform-box:view-box;transform-origin:0 0}`;
