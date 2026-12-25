// carte.js : la carte du parcours, dessinée d'après les relevés LiDAR, et ses quatre styles (styles.js).
// Deux familles : « lavis » (sauge, carnet : des aplats de couleur sous les traits) et « encre » (lisere, talus : rien que des traits).
// Les dizaines d'essais qui y ont mené (pistes 1 et 10, faites avec Fable) ont été retirés le 22 décembre ; ils restent dans l'historique du dépôt.
import {STY} from './styles.js';
import {lire,adresse,veiller,morceaux} from './fichiers.js';
export async function init(C){
const {D,dem,x0,z0,WM,HM,THREE}=C;const BASE=C.base;let STYLE=STY[C.style]?C.style:'sauge';const TMP=[];
const PAPER='#ece4d2',INK='#2b2a26',VERT='#1f3a2b';
/* ---------- les quatre styles ----------
   Un trait = [couleur, épaisseur en mètres, opacité vu de près, opacité vu de loin]. */
const F1='#3f5236',F2='#5b6e4c'; // les deux verts de Sauge
const LAVIS={
 sauge:{pal:{rough:PAPER,fairway:'#d6d9bf',tee:'#d0d5ba',green:'#bdcaa9',sand:'#f5efdc',water:'#c9d7d6'},
  lignes:{minor:[F2,.17,.7,.45],major:[F1,.34,.9,.85],green:[F1,.065,.72],lab:F1},bord:F1,bordGreen:.9,collier:{w:1.2,col:'#cdd3b6'},
  arbres:{fond:'#c6c9b7',trait:F1,a:.55,ombre:{d:2.2,col:'#66695a',a:.24,flou:.9}}},
 carnet:{pal:{rough:'#dedcbc',fairway:'#f0ead8',tee:'#f0ead8',green:'#c3d39b',sand:'#f5efdc',water:'#c9d7d6'},
  points:{col:'#4a4a36',a:.42,loin:.5,m:9,n:34,r:1.2},
  lignes:{minor:[INK,.15,.55,.4],major:[INK,.34,.88,.85],green:[INK,.065,.68],lab:INK},bord:INK,bordGreen:.8,
  arbres:{fond:'#c8c9a9',trait:'#3d3a32',a:.7,ombre:{d:1.1,col:'#8a8573',a:.2,flou:0}}}};
const ENCRE={ // courbes : force ; surfaces et arbres : les mêmes épaisseurs pour les deux (TRAITS)
 lisere:{encre:VERT,courbes:.62,sable:'points',lisere:{green:['#b9cf95',1.6,.9],fairway:['#cfd6a8',2.2,.8],tee:['#cfd6a8',1,.8],water:['#b5ccd0',2,.9],bunker:['#e6d6a4',.8,.8]}},
 talus:{encre:INK,courbes:.45,sable:'fin',talus:true}};
const TRAITS={minor:.17,major:.32,fairway:.26,driving_range:.26,green:.34,tee:.18,bunker:.18,water:.14,tree:.16,g10:.06,g50:.11}; // hiérarchie renforcée
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
const SD={x:Math.SQRT1_2,z:Math.SQRT1_2}; // ombres vers le sud-est (soleil nord-ouest)
/* ---------- données LiDAR ---------- */
const im=n=>adresse(BASE+n).then(u=>new Promise((ok,ko)=>{const i=new Image(),fin=()=>{if(u.startsWith('blob:'))URL.revokeObjectURL(u);};
  i.onload=()=>{fin();ok(i);};i.onerror=()=>{fin();ko(new Error('image '+n));};i.src=u;}));
// relief.bin (écrit par outils/lidar/leger.py) : largeur, hauteur, puis pour chaque point l'écart en centimètres avec ce qu'annoncent ses voisins
function lireRelief(buf,dem){if(!buf||buf.byteLength<4)return;const o=new Uint8Array(buf),w=o[0]|o[1]<<8,h=o[2]|o[3]<<8;if(w*h!==dem.length)return;
  const q=new Int32Array(w*h);let k=4;
  for(let i=0;i<q.length;i++){let z=0,f=1,b;do{b=o[k++];z+=(b&127)*f;f*=128;}while(b>127);
    const g=i%w,d=z%2?-(z+1)/2:z/2;q[i]=d+(g?q[i-1]:0)+(i>=w?q[i-w]-(g?q[i-w-1]:0):0);}
  if(k===o.length)for(let i=0;i<q.length;i++)dem[i]=q[i]/100;} // fichier absent ou coupé : on garde le relief au décimètre du fichier de données
const G={};
// un réseau qui ne répond plus : au bout de 20 secondes sans rien recevoir, on ouvre avec la carte d'avant (index.html)
{const [contours,cvec,buf,ao,lab,bunk,hach]=await veiller(vivant=>{const js=n=>lire(BASE+n).then(async r=>{if(!r.ok)throw new Error(n);return JSON.parse(await (await morceaux(r,vivant)).text());});
  return Promise.all([js('contours.json'),js('canopy_vec.json'),
   lire(BASE+'relief.bin').then(async r=>r.ok?(await morceaux(r,vivant)).arrayBuffer():null).catch(()=>null),im('ao.png'),js('labels.json'),js('bunkers.json'),js('hachures.json')]);});
 Object.assign(G,{contours,cvec,ao,lab,bunk,hach});
 lireRelief(buf,dem);}
/* ---------- textures (faites une fois) ---------- */
function tint(img,color,alpha=1){const c=mk(img.width,img.height),q=c.getContext('2d');q.globalAlpha=alpha;q.drawImage(img,0,0);q.globalAlpha=1;q.globalCompositeOperation='source-in';q.fillStyle=color;q.fillRect(0,0,c.width,c.height);return c;}
const hasard=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const NZ=(()=>{const N=256,c=mk(N,N),q=c.getContext('2d'),imd=q.createImageData(N,N),r=hasard(3); // le grain du papier
  const oct=[[8,.45],[16,.25],[32,.17],[64,.13]],GG=oct.map(([f])=>{const g=new Float32Array(f*f);for(let i=0;i<g.length;i++)g[i]=r();return g;});
  const sm=t=>t*t*(3-2*t);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;oct.forEach(([f,w],k)=>{const X=x/N*f,Y=y/N*f,i=X|0,j=Y|0,u=sm(X-i),t=sm(Y-j),g=GG[k],
      a=g[(j%f)*f+i%f],b=g[(j%f)*f+(i+1)%f],c2=g[((j+1)%f)*f+i%f],d=g[((j+1)%f)*f+(i+1)%f];v+=w*((a*(1-u)+b*u)*(1-t)+(c2*(1-u)+d*u)*t);});
    const g8=Math.max(0,Math.min(255,Math.round((v-.5)*1.9*255+128)));const o=(y*N+x)*4;imd.data[o]=imd.data[o+1]=imd.data[o+2]=g8;imd.data[o+3]=255;}
  q.putImageData(imd,0,0);return c;})();
const SABLE={ // le sable des styles à l'encre : gros points (Liseré), pointillé fin (Talus)
 points:(()=>{const N=64,c=mk(N,N),q=c.getContext('2d'),r=hasard(7);q.fillStyle=INK;
  for(let i=0;i<10;i++){q.beginPath();q.arc(r()*N,r()*N,N*.0125*2.2,0,6.283);q.fill();}return c;})(),
 fin:(()=>{const N=64,c=mk(N,N),q=c.getContext('2d'),r=hasard(23);q.fillStyle='#000';
  for(let i=0;i<26;i++){q.beginPath();q.arc(r()*N,r()*N,.7+r()*.45,0,6.283);q.fill();}return c;})()};
// des points répartis au hasard sans se toucher, sur une tuile qui se répète sans couture (le rough de Carnet)
const POINTS=(({col,n,r:rad})=>{const N=128,c=mk(N,N),q=c.getContext('2d'),r=hasard(11);q.lineCap='round';q.fillStyle=col;const pts=[];let guard=0;
  while(pts.length<n&&guard++<4000){const x=r()*N,y=r()*N;if(pts.every(p=>{const dx=Math.abs(p[0]-x),dy=Math.abs(p[1]-y);return Math.hypot(Math.min(dx,N-dx),Math.min(dy,N-dy))>N/Math.sqrt(n)*.62;}))pts.push([x,y]);}
  for(const [x,y] of pts)for(const ox of [-N,0,N])for(const oy of [-N,0,N]){q.beginPath();q.arc(x+ox,y+oy,rad,0,6.3);q.fill();}
  return c;})(LAVIS.carnet.points);
let aoC=null;const ombreAO=()=>aoC||(aoC=tint(G.ao,'#585244',.12)); // le creux des reliefs, à peine ombré
function wpat(g,img,cx,cz,sx,meters){const p=g.createPattern(img,'repeat');p.setTransform(new DOMMatrix().translate(cx(0),cz(0)).scale(sx*meters/img.width));return p;}
/* ---------- outils ---------- */
const COURSE=D.areas.filter(a=>a.k==='course');
const areasOf=kinds=>D.areas.filter(a=>kinds.includes(a.k));
// le contour d'une surface, ses trous compris (à ajouter au tracé en cours, ou à lui seul)
function anneaux(g,a,cx,cz){for(const r of [a.p,...(Array.isArray(a.h)?a.h:[])]){r.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}}
function pathA(g,a,cx,cz){g.beginPath();anneaux(g,a,cx,cz);}
function arbres(g,cx,cz,dx=0,dz=0){g.beginPath();for(const p of G.cvec){p.forEach(([x,z],i)=>i?g.lineTo(cx(x+dx),cz(z+dz)):g.moveTo(cx(x+dx),cz(z+dz)));g.closePath();}}
function lip(g,a,cx,cz,sx,CW,CH,dist,color,alpha){g.save();pathA(g,a,cx,cz);g.clip('evenodd');g.beginPath();g.rect(-20,-20,CW+40,CH+40);
  const ox=SD.x*dist*sx,oz=SD.z*dist*sx;a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x)+ox,cz(z)+oz):g.moveTo(cx(x)+ox,cz(z)+oz));g.closePath();
  g.fillStyle=color;g.globalAlpha=alpha;g.fill('evenodd');g.restore();}
// épaisseur en mètres sur le terrain ; jamais moins d'1 px : en dessous, on baisse l'opacité
function pen(q,m,sx,a){const w=m*sx;q.lineWidth=Math.max(1,w);q.globalAlpha=Math.max(0,Math.min(1,a*Math.min(1,w)));}
// une couche transparente ; toutes sont rendues à la fin de la peinture (mémoire des toiles sur iPhone)
function layer(CW,CH){const c=mk(CW,CH),q=c.getContext('2d');TMP.push(c);q.lineJoin='round';q.lineCap='round';return [c,q];}
function polyl(q,lines,cx,cz){q.beginPath();for(const l of lines)for(let i=0;i<l.length;i++){const p=l[i];i?q.lineTo(cx(p[0]),cz(p[1])):q.moveTo(cx(p[0]),cz(p[1]));}}
function cutAreas(q,cx,cz,kinds){q.save();q.globalCompositeOperation='destination-out';q.fillStyle='#000';q.globalAlpha=1;for(const a of areasOf(kinds)){pathA(q,a,cx,cz);q.fill('evenodd');}q.restore();}
function keepAreas(q,cx,cz,kinds){q.save();q.globalCompositeOperation='destination-in';q.fillStyle='#000';q.globalAlpha=1;q.beginPath();for(const a of areasOf(kinds))anneaux(q,a,cx,cz);q.fill('evenodd');q.restore();}
const isHalf=z=>Math.abs(z*2-Math.round(z*2))<.001;
/* ---------- courbes de niveau : 5 m, 1 m, et 10 cm sur les greens (de près) ; coupées sous les bunkers et l'eau ---------- */
// trait(q, L) prépare le trait d'une courbe, ou renvoie false pour la sauter
// en partie, la carte tourne pour que le trou monte : une altitude qui serait lue la tête en bas est retournée
let angle=0;const droit=a=>Math.cos(a+angle)<-1e-6?a+Math.PI:a;
function courbes(g,cx,cz,sx,CW,CH,near,trait,colLab,aLab){const [c,q]=layer(CW,CH);
  for(const L of G.contours){if(trait(q,L)===false)continue;polyl(q,L.lines,cx,cz);q.stroke();}
  cutAreas(q,cx,cz,['bunker','water']);
  const labs=G.lab.filter(L=>near||L.k!=='minor'); // l'altitude écrite dans une coupure de la courbe
  q.save();q.globalCompositeOperation='destination-out';q.strokeStyle='#000';q.globalAlpha=1;q.lineCap='butt';
  for(const L of labs){const [[a1,b1],[a2,b2]]=L.gap;q.lineWidth=((L.h||3)*1.12)*sx;q.beginPath();q.moveTo(cx(a1),cz(b1));q.lineTo(cx(a2),cz(b2));q.stroke();}q.restore();
  g.drawImage(c,0,0);
  for(const L of labs){g.save();g.translate(cx(L.x),cz(L.z));g.rotate(droit(L.a||0));g.font=`500 ${Math.max(6,(L.h||(L.k==='major'?3.2:2.2))*sx)}px "IBM Plex Sans Condensed", sans-serif`;
    g.textAlign='center';g.textBaseline='middle';g.globalAlpha=aLab;g.fillStyle=colLab;g.fillText(L.t,0,0);g.restore();}}
/* ---------- la fin commune : le grain du papier, puis on ne garde que le parcours, cerné d'un trait ---------- */
function finir(g,cx,cz,sx,CW,CH,grain,trait){
  g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=grain;g.fillStyle=wpat(g,NZ,cx,cz,sx,4);g.fillRect(0,0,CW,CH);g.restore();
  const tour=()=>{g.beginPath();for(const a of COURSE){a.p.forEach(([x,z],i)=>i?g.lineTo(cx(x),cz(z)):g.moveTo(cx(x),cz(z)));g.closePath();}};
  g.save();g.globalCompositeOperation='destination-in';tour();g.fillStyle='#000';g.fill();g.restore();
  tour();g.lineWidth=Math.max(1,.4*sx);g.strokeStyle=trait;g.globalAlpha=.6;g.stroke();g.globalAlpha=1;}
/* ---------- « encre » : Liseré aquarelle, Talus et lèvres ---------- */
function peindreEncre(S,g,cx,cz,sx,CW,CH){const near=sx>=6,col=S.encre;
  g.save();g.imageSmoothingEnabled=true;g.lineJoin=g.lineCap='round';
  g.fillStyle=PAPER;g.fillRect(0,0,CW,CH);
  if(S.lisere)liseres(S.lisere,g,cx,cz,sx);
  if(S.talus)hachures(g,cx,cz,sx,near,col);
  const k=S.courbes;
  courbes(g,cx,cz,sx,CW,CH,near,(q,L)=>{q.strokeStyle=col;
    if(L.k==='minor')pen(q,TRAITS.minor,sx,(near?.55:.35)*k);
    else if(L.k==='major')pen(q,TRAITS.major,sx,Math.min(1,.72*k));
    else if(L.k==='green'&&near)pen(q,isHalf(L.z)?TRAITS.g50:TRAITS.g10,sx,.6);
    else return false;},col,.8);
  surfaces(S,g,cx,cz,sx,CW,CH,near);
  g.save();g.strokeStyle=col;g.lineJoin='round';arbres(g,cx,cz);pen(g,TRAITS.tree,sx,.9);g.stroke();g.restore();
  finir(g,cx,cz,sx,CW,CH,.02,col);
  g.restore();}
// liseré : une bande de couleur à l'intérieur du trait, comme sur les anciens plans lavés à l'aquarelle
function liseres(L,g,cx,cz,sx){g.save();g.lineJoin='round';for(const [k,[col,d,al]] of Object.entries({fairway:L.fairway,tee:L.tee,green:L.green,water:L.water,bunker:L.bunker})){
    g.save();g.beginPath();for(const a of areasOf([k]))anneaux(g,a,cx,cz);g.clip('evenodd');
    g.strokeStyle=col;g.globalAlpha=al;g.lineWidth=2*d*sx;for(const a of areasOf([k])){pathA(g,a,cx,cz);g.stroke();}g.restore();}
  g.restore();}
// hachures de pente (Lehmann) : le bout épais vers l'amont ; de loin, seulement les pentes de plus de 15 %
function hachures(g,cx,cz,sx,near,col){g.save();g.fillStyle=col;
  for(const [xa,za,xb,zb,s] of G.hach){if(!near&&s<15)continue;const t=Math.max(0,Math.min(1,(s-8)/22)),w=(.07+.12*t)*sx;
    const X1=cx(xa),Z1=cz(za),X2=cx(xb),Z2=cz(zb),dx=X2-X1,dz=Z2-Z1,n=Math.hypot(dx,dz)||1,nx=-dz/n,nz=dx/n;
    g.globalAlpha=Math.min(1,(.6+.35*t)*Math.min(1,Math.max(w,1)));const w1=Math.max(.7,w)/2,w2=Math.max(.3,w*.25)/2;
    g.beginPath();g.moveTo(X1+nx*w1,Z1+nz*w1);g.lineTo(X2+nx*w2,Z2+nz*w2);g.lineTo(X2-nx*w2,Z2-nz*w2);g.lineTo(X1-nx*w1,Z1-nz*w1);g.closePath();g.fill();}
  g.restore();}
// filets à ds mètres à l'intérieur du bord de l'eau (une seule couche par filet)
function filets(g,cx,cz,sx,CW,CH,ds,w,col,alpha){const ww=Math.max(1,w*sx),eaux=areasOf(['water']);
  for(const d of ds){const [c,q]=layer(CW,CH);q.strokeStyle=col;for(const a of eaux){pathA(q,a,cx,cz);q.lineWidth=2*d*sx+ww;q.stroke();}
    q.globalCompositeOperation='destination-out';q.strokeStyle='#000';for(const a of eaux){pathA(q,a,cx,cz);q.lineWidth=Math.max(0,2*d*sx-ww);q.stroke();}
    keepAreas(q,cx,cz,['water']);g.save();g.globalAlpha=alpha*Math.min(1,Math.max(w*sx,.5));g.drawImage(c,0,0);g.restore();}}
function surfaces(S,g,cx,cz,sx,CW,CH,near){const col=S.encre;g.save();g.lineJoin='round';
  filets(g,cx,cz,sx,CW,CH,[.8,1.6,2.4],.06,col,.75);
  for(const a of areasOf(['water'])){pathA(g,a,cx,cz);g.strokeStyle=col;pen(g,TRAITS.water,sx,.9);g.stroke();}
  for(const a of areasOf(['bunker'])){g.save();pathA(g,a,cx,cz);g.clip('evenodd');
    if(S.sable==='fin'){g.globalAlpha=.75;g.fillStyle=wpat(g,tint(SABLE.fin,col),cx,cz,sx,near?3.4:7);}
    else{g.globalAlpha=.7;g.fillStyle=wpat(g,tint(SABLE.points,col),cx,cz,sx,6.4);}
    g.fillRect(0,0,CW,CH);g.restore();
    if(S.talus)lip(g,a,cx,cz,sx,CW,CH,.45,col,.9);
    pathA(g,a,cx,cz);g.strokeStyle=col;pen(g,TRAITS.bunker,sx,.9);g.stroke();}
  // talus des vraies lèvres (LiDAR) : trait fort et barbules vers le sable
  if(S.talus){g.save();g.strokeStyle=col;g.lineCap='butt';for(const b of G.bunk){if(!b.lip||!b.low)continue;
      for(const L of b.lip){pen(g,.2,sx,.95);polyl(g,[L],cx,cz);g.stroke();if(!near)continue;pen(g,.07,sx,.9);g.beginPath();let acc=0,k=0;
        for(let i=1;i<L.length;i++){const a=L[i-1],c2=L[i],d=Math.hypot(c2[0]-a[0],c2[1]-a[1]);acc+=d;if(acc<.55)continue;acc=0;const vx=b.low[0]-c2[0],vz=b.low[1]-c2[1],n=Math.hypot(vx,vz)||1,len=(k++%2?.45:.9);g.moveTo(cx(c2[0]),cz(c2[1]));g.lineTo(cx(c2[0]+vx/n*len),cz(c2[1]+vz/n*len));}
        g.stroke();}}g.restore();}
  for(const a of areasOf(['fairway','driving_range','tee','green'])){pathA(g,a,cx,cz);g.strokeStyle=col;pen(g,TRAITS[a.k],sx,.95);g.stroke();}
  g.restore();}
/* ---------- « lavis » : Sauge complet, Carnet de parcours ---------- */
function peindreLavis(S,g,cx,cz,sx,CW,CH){const near=sx>=6,P=S.pal,T=S.arbres;
  g.save();g.imageSmoothingEnabled=true;g.lineJoin=g.lineCap='round';
  g.fillStyle=P.rough;g.fillRect(0,0,CW,CH);
  if(S.points){const r=S.points;g.save();g.globalAlpha=r.a*(near?1:r.loin);g.fillStyle=wpat(g,POINTS,cx,cz,sx,r.m);g.fillRect(0,0,CW,CH);g.restore();}
  const fill=(kinds,c)=>{for(const k of kinds)for(const a of areasOf([k])){pathA(g,a,cx,cz);g.fillStyle=c;g.fill('evenodd');}};
  fill(['fairway','driving_range'],P.fairway);
  fill(['tee'],P.tee);
  if(S.collier){g.save();g.strokeStyle=S.collier.col;g.lineWidth=2*S.collier.w*sx;for(const a of areasOf(['green'])){pathA(g,a,cx,cz);g.stroke();}g.restore();} // le tour du green, tondu
  fill(['green'],P.green);
  fill(['water'],P.water);
  for(const a of areasOf(['bunker'])){pathA(g,a,cx,cz);g.fillStyle=P.sand;g.fill('evenodd');
    g.save();pathA(g,a,cx,cz);g.clip('evenodd');g.globalCompositeOperation='multiply';g.globalAlpha=.22;g.fillStyle=wpat(g,NZ,cx,cz,sx,1.6);g.fillRect(0,0,CW,CH);g.restore();}
  g.save();g.globalCompositeOperation='multiply';g.drawImage(ombreAO(),cx(x0),cz(z0),WM*sx,HM*sx);g.restore();
  const O=S.lignes,trait=(q,v)=>{q.strokeStyle=v[0];pen(q,v[1],sx,near?v[2]:v[3]);};
  courbes(g,cx,cz,sx,CW,CH,near,(q,L)=>{
    if(L.k==='minor'||L.k==='major')trait(q,O[L.k]);
    else if(L.k==='green'&&near){const v=O.green;q.strokeStyle=v[0];pen(q,isHalf(L.z)?v[1]*1.8:v[1],sx,v[2]);}
    else return false;},O.lab,.95);
  // bords des surfaces
  const EA={fairway:.55,driving_range:.55,tee:.8,green:S.bordGreen,water:.8,bunker:.8};
  for(const a of D.areas){if(!EA[a.k])continue;pathA(g,a,cx,cz);g.save();g.lineWidth=Math.max(.7,(a.k==='green'?.2:.14)*sx);g.strokeStyle=S.bord;g.globalAlpha=EA[a.k];g.stroke();g.restore();}
  // arbres vus du ciel : l'ombre portée (floue : dessinée petite puis agrandie, l'iPhone n'a pas ctx.filter), la silhouette, le trait
  const o=T.ombre,k=Math.max(1,o.flou*sx),[c,q]=layer(Math.ceil(CW/k),Math.ceil(CH/k)),dd=o.d*Math.SQRT2;
  q.scale(1/k,1/k);arbres(q,cx,cz,SD.x*dd,SD.z*dd);q.fillStyle=o.col;q.fill('evenodd');
  g.save();g.globalAlpha=o.a;g.drawImage(c,0,0,c.width*k,c.height*k);g.restore();
  g.save();arbres(g,cx,cz);g.fillStyle=T.fond;g.globalAlpha=.95;g.fill('evenodd');g.restore();
  g.save();arbres(g,cx,cz);g.globalAlpha=T.a;g.lineWidth=Math.max(.6,.11*sx);g.strokeStyle=T.trait;g.lineJoin='round';g.stroke();g.restore();
  finir(g,cx,cz,sx,CW,CH,.03,INK);
  g.restore();}
/* ---------- la peinture du sol ---------- */
function paint(g,cx,cz,sx,CW,CH){
  try{LAVIS[STYLE]?peindreLavis(LAVIS[STYLE],g,cx,cz,sx,CW,CH):peindreEncre(ENCRE[STYLE],g,cx,cz,sx,CW,CH);}
  finally{for(const c of TMP){c.width=c.height=0;}TMP.length=0;}}
function setStyle(id){if(!STY[id])return false;STYLE=id;return true;}
/* ---------- la 3D : un seul maillage texturé, sans lumière calculée, sans arbres ---------- */
let SCENE=null;
function terrain(t){const m=t.material;t.material=new THREE.MeshBasicMaterial({map:m.map,alphaTest:.5,side:THREE.DoubleSide});m.dispose();}
function lights(scene){SCENE=scene;scene.fog=new THREE.Fog(PAPER,1e5,2e5);}
function frame(cam,target){if(!SCENE||!SCENE.fog)return;const d=cam.position.distanceTo(target);SCENE.fog.near=d*.95;SCENE.fog.far=d*3.0;}
/* le sens du trou, du départ au drapeau ; sans rien, le nord en haut */
function haut(a,b){angle=a?-Math.PI/2-Math.atan2(b[1]-a[1],b[0]-a[0]):0;}
return {paint,haut,terrain,lights,frame,setStyle,get style(){return STYLE;}};
}
