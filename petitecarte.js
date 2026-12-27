// Tee Line : la petite carte de l'accueil, celle du golf que « Jouer » propose, ou de la partie en cours.
// Elle naît sur la feuille vide : le haut du fil se détache, passe par tous les trous d'une traite et s'ouvre en fairways derrière lui (choix de francois, 27 déc. : « Le fil »).
// Fairways, greens et eau, rien d'autre, et la ligne orange du trou où l'on est. Aucune image n'est cachée dessous : à chaque instant, on calcule où est chaque trait
// et de combien chaque forme est ouverte. Une fois posée, elle est le haut du fil : celui de l'accueil s'arrête sous elle.
//   entrer      l'accueil arrive : elle se trace (une fois par lancement), ou elle est déjà là (au retour d'un parcours)
//   rentrer     une page s'ouvre : le fil repousse vers le haut, et la carte y rentre à son passage
//   ressortir   la page se referme : le fil redescend, et la carte en ressort
// Tant que ses formes ne sont pas arrivées (premier lancement, pas de réseau), le fil reste entier : il ne manque rien à l'écran.
// Elles sont dans lidar/<golf>/trace.json : 13 Ko par golf, faits par outils/parcours/petite_carte.py.
import {lire} from './fichiers.js';
import {calme,PETITE} from './fil.js';

const {hypot,min,max,round,floor,ceil,exp,abs,atan2,sin,cos,PI}=Math;
const IK='#2b2a26',AC='#e4572e',FW='#dcdcc0',GR='#bccb9d',EAU='#cfd8d3';
const X0=30.5,HAUT=40; // le fil : son milieu ; la feuille de la carte commence 40 points sous le haut de l'en-tête, et le fil 22 points plus bas (.hLn)

/* ---------- petits calculs ---------- */
const b1=k=>k<0?0:k>1?1:k,lisse=k=>(k=b1(k),k*k*(3-2*k)),plus=k=>(k=b1(k),k*k*k*(k*(k*6-15)+10)),sort=k=>1-(1-b1(k))**3,entre=k=>(k=b1(k),k<.5?4*k*k*k:1-(2-2*k)**3/2);
const mi=(a,b,k=.5)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]),dir=(a,b)=>{const l=dist(a,b)||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
const centre=P=>{let x=0,y=0;for(const p of P){x+=p[0];y+=p[1];}return [x/P.length,y/P.length];};
const longueurs=P=>{const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+dist(P[i],P[i-1]));return L;};
// la même ligne en n pas égaux
const egal=(P,n)=>{const L=longueurs(P),T=L.at(-1),o=[];let j=0;for(let i=0;i<=n;i++){const s=T*i/n;while(j<P.length-2&&L[j+1]<s)j++;o.push(mi(P[j],P[j+1],L[j+1]>L[j]?b1((s-L[j])/(L[j+1]-L[j])):0));}return o;};
// adoucit une ligne ; s : la force, un nombre ou un par point ; les deux bouts restent en place
const adoucir=(P,s)=>P.map((p,i)=>{const e=max(.01,s.length?s[i]:s),q=min(ceil(e*3),i,P.length-1-i);let X=0,Y=0,S=0;
  for(let d=-q;d<=q;d++){const a=P[i+d],w=exp(-d*d/(2*e*e));X+=a[0]*w;Y+=a[1]*w;S+=w;}return [X/S,Y/S];});
// un contour rond et tendu à partir de quelques points : courbe de degré 3, sans angle ni cassure
const NC=4,rondir=p=>{const n=p.length,o=[];for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],e=p[(i+2)%n];
  for(let k=0;k<NC;k++){const t=k/NC,w=1-t,A=w*w*w/6,B=(3*t*t*t-6*t*t+4)/6,E=t*t*t/6,C=1-A-B-E;o.push([A*a[0]+B*b[0]+C*c[0]+E*e[0],A*a[1]+B*b[1]+C*c[1]+E*e[1]]);}}return o;};
const plat=P=>{const o=new Float32Array(P.length*2);P.forEach((p,i)=>{o[2*i]=p[0];o[2*i+1]=p[1];});return o;};
// la courbe des mouvements de l'app (DOUX, fil.js), calculée : une image à la fois
const doux=x=>{x=b1(x);let a=0,b=1,t=x;for(let i=0;i<22;i++){const w=1-t,v=3*w*w*t*.45+3*w*t*t*.25+t*t*t;if(abs(v-x)<1e-5)break;if(v<x)a=t;else b=t;t=(a+b)/2;}const w=1-t;return 3*w*t*t+t*t*t;};

/* ---------- le dessin d'un golf sur une feuille de W × H ----------
   D : ses formes ; trou : le trou en cours (0 : aucun). Rend dessiner(g,t,or,pli) : l'image à t millisecondes ; or : de combien la ligne orange est tracée (rien : à son heure) ;
   pli : {y,z}, la hauteur où est la tête du fil quand la carte y rentre, et sur quelle hauteur elle se resserre au-dessus ; marge : la place prise en haut par le bandeau. */
function dessin(D,W,H,trou,marge){
  const serre=H<200,B=[20,(serre?12:18)+marge,W-40,H-(serre?25:42)-marge],F0=22; // B : où tient le golf ; F0 : le haut du fil
  /* l'échelle : tout le golf, son eau comprise en hauteur, tient dans la boîte */
  const E=D.t.flatMap(t=>[...t.f.flatMap(f=>f.p),...(t.g?t.g.p:[]),...t.l]),borne=(L,i)=>{let a=1e9,b=-1e9;for(const p of L){a=min(a,p[i]);b=max(b,p[i]);}return [a,b];};
  const [x0,x1]=borne(E,0),[y0,y1]=borne([...E,...D.w.flatMap(w=>w.p)],1),z=min(B[2]/(x1-x0),B[3]/(y1-y0),.5),ox=B[0]+B[2]/2-z*(x0+x1)/2,oy=B[1]+B[3]/2-z*(y0+y1)/2,pt=q=>[ox+z*q[0],oy+z*q[1]];
  const EP=min(1.05,max(.68,.44+1.8*z)); // plus le golf est grand, plus le trait est fin

  /* les formes : deux bords (G, Q) partent du même bout, côté départ, et se rejoignent à l'autre ; ar : la ligne du milieu, d'où elle s'ouvre */
  const forme=(o,pas)=>{const p=rondir(o.p.map(pt)),N=p.length,m=o.m*NC,a=p.slice(0,m+1),b=[p[0],...p.slice(m).reverse()],la=longueurs(a).at(-1),lb=longueurs(b).at(-1),n=min(1000,max(8,round((la+lb)/2/pas)))+1,G=egal(a,n-1),Q=egal(b,n-1);
    const F={n,G:plat(G),Q:plat(Q),ar:adoucir(G.map((q,i)=>mi(q,Q[i])),4),c:centre(p)};
    if(o.b){const rive=new Uint8Array(N);for(const [s,l] of o.b)for(let i=0;i<=l*NC;i++)rive[(s*NC+i)%N]=1; // un fleuve, la mer : l'encre ne suit que la vraie rive
      const v=P=>Uint8Array.from(P,q=>{let d=1e9,j=0;p.forEach((r,i)=>{const u=(r[0]-q[0])**2+(r[1]-q[1])**2;if(u<d)[d,j]=[u,i];});return rive[j];});F.rg=v(G);F.rq=v(Q);}
    return F;};
  const TR=D.t.map(t=>({f:t.f.map(f=>forme(f,2)),g:t.g&&forme(t.g,1.6),l:t.l.map(pt)}));
  const EX=D.w.map(o=>{const w=o.p,n=w.length;let a=0,b=0,m=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const d=dist(w[i],w[j]);if(d>m)[m,a,b]=[d,i,j];}
    return {a:pt(w[a]),b:pt(w[b]),p:w.map(pt),sens:s=>{const i=s?b:a,j=s?a:b;return forme({p:[...w.slice(i),...w.slice(0,i)],m:(j-i+n)%n,b:o.b&&o.b.map(([s,l])=>[(s-i+n)%n,l])},2.5);}};});
  // le chemin d'un trou : le départ, le milieu du fairway, le centre du green
  for(const T of TR){T.c=T.g?T.g.c:T.l.at(-1);const P=(T.f.length?T.l.slice(0,1):T.l.slice(0,-1)).map(q=>({q,v:1}));
    for(const f of T.f){let e=f.n-1,d=1e9;f.ar.forEach((q,i)=>{const u=dist(q,T.c);if(u<d)[d,e]=[u,i];});if(d>9||e<f.n*.4)e=f.n-1;f.fin=e;f.ar.forEach((q,i)=>{if(i<=e)P.push({q,f,i,v:0});});}
    P.push({q:T.c,c:1,v:.25});T.P=P;}

  /* 1. un seul chemin : le haut du fil de l'accueil, puis les trous à la suite, d'un green au départ suivant */
  const L=[],lien=(a,u,b,v,e,f,x)=>{for(let k=1;k<14;k++){const t=k/14,w=1-t;L.push({q:[0,1].map(i=>w**3*a[i]+3*w*w*t*(a[i]+u[i]*e)+3*w*t*t*(b[i]-v[i]*f)+t**3*b[i]),v:1,x});}};
  const vers=T=>dir(T.P[0].q,T.P[min(6,T.P.length-1)].q);
  {const a=TR[0].P[0].q,d=dist([X0,F0],a),r=min(11,d*.2),cx=X0+r,fi=1.5*PI+max(-1,min(2.2,atan2(a[1]-F0,a[0]-cx)+.18));let p=[X0,F0];L.push({q:[X0,H],v:0},{q:p,v:0,haut:1});
    for(let k=1;k<=12;k++){const u=PI+(fi-PI)*k/12;p=[cx+r*cos(u),F0+r*sin(u)];L.push({q:p,v:0});}
    lien(p,[-sin(fi),cos(fi)],a,vers(TR[0]),d*.4,d*.38,1);}
  TR.forEach((T,h)=>{if(h){const A=TR[h-1].P,a=A.at(-1).q,b=T.P[0].q,d=dist(a,b);lien(a,dir(A[max(0,A.length-7)].q,a),b,vers(T),d*.36,d*.36,1);}T.P.forEach(p=>L.push({...p,h}));});
  const S=[{...L[0]}];for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],n=max(1,round(dist(a.q,b.q)/1.5));for(let k=1;k<n;k++)S.push({q:mi(a.q,b.q,k/n),v:a.f&&a.f===b.f?0:max(a.v,b.v),x:b.x});S.push({...b});}
  const N=S.length,v=adoucir(S.map(s=>[s.v,s.x||0]),5),N0=max(0,S.findIndex(s=>s.haut)),N1=S.findIndex(s=>s.h===0),Q=adoucir(S.map(s=>s.q),v.map((k,i)=>i<=N0?.01:min((i-N0)/12,3+4.5*k[0])));

  /* 2. la vitesse : un peu plus lente dans les virages, un peu plus vive d'un green au départ suivant, jamais d'à-coup */
  const w=adoucir(Q.map((b,i)=>{const a=Q[max(0,i-3)],c=Q[min(N-1,i+3)],u=[b[0]-a[0],b[1]-a[1]],s=[c[0]-b[0],c[1]-b[1]],an=abs(atan2(u[0]*s[1]-u[1]*s[0],u[0]*s[0]+u[1]*s[1]));return [(1+.5*min(1,an/1.1))*(1-.3*v[i][1]),0];}),10),C=[0];
  for(let i=1;i<N;i++)C.push(C[i-1]+dist(Q[i],Q[i-1])*w[i][0]);
  const LF=C[N0],tot=C[N-1],T0=160,DUR=max(2400,min(4000,tot*1.55)),OUV=1050,ri=.12,ro=.12,V=1/(1-(ri+ro)/2),course=k=>k<ri?V*k*k/(2*ri):k>1-ro?1-V*(1-k)**2/(2*ro):V*(k-ri/2);
  const heure=c=>{const y=b1(c/tot);let a=0,b=1;for(let i=0;i<26;i++){const m=(a+b)/2;if(course(m)<y)a=m;else b=m;}return T0+DUR*(a+b)/2;};
  const tete=Float32Array.from(C,(c,i)=>i<=N0?-1:heure(c-LF)),queue=Float32Array.from(C,c=>heure(c)); // le trait garde toujours la même longueur, celle du bout de fil qui s'est détaché

  /* 3. chaque fairway retient à quelle heure le trait le traverse ; dedans : ces bouts de chemin, c'est le fairway qui les dessine */
  const dedans=new Uint8Array(N),J=new Map();
  S.forEach((s,j)=>{if(s.c)TR[s.h].jc=j;if(s.f){if(!J.has(s.f))J.set(s.f,[]);J.get(s.f)[s.i]=j;}});
  for(const [f,L] of J){const j=Array.from({length:f.n},(_,i)=>L[min(i,f.fin)]);f.O=plat(j.map(i=>Q[i]));f.T=Float32Array.from(j,i=>tete[i]);for(let i=j[0];i<j[f.n-1];i++)dedans[i]=1;}
  for(const T of TR)T.tg=tete[T.jc];
  // l'eau s'ouvre quand le trait passe à côté d'elle
  for(const e of EX){let j=0,d=1e9;for(let i=N1;i<N;i+=2)for(let k=0;k<e.p.length;k+=2){const u=dist(Q[i],e.p[k]);if(u<d)[d,j]=[u,i];}
    e.F=e.sens(dist(e.b,Q[j])<dist(e.a,Q[j]));e.F.O=plat(e.F.ar);e.F.T=Float32Array.from({length:e.F.n},(_,i)=>tete[j]+420*i/e.F.n);}
  const tOr=trou?TR[trou-1].tg+420:0;let total=max(TR.at(-1).tg+700,trou?tOr+950:0);
  for(const f of [...TR.flatMap(T=>T.f),...EX.map(e=>e.F)])total=max(total,f.T[f.n-1]+260+OUV);
  const OR=trou?adoucir(egal(TR[trou-1].P.map(p=>p.q),100),5):null;

  /* ---------- une image ---------- */
  let g=null,pl=null;const K=new Float32Array(1024);
  // pli : au passage de la tête du fil, chaque point glisse jusqu'à lui
  const px=(x,y)=>pl?X0+(x-X0)*lisse((pl.y-y)/pl.z):x,M=(x,y)=>g.moveTo(px(x,y),y),V1=(x,y)=>g.lineTo(px(x,y),y),encre=(c,e)=>{g.strokeStyle=c;g.lineWidth=e;g.stroke();};
  // F s'ouvre : chaque point va de la ligne du milieu (O) au bord ; F.T : l'heure où le trait passe en chaque point ; d : l'attente, o : la durée
  const ouvre=(F,t,fond,d,o,tri,ep)=>{const {n,G,Q,O,T}=F;if(t<=T[0])return;let e=0;while(e<n-1&&T[e+1]<=t)e++;const r=e<n-1?(t-T[e])/max(1,T[e+1]-T[e]):0;
    for(let i=0;i<=e;i++)K[i]=plus((t-T[i]-d-tri*i/n)/o);
    const bord=(B,i,f)=>{const x=O[2*i],y=O[2*i+1];f(x+(B[2*i]-x)*K[i],y+(B[2*i+1]-y)*K[i]);};
    g.beginPath();bord(G,0,M);for(let i=1;i<=e;i++)bord(G,i,V1);if(r>0)V1(O[2*e]+(O[2*e+2]-O[2*e])*r,O[2*e+1]+(O[2*e+3]-O[2*e+1])*r);for(let i=e;i>=0;i--)bord(Q,i,V1);g.closePath();g.fillStyle=fond;g.fill();
    if(F.rg){g.beginPath();for(const [B,R] of [[G,F.rg],[Q,F.rq]])for(let i=0,u=0;i<=e;i++){if(R[i]){bord(B,i,u?V1:M);u=1;}else u=0;}}
    encre(IK,ep);};
  // le green : il grandit depuis l'endroit où le trait arrive
  const eclot=(F,c,k)=>{if(k<=0)return;const {n,G,Q}=F,p=(B,i,f)=>f(c[0]+(B[2*i]-c[0])*k,c[1]+(B[2*i+1]-c[1])*k);
    g.beginPath();p(G,0,M);for(let i=1;i<n;i++)p(G,i,V1);for(let i=n-2;i>0;i--)p(Q,i,V1);g.closePath();g.fillStyle=GR;g.fill();encre(IK,EP);};
  const orange=k=>{if(k<=0)return;const b=100*min(1,k),j=floor(b);g.beginPath();M(...OR[0]);for(let i=1;i<=j;i++)V1(...OR[i]);if(j<100)V1(...mi(OR[j],OR[j+1],b-j));encre(AC,2);};
  return {z,ox,oy,total,H,dessiner(c,t,or,pli=null){g=c;pl=pli;g.lineJoin=g.lineCap='round';
    if(pli){g.save();g.beginPath();g.rect(-9,-9,W+18,max(0,pli.y)+9);g.clip();} // sous la tête du fil, tout est rentré : il n'y a plus que lui
    for(const e of EX)ouvre(e.F,t,EAU,80,OUV+100,160,.9*EP);
    for(const T of TR)for(const f of T.f)ouvre(f,t,FW,40,OUV,200,EP);
    // le trait, là où il n'est pas dans un fairway. Au repos il a l'épaisseur du fil de l'accueil ; en se détachant il prend celle de la carte, et sa queue s'affine
    const fine=lisse((t-T0)/420),ep=1+(EP-1)*fine;g.strokeStyle=IK;
    if(t<=queue[N-1])for(let i=0;i<N-1&&tete[i]<=t;i++){if(queue[i]<=t||dedans[i])continue;const r=tete[i+1]<=t?1:(t-tete[i])/max(1,tete[i+1]-tete[i]),a=Q[i],b=Q[i+1];
      g.lineWidth=ep*(1-fine*.8*(1-lisse((queue[i]-t)/170)));g.beginPath();M(a[0],a[1]);V1(a[0]+(b[0]-a[0])*r,a[1]+(b[1]-a[1])*r);g.stroke();}
    for(const T of TR)if(T.g)eclot(T.g,mi(Q[T.jc],T.c,lisse((t-T.tg)/450)),sort((t-T.tg)/620));
    if(OR)orange(or??entre((t-tOr)/900));
    if(!pli)return;g.restore();if(pli.y<H){g.beginPath();g.moveTo(X0,H);g.lineTo(X0,max(F0,pli.y));g.lineCap='butt';encre(IK,1);}}};}

/* ---------- la carte sur l'accueil ---------- */
const $=id=>document.getElementById(id);
const cv=$('pickMap');let but=null,D=null, // but : ce que l'accueil veut montrer, {id,url,trou,nom} ; D : ses formes, une fois arrivées
  A=null, // la carte à l'écran : {id,trou,...ses mesures,M:son dessin,t,or}
  etat='rien', // rien : le fil est entier ; trace : elle se dessine ; la : elle est posée ; pli : elle est rentrée dans le fil, une page est ouverte
  facon='',heure0=0; // comment elle arrive : '' l'accueil n'est pas encore entré ; trace ; pose ; fil (elle sort du fil). heure0 : pas avant
const fichiers=new Map(),charger=({id,url})=>{if(!fichiers.has(id))fichiers.set(id,lire(url).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();}).catch(()=>{fichiers.delete(id);return null;}));return fichiers.get(id);};
const pages=()=>$('pick').classList.contains('all')||!$('acc').hidden; // une page est par-dessus l'accueil

/* où elle tient : du haut du fil jusqu'au premier bouton, moins la place du nom du golf quand il s'écrit au-dessus de lui. Trop peu de place (petit écran, quatre boutons) : pas de carte */
function mesurer(){const pk=$('pick'),pg=pk.firstElementChild,b=$('pickList').querySelector('.hT');if(!but||!b||!b.offsetWidth)return null;
  let y=0;for(let e=b;e&&e!==pg;e=e.offsetParent)y+=e.offsetTop;const tS=pk.querySelector('.hHd').offsetTop,haut=tS+HAUT,H=round(y)-(but.nom?40:22)-haut,v=$('pickVip'),marge=v.firstChild?max(0,v.offsetTop+v.offsetHeight-haut):0;
  return H-marge<110?null:{W:pg.clientWidth,H,haut,marge,C:H-22};} // C : de combien le fil de l'accueil est raccourci
const pareil=(a,b)=>!!a&&!!b&&['W','H','haut','marge'].every(k=>a[k]===b[k]);

let R=1;
function peindre(pli){const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(R,0,0,R,0,0);A.M.dessiner(g,A.t,A.or,pli);}
// la feuille se pose à sa place, et le fil de l'accueil s'arrête à son bas : tout de suite, dans la même image
function poserFeuille(G){R=min(3,max(1,devicePixelRatio||1));cv.width=round(G.W*R);cv.height=round(G.H*R);cv.style.cssText=`top:${G.haut}px;width:${G.W}px;height:${G.H}px`;cv.hidden=false;couperFil(G.C);}
const fil=()=>$('pick').querySelector('.hLn'),couperFil=C=>{fil().style.clipPath=C?`inset(${C}px 0 0 0)`:'';};
function enlever(e='rien'){etat=e;cv.hidden=true;cv.classList.remove('pli');couperFil(0);}
function faire(G,t){A={...G,id:but.id,trou:but.trou,M:dessin(D,G.W,G.H,but.trou,G.marge),t,or:t===Infinity?1:undefined};poserFeuille(G);}

// une animation à la fois : la suivante arrête celle d'avant. f(ms) dessine l'image et dit s'il en faut une autre
let im=0,suite=null;
function animer(f){cancelAnimationFrame(im);if(suite)suite();return new Promise(ok=>{suite=ok;let t0=0;const pas=n=>{if(!t0)t0=n;if(cv.isConnected&&f(n-t0)){im=requestAnimationFrame(pas);return;}suite=null;ok();};im=requestAnimationFrame(pas);});}
const arreter=()=>{cancelAnimationFrame(im);if(suite){const s=suite;suite=null;s();}};

/* l'accueil dit ce qu'il montre, à chaque fois qu'il se dessine */
function poser(q){const id=q&&q.id;if(!q||!but||id!==but.id){but=q;D=null;if(q)charger(q).then(d=>{if(!but||but.id!==id||!d)return;D=d;essayer();});}
  else but=q;
  if(pages())return;if(etat==='pli'&&cv.hidden)etat='rien';if(etat==='trace'||etat==='la')ajuster();else essayer();} // une page est ouverte : la carte sera refaite en ressortant
// elle arrive, dès que l'accueil est entré et que ses formes sont là
let tm=0;
function essayer(){clearTimeout(tm);if(!facon||!but||!D||etat!=='rien'||pages())return;const att=heure0-performance.now();if(att>8&&!calme()){tm=setTimeout(essayer,att);return;}
  const G=mesurer();if(!G)return;const f=calme()?'pose':facon;facon='fil';
  if(f==='fil'){ressortir();return;}
  if(f==='pose'){faire(G,Infinity);etat='la';if(but.trou&&!calme()){A.or=0;peindre();animer(ms=>{A.or=entre((ms-260)/900);peindre();return ms<1180;});}else peindre();return;}
  faire(G,0);etat='trace';peindre();animer(ms=>{A.t=ms;peindre();if(ms<A.M.total)return true;A.t=Infinity;A.or=1;etat='la';return false;});}
// l'accueil a changé sous elle : un autre golf, un autre trou, ou un bouton de plus ou de moins
function ajuster(){const G=mesurer();
  if(!but||!G||!D||but.id!==A.id){const neuve=etat==='trace';rentrer().then(()=>{if(etat==='pli'&&!pages()){enlever();if(neuve)facon='trace';essayer();}});return;} // neuve : elle se traçait encore, le nouveau golf se trace à son tour
  if(pareil(G,A)&&but.trou===A.trou)return;
  const de=A,t=A.t;faire(G,t);if(t!==Infinity){A.or=undefined;peindre();return;}peindre();if(calme())return;
  const k=de.M.z/A.M.z,x=de.M.ox-k*A.M.ox,y=de.M.oy-k*A.M.oy,o={duration:520,easing:'cubic-bezier(.45,0,.25,1)'};cv.animate([{transform:`translate(${x}px,${y}px) scale(${k})`},{transform:'none'}],o); // le même golf : il glisse et change de taille d'un seul mouvement
  fil().animate([{clipPath:`inset(${de.C}px 0 0 0)`},{clipPath:`inset(${G.C}px 0 0 0)`}],o);}

/* La tête du fil monte (rentrer) ou redescend (ressortir) : au-dessus d'elle, sur la hauteur ZONE, la carte se courbe jusqu'à lui ; dessous, il n'y a plus que le fil.
   DELA : elle va un peu plus haut que la carte, et le fil est de nouveau entier. En montant elle devance le point du mot touché, en redescendant elle le suit : il n'est jamais dans le vide. */
const ZONE=420,DELA=14,RENTRE_MS=540,SORT_MS=640;
function rentrer(ms=calme()?0:RENTRE_MS){if(etat!=='trace'&&etat!=='la')return Promise.resolve();
  const b=A.H-24+ZONE,t0=A.t,fin=A.M.total;etat='pli';cv.classList.add('pli');
  return animer(t=>{if(t0!==Infinity)A.t=t0+t>fin?Infinity:t0+t;if(t<ms){peindre({y:b+(DELA-b)*doux(t/ms),z:ZONE});return true;}
    peindre({y:0,z:1});requestAnimationFrame(()=>{if(etat==='pli')enlever('pli');});return false;});} // une image de plus : le trait de la page a repris le bout de fil, la carte peut s'en aller
// delai : attendre avant de sortir ; debut(C) : elle sort, le trait de la page doit s'arrêter sous elle ; net : tout de suite, sans mouvement ; si : ce qui la fait sortir est toujours vrai
function ressortir({ms=SORT_MS,delai=0,debut,net,si}={}){arreter();const G=but&&D?mesurer():null;enlever();
  if(facon==='trace'||!facon){const att=net?0:delai+600;heure0=performance.now()+att;return attendre(att).then(essayer);} // pas encore tracée : elle le sera une fois l'accueil revenu
  if(!G)return Promise.resolve();
  if(net||calme()){faire(G,Infinity);etat='la';peindre();return Promise.resolve();}
  const partir=()=>{faire(G,Infinity);etat='la';const b=A.H-24+ZONE;peindre({y:0,z:1});if(debut)debut(G.C);
    return animer(t=>{if(t<ms){peindre({y:DELA+(b-DELA)*doux(t/ms),z:ZONE});return true;}peindre();return false;});};
  return delai?attendre(delai).then(()=>etat==='rien'&&(!si||si())?partir():0):partir();}
const attendre=ms=>new Promise(ok=>setTimeout(ok,ms));
// l'accueil est entré : elle se trace dans « delai » millisecondes, ou elle est déjà là. Rend une promesse : elle est là, ou elle tarde trop
function entrer(f,delai=0){facon=f;heure0=max(heure0,performance.now()+delai);essayer();if(f!=='pose'||!but||etat==='la')return Promise.resolve();
  return Promise.race([charger(but).then(()=>{}),attendre(250)]).then(()=>{if(etat==='rien'&&facon==='pose')facon='fil';});}

let tR=0;addEventListener('resize',()=>{clearTimeout(tR);tR=setTimeout(()=>{if((etat==='trace'||etat==='la')&&!pages()){const G=mesurer();if(G&&!pareil(G,A)){const t=A.t;faire(G,t);if(t!==Infinity)A.or=undefined;peindre();}else if(!G){arreter();enlever();}}else if(etat==='rien')essayer();},60);});
new MutationObserver(()=>{if((etat==='trace'||etat==='la')&&!pages())ajuster();}).observe($('pickVip'),{childList:true}); // le bandeau (relevés à valider) arrive : la carte lui fait de la place
// la partie est abandonnée : la ligne orange se retire
const oublier=()=>etat!=='la'||!A.trou||calme()?Promise.resolve():animer(ms=>{A.or=1-entre(ms/180);peindre();return ms<180;});
Object.assign(PETITE,{poser,patienter:ms=>{heure0=max(heure0,performance.now()+ms);},oublier,entrer,rentrer,ressortir,coupe:()=>etat==='trace'||etat==='la'?A.C:0});
