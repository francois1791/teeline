// Tee Line : le moteur des scènes de « Découvrir » (decouvrir-scenes.js). Une scène est redessinée à chaque image de l'écran, d'après l'heure t :
// rien n'avance par cran, un nombre défile chiffre par chiffre, une vue ne coupe jamais. Pas de fondu : ce qui arrive tombe, glisse ou se trace,
// et repart comme il est venu, pour que la boucle ne se voie pas.
//
// Le parcours est dessiné en traits depuis nos cartes (decouvrir-carte.js), en mètres : la vue va de l'Europe au trou sans perdre en finesse.
import {SOL,ARBRES,ARBRES15,RELIEF,TROUS,COTES} from './decouvrir-carte.js';
export const W=317,HAUT=428,PETIT=317,IK='#2b2a26',PP='#ece4d2',AC='#e4572e',MU='#6b665a',GRIS='#aaa392',VERT='#3f6b3a',BLEU='#2b64b0',LN='rgba(43,42,38,.28)';
const SERRE='Newsreader,Georgia,serif',MONO='"IBM Plex Sans Condensed",sans-serif';
let c=null; // la toile en cours

/* ---------- le temps ---------- */
export const borne=k=>k<0?0:k>1?1:k;
export const doux=k=>k<.5?4*k*k*k:1-(2-2*k)**3/2,sort=k=>1-(1-k)**3.4,entre1=k=>k*k*(3-2*k),droit=k=>k;
// de 0 à 1 entre a et b
export const va=(t,a,b,e=doux)=>e(borne((t-a)/(b-a)));
// arrive en a, repart en b : 0, 1, puis 0
export const la=(t,a,b,d=.45)=>va(t,a,a+d,sort)*(1-va(t,b,b+d*.8));
// un ressort : dépasse un peu sa place, puis s'y pose
export const ressort=(t,a,d=.7)=>{const k=(t-a)/d;return k<=0?0:k>=1.6?1:1-Math.exp(-5.2*k)*Math.cos(8.5*k);};
export const mix=(a,b,k)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*k):a+(b-a)*k;
// une valeur qui passe par des étapes [[temps, valeur], …]
export const suite=(t,E,e=doux)=>{if(t<=E[0][0])return E[0][1];for(let i=1;i<E.length;i++)if(t<E[i][0])return mix(E[i-1][1],E[i][1],e((t-E[i-1][0])/(E[i][0]-E[i-1][0])));return E.at(-1)[1];};
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// un hasard toujours pareil
export const des=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};

/* ---------- la vue ---------- */
// le trou 15 du Phare a son propre repère : départ des blancs en 0,0, drapeau en 0,386, x vers la droite
const T0=[115.3,-35.2],U=[.87622685,-.48189886];
export const DROIT=-Math.PI/2-Math.atan2(U[1],U[0]); // le trou 15 debout
export const m15=(x,y)=>[T0[0]-x*U[1]+y*U[0],T0[1]+x*U[0]+y*U[1]];
// une vue : le point regardé, en mètres ; z = points par mètre ; r = angle ; cx, cy = où il tombe sur la scène
export const vue=(p,z,cx=W/2,cy=140,r=DROIT)=>({p,z,r,cx,cy});
// passer d'une vue à l'autre : l'échelle change en proportion, le point visé reste sur sa ligne
export const passe=(a,b,k)=>{if(k<=0)return a;if(k>=1)return b;const z=a.z*(b.z/a.z)**k,j=Math.abs(Math.log(b.z/a.z))<.02?k:(1/a.z-1/z)/(1/a.z-1/b.z);return {p:mix(a.p,b.p,j),z,r:mix(a.r,b.r,k),cx:mix(a.cx,b.cx,k),cy:mix(a.cy,b.cy,k)};};
export const vues=(t,E)=>{if(t<=E[0][0])return E[0][1];for(let i=1;i<E.length;i++)if(t<E[i][0])return passe(E[i-1][1],E[i][1],doux((t-E[i-1][0])/(E[i][0]-E[i-1][0])));return E.at(-1)[1];};
export const ecran=(v,p)=>{const x=(p[0]-v.p[0])*v.z,y=(p[1]-v.p[1])*v.z,C=Math.cos(v.r),S=Math.sin(v.r);return [v.cx+x*C-y*S,v.cy+x*S+y*C];};

/* ---------- le dessin ---------- */
const memo={};const P2=(k,d)=>memo[k]||(memo[k]=new Path2D(d));
export const cadre=(x,y,w,h,f)=>{c.save();c.beginPath();c.rect(x,y,w,h);c.clip();f();c.restore();};
export const boite=(x,y,w,h,fond,trait,e=1)=>{if(fond){c.fillStyle=fond;c.fillRect(x,y,w,h);}if(trait){c.strokeStyle=trait;c.lineWidth=e;c.strokeRect(x+e/2,y+e/2,w-e,h-e);}};
export const rond=(x,y,r,fond,trait,e=1.2)=>{if(r<=0)return;c.beginPath();c.arc(x,y,r,0,7);if(fond){c.fillStyle=fond;c.fill();}if(trait){c.strokeStyle=trait;c.lineWidth=e;c.stroke();}};
export const trait=(a,b,k=1,{e=1.5,col=IK,tirets}={})=>{if(k<=0)return;c.beginPath();c.moveTo(...a);c.lineTo(...mix(a,b,k));c.strokeStyle=col;c.lineWidth=e;if(tirets)c.setLineDash(tirets);c.stroke();c.setLineDash([]);};
// une ligne fine posée sur un point entier, qui se trace de gauche à droite
export const filet=(x,y,w,k=1,col=IK,e=1)=>{c.fillStyle=col;c.fillRect(x,Math.round(y),w*k,e);};
export const double=(x,y,w,k=1)=>{filet(x,y,w,k);filet(x,y+3,w,k);};
// f : 1 = les titres (Barlow), 'sf' = ce qui se touche, l'écriture de l'iPhone
const SYS='-apple-system,"SF Pro Text",system-ui,"Helvetica Neue",Arial,sans-serif',police=(s,w,f)=>f==='sf'?`${w} ${s}px ${SYS}`:`${f?600:w} ${s}px ${f?SERRE:MONO}`;
export function mot(x,y,txt,{s=13,col=IK,w=500,f,k=0,r,m}={}){ // y : la ligne d'écriture ; r calé à droite, m centré, k interlettrage
  c.font=police(s,w,f);c.fillStyle=col;c.textBaseline='alphabetic';c.textAlign='left';txt=String(txt);
  if(!k){const l=c.measureText(txt).width;c.fillText(txt,r?x-l:m?x-l/2:x,y);return l;}
  const L=[...txt],E=k*s,l=L.reduce((a,q)=>a+c.measureText(q).width+E,0)-E;let X=r?x-l:m?x-l/2:x;for(const q of L){c.fillText(q,X,y);X+=c.measureText(q).width+E;}return l;}
export const cap=(x,y,txt,o={})=>mot(x,y,String(txt).toUpperCase(),{s:10,k:.16,col:MU,...o});
export const large=(txt,{s=13,w=500,f,k=0}={})=>{c.font=police(s,w,f);txt=String(txt);return c.measureText(txt).width+k*s*Math.max(0,[...txt].length-1);};
// un mot qui en remplace un autre : l'ancien monte, le nouveau arrive dessous. E = [[temps, mot], …]
export function roule(t,E,x,y,o={},d=.42){const s=o.s||13,h=s*1.5;let i=0;while(i+1<E.length&&t>=E[i+1][0])i++;const k=i?va(t,E[i][0],E[i][0]+d):1,g=o.ecrire||mot;
  cadre(o.r?x-W:o.m?x-W/2:x-2,y-s*1.12,W,h,()=>{if(k<1)g(x,y-h*k,E[i-1][1],{...o,...E[i-1][2]});g(x,y+h*(1-k),E[i][1],{...o,...E[i][2]});});}
// un nombre dont chaque chiffre est une roue, comme un compteur : il s'arrête toujours droit sur un entier, et la retenue entraîne la roue d'à côté
export function compteur(x,y,v,s=58,col=PP,w=500,f){v=Math.max(0,v);const l=s*(f?.62:.573),h=s*1.02,n=Math.floor(v),k=entre1(borne((v-n-.3)/.4)),N=String(k>.5?n+1:n).length;c.font=police(s,w,f);c.textAlign=f?'center':'left';c.textBaseline='alphabetic';c.fillStyle=col;const o=f?l/2:0;
  cadre(x-2,y-s*.86,l*(N+.3)+4,s*1.02,()=>{for(let i=0;i<N;i++){const u=10**(N-1-i),d=Math.floor(n/u)%10,r=n%u===u-1?k:0,vide=u>1&&n<u; // un zéro devant ne s'écrit pas
    if(r<1&&!vide)c.fillText(d,x+o+i*l,y-r*h);if(r>0)c.fillText((d+1)%10,x+o+i*l,y+(1-r)*h);}});return l*N;}

/* ---------- le parcours ---------- */
const FA='#e0d6bd',BU='#f7f1e2',GR='#cbbf98',AR='#cdceb2',EA='#cfd8d3';
// le trou 15, dans son repère à lui (y vers le drapeau)
const T15=[['f','M-49.7 146.7L-54.9 148.9L-57 152.1L-57.3 159.6L-32.5 251.1L-28.3 254.6L-30.3 258.4L-26.1 285.4L-9.7 355.6L-22.4 370L-16.3 381.4L-16.6 393L-14.6 399.3L-9.8 406.1L-2.2 408.6L16.5 403.6L21.1 385.9L19 358.3L15.7 349.4L15.5 312.7L-19.6 195.4L-20.4 178.1L-27 153.6L-34.9 144.6L-39.1 143.9Z'],['t','M-24.7 15.6L-1.5 11.2L4.7 8.5L6.3 6.7L0 -3.7L-0 -10.6L-1.8 -13.3L-3.9 -14.5L-32 2.6Z'],['b','M-10.6 54.1L-12.4 53.5L-14.2 54.7L-12.9 57.4L-5.6 60.1L-4.3 59.9L-3.9 58.6L-4.6 57.3Z'],['b','M-5.5 78L-8.3 82.2L-7.4 84.4L-4.6 83.1L-2 79.6L-1.8 78.6L-3.1 77.4Z'],['b','M-25.3 63.2L-27.5 65.3L-27.5 66.2L-25.9 67.5L-20.9 63.3L-20.1 61.3L-21.9 60.3L-23.2 60.6L-24.1 61Z'],['b','M8.9 364.2L7.4 364.9L6.8 366.1L9.1 367.7L10.2 367.7L11.4 366.5L13.5 366.5L12.7 365.2Z'],['b','M-6.2 363.5L-7.6 363.9L-8.3 365.1L-6.6 368.2L-3.9 368.3L-1.7 366.9L-2.5 364Z'],['b','M-19.1 367.8L-20 369.3L-19.7 372.3L-19 373.2L-16.7 372.1L-15.4 372.2L-13.4 370.6L-13.6 368.7L-14.9 367.6Z'],['b','M-4 228.3L-6.5 231.2L-6.9 232.8L-4.4 234.6L-0.6 232.9L1.6 223.9L0.5 222.1L-1.3 221.7L-3.3 222.9Z'],['b','M-32.5 251.1L-34.4 251.7L-34.3 254.9L-31.5 258L-29.4 258.1L-28.3 256.3L-28.8 253.5Z'],['g','M-13.2 394.4L-14.2 386.5L-13 379.9L-9.5 375.4L-5.3 373.4L-1.4 372.8L2.4 373.8L5.8 376.5L8 381.1L7.7 388.6L5.8 395.2L1.7 400.9L-2.7 402.4L-6.2 402.3L-9.9 400.5Z']];
export const TRACE15=T15;
const TEINTE={f:FA,t:FA,b:BU,g:GR};
/* la carte vue par v. autour : les autres trous (0 absents, 1 pleins) ; encre : le trait du trou 15 se dessine (0 à 1) ; reste : ce qui est colorié */
export function carte(v,{autour=0,relief=1,arbres=1,encre=1,plein=1}={}){
  c.save();c.translate(v.cx,v.cy);c.rotate(v.r);c.scale(v.z,v.z);c.translate(-v.p[0],-v.p[1]);c.lineJoin='round';const e=1/v.z;
  if(arbres>0){const d=v.z>.5?['a15',ARBRES15]:['a',ARBRES];c.globalAlpha=arbres;c.fillStyle=AR;c.fill(P2(...d));c.strokeStyle='rgba(43,42,38,.34)';c.lineWidth=.7*e;c.stroke(P2(...d));c.globalAlpha=1;}
  if(autour>0){c.globalAlpha=autour;for(const [k,f] of [['water',EA],['fairway',FA],['tee',FA],['bunker',BU],['green',GR]]){c.fillStyle=f;c.fill(P2(k,SOL[k]));c.strokeStyle=IK;c.lineWidth=.8*e;c.stroke(P2(k,SOL[k]));}c.globalAlpha=1;}
  c.save();c.transform(-U[1],U[0],U[0],U[1],T0[0],T0[1]);
  for(const [k,d] of T15){const p=P2('15'+d,d);if(plein>0){c.fillStyle=TEINTE[k];c.globalAlpha=1;c.fill(p);}
    if(encre>0){c.strokeStyle=IK;c.lineWidth=((k==='f'||k==='g'?1.15:.95)*(1-autour)+.8*autour)*e;if(encre<1){const L=k==='f'?640:k==='t'?110:k==='g'?92:30;c.setLineDash([L*encre,L]);}c.stroke(p);c.setLineDash([]);}}
  c.restore();
  if(relief>0&&v.z>.5){c.globalAlpha=relief*borne((v.z-.5)*3);for(const [k,a,l] of [['minor',.2,.8],['major',.34,1],['green',.3*borne((v.z-2)/1.5),.7]]){if(a<=0||!RELIEF[k])continue;c.strokeStyle=`rgba(43,42,38,${a})`;c.lineWidth=l*e;c.stroke(P2('r'+k,RELIEF[k]));}c.globalAlpha=1;}
  c.restore();}
export const cotes=(v,col=IK,e=1)=>{c.save();c.translate(v.cx,v.cy);c.rotate(v.r);c.scale(v.z,v.z);c.translate(-v.p[0],-v.p[1]);c.strokeStyle=col;c.lineWidth=e/v.z;c.lineJoin='round';c.stroke(P2('cotes',COTES));c.restore();};
export const TROU=i=>({par:TROUS[i-1][0],long:TROUS[i-1][1],p:TROUS[i-1][2]});

/* ---------- ce qui vit sur la carte ---------- */
// le drapeau : planté d'un coup (k), le fanion bat dans le vent
export function drapeau([x,y],t,k=1,{col=AC,s=1}={}){if(k<=0)return;const h=31*s,dy=(1-Math.min(k,1))*-46+(k>1?(k-1)*-20:0);
  c.fillStyle='rgba(43,42,38,.28)';c.beginPath();c.ellipse(x+1.5,y,4.5*Math.min(1,k),1.7*Math.min(1,k),0,0,7);c.fill();y+=dy;
  c.strokeStyle=IK;c.lineWidth=1.4;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-h);c.stroke();
  c.fillStyle=col;c.beginPath();const w=14*s,a=9*s,O=q=>Math.sin(t*5.2-q*3.6)*1.7*q;c.moveTo(x+.6,y-h);for(let q=0;q<=1;q+=.125)c.lineTo(x+.6+w*q,y-h+O(q));for(let q=1;q>=0;q-=.125)c.lineTo(x+.6+w*q,y-h+a+O(q));c.closePath();c.fill();}
export function joueur([x,y],t,k=1){if(k<=0)return;const b=(t%1.8)/1.8;rond(x,y,(9+11*sort(b))*k,`rgba(43,100,176,${.24*(1-b)})`);rond(x,y,9.5*k,'rgba(43,100,176,.2)','rgba(43,100,176,.65)',1);rond(x,y,5.8*k,BLEU);}
// une balle en vol de a à b (points de l'écran) : k = où elle en est ; elle monte, son ombre reste au sol, sa trace la suit
export function vol(a,b,k,{h=74,s=1,dev=0}={}){if(k<=0||k>=1)return;const n=[-(b[1]-a[1]),b[0]-a[0]],L=Math.hypot(...n)||1,P=q=>{const S=Math.sin(Math.PI*q),g=mix(a,b,q);return [g[0]+n[0]/L*dev*S,g[1]+n[1]/L*dev*S,S];};
  const g=P(k);rond(g[0],g[1],2.6*s,'rgba(43,42,38,.22)');
  for(let i=16;i>0;i--){const q=k-i*.013;if(q<=0)continue;const p=P(q);rond(p[0],p[1]-p[2]*h,(1-i/17)*2.7*s,`rgba(43,42,38,${.32*(1-i/17)})`);}
  rond(g[0],g[1]-g[2]*h,(3.6+2.4*g[2])*s,'#fff',IK,1.1);}
export const balle=([x,y],s=1)=>{rond(x+.8,y+1.4,3.6*s,'rgba(43,42,38,.25)');rond(x,y,3.7*s,'#fff',IK,1.1);};
// un coup marqué : le point s'écrase sur la carte, un cercle s'en va
export function marque([x,y],num,t,a,{gauche,col=IK,s=1}={}){const k=ressort(t,a,.5);if(k<=0)return;const o=va(t,a,a+.7,sort);if(o<1)rond(x,y,4+22*o,null,`rgba(228,87,46,${1-o})`,1.6);
  rond(x,y,4.6*k*s,col,PP,1.2);if(num!=null&&num!=='')mot(gauche?x-11:x+11,y+4.3+(1-Math.min(1,k))*8,num,{s:12,w:600,r:gauche,col:`rgba(43,42,38,${borne(k)})`});}
export function piquet([x,y],k,col){if(k<=0)return;const d=(1-Math.min(k,1))*-40;c.save();c.translate(x,y+d);c.beginPath();c.moveTo(-3.6,-25);c.lineTo(3.6,-25);c.lineTo(3.6,-5);c.lineTo(0,0);c.lineTo(-3.6,-5);c.closePath();c.fillStyle=col;c.fill();c.strokeStyle=IK;c.lineWidth=1.1;c.lineJoin='round';c.stroke();c.restore();}
// le doigt. D = [{t, x, y, h: durée de l'appui, par: [[t,[x,y]],…] le chemin pendant l'appui}]
export function doigt(t,D,clair){for(const d of D){const h=d.h||.16,a=d.t,z=a+h;if(t<a-.6||t>z+.55)continue;const P=d.par?suite(t,d.par,d.e||doux):[d.x,d.y],ap=va(t,a-.6,a-.08,sort),dp=va(t,z+.05,z+.55),k=ap*(1-dp),ec=va(t,a-.12,a,sort)*(1-va(t,z,z+.22,sort)),x=P[0]+(1-ap)*34+dp*20,y=P[1]+(1-ap)*46+dp*30;
    const o=va(t,a,a+.55,sort);if(t>=a&&o<1)rond(P[0],P[1],12+22*o,null,clair?`rgba(236,228,210,${.7*(1-o)})`:`rgba(43,42,38,${.45*(1-o)})`,1.4);
    rond(x,y,(17-4*ec)*k,clair?'rgba(236,228,210,.38)':'rgba(43,42,38,.2)',clair?PP:'rgba(43,42,38,.6)',1.5);}}

/* ---------- l'écran de jeu ---------- */
// les boutons de l'iPhone : un rectangle arrondi, et la capsule de choix dont la pastille claire glisse (pos : 0 = premier choix)
export const arrondi=(x,y,w,h,fond,trait,r=14,e=1)=>{c.beginPath();c.roundRect?c.roundRect(x+e/2,y+e/2,w-e,h-e,Math.max(0,Math.min(r,w/2,h/2))):c.rect(x+e/2,y+e/2,w-e,h-e);if(fond){c.fillStyle=fond;c.fill();}if(trait){c.strokeStyle=trait;c.lineWidth=e;c.stroke();}};
export function capsule(x,y,w,h,N,pos,dessin,r=h/2){const l=(w-4)/N.length;arrondi(x,y,w,h,'rgba(43,42,38,.09)',null,r,0);c.save();c.shadowColor='rgba(43,42,38,.22)';c.shadowBlur=5;c.shadowOffsetY=1.5;arrondi(x+2+l*pos,y+2,l,h-4,'#fffdf6',null,r-2,0);c.restore();
  N.forEach((n,i)=>{const X=x+2+l*(i+.5);dessin?dessin(X,i,n):mot(X,y+h/2+4.7,n,{s:13.5,w:600,f:'sf',m:1});});}
// l'étiquette du haut, qui se déroule depuis la gauche
export function etiquette(x,y,L,k=1,h=34){if(k<=0)return;const l=L.map((q,i)=>q.l||(large(q.t,{s:12,w:i?400:600,f:'sf'})+13+(q.rond?13:0))),w=l.reduce((a,b)=>a+b,0)+13;
  cadre(x,y,w*k+(k<1?0:1),h,()=>{arrondi(x,y,w*k,h,'#f7f2e4',null,h/2,0);let X=x+3;L.forEach((q,i)=>{let g=X+10;if(q.rond){{const v=q.rond==='vide',o=q.rond==='creux';rond(g+4.5,y+h/2,o?3.9:4.3,v||o?null:q.rond,v?'#8f897b':o?'#d99a2b':q.rond,o?2.2:1.4);};g+=13;}q.dessin?q.dessin(g,y+h/2+3.7):mot(g,y+h/2+4.3,q.t,{s:12,w:i?400:600,f:'sf',col:i?'#57524a':IK});X+=l[i];});});}
export const BT='#f7f2e4'; // le bouton clair de l'app : crème (--bt)
// son ombre légère (--ob), pour un bouton de l'accueil ou un titre : ce que f dessine la reçoit
export const ombre=f=>{const g=toile();g.save();g.shadowColor='rgba(43,42,38,.16)';g.shadowBlur=8;g.shadowOffsetY=1;f();g.restore();};
export const plus=(y=10,k=1)=>{if(k<=0)return;const x=W-46+(1-k)*60;rond(x+17,y+17,17,BT);for(const i of [-1,0,1])rond(x+17+i*5.5,y+17,1.35,IK);};
// le panneau du bas : la distance, et la piste. gl : où est le bouton, de 0 (il attend) à 1 (au bout, le coup est noté) ; pres : près du drapeau,
// il attend au milieu (0 à 1), et gl va de -1 (dans le trou) à 1 (encore un coup) : le mot du geste s'écrit alors à côté de la distance.
// note (0 à 1) : « coup noté » et le rond « Annuler », dont l'anneau se vide (reste, de 1 à 0) ; la piste reste libre. tab : le tableau de score, à droite de la distance
// (lot 159) ; « coup noté » et le mot du geste prennent sa place le temps de se montrer. monte : le panneau arrive par le bas ; piste : à 0, la distance seule
// le tableau de score : une case par coup jusqu'au par, la noire est le coup à jouer (au-delà du par, sa case est à l'écart), le score de la partie au bout,
// et dessous ce que vaut le coup à jouer. xd : son bord droit, yb : son bas. k : coups déjà joués au trou
function tableau(xd,yb,{k=0,par=4,sc='',mot:m=''}){const C=18,H1=18,H2=15,e=.8,cz=k+1,ecart=cz>par,o={s:7.2,w:600,f:'sf',k:.11},M=String(m).toUpperCase(),
    lc=par*C+(ecart?5+C:0),w=Math.max(lc+Math.max(28,large(sc,{s:10.5,w:600,f:'sf'})+10),large(M,o)+13)+2*e,x=xd-w,y=yb-H1-H2-2*e,X=x+e,Y=y+e;
  const noire=(q,n)=>{boite(q,Y,C,H1,IK);mot(q+C/2-e/2,Y+H1/2+3.4,n,{s:9.5,w:600,f:'sf',m:1,col:PP});};
  for(let i=1;i<=par;i++){const q=X+(i-1)*C;if(i===cz)noire(q,i);else mot(q+C/2-e/2,Y+H1/2+3.4,i,{s:9.5,f:'sf',m:1,col:i<cz?IK:MU});boite(q+C-e,Y,e,H1,IK);}
  if(ecart){const q=X+par*C+5;boite(q-e,Y,e,H1,IK);noire(q,cz);boite(q+C-e,Y,e,H1,IK);}
  mot((X+lc+xd-e)/2,Y+H1/2+3.8,sc,{s:10.5,w:600,f:'sf',m:1});boite(X,Y+H1,w-2*e,e,IK);mot(X+6,yb-e-4.3,M,o);boite(x,y,w,H1+H2+2*e,null,IK,e);}
export function panneau(y,h,val,unite,{gl=0,pres=0,note=0,titre='',reste=1,tab,dx=0,monte=1,piste=1,T}={}){c.save();c.translate(dx,0);cadre(0,y-14,W,h+14,()=>{const Y=y+(1-monte)*(h+14);
    c.save();c.shadowColor='rgba(43,42,38,.2)';c.shadowBlur=14;arrondi(0,Y,W,h+40,PP,null,24,0);c.restore();
    const l=compteur(18,Y+58,val,48,IK,600,'sf');mot(18+l+5,Y+58,unite,{s:15,f:'sf',col:MU});const o={s:12,f:'sf',r:1,col:IK,w:600};
    if(note>.5)mot(W-60,Y+57,titre,o);else if(pres>.5&&Math.abs(gl)>.02)mot(W-18,Y+57,gl<0?T.dans:T.encore,{...o,col:gl<0?VERT:IK});
    else if(tab)tableau(W-18,Y+58,tab);
    if(note>0){const x=W-35.5,q=Y+47;c.save();c.globalAlpha=note;rond(x,q,17.5,'rgba(43,42,38,.09)');c.strokeStyle=IK;c.lineJoin=c.lineCap='round';
      if(reste>0){c.beginPath();c.arc(x,q,16.7,-Math.PI/2,-Math.PI/2+6.2832*reste);c.lineWidth=1.5;c.stroke();}
      c.translate(x-7.3,q-7.9);c.scale(.61,.61);c.lineWidth=2;c.stroke(P2('annuler','M9 7L5 11l4 4M5.5 11H15a4 4 0 0 1 0 8h-3'));c.restore();}
    if(!piste)return;const X=18,L=W-36,H=50,B=Y+76,R=H/2,b=42,m=(L-H)/2,x=mix(gl,m+gl*m,pres)+(1-pres)*gl*(L-H-1);
    arrondi(X,B,L,H,'rgba(43,42,38,.09)',null,R,0);
    const a=pres>.5?L/2:0;if(Math.abs(gl)>.02){c.save();arrondi(X,B,L,H,null,null,R,0);c.beginPath();c.roundRect?c.roundRect(X,B,L,H,R):c.rect(X,B,L,H);c.clip();gl<0?arrondi(X+x,B,a-x,H,VERT,null,R,0):arrondi(X+a,B,x+H-a,H,AC,null,R,0);c.restore();}
    if(pres<1){c.globalAlpha=(1-pres)*(1-borne(Math.abs(gl)*2.2));mot(X+H+(L-H)/2-4,B+R+4.8,T.glisser,{s:13.5,f:'sf',m:1,col:MU});}
    if(pres>0){c.globalAlpha=pres;const q=Math.abs(gl)>.2,g=q&&gl<0?PP:VERT,d=q&&gl>0?PP:MU;c.lineWidth=1.8;c.lineJoin=c.lineCap='round';c.strokeStyle=g;c.beginPath();c.moveTo(X+20,B+34);c.lineTo(X+20,B+16);c.lineTo(X+31,B+20.5);c.lineTo(X+20,B+25);c.stroke();rond(X+L-25,B+R,6.5,null,d,1.8);rond(X+L-25,B+R,1.4,d);}
    c.globalAlpha=1;rond(X+4+b/2+x,B+R,b/2,IK);c.strokeStyle='#fffdf6';c.lineWidth=2;c.lineJoin=c.lineCap='round';const e=X+4+b/2+x;for(const [s,p] of pres>.5?[[-1,5],[1,5]]:[[1,-1.5]]){c.beginPath();c.moveTo(e+s*p,B+R-5);c.lineTo(e+s*(p+4.5),B+R);c.lineTo(e+s*p,B+R+5);c.stroke();}});c.restore();}
export const bouton=(x,y,w,h,txt,{noir=1,appui=0,fleche}={})=>{const e=appui*1.6;arrondi(x+e,y+e,w-2*e,h-2*e,noir?IK:'rgba(43,42,38,.09)',null,h/2,0);const col=noir?PP:IK,o={s:15,w:600,f:'sf'},l=large(txt,o)+(fleche?34:0);mot(x+w/2-l/2,y+h/2+5.3,txt,{...o,col});
  if(fleche){const X=x+w/2+l/2-24,Y=y+h/2;c.strokeStyle=col;c.lineWidth=1.1;c.beginPath();c.moveTo(X,Y);c.lineTo(X+24,Y);c.moveTo(X+20,Y-4);c.lineTo(X+24,Y);c.lineTo(X+20,Y+4);c.stroke();}};
export const etoile=(x,y,r,plein,col=AC)=>{c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;c.lineTo(x+q*Math.cos(a),y+q*Math.sin(a));}c.closePath();if(plein>0){c.save();c.clip();c.fillStyle=col;c.fillRect(x-r,y+r-2*r*plein,2*r,2*r);c.restore();}c.strokeStyle=col;c.lineWidth=1.3;c.lineJoin='round';c.stroke();};
export const toile=()=>c;

/* ---------- la projection ---------- */
// pose une scène dessinée : {h, T, fixe, alt, dessin(t)}
export function projeter(ou,s,calme){
  ou.innerHTML=`<div class="dS" role="img" aria-label="${s.alt.replace(/"/g,'&quot;')}"><canvas aria-hidden="true"></canvas></div>`;
  const cadreE=ou.firstChild,cv=cadreE.firstChild,x=cv.getContext('2d');let k=0,t=calme?s.fixe:0,avant=0,id=0,vit=false;
  const image=()=>{if(!k)return;c=x;x.setTransform(k,0,0,k,0,0);x.fillStyle=PP;x.fillRect(0,0,W,s.h);x.save();s.dessin(t);x.restore();};
  const taille=()=>{const l=cadreE.clientWidth;if(!l)return;const d=Math.min(3,window.devicePixelRatio||1),e=l/W;cv.style.width=l+'px';cv.style.height=s.h*e+'px';cv.width=Math.round(l*d);cv.height=Math.round(s.h*e*d);k=cv.width/W;cadreE.style.height=s.h*e+2+'px';image();};
  // une image sautée ne fait pas sauter la scène : le temps n'avance jamais de plus de 50 ms
  const tour=n=>{if(!vit)return;t=(t+Math.min(.05,Math.max(0,(n-avant)/1000)))%s.T;avant=n;image();id=requestAnimationFrame(tour);};
  taille();const ro=window.ResizeObserver?new ResizeObserver(taille):null;if(ro)ro.observe(ou);
  if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('600 19px Newsreader,Georgia,serif'),document.fonts.load('500 13px "IBM Plex Sans Condensed"'),document.fonts.load('600 13px "IBM Plex Sans Condensed"')]).then(image,()=>{});
  return {duree:s.T,aller(v){t=v;image();},jouer(){if(calme||vit)return;vit=true;avant=performance.now();id=requestAnimationFrame(tour);},arreter(){vit=false;cancelAnimationFrame(id);},enlever(){vit=false;cancelAnimationFrame(id);ro&&ro.disconnect();ou.innerHTML='';}};}

// le cadre d'une scène
export const CSS=`.dS{position:relative;overflow:hidden;border:1px solid var(--ik);background:var(--pp);box-sizing:border-box;-webkit-user-select:none;user-select:none}
.dS canvas{display:block}`;
