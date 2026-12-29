// Le mur de teeline.eu : tous les parcours de Tee Line, côte à côte, sur une feuille sans fin qui glisse sous le doigt.
// Toucher un golf l'agrandit, et ses trous se tracent l'un après l'autre ; toucher encore le repose.
// Rien n'est une image : chaque golf est dessiné d'après ses formes (golfs-1.json, golfs-2.json, écrits par outils/vitrine/golfs.mjs).
const IK='#2b2a26',PP='#ece4d2',AC='#e4572e',MU='#6b665a',EAU='#cbd6d2',HERBE='#dbd6b6',FW='#c6cca0',GR='#a3b97f';
const SF='-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,Roboto,"Helvetica Neue",sans-serif'; // l'écriture de l'iPhone ; Inter (vitrine.css) sur les autres appareils
const $=q=>document.querySelector(q),cv=$('.mur'),plaque=$('.p'),x=cv.getContext('2d'),dit=$('.vo');
const calme=matchMedia('(prefers-reduced-motion: reduce)');
const {min,max,floor,round,hypot,exp}=Math;

/* ---------- petits calculs ---------- */
const mod=(a,b)=>((a%b)+b)%b,mix=(a,b,k)=>a+(b-a)*k,borne=k=>k<0?0:k>1?1:k;
const lisse=k=>(k=borne(k),k*k*(3-2*k)),doux=k=>(k=borne(k),k<.5?4*k*k*k:1-(2-2*k)**3/2);
const ressort=k=>k<=0?0:k>=1.6?1:1-exp(-5.2*k)*Math.cos(8.5*k);

/* ---------- les golfs ---------- */
const golfs=[];let total=0,rang=18,pays={};
async function charger(f){const r=await fetch('vitrine/'+f);if(!r.ok)throw new Error(f+' '+r.status);const d=await r.json();total=d.total;if(d.rang){rang=d.rang;pays=d.pays;}for(const [i,g] of d.golfs)golfs[i]=g;}
const points=a=>{const o=[];let X=0,Y=0;for(let i=0;i<a.length;i+=2)o.push([X+=a[i],Y+=a[i+1]]);return o;};
const milieu=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const contour=(p,P)=>{const n=P.length;if(n<3)return;p.moveTo(...milieu(P[0],P[1]));for(let i=1;i<=n;i++)p.quadraticCurveTo(...P[i%n],...milieu(P[i%n],P[(i+1)%n]));p.closePath();};
// les formes d'un golf, prêtes à dessiner, et son cadre en mètres
function formes(g){if(g.o)return g.o;const fw=new Path2D(),gr=new Path2D(),eau=new Path2D(),T=[];let a=1e9,b=1e9,c=-1e9,d=-1e9;
  const vu=P=>{for(const q of P){a=min(a,q[0]);c=max(c,q[0]);b=min(b,q[1]);d=max(d,q[1]);}return P;};
  g.l.forEach((l,i)=>{const L=vu(points(l)),li=new Path2D();let n=0;L.forEach((q,j)=>{if(j){li.lineTo(...q);n+=hypot(q[0]-L[j-1][0],q[1]-L[j-1][1]);}else li.moveTo(...q);});
    for(const f of g.f[i])contour(fw,vu(points(f)));if(g.g[i])contour(gr,vu(points(g.g[i])));T.push({li,n,fin:L.at(-1)});});
  for(const w of g.w)contour(eau,points(w));
  return g.o={fw,gr,eau,T,cx:(a+c)/2,cy:(b+d)/2,w:c-a,h:d-b};}
// un golf dans un carré de côté s. gros : 0 sur le mur, 1 agrandi ; t : depuis combien de secondes il se trace
function dessine(c,g,s,{vif=0,gros=0,t=0}={}){const o=formes(g),z=min(s*.76/o.w,s*.76/o.h,s/1100),e=1/z,n=o.T.length;
  c.save();c.translate(s/2,s*.47);c.scale(z,z);c.translate(-o.cx,-o.cy);c.lineJoin=c.lineCap='round';
  c.fillStyle=EAU;c.fill(o.eau);c.strokeStyle=HERBE;c.lineWidth=max(58,3*e);for(const h of o.T)c.stroke(h.li);
  c.fillStyle=FW;c.fill(o.fw);c.fillStyle=GR;c.fill(o.gr);c.strokeStyle='rgba(43,42,38,.5)';c.lineWidth=.6*e;c.stroke(o.fw);c.stroke(o.eau);
  c.strokeStyle=c.fillStyle=vif?AC:IK;c.lineWidth=1.05*e;c.globalAlpha=1-.75*gros;for(const h of o.T)c.stroke(h.li);c.globalAlpha=1-gros;
  if(gros<1)for(const h of o.T){c.beginPath();c.arc(...h.fin,1.9*e,0,7);c.fill();}c.globalAlpha=1;
  if(gros>0){const pas=1.7/n,R=min(11,max(5.6,s/46));c.strokeStyle=AC;c.lineWidth=1.8*e;
    o.T.forEach((h,i)=>{const q=lisse((t-i*pas)/.42);if(q<=0)return;c.setLineDash(q<1?[h.n*q,h.n*2]:[]);c.globalAlpha=gros;c.stroke(h.li);});c.setLineDash([]);c.globalAlpha=1;
    c.textAlign='center';c.textBaseline='alphabetic';c.font=`500 ${R*e}px ${SF}`;
    o.T.forEach((h,i)=>{const r=ressort((t-i*pas-.34)/.45)*gros*R*e;if(r<=0)return;c.beginPath();c.arc(...h.fin,r,0,7);c.fillStyle=PP;c.fill();c.strokeStyle=IK;c.lineWidth=1.1*e;c.stroke();if(r>.7*R*e){c.fillStyle=IK;c.fillText(i+1,h.fin[0],h.fin[1]+.35*R*e);}});}
  c.restore();}

/* ---------- la feuille ---------- */
let W=0,H=0,D=1,C=0,tel=false,cam=[0,0],vit=[0,0],survol=null,pris=null,ouvert=null,age=0,avant=0;
const garde=new Map(); // les golfs déjà dessinés à la taille du mur ; les plus anciens s'en vont
function mesurer(){const w=innerWidth,h=innerHeight,d=min(2,devicePixelRatio||1);if(!w||!h||(w===W&&h===H&&d===D))return;W=w;H=h;tel=w<=820&&h>w;
  const c=tel?round(w/2.6):max(180,min(300,round(w/6.2)));if(c!==C||d!==D){if(C)cam=cam.map(v=>v/C*c);C=c;garde.clear();}
  D=d;cv.width=round(w*d);cv.height=round(h*d);}
const golf=(i,j)=>total?golfs[mod(i+j*rang,total)]:null; // la suite des golfs, sans fin dans les deux sens
const sous=(X,Y)=>{const i=floor((X+cam[0])/C),j=floor((Y+cam[1])/C),g=golf(i,j);return g?{i,j,g}:null;};
function vignette(g,vif){const k=vif?g.k2??={}:g.k1??={};let v=garde.get(k);if(v){garde.delete(k);garde.set(k,v);return v;}
  v=document.createElement('canvas');v.width=v.height=round(C*D);const c=v.getContext('2d');c.scale(D,D);dessine(c,g,C,{vif});garde.set(k,v);if(garde.size>140)garde.delete(garde.keys().next().value);return v;}
function mot(txt,X,Y,s,col,w=400,large){x.fillStyle=col;x.textAlign='center';x.textBaseline='alphabetic';x.font=`${w} ${s}px ${SF}`;const l=large&&x.measureText(txt).width;if(l>large)x.font=`${w} ${s*large/l}px ${SF}`;x.fillText(txt,X,Y);}
// la place du golf agrandi : au-dessus de la plaque au téléphone, à sa droite sur un grand écran
function place(){const p=plaque.getBoundingClientRect(),haut=tel?64:90;
  if(tel){const s=max(150,min(W-16,p.top-haut-6));return {s,X:(W-s)/2,Y:max(2,(p.top-haut-s)/2)};}
  const g=p.right+16,s=max(150,min(H-haut-10,W-g-20));return {s,X:g+(W-g-s)/2,Y:max(4,(H-haut-s)/2)};}
const fiche=g=>`${g.v===g.n?'':g.v+', '}${(pays[g.p]||[g.p])[window.vitrine.rang]||g.p} · ${g.h} ${window.vitrine.mots.trous} · ${window.vitrine.mots.par} ${g.par}`;

function image(t){x.setTransform(D,0,0,D,0,0);x.fillStyle=PP;x.fillRect(0,0,W,H);if(!total)return;
  let k=0;if(ouvert){ouvert.k=borne(ouvert.k);k=doux(ouvert.k);}
  const i0=floor(cam[0]/C),j0=floor(cam[1]/C);let neufs=0;
  for(let j=j0;j*C-cam[1]<H;j++)for(let i=i0;i*C-cam[0]<W;i++){const g=golf(i,j);if(!g||(ouvert&&ouvert.i===i&&ouvert.j===j))continue;
    const vif=!ouvert&&survol&&survol.i===i&&survol.j===j;if(!garde.has(g.k1)&&++neufs>10)continue; // dix golfs neufs par image, pas plus : le doigt ne sent rien
    const ici=g.vu??=age,q=calme.matches?1:lisse((age-ici-(ici<.1?.05*(i-i0+j-j0):0))/.5);if(q<=0)continue;
    const X=i*C-cam[0],Y=j*C-cam[1],e=.7+.3*q;x.globalAlpha=q*(1-.88*k);x.drawImage(vignette(g,vif),X+C*(1-e)/2,Y+C*(1-e)/2,C*e,C*e);mot(g.n,X+C/2,Y+C*.95,tel?11:13,vif?AC:MU,400,C-8);x.globalAlpha=1;}
  if(!ouvert)return;
  const {g}=ouvert,P=place(),s=mix(C,P.s,k),X=mix(ouvert.i*C-cam[0],P.X,k),Y=mix(ouvert.j*C-cam[1],P.Y,k);
  x.save();x.translate(X,Y);dessine(x,g,s,{gros:k,t:calme.matches?9:ouvert.t});x.restore();
  mot(g.n,X+s/2,Y+s*.95+k*(tel?10:14),mix(tel?11:13,tel?25:36,k),IK,k>.5?500:400,W-24);
  if(k>.7){x.globalAlpha=(k-.7)/.3;mot(fiche(g),X+s/2,Y+s*.95+(tel?33:43),tel?14:17,MU,400,tel?W-24:W-plaque.getBoundingClientRect().right-40);x.globalAlpha=1;}}

/* ---------- le mouvement ---------- */
let id=0;
function tour(n){id=requestAnimationFrame(tour);const dt=min(.05,max(0,(n-avant)/1000));avant=n;if(total)age+=dt;
  if(ouvert){const s=calme.matches?99:ouvert.ferme?-1/.42:1/.56;ouvert.k+=s*(calme.matches&&ouvert.ferme?-1:1)*dt;if(ouvert.k>.75)ouvert.t+=dt;if(ouvert.ferme&&ouvert.k<=0)ouvert=null;}
  else if(!pris){const f=exp(-dt*2.6),d=calme.matches?0:min(1,age/2);vit=[vit[0]*f,vit[1]*f];cam[0]+=(vit[0]+13*d)*dt;cam[1]+=(vit[1]+7*d)*dt;}
  image(n/1000);}
function ouvrir(o){if(!o)return;ouvert={...o,k:0,t:0,ferme:false};survol=null;vit=[0,0];dit.textContent=`${o.g.n}. ${fiche(o.g)}`;}
function fermer(){if(ouvert&&!ouvert.ferme){ouvert.ferme=true;dit.textContent='';}}

/* ---------- le doigt, la souris, le clavier ---------- */
const main=()=>{cv.style.cursor=pris&&pris.loin>6?'grabbing':ouvert?'default':'pointer';};
cv.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button)return;try{cv.setPointerCapture(e.pointerId);}catch(_){}pris={x:e.clientX,y:e.clientY,cam:[...cam],loin:0,H:[[e.clientX,e.clientY,e.timeStamp]]};vit=[0,0];});
cv.addEventListener('pointermove',e=>{if(!e.isPrimary)return;if(!pris){survol=e.pointerType==='mouse'?sous(e.clientX,e.clientY):null;main();return;}
  const X=e.clientX-pris.x,Y=e.clientY-pris.y;pris.loin=max(pris.loin,hypot(X,Y));if(pris.loin>6){if(ouvert)fermer();else{cam=[pris.cam[0]-X,pris.cam[1]-Y];survol=null;}}
  pris.H.push([e.clientX,e.clientY,e.timeStamp]);if(pris.H.length>6)pris.H.shift();main();});
cv.addEventListener('pointerup',e=>{if(!pris||!e.isPrimary)return;const h=pris.H,a=h[0],b=h.at(-1),d=(b[2]-a[2])/1000;
  if(pris.loin<=6){if(ouvert)fermer();else ouvrir(sous(e.clientX,e.clientY));}
  else if(!ouvert&&d>.01&&e.timeStamp-b[2]<80){const m=v=>max(-3200,min(3200,v));vit=[m(-(b[0]-a[0])/d),m(-(b[1]-a[1])/d)];}
  pris=null;main();});
cv.addEventListener('pointercancel',()=>{pris=null;});cv.addEventListener('pointerleave',()=>{survol=null;});
addEventListener('wheel',e=>{if(e.ctrlKey||plaque.contains(e.target)&&plaque.scrollHeight>plaque.clientHeight)return;e.preventDefault();if(ouvert){fermer();return;}const m=e.deltaMode===1?32:1;cam[0]+=e.deltaX*m;cam[1]+=e.deltaY*m;},{passive:false});
cv.addEventListener('keydown',e=>{const v={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(v){e.preventDefault();if(ouvert)fermer();else vit=v.map(q=>q*C*2.6);}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(ouvert)fermer();else{const P=place();ouvrir(sous(P.X+P.s/2,P.Y+P.s/2));}}
  else if(e.key==='Escape')fermer();});

/* ---------- le départ ---------- */
mesurer();addEventListener('resize',mesurer);
addEventListener('vitrine:langue',()=>{if(ouvert)dit.textContent=`${ouvert.g.n}. ${fiche(ouvert.g)}`;});
Promise.all(['400','500'].map(w=>document.fonts.load(w+' 13px Inter'))).catch(()=>{}).then(()=>{avant=performance.now();cancelAnimationFrame(id);id=requestAnimationFrame(tour);});
charger('golfs-1.json').then(()=>charger('golfs-2.json')).catch(e=>console.warn('Le mur :',e.message)); // sans la suite, le début se voit quand même
window.mur={ouvrir:k=>{for(let j=0;j<rang;j++)for(let i=0;i<rang;i++){const g=golf(i,j);if(g&&g.n===k){ouvrir({i,j,g});return true;}}return false;},fermer,aller:(X,Y)=>{cam=[X,Y];vit=[0,0];}};
