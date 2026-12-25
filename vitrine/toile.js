// Tee Line : le moteur des scènes de « Découvrir » (decouvrir-scenes.js). Une scène est redessinée à chaque image de l'écran, d'après l'heure t :
// rien n'avance par cran, un nombre défile chiffre par chiffre, une vue ne coupe jamais. Pas de fondu : ce qui arrive tombe, glisse ou se trace,
// et repart comme il est venu, pour que la boucle ne se voie pas.
//
// Le parcours est dessiné en traits depuis nos cartes (decouvrir-carte.js), en mètres : la vue va de l'Europe au trou sans perdre en finesse.
// (le parcours est dessiné par film.js)
export const W=317,HAUT=428,PETIT=317,IK='#2b2a26',PP='#ece4d2',AC='#e4572e',MU='#6b665a',GRIS='#aaa392',VERT='#3f6b3a',BLEU='#2b64b0',LN='rgba(43,42,38,.28)';
const SF='-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,Roboto,"Helvetica Neue",sans-serif'; // l'écriture de l'iPhone ; Inter (vitrine.css) sur les autres appareils
let c=null; // la toile en cours
export const sur=x=>{c=x;};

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
// f : 1 = les titres et les grands chiffres, 'sf' = ce qui se touche, sinon les petits textes. Une seule écriture, trois forces de trait
const police=(s,w,f)=>`${f==='sf'?w:f?500:w-100} ${s}px ${SF}`;
// la place d'un chiffre du compteur : le plus large des dix, dans l'écriture de cet appareil
const roue=(s,w,f)=>{c.font=police(s,w,f);return .96*Math.max(...[...'0123456789'].map(d=>c.measureText(d).width));};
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
export function compteur(x,y,v,s=58,col=PP,w=500,f){v=Math.max(0,v);const l=roue(s,w,f),h=s*1.02,n=Math.floor(v),k=entre1(borne((v-n-.3)/.4)),N=String(k>.5?n+1:n).length;c.font=police(s,w,f);c.textAlign='center';c.textBaseline='alphabetic';c.fillStyle=col;const o=l/2;
  cadre(x-2,y-s*.86,l*(N+.3)+4,s*1.02,()=>{for(let i=0;i<N;i++){const u=10**(N-1-i),d=Math.floor(n/u)%10,r=n%u===u-1?k:0,vide=u>1&&n<u; // un zéro devant ne s'écrit pas
    if(r<1&&!vide)c.fillText(d,x+o+i*l,y-r*h);if(r>0)c.fillText((d+1)%10,x+o+i*l,y+(1-r)*h);}});return l*N;}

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
