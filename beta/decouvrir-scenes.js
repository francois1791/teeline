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
// Une scène montre UNE idée : un geste et ce qu'il produit. Le reste se lit dans le texte du sujet.
export const SCENES={};

/* 1 · Jouer */
SCENES.parcours=()=>{const R=44,lig=(y,t,cl,{cap,in:i=0,s,chv=1}={})=>B(0,y,W,R,cl,'',(cap?CAP(20+i,15,t,{c:IK,s:12}):X(20+i,s?6:12,t,{f:1,s:17})+(s?CAP(20+i,27,s,{s:9}):''))+(chv?B(W-29,15,9,14,'','',CHV):'')+L(20,R-1,W-40));
  return {h:R*7+14,T:7.8,fixe:5.6,alt:tt('Une région s’ouvre sur ses golfs. Une ligne glisse vers la gauche et l’étoile des favoris apparaît.'),
  html:FEN(0,7,W,R*7,
     lig(0,TeeL.nom('France'),'',{cap:1})+lig(R,TeeL.nom('Bretagne'),'',{in:14})+lig(R*2,TeeL.nom('Nouvelle-Aquitaine'),'',{in:14})
     +B(0,R*3,W,R*2,'gol','opacity:0',B(W-76,0,56,R-1,'','',`<svg width="20" height="20" viewBox="0 0 20 20" style="left:18px;top:12px"><path class="et" d="m10 1.8 2.5 5.3 5.8.7-4.3 4 1.1 5.8L10 14.7l-5.1 2.9L6 11.8l-4.3-4 5.8-.7z" fill="${PP}" stroke="${AC}" stroke-width="1.3" stroke-linejoin="round"/></svg>`)
        +lig(0,'Le Phare','ph',{in:28,s:'Biarritz',chv:0})+lig(R,'L’Impératrice','',{in:28,s:'Biarritz',chv:0}))
     +B(0,R*3,W,R*4,'aut',`background:${PP}`,lig(0,TeeL.nom('Occitanie'),'',{in:14})+lig(R,TeeL.nom('Espagne'),'',{cap:1})+lig(R*2,TeeL.nom('Allemagne'),'',{cap:1})+lig(R*3,TeeL.nom('Île Maurice'),'',{cap:1})))
   +`<style>.dSi .ph{background:${PP}}</style><div class="dDo"></div>`,
  film(f){f('.aut',[[1.3,{y:0}],[1.8,{y:R*2}]]);f('.gol',[[1.3,{o:0}],[1.7,{o:1}]]);
    f('.ph',[[3.5,{x:0}],[4.1,{x:-58}],[6.3,{x:-58}],[6.6,{x:0}]]);f('.et',[[5.15,{fill:PP}],[5.25,{fill:AC}]]);
    f.doigt([{t:1.2,x:150,y:7+R*2.5},{t:3.5,x:210,y:7+R*3.5,h:.6,x2:152},{t:5.1,x:269,y:7+R*3.5}]);}};};

SCENES.preparer=()=>{const c=[['#fff',tt('Blancs')],['#f2c230',tt('Jaunes')],['#2b6fd6',tt('Bleus')],['#d6362b',tt('Rouges')]],q=(W-136)/4,h=236,y=h+14;
  return {h:h+208,T:7,fixe:4.4,alt:tt('On choisit neuf trous, puis les repères jaunes, et « Départ » lance la partie.'),
  html:`<img src="${IMG}parcours.jpg" width="${Math.round(h*950/1271)}" height="${h}" alt="" style="left:${(W-h*950/1271)/2}px;top:4px">`+L(0,h+4,W,IK)
   +DBL(18,y,W-36)+CAP(18,y+16,tt('Trous'))+X(157,y+15,'18',{m:1})+X(252,y+15,'9',{m:1})+L(18,y+38,W-36)
   +CAP(18,y+54,tt('1er trou'))+X(157,y+53,'1',{m:1})+X(252,y+53,'10',{m:1})+L(18,y+76,W-36)
   +B(110,y+2,95,39,'t18',`border:2px solid ${IK}`)+B(110,y+40,95,39,'t1',`border:2px solid ${IK}`)
   +CAP(18,y+96,tt('Repères'))
   +c.map(([k,t],i)=>B(118+q*i,y+82,q,44,'','',B(q/2-6,6,12,12,'',`background:${k};border:1px solid ${IK}`)+CAP(0,26,t,{s:7.5,k:.04,st:`width:${q}px;text-align:center;`}))).join('')
   +B(118,y+79,q,47,'rp',`border:2px solid ${IK}`)+DBL(18,y+128,W-36)+BTN(18,y+140,W-36,42,ttc('lancer','Départ'),1,'go')+'<div class="dDo"></div>',
  film(f){f('.t18',[[1.35,{x:0}],[1.65,{x:94}]]);f('.rp',[[3.05,{x:0}],[3.35,{x:q}]]);f('.go',[[5.05,{o:1}],[5.15,{o:.7}],[5.35,{o:1}]]);
    f.doigt([{t:1.3,x:252,y:y+21},{t:3,x:118+q*1.5,y:y+102},{t:5,x:158,y:y+161}]);}};};

// une fenêtre de lumière passe d'un élément à l'autre ; le reste de l'écran pâlit
SCENES.ecran=()=>{const Z=[[0,300,W,124,tt('La distance au drapeau')],[141,182+BAS,40,36,tt('Vous')],[8,6,128,42,tt('Le trou et son par')],[W-52,4,46,46,tt('Les autres fonctions')]],P=2.5,D=.9;
  return {h:476,T:D+P*4+.4,fixe:2.2,alt:tt('L’écran de jeu, éclairé partie par partie : la distance au drapeau, vous, le trou et son par, les autres fonctions.'),
  html:B(0,0,W,424,'','overflow:hidden',FEN(0,0,W,300,`<div style="left:0;top:${BAS}px">${TROU}${P0('',JOUEUR,...BAL)}${DRAP(...PIN)}</div>`)+TAG(12,10,[tt('Trou {0}',4),tt('Par {0}',4),GPS()],'tg')+PLUS()+PANNEAU(300,124,[n(metres(BAL,PIN))])
     +`<div class="cad" style="left:0;top:0;box-shadow:0 0 0 600px rgba(236,228,210,.8)"></div>`)
   +L(0,424,W,IK)+Z.map((z,i)=>X(W/2,440,z[4],{m:1,f:1,s:18,cl:'n'+i,st:'opacity:0;'})).join(''),
  film(f){const K=[];Z.forEach(([x,y,w,h],i)=>{const a=D+i*P,v={left:x+'px',top:y+'px',width:w+'px',height:h+'px'};if(i)K.push([a+.45,v]);else K.push([0,{o:0,...v}],[a,{o:0}],[a+.4,{o:1}]);K.push([a+P,v]);f.vu('.n'+i,[[a+.2,a+P-.1]],.2);});
    f('.cad',[...K,[D+P*4+.2,{o:0}]]);}};};

SCENES.gps=()=>{const E=[['transparent','GPS',tt('Pas de position')],['#b0281e','±18 m',tt('Plus de 10 m')],['#d99a2b','±7 m',tt('Entre 5 et 10 m')],['#4f8a3c','GPS',tt('5 m ou mieux')]],P=2.2,h=250;
  return {h:h+70,T:P*4+.6,fixe:P*3+1.4,alt:tt('Le rond du GPS passe du vide au rouge, à l’orange, puis au vert, pendant que la position se resserre sur la carte.'),
  html:FEN(0,0,W,h,`<div style="left:0;top:-60px">${TROU}${P0('ce',`<div class="dPr"></div>`,...BAL)}${P0('jo',JOUEUR,...BAL)}</div>`)+L(0,h,W,IK)
   +E.map(([c,g,t],i)=>{const r=c==='transparent'?'#8f897b':c;return B(0,0,W,h+70,'e'+i,i?'opacity:0':'',TAG(12,12,[tt('Trou {0}',4),tt('Par {0}',4),`<b style="background:${c};border-color:${r}"></b>${g}`])+B(18,h+27,16,16,'',`border-radius:50%;background:${c};border:1.6px solid ${r}`)+X(48,h+24,t,{f:1,s:18}));}).join(''),
  film(f){E.forEach((_,i)=>f('.e'+i,[...(i?[[P*i-.01,{o:0}]]:[]),[P*i,{o:1}],...(i<3?[[P*(i+1)-.01,{o:1}],[P*(i+1),{o:0}]]:[])]));
    f('.jo',[[P,{o:0,x:-9,y:7}],[P+.3,{o:1}],[P*2,{x:-9,y:7}],[P*2+.4,{x:4,y:-3}],[P*3,{x:4,y:-3}],[P*3+.4,{x:0,y:0}]]);f('.ce',[[P,{o:0,s:1,x:-9,y:7}],[P+.3,{o:1}],[P*2,{s:1,x:-9,y:7}],[P*2+.4,{s:.5,x:4,y:-3}],[P*3,{s:.5,x:4,y:-3}],[P*3+.4,{s:.22,x:0,y:0}]]);}};};

SCENES.coup=()=>{const m=pasA(1.9,4.4),v=m.map(([,k])=>n(metres(entre(TEE,BAL,k),PIN))),c0=-(HT-300);
  return {h:450,T:9.6,fixe:7.4,alt:tt('Le joueur marche jusqu’à sa balle, maintient le panneau du bas, et le coup est noté.'),
  html:FEN(0,0,W,300,B(0,0,W,HT,'cam','',TROU+TRAIT(TEE,BAL,'tr')+P0('jo',JOUEUR)+P0('ba',BALLE)+POINT(...BAL,1,'p1',1)+DRAP(...PIN)))
   +PANNEAU(300,150,v,{note:tt('{0}{1} coup noté',1,'er'),fin:v.at(-1)})+'<div class="dDo cl"></div>',
  film(f){f('.jo',[[0,xy(TEE)],...m.map(([t,k])=>[t,xy(entre(TEE,BAL,k))])]);f('.cam',[[0,{y:c0}],...m.map(([t,k])=>[t,{y:c0*(1-k)}])]);f.pas('.nb',m.map(e=>e[0]),52);
    f('.ba',[[0,{...xy(TEE),o:0,s:1}],[.69,{o:0}],[.7,{o:1}],...vol(TEE,BAL,.7,1),[5.7,{o:1}],[5.75,{o:0}]]);appui(f,5);
    f('.tr',[[5.75,{o:0,strokeDashoffset:1}],[5.8,{o:1}],[6.5,{strokeDashoffset:0}]]);f('.p1',[[5.75,{o:0}],[6,{o:1}]]);f.doigt([{t:5,x:238,y:372,h:.7}]);}};};

const VPX=[158,175];
SCENES.finir=()=>{const PU=[164,226],h=285,GREEN=`<img src="${IMG}green.jpg" width="${W}" height="${h}" alt="">`,fl='<path d="M0 5h24M20 1l4 4-4 4"/>';
  return {h:h+150,T:8.8,fixe:7,alt:tt('La balle rentre. Le panneau glisse vers la gauche, le drapeau vert est touché, et le résultat du trou s’affiche.'),
  html:FEN(0,0,W,h,GREEN+TRAIT([176,h],PU,'t2',h)+TRAIT(PU,VPX,'t3',h)+DRAP(...VPX)+POINT(...PU,3,'')+P0('jo',JOUEUR)+P0('ba',BALLE))
   +B(0,h,W,150,'fi',`background:${VERT};overflow:hidden`,`<svg width="30" height="38" viewBox="0 0 26 36" style="right:33px;top:54px"><path d="M4 33V3" stroke="${PP}" stroke-width="1.6"/><path d="M4.6 3c4-2 7 2 13 0v10c-6 2-9-2-13 0z" fill="${PP}"/></svg>`)
   +B(0,h,W,150,'gl','',PANNEAU(0,150,[n(5),n(3),n(1)])+`<svg width="30" height="10" viewBox="0 0 26 10" fill="none" stroke="${PP}" stroke-width="1.2" style="right:18px;top:90px;transform:scaleX(-1)">${fl}</svg>`)
   +B(0,h,W,150,'rs',`background:${PP};border-top:1px solid ${IK};opacity:0`,X(18,18,'4',{s:58,l:.9})+CAP(74,48,tt('Par'),{s:14,c:IK})+BTN(18,88,W-36,46,`${tt('Trou {0}',5)} <svg width="26" height="10" viewBox="0 0 26 10" fill="none" stroke="${PP}" style="position:static;margin-left:8px">${fl}</svg>`,1))+'<div class="dDo cl"></div>',
  film(f){f('.t2',[[0,{strokeDashoffset:0}]]);f('.ba',[[0,{...xy(PU),o:1}],[.9,xy(PU)],[1.9,xy(VPX)],[2,{o:0}]]);
    f('.jo',[[0,xy([PU[0]+10,PU[1]+9])],[1.9,xy([PU[0]+10,PU[1]+9])],[2.9,xy([VPX[0]+9,VPX[1]+9])]]);f.pas('.nb',[0,2.3,2.7],52);
    f('.gl',[[3.6,{x:0}],[4.2,{x:-96}]]);f('.t3',[[5.4,{strokeDashoffset:1,o:0}],[5.41,{o:1}],[6,{strokeDashoffset:0}]]);f('.rs',[[5.5,{o:0}],[5.8,{o:1}]]);
    f.doigt([{t:3.6,x:250,y:h+65,h:.6,x2:154},{t:5.3,x:268,y:h+73}]);}};};

// le cas le plus fréquent, en entier : la balle est injouable, on avance jusqu'au point de drop
SCENES.penalites=()=>{const Z=[196,122],D=[172,156],h=285,w2=(W-36)/2,m=pasA(3.4,4.8,8),v=m.map(([,k])=>n(metres(entre(Z,D,k),PIN))),tu=(x,a,b,s)=>B(x,46,w2,90,'',`border:1px solid ${IK}`,s+CAP(0,53,a,{s:9.5,k:.08,c:IK,st:`width:${w2-2}px;text-align:center;`})+CAP(0,69,b,{s:8.5,k:.08,st:`width:${w2-2}px;text-align:center;`}));
  return {h:h+150,T:9.8,fixe:7.6,alt:tt('La balle est injouable : le bouton « Zone à pénalité » est touché, le joueur avance jusqu’au point de drop et maintient le panneau.'),
  html:FEN(0,0,W,h,`<div style="left:0;top:10px">${TROU}${TRAIT(TEE,BAL,'')}${TRAIT(BAL,Z,'')}${TRAIT(Z,D,'td')}${PIQUET(Z[0]-15,Z[1]+4,'pq',AC)}${POINT(...BAL,1,'',1)}${POINT(...Z,2,'p2')}${P0('ba',BALLE,...Z)}${P0('jo',JOUEUR)}${POINT(...D,tt('Drop'),'pd')}${DRAP(...PIN)}</div>`)
   +B(0,h,W,150,'','',PANNEAU(0,150,v,{note:tt('Drop noté'),fin:v.at(-1)})+CAP(W-18,28,tt('Drop ici'),{r:1,c:PP,cl:'av'}))
   +B(0,h,W,150,'pe',`background:${PP};border-top:1px solid ${IK}`,CAP(18,18,tt('Pénalité'))+tu(18,tt('Hors limites'),tt('Balle perdue'),PIQUET(w2/2,42,'','#faf7f0'))+tu(17+w2,tt('Zone à pénalité'),tt('Injouable'),PIQUET(w2/2-9,42,'',AC)+PIQUET(w2/2+9,42,'','#f2c230'))+B(17+w2,46,w2,90,'ch',`border:2px solid ${IK};opacity:0`))+'<div class="dDo cl"></div>',
  film(f){f('.jo',[[0,xy([Z[0]+9,Z[1]+9])],[3.4,xy([Z[0]+9,Z[1]+9])],...m.slice(1).map(([t,k])=>[t,xy(entre(Z,D,k))])]);
    f('.ch',[[1.5,{o:0}],[1.6,{o:1}]]);f('.pe',[[1.9,{y:0}],[2.3,{y:152}]]);f('.pq',[[2,{o:0,y:-8}],[2.3,{o:1,y:0}]]);f('.ba',[[2,{o:1}],[2.2,{o:0}]]);f('.p2',[[2,{o:0}],[2.2,{o:1}]]);
    f.pas('.nb',m.map(e=>e[0]),52);appui(f,5.4);f('.td',[[6.1,{o:0,strokeDashoffset:1}],[6.15,{o:1}],[6.6,{strokeDashoffset:0}]]);f('.pd',[[6.1,{o:0}],[6.4,{o:1}]]);
    f.doigt([{t:1.5,x:18+w2*1.5,y:h+92},{t:5.4,x:238,y:h+72,h:.7}]);}};};

/* 2 · En jeu */
SCENES.carte=()=>{const PA=[5,3,5,4,3,4,4,3,4],CO=[5,3,6,4],cw=(W-86)/9,x0=68,cx=i=>x0+cw*i+cw/2,cel=(x,t,v)=>CAP(x,30,t,{s:9,k:.1})+(v?X(x,56,v):'');
  return {h:320,T:6.8,fixe:4,alt:tt('Un coup s’écrit dans la carte de score, et le score se met à jour.'),
  html:DBL(18,18,W-36)+cel(18,tt('Score'))+NB(18,54,['<span style="color:#b0281e">+1</span>',tt('Par')],'sc',{s:13,h:18,w:50,c:IK})+V(88,22,60)+cel(98,tt('Coups'))+NB(98,54,['18','20'],'co',{s:13,h:18,w:40,c:IK})+V(158,22,60)+cel(168,tt('Temps'),'0:52')+V(232,22,60)+cel(240,tt('Fin vers'),'18:10')+L(18,48,W-36)+DBL(18,82,W-36)
   +B(18,102,W-36,66,'','',L(0,0,W-36,IK)+CAP(0,11,tt('Vent · dans le dos'),{s:9,k:.1})+X(0,36,`<span style="color:${AC}">↑</span> ${TeeU.v(19)} ${TeeU.uv}`,{})+V(158,0,66)+CAP(168,11,tt('Nuit dans {0}','2 h 20'),{s:9,k:.1})+X(168,36,'18:42',{})+L(0,28,W-36)+L(0,65,W-36,IK))
   +DBL(18,190,W-36)+[[tt('Trou'),PA.map((_,i)=>i+1),MU],[tt('Par'),PA,IK],[tt('Coups'),PA.map((_,i)=>CO[i]||'·'),IK]].map(([t,v,c],r)=>CAP(18,204+r*36,t,{s:9,k:.1})+v.map((k,i)=>X(cx(i),202+r*36,i===4&&r===2?'':k,{m:1,c})).join('')+(r<2?L(18,228+r*36,W-36):'')).join('')
   +X(cx(4),274,'·',{m:1,cl:'v0'})+X(cx(4),274,'2',{m:1,cl:'v1',c:'#3a6e2c',w:600,st:'opacity:0;'})+Array.from({length:9},(_,i)=>V(x0+cw*i,194,106)).join('')+DBL(18,302,W-36)
   +B(cx(4)-cw/2,266,cw+1,34,'cu',`border:2px solid ${IK}`)+B(12,12,142,80,'k0',`border:2px solid ${AC};opacity:0`),
  film(f){f('.v0',[[1.5,{o:1}],[1.6,{o:0}]]);f('.v1',[[1.6,{o:0}],[1.9,{o:1}]]);f.pas('.co',[0,2.9],18);f.pas('.sc',[0,2.9],18);f.vu('.k0',[[2.5,4.6]]);f('.cu',[[5,{x:0}],[5.3,{x:cw}]]);}};};

SCENES.mesurer=()=>{const h=374,k=.87,c=q=>[W*(1-k)+q[0]*k,q[1]*k+2],mm=(a,b)=>n(metres(a,b)/k)+' '+u(),pin=c(PIN),me=c(BAL),p0=entre(me,pin,.45),p1=[me[0]-14,me[1]-92],p2=[me[0]-2,me[1]-38],w=(W-36)/3;
  // le point : où il est, et quand
  const M=[[0,p0],[1.3,p0],[2.7,p1],[4.2,p1],[5.6,p2],[8.4,p2]],Q=[];for(let i=1;i<M.length;i++)for(let j=0;j<8;j++)Q.push([M[i-1][0]+(M[i][0]-M[i-1][0])*j/8,entre(M[i-1][1],M[i][1],doux(j/8))]);
  return {h:h+58,T:8.4,fixe:3.6,alt:tt('Le doigt déplace un point sur la carte. La distance jusqu’au point et la distance du point au drapeau suivent.'),
  html:FEN(0,0,W,h,`<div style="left:${W*(1-k)}px;top:2px;width:${W}px;height:${HT}px;transform:scale(${k});transform-origin:0 0">${TROU}</div>`+P0('',JOUEUR,...me)+'<div class="l1 dLi"></div><div class="l2 dLi"></div>'+DRAP(...pin)+P0('po',`<div class="dVi"></div>`)
     +P0('e1',`<div class="dEt">${COL(Q.map(q=>mm(me,q[1])),'n1',22)}</div>`)+P0('e2',`<div class="dEt">${COL(Q.map(q=>mm(q[1],pin)),'n2',22)}</div>`))
   +L(0,h,W,IK)+B(18,h+10,W-36,38,'',`border:1px solid ${IK}`)+[tt('Moi'),tt('Départ'),tt('Libre')].map((t,i)=>CAP(18+w*i+w/2,h+23,t,{m:1,c:i?MU:IK})).join('')+B(18,h+10,w,38,'',`border:2px solid ${IK}`)+'<div class="dDo"></div>',
  film(f){const ligne=(cl,g)=>f(cl,Q.map(q=>{const [s,e]=g(q[1]);return [q[0],{transform:`translate(${s[0]}px,${s[1]}px) rotate(${Math.atan2(e[1]-s[1],e[0]-s[0])}rad)`,width:Math.hypot(e[0]-s[0],e[1]-s[1])+'px'}];}));
    ligne('.l1',p=>[me,p]);ligne('.l2',p=>[p,pin]);f('.po',Q.map(q=>[q[0],xy(q[1])]));f('.e1',Q.map(q=>[q[0],xy(entre(me,q[1],.5))]));f('.e2',Q.map(q=>[q[0],xy(entre(q[1],pin,.5))]));
    f.pas('.n1',Q.map(q=>q[0]),22);f.pas('.n2',Q.map(q=>q[0]),22);f('.dDo',[[.8,{...xy(p0),o:0,s:1.25}],[1.1,{o:1,s:1}],...Q.filter(q=>q[0]>=1.3&&q[0]<=5.6).map(q=>[q[0],xy(q[1])]),[5.7,xy(p2)],[6,{o:0}]]);}};};

SCENES.reperage=()=>{const LO=[459,171,425,367,148,315,350,201,286],PA=[5,3,5,4,3,4,4,3,4],cw=(W-36-44)/9,x0=62,cx=i=>x0+cw*i+cw/2;
  return {h:436,T:8,fixe:3.6,alt:tt('Le parcours vu de dessus. Le numéro 4 est touché, et la vue descend sur ce trou.'),
  html:FEN(0,0,W,300,`<div class="vu" style="left:0;top:0;width:${W}px;height:424px;transform-origin:130px 110px"><img src="${IMG}parcours.jpg" width="224" height="300" style="left:46px" alt=""></div>`+B(0,0,W,300,'tr','opacity:0',`<div class="tm" style="left:0;top:0">${TROU}${DRAP(...PIN)}</div>`))+L(0,300,W,IK)
   +B(0,301,W,135,'t1','',DBL(18,12,W-36)+[[tt('Trou'),PA.map((_,i)=>i+1),IK],[tt('Par'),PA,MU],[u(),LO.map(v=>n(v)),MU]].map(([t,v,c],r)=>CAP(18,25+r*33,t,{s:9,k:.1})+v.map((k,i)=>X(cx(i),24+r*33,k,{m:1,c,s:r===2?10.5:12,w:r?500:600})).join('')+(r<2?L(18,46+r*33,W-36):'')).join('')+DBL(18,116,W-36)+B(cx(3)-cw/2,14,cw+1,104,'c4',`border:2px solid ${IK};opacity:0`))
   +B(0,301,W,135,'t2','opacity:0',X(18,18,n(367),{s:58,l:.9})+X(128,46,u(),{s:18,c:MU})+CAP(19,82,tt('Longueur'))+CAP(W-18,30,tt('Trou {0}',4),{r:1,c:IK})+CAP(W-18,50,tt('Par {0}',4),{r:1}))+'<div class="dDo"></div>',
  film(f){f('.c4',[[1.5,{o:0}],[1.6,{o:1}]]);f('.vu',[[1.9,{s:1,o:1}],[2.7,{s:2.4,o:1}],[3,{s:2.8,o:0}]]);f('.tr',[[2.5,{o:0,s:.8}],[3,{o:1,s:1}]]);
    f('.tm',[[4,{y:0}],[6.8,{y:-(HT-300)}]]);f('.t1',[[2,{o:1}],[2.3,{o:0}]]);f('.t2',[[2.3,{o:0}],[2.7,{o:1}]]);f.doigt([{t:1.4,x:cx(3),y:333}]);}};};

// le même endroit dessiné des quatre façons : chaque style recouvre le précédent
SCENES.style=()=>{const S=[['sauge',tt('Sauge complet')],['carnet',tt('Carnet de parcours')],['lisere',tt('Liseré aquarelle')],['talus',tt('Talus et lèvres')]],h=287,P=2.3;
  return {h:h+58,T:P*4+.4,fixe:P+.55,alt:tt('Le même trou dessiné dans les quatre styles, l’un après l’autre.'),
  html:FEN(0,0,W,h,S.map(([k],i)=>`<img class="s${i}" src="${IMG}style-${k}.jpg" width="${W}" height="${h}" alt="">`).join('')+B(0,0,1,h,'li',`background:${IK};opacity:0`))+L(0,h,W,IK)+S.map(([,t],i)=>X(18,h+18,t,{f:1,s:18,cl:'n'+i,st:i?'opacity:0;':''})).join(''),
  film(f){const K=[];for(let i=1;i<4;i++){const t=P*i;f('.s'+i,[[t,{clipPath:'inset(0 100% 0 0)'}],[t+1,{clipPath:'inset(0 0% 0 0)'}]]);K.push([t-.01,{o:0,x:0}],[t,{o:1}],[t+1,{x:W}],[t+1.01,{o:0}]);}
    f('.li',K);S.forEach((_,i)=>f.vu('.n'+i,[[i?P*i+.45:0,i<3?P*(i+1)+.2:P*4+.4]],.25));}};};

/* 3 · Espace membre : les impacts. Les coups sont inventés ; le trou 15 du Phare est le vrai tracé (en mètres : départ en 0,0, drapeau en 0,386) */
const T15=[['f','M-49.7 146.7L-54.9 148.9L-57 152.1L-57.3 159.6L-32.5 251.1L-28.3 254.6L-30.3 258.4L-26.1 285.4L-9.7 355.6L-22.4 370L-16.3 381.4L-16.6 393L-14.6 399.3L-9.8 406.1L-2.2 408.6L16.5 403.6L21.1 385.9L19 358.3L15.7 349.4L15.5 312.7L-19.6 195.4L-20.4 178.1L-27 153.6L-34.9 144.6L-39.1 143.9Z'],['t','M-24.7 15.6L-1.5 11.2L4.7 8.5L6.3 6.7L0 -3.7L-0 -10.6L-1.8 -13.3L-3.9 -14.5L-32 2.6Z'],['b','M-10.6 54.1L-12.4 53.5L-14.2 54.7L-12.9 57.4L-5.6 60.1L-4.3 59.9L-3.9 58.6L-4.6 57.3Z'],['b','M-5.5 78L-8.3 82.2L-7.4 84.4L-4.6 83.1L-2 79.6L-1.8 78.6L-3.1 77.4Z'],['b','M-25.3 63.2L-27.5 65.3L-27.5 66.2L-25.9 67.5L-20.9 63.3L-20.1 61.3L-21.9 60.3L-23.2 60.6L-24.1 61Z'],['b','M8.9 364.2L7.4 364.9L6.8 366.1L9.1 367.7L10.2 367.7L11.4 366.5L13.5 366.5L12.7 365.2Z'],['b','M-6.2 363.5L-7.6 363.9L-8.3 365.1L-6.6 368.2L-3.9 368.3L-1.7 366.9L-2.5 364Z'],['b','M-19.1 367.8L-20 369.3L-19.7 372.3L-19 373.2L-16.7 372.1L-15.4 372.2L-13.4 370.6L-13.6 368.7L-14.9 367.6Z'],['b','M-4 228.3L-6.5 231.2L-6.9 232.8L-4.4 234.6L-0.6 232.9L1.6 223.9L0.5 222.1L-1.3 221.7L-3.3 222.9Z'],['b','M-32.5 251.1L-34.4 251.7L-34.3 254.9L-31.5 258L-29.4 258.1L-28.3 256.3L-28.8 253.5Z'],['g','M-13.2 394.4L-14.2 386.5L-13 379.9L-9.5 375.4L-5.3 373.4L-1.4 372.8L2.4 373.8L5.8 376.5L8 381.1L7.7 388.6L5.8 395.2L1.7 400.9L-2.7 402.4L-6.2 402.3L-9.9 400.5Z']];
// x, y, et 1 si le coup est au bon endroit (fairway ou green)
const DEP15=[[-17,205,1],[-29,243,1],[-23,203,1],[-8,234,0],[-39,205,1],[-16,238,1],[-9,252,1],[-26,224,1],[-26,270,1],[-37,213,1],[-20,228,1],[-23,220,1],[-13,231,1],[-19,245,1],[-13,196,0],[-24,202,1]],
  APP15=[[-12,371.1,0],[3.7,360.2,0],[-3.2,360.6,0],[7.4,383.9,1],[9.5,377.2,0],[1.4,379.3,1],[-8.3,383.4,1],[-12.7,378.6,0],[3.9,382.5,1],[-5.5,402.8,0],[-1.5,376.4,1],[-0.6,377,1],[-5.3,378.7,1],[15.2,382.2,0],[-0.5,388.4,1],[15.1,379.9,0]];
const PALE={f:'#e0d6bd',t:'#e0d6bd',b:'#f5efdf',g:'#cfc39f'};
const LIGNE='M0 0L-23.7 242.4L0 386';
const ROND=c=>`<div style="left:-6px;top:-6px;width:12px;height:12px;border-radius:50%;background:${c};border:1.6px solid ${PP}"></div>`,CARRE=c=>`<div style="left:-5px;top:-5px;width:10px;height:10px;background:${c};border:1px solid ${PP}"></div>`;
// un coup qui se pose : il tombe de haut, marque le papier, et reste
const pose=(f,sel,t)=>f(sel,[[t,{o:0,y:-26,s:1.6}],[t+.08,{o:1}],[t+.28,{y:0,s:.8}],[t+.4,{s:1}]]);
const LEG=(y,L)=>L.map(([x,s,t])=>P0('',s,x,y+6)+CAP(x+11,y,t,{s:9,k:.1})).join('');
SCENES.impacts=()=>{const k=.98,h=436,fa=(x,y)=>[182+x*k,h-14-y*k],kz=5.1,fz=(x,y)=>[W/2+(x+2)*kz,214-(y-384)*kz],P=fa(0,386),
    trace=(F,s,ep)=>`<svg width="${W}" height="${h}" style="left:0;top:0;overflow:visible"><g transform="matrix(${s} 0 0 ${-s} ${F(0,0).join(' ')})" stroke="${IK}" stroke-linejoin="round" stroke-width="${ep/s}">${T15.map(([z,d])=>`<path d="${d}" fill="${PALE[z]}"/>`).join('')}<path d="${LIGNE}" fill="none" stroke-dasharray="${2/s} ${5/s}"/></g></svg>`;
  return {h:h+44,T:10.4,fixe:8.8,alt:tt('Tous vos départs tombent un à un sur le trou, puis la vue descend sur le green où tombent vos approches.'),
  html:FEN(0,0,W,h,B(0,0,W,h,'za',`transform-origin:${P[0]}px ${P[1]}px`,trace(fa,k,1)+DRAP(...P)+DEP15.map(([x,y,b],i)=>P0('',P0('d'+i,ROND(b?IK:AC)),...fa(x,y))).join(''))
      +B(0,0,W,h,'zb',`transform-origin:${fz(0,386).map(v=>v+'px').join(' ')}`,trace(fz,kz,1)+DRAP(...fz(0,386))+APP15.map(([x,y,b],i)=>P0('',P0('a'+i,CARRE(b?IK:AC)),...fz(x,y))).join('')))
   +TAG(12,12,[tt('Trou {0}',15),tt('Par {0}',4)])+L(0,h,W,IK)
   +B(0,h,W,44,'l0','',LEG(17,[[26,ROND(IK),tt('Fairway')],[132,ROND(AC),tt('à côté')]]))+B(0,h,W,44,'l1','opacity:0',LEG(17,[[26,CARRE(IK),tt('Green')],[132,CARRE(AC),tt('à côté')]])),
  film(f){DEP15.forEach((_,i)=>pose(f,'.d'+i,.7+3.4*(i/DEP15.length)**.8));APP15.forEach((_,i)=>pose(f,'.a'+i,6.1+2.3*(i/APP15.length)**.85));
    f('.za',[[4.7,{s:1,o:1}],[5.3,{s:2.6,o:1}],[5.7,{s:4.9,o:0}]]);f('.zb',[[4.7,{s:.2,o:0}],[5.15,{s:.45,o:0}],[5.7,{s:1,o:1}]]);f('.l0',[[4.9,{o:1}],[5.1,{o:0}]]);f('.l1',[[5.4,{o:0}],[5.6,{o:1}]]);}};};

// des coups au hasard, toujours les mêmes
const hasard=g=>{const r=()=>{g=(g*16807)%2147483647;return g/2147483647;};return (m,e)=>m+e*Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(2*Math.PI*r());};
// les pourcentages montent à mesure que les coups tombent : une colonne de nombres par case, un cran tous les « p » coups
const COMPTE=(A,noms,p=6)=>{const c=[noms.map(()=>0)];for(let j=p;j<A.length+p;j+=p){const Q=A.slice(0,j);c.push(noms.map((_,i)=>Math.round(100*Q.filter(a=>a[2]===i).length/Q.length)));}return c;};
const CASES=(C,noms)=>noms.map((t,i)=>{const w=(W-36)/noms.length;return NB(18+w*i,18,C.map(l=>tt('{0} %',l[i])),'pc',{s:noms.length>3?20:24,h:30,w,c:IK})+CAP(18+w*i,52,t,{s:9,k:.1});}).join('');
const tempsDe=(i,N)=>.7+4.6*(i/N)**.75;
const PLUIE=(f,A,p=6)=>{A.forEach((_,i)=>pose(f,'.i'+i,tempsDe(i,A.length)));const t=[0];for(let j=p;j<A.length+p;j+=p)t.push(tempsDe(Math.min(A.length,j)-1,A.length)+.3);f.pas('.pc',t,30);};

SCENES.departs=()=>{const g=hasard(77),un=n(1000)/1000,y=v=>330-(v-172)*2.2,noms=[tt('Gauche'),tt('Fairway'),tt('Droite')],A=Array.from({length:48},()=>{const l=Math.max(-34,Math.min(34,g(0,14))),v=Math.max(177,Math.min(270,g(216,19)));return [l,v,l<-15?0:l>15?2:1];}),X0=172,m=3.3;
  return {h:374,T:8.4,fixe:7,alt:tt('Tous vos départs tombent autour du même fairway. Les pourcentages à gauche, sur le fairway et à droite se comptent.'),
  html:CASES(COMPTE(A,noms),noms)+B(X0-15*m,88,30*m,252,'','background:#e0d6bd')+[-15,15].map(s=>`<svg width="2" height="252" style="left:${X0+s*m-1}px;top:88px"><path d="M1 0v252" stroke="${IK}" stroke-dasharray="4 4"/></svg>`).join('')
   +Array.from({length:12},(_,i)=>150+i*25).filter(v=>v/un>174&&v/un<276).map(v=>L(52,y(v/un),W-70)+X(42,y(v/un)-7,v+(v/un+25/un>=276?' '+u():''),{r:1,s:10.5,c:MU})).join('')+CAP(X0,350,tt('fairway'),{m:1,s:9,k:.1})
   +A.map(([l,v,q],i)=>P0('',P0('i'+i,CARRE(q===1?IK:AC)),X0+l*m,y(v))).join(''),
  film(f){PLUIE(f,A);}};};

SCENES.approches=()=>{const g=hasard(4242),k=3.5,C=[158,212],noms=[tt('Green'),tt('Court'),tt('Côtés'),tt('Long')],A=Array.from({length:54},()=>{let x=g(1,11),y=g(-3,12);const d=Math.hypot(x,y);if(d>33){x*=33/d;y*=33/d;}return [x,y,Math.hypot(x*1.1,y)<11.5?0:Math.abs(x)>Math.abs(y)?2:y<0?1:3];});
  return {h:360,T:8.6,fixe:7.2,alt:tt('Toutes vos approches tombent autour d’un même drapeau : sur le green, court, sur les côtés ou long.'),
  html:CASES(COMPTE(A,noms),noms)+[10,20,30].map(r=>B(C[0]-r*k,C[1]-r*k,r*2*k,r*2*k,'',`border:1px solid rgba(43,42,38,.35);border-radius:50%`)).join('')+[10,20,30].map(r=>X(C[0]+r*k*.72+5,C[1]-r*k*.72-11,r+(r===30?' '+u():''),{s:10,c:MU})).join('')
   +CAP(C[0],C[1]+30*k+18,tt('court'),{m:1,s:9,k:.1})+DRAP(...C)+A.map(([x,y,q],i)=>P0('',P0('i'+i,CARRE(q?AC:IK)),C[0]+x*k,C[1]-y*k)).join(''),
  film(f){PLUIE(f,A);}};};

/* 4 · Espace membre : le compte, les parcours */
SCENES.devenir=()=>{const M='nora@exemple.fr',C='481926',cw=40,mot=(t,cl,y)=>B(0,y,W,44,cl,'',B(27,19,7,7,'',`border-radius:50%;background:${PP};border:1px solid ${IK}`)+X(52,4,t,{f:1,s:30}));
  return {h:290,T:9.6,fixe:8.4,alt:tt('Une adresse e-mail, un code à six chiffres, et « Espace membre » arrive sur l’accueil.'),
  html:B(0,0,W,290,'s1','',X(18,56,tt('Se connecter'),{f:1,s:26})+B(18,104,W-36,52,'',`border:1px solid ${IK}`,X(14,17,[...M].map((c,i)=>`<span class="m${i}">${c}</span>`).join(''),{s:14}))+BTN(18,168,W-36,50,tt('Recevoir le code'),1))
   +B(0,0,W,290,'s2','opacity:0',X(18,56,tt('Code envoyé'),{f:1,s:26})+[...C].map((c,i)=>B(18+i*48,104,cw,52,'',`border:1px solid ${IK}`,X(14.5,15,c,{s:18,cl:'k'+i}))).join(''))
   +B(0,0,W,290,'s3','opacity:0',V(30,18,254,IK)+B(26,58,9,9,'pt',`border-radius:50%;background:${AC}`)+X(52,44,tt('Espace membre'),{f:1,s:30,cl:'em',c:IK})+mot(tt('Les parcours'),'',122)+mot(tt('Découvrir'),'',204))+'<div class="dDo"></div>',
  film(f){[...M].forEach((_,i)=>f('.m'+i,[[.7+i*.08,{o:0}],[.71+i*.08,{o:1}]]));f('.s1',[[2.9,{o:1}],[3.2,{o:0}]]);f('.s2',[[3.2,{o:0}],[3.5,{o:1}],[5.6,{o:1}],[5.9,{o:0}]]);[...C].forEach((_,i)=>f('.k'+i,[[3.9+i*.2,{o:0}],[3.92+i*.2,{o:1}]]));
    f('.s3',[[5.9,{o:0}],[6.2,{o:1}]]);f('.pt',[[6.2,{y:-40}],[7.2,{y:0}]]);f('.em',[[7.2,{o:0,x:-8}],[7.7,{o:1,x:0}]]);f.doigt([{t:2.5,x:158,y:193}]);}};};

SCENES.ameliorer=()=>{const T=tt('Trou 4 : ce bunker n’existe plus.'),Mo=T.split(' '),h=170,b=[196,96];
  return {h:h+186,T:9.4,fixe:6,alt:tt('Un bunker qui n’existe plus est signalé, puis il quitte la carte.'),
  html:FEN(0,0,W,h,`<div style="left:0;top:-110px">${TROU}</div><svg class="bu" width="46" height="34" viewBox="0 0 46 34" style="left:${b[0]-23}px;top:${b[1]-17}px"><path d="M6 12C10 2 22 6 30 4s14 6 11 15-12 7-18 10S2 24 6 12z" fill="#f7f0df" stroke="${IK}" stroke-width="1.2"/></svg><div class="ro" style="left:${b[0]-32}px;top:${b[1]-32}px;width:64px;height:64px;border-radius:50%;border:1.6px solid ${AC}"></div>`)+L(0,h,W,IK)
   +CAP(18,h+16,tt('Signaler un problème'))+B(18,h+38,W-36,70,'',`border:1px solid ${IK}`,`<div style="left:12px;top:11px;width:${W-62}px;font-size:14px;line-height:1.6">${Mo.map((m,i)=>`<span class="w${i}">${m} </span>`).join('')}</div>`)+BTN(18,h+120,W-36,46,tt('Envoyer'),1,'en')+BTN(18,h+120,W-36,46,tt('Envoyé'),0,'ok')+'<div class="dDo"></div>',
  film(f){f('.ro',[[.4,{o:0,s:1.5}],[.8,{o:1,s:1}],[6.4,{o:1}],[6.7,{o:0}]]);Mo.forEach((_,i)=>f('.w'+i,[[1.2+i*.24,{o:0}],[1.3+i*.24,{o:1}]]));f('.en',[[4.3,{o:1}],[4.4,{o:0}]]);f('.ok',[[4.3,{o:0}],[4.4,{o:1}]]);f('.bu',[[6.3,{o:1,s:1}],[7.2,{o:0,s:.7}]]);f.doigt([{t:4.2,x:158,y:h+143}]);}};};

SCENES.drapeau=()=>{const h=285,N=[128,214],S=[[tt('Au drapeau du jour'),0,2.3],[tt('Le téléphone relève sa place'),2.3,6],[tt('Le drapeau bouge pour tous'),6.6,10.2]],e=[N[0]-VPX[0],N[1]-VPX[1]];
  return {h:h+58,T:10.2,fixe:8.6,alt:tt('Le contributeur va au drapeau du jour. Le téléphone relève sa place en vingt secondes, puis le drapeau se déplace sur la carte.'),
  html:FEN(0,0,W,h,`<img src="${IMG}green.jpg" width="${W}" height="${h}" alt=""><svg width="${W}" height="${h}" style="left:0;top:0;overflow:visible"><circle class="tour" cx="${N[0]}" cy="${N[1]}" r="24" fill="none" stroke="${AC}" stroke-width="2.5" pathLength="1" stroke-dasharray="1" transform="rotate(-90 ${N[0]} ${N[1]})"/></svg>`+P0('jo',JOUEUR)+DRAP(...VPX,'dr')+B(N[0]+32,N[1]-11,50,22,'sx',`border:1px solid ${IK};background:${PP}`,NB(0,1,['20 s','15 s','10 s','5 s','0 s'].map(s=>`<div style="position:static;width:48px;text-align:center">${s}</div>`),'se',{s:11,h:18,w:48,c:IK})))
   +L(0,h,W,IK)+S.map(([t],i)=>X(18,h+19,t,{f:1,s:18,cl:'n'+i,st:i?'opacity:0;':''})).join(''),
  film(f){f('.jo',[[0,xy([206,262])],[.7,xy([206,262])],[2.1,xy(N)]]);f('.tour',[[2.29,{o:0,strokeDashoffset:1}],[2.3,{o:1}],[5.9,{strokeDashoffset:0}],[6.3,{o:1}],[6.6,{o:0}]]);f.vu('.sx',[[2.3,6.2]]);f.pas('.se',[2.3,3.2,4.1,5,5.9],18);
    f('.dr',[[6.9,{x:0,y:0}],[7.3,{y:-14}],[7.9,{x:e[0],y:e[1]-14}],[8.2,{y:e[1]}]]);S.forEach(([,a,b],i)=>f.vu('.n'+i,[[a,b]]));}};};

/* 5 · Fast play */
SCENES.verrou=()=>{const m=pasA(1.4,6.4,18),v=m.map(([,k])=>n(237-83*k));
  return {h:330,T:8.4,fixe:5,alt:tt('L’écran verrouillé de l’iPhone : la distance au drapeau descend pendant que le joueur marche.'),
  html:B(0,0,W,330,'','background:linear-gradient(#33506f,#4c6c83)',X(W/2,34,'10:24',{m:1,s:62,c:'#f3efe4',f:1,l:1})
    +B(12,176,W-24,118,'','background:#2b2a26;border-radius:26px;overflow:hidden',NB(20,18,v,'nb',{s:52,h:48,w:104,c:'#f3efe4'})+X(118,45,u(),{s:17,c:'#b9b2a2'})+CAP(20,86,tt('au drapeau'),{c:'#b9b2a2',s:9})+V(170,18,82,'rgba(243,239,228,.28)')
     +X(186,16,'2',{s:22,c:'#f3efe4'})+CAP(186,42,tt('Coups'),{c:'#b9b2a2',s:9})+X(186,60,`${TeeU.v(12)}<span style="font-size:10px;color:#b9b2a2;margin-left:4px;text-transform:uppercase">${TeeU.uv}</span>`,{s:22,c:'#f3efe4'})+CAP(186,86,tt('Vent de face'),{c:'#b9b2a2',s:8.5,k:.08}))),
  film(f){f.pas('.nb',m.map(e=>e[0]),48);}};};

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
.dSi .dPr{left:-72px;top:-72px;width:144px;height:144px;border-radius:50%;background:rgba(43,100,176,.14);border:1px solid rgba(43,100,176,.5)}
.dSi .dBa{left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:#fff;border:1.2px solid ${IK}}
.dSi .dPt{width:8px;height:8px;border-radius:50%;background:${IK}}.dSi .dPt b{position:absolute;top:-5px;font:600 12px/18px "IBM Plex Mono",monospace;color:#4a463d;white-space:nowrap}
.dSi .dSe{width:26px;height:26px;border-radius:50%;border:2px solid ${AC};background:rgba(236,228,210,.5)}.dSi .dSe::after{content:"";position:absolute;left:7px;top:7px;width:8px;height:8px;border-radius:50%;background:${AC}}
.dSi .dOr{left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:${IK}}.dSi .dVi{left:-10px;top:-10px;width:20px;height:20px;border-radius:50%;border:1.4px solid ${IK};background:rgba(236,228,210,.6)}.dSi .dVi::after{content:"";position:absolute;left:7px;top:7px;width:4px;height:4px;border-radius:50%;background:${IK}}
.dSi .dLi{left:0;top:0;height:0;border-top:1.6px dotted ${IK};transform-origin:0 0}
.dSi .dEt{left:14px;top:-12px;width:62px;height:24px;overflow:hidden;border:1px solid ${IK};background:${PP};font-size:12px;line-height:22px;text-align:center}.dSi .dEt>div{left:0;right:0}
.dSi .dDo{left:-20px;top:-20px;width:40px;height:40px;border-radius:50%;background:rgba(43,42,38,.2);border:1.5px solid rgba(43,42,38,.55);opacity:0}.dSi .dDo.cl{background:rgba(236,228,210,.45);border-color:${PP}}
.dSi .dVo{inset:0;background:${PP};pointer-events:none}
.dSi g,.dSi .d{transform-box:view-box;transform-origin:0 0}`;
