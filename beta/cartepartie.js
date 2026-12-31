// Tee Line : la carte de partie, une image à partager. Un style (la mise en page) × un fond × une couleur, choisis par francois sur planches le 31 décembre 2026.
// Le fond est une image d'une seule encre (img/cartes/f1.webp…, du noir au blanc) : la palette lui donne ses couleurs, et le texte prend l'encre qui s'y lit.
//   a : le soleil ou le drapeau, dans la couleur vive ; d : ce qui passe devant le score (« Dans le paysage »).
// Aucun mot n'est écrit sur la carte : rien à traduire. Elle se dessine sur 360 × 450 et se partage en 1080 × 1350.
// On y vient de la fin de partie (index.html), du tableau des parties et d'une partie ouverte (membre.js), et de ses coups (mesparties.js).
import {calme} from './fil.js';
import {profilLocal} from './clubs.js';

const FONDS=8,FONDS_A=[1,2,5,7,8]; // ceux qui ont un soleil ou un drapeau
const nomFond=i=>[tt('Collines'),tt('Dune'),tt('Papier découpé'),tt('Lignes de niveau'),tt('Relief'),tt('Crêtes'),tt('Green du soir'),tt('Vu du ciel')][i];
// du plus foncé au plus clair, puis la couleur vive
const PALS=[[['#14251c','#4a6a50','#9db389','#dbe1c4','#f5efdf'],'#e4572e'],[['#2b2118','#86583a','#cc9a66','#ecd2a6','#f8efdc'],'#e4572e'],
  [['#2e0d08','#a03219','#e4572e','#f6a77c','#fdeedb'],'#3a0f08'],[['#070d0b','#13231c','#274237','#40604f','#557766'],'#ff7547'],
  [['#0b1a33','#264a7d','#6f95bd','#c3d4df','#f4efe2'],'#e4572e'],[['#2a1533','#7b3a63','#d9737a','#f6bb9b','#fdeedd'],'#d93a2b']];
const nomCouleur=i=>[tt('Sauge'),tt('Sable'),tt('Vermillon'),ttc('couleur','Nuit'),tt('Océan'),tt('Aube')][i];
const NUIT=3,CREME='#ece4d2'; // la nuit n'a pas de clair : son papier est sombre, son encre est crème
const encre=c=>c===NUIT?CREME:PALS[c][0][0],papier=c=>c===NUIT?PALS[c][0][1]:PALS[c][0][4],clair=c=>c===NUIT?CREME:PALS[c][0][4];
const W=360,H=450,SF="-apple-system,BlinkMacSystemFont,'SF Pro Display','Inter Display',Inter,sans-serif";

/* ---------- la partie, telle que la carte la montre ---------- */
// trous : [{n, par, s}] des trous finis ; long : le coup le plus long, en mètres. Rend null s'il n'y a rien à montrer.
export function donnees({golf,debut,fin,long,trous}){
  const F=trous.filter(t=>t.s!=null&&t.par).sort((a,b)=>a.n-b.n);if(!F.length)return null;
  const p=profilLocal(),e=F.reduce((a,t)=>a+t.s-t.par,0),t=new Date(debut),min=fin?Math.round((new Date(fin)-t)/6e4):0,d2=v=>String(v).padStart(2,'0');
  // neuf trous joués ou moins : une seule ligne ; plus : le parcours entier, un point là où rien n'est écrit
  const tout=F.length<=9?F:trous.slice().sort((a,b)=>a.n-b.n);
  return {joueur:p&&!p.anon&&p.pseudo||'',nom:golf,s:e?(e>0?'+':'−')+Math.abs(e):'Par',coups:String(F.reduce((a,t)=>a+t.s,0)),long:long>=1?TeeU.f(long):'',
    d:min>0&&min<24*60?`${Math.floor(min/60)}h${d2(min%60)}`:'',j:`${d2(t.getDate())}.${d2(t.getMonth()+1)}.${t.getFullYear()}`,trous:tout};}
const ecart=t=>t.s==null?0:t.s-t.par,som=a=>a.reduce((x,y)=>x+y,0);

/* ---------- couleurs et images ---------- */
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),hex=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const lum=c=>{const f=c.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*f[0]+.7152*f[1]+.0722*f[2];};
const contraste=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const echelle=c=>{const k=c.map(rgb),o=new Uint8Array(768);for(let i=0;i<256;i++){const x=i/255*4,j=Math.min(3,x|0),t=x-j;for(let q=0;q<3;q++)o[i*3+q]=k[j][q]+(k[j+1][q]-k[j][q])*t;}return o;};
const ECH=PALS.map(p=>echelle(p[0])),TRAITS=echelle(['#070d0b','#13231c','#2f5042','#7fa48c','#e6ead6']); // la nuit, pour les crêtes : des traits clairs
const IMGS={};
function image(q,i){const k=q+(i+1);return IMGS[k]||(IMGS[k]=(async()=>{const m=new Image();m.src=`img/cartes/${k}.webp`;await m.decode();return m;})().catch(e=>{delete IMGS[k];throw e;}));} // sans réseau : redemandée la fois suivante
const toile=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},ctx=c=>c.getContext('2d',{willReadFrequently:true});
const pixels=(m,w,h)=>{const q=ctx(toile(w,h));q.imageSmoothingQuality='high';q.drawImage(m,0,0,w,h);return q.getImageData(0,0,w,h);};
// un fond dans sa couleur ; nu : sans soleil ni drapeau
async function peindre(cv,f,c,w,h,nu){
  const [a,b]=await Promise.all([image('f',f),!nu&&FONDS_A.includes(f+1)?image('a',f):null]);cv.width=w;cv.height=h;
  const g=ctx(cv),D=pixels(a,w,h),d=D.data,m=b&&pixels(b,w,h).data,L=c===NUIT&&f===5?TRAITS:ECH[c],ac=rgb(PALS[c][1]);
  for(let i=0;i<d.length;i+=4){const v=d[i]*3,t=m?m[i]/255:0;for(let j=0;j<3;j++)d[i+j]=L[v+j]+(ac[j]-L[v+j])*t;}
  g.putImageData(D,0,0);if(nu&&f===6){const u=w/1080;g.drawImage(cv,877*u,425*u,10*u,263*u,864*u,425*u,11*u,263*u);} // le green du soir a la hampe du drapeau dans son image : l'herbe d'à côté la couvre
}
// zones de texte : [x, y, l, h, contraste voulu, d'où vient le voile (h haut, b bas, p partout)]. Encre claire ou foncée selon le fond ; si elle ne se lit pas assez, un voile de la même palette l'aide.
const pire=(px,c)=>px.map(p=>contraste(p,c)).sort((a,b)=>a-b)[Math.floor(px.length*.03)];
function encres(g,w,h,Z,c,[bx,by,bw]){
  const P=PALS[c][0],so=rgb(P[0]),cl=rgb(clair(c)),k=w/bw,pas=Math.max(1,Math.round(w/180));
  return Z.map(([x,y,l,t,s,cote])=>{
    const D=g.getImageData(Math.round((x-bx)*k),Math.round((y-by)*k),Math.max(1,Math.round(l*k)),Math.max(1,Math.round(t*k))),px=[];
    for(let j=0;j<D.height;j+=pas)for(let i=0;i<D.width;i+=pas){const o=(j*D.width+i)*4;px.push([D.data[o],D.data[o+1],D.data[o+2]]);}
    const med=px.map(lum).sort((a,b)=>a-b)[px.length>>1],sombre=(med+.05)/(lum(so)+.05)>=(lum(cl)+.05)/(med+.05),enc=sombre?so:cl,op=sombre?rgb(P[4]):so;
    let al=0;while(al<.92&&pire(px.map(p=>p.map((v,i)=>v+(op[i]-v)*al)),enc)<s)al+=.04;
    if(al){const y0=(y-by)*k,y1=(y+t-by)*k,m=70*k;
      if(cote==='p')g.fillStyle=`rgba(${op},${al})`;
      else{const G=cote==='b'?g.createLinearGradient(0,y0-m,0,y0+4*k):g.createLinearGradient(0,y1+m,0,y1-4*k);for(let i=0;i<=8;i++){const u=i/8;G.addColorStop(u,`rgba(${op},${al*u*u*(3-2*u)})`);}g.fillStyle=G;}
      cote==='b'?g.fillRect(0,y0-m,w,h):cote==='h'?g.fillRect(0,0,w,y1+m):g.fillRect(0,0,w,h);}
    return hex(enc);});}

/* ---------- les textes ---------- */
const ech=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const regle=toile(1,1).getContext('2d'),large=(t,s,p=600)=>{regle.font=`${p} ${s}px ${SF}`;return regle.measureText(t).width;};
const T=(x,y,s,t,o='')=>`<text x="${x}" y="${y}" font-size="${s}" ${o}>${ech(t)}</text>`,GRAS='font-weight="600"',FIN='text-anchor="end"',MIL='text-anchor="middle"';
const G_=(c,h)=>`<g fill="${c}">${h}</g>`;
// le score en grand ; plus long que « +2 » (« +12 », « Par »), il rapetisse pour tenir dans l
const taille=(t,s,l)=>Math.min(s,s*l/(large(t,s,700)-s*.05*(t.length-1)));
const grand=(x,y,s,t,l,o='')=>{const z=taille(t,s,l);return T(x,y,z.toFixed(1),t,`font-weight="700" letter-spacing="${(-z*.05).toFixed(2)}" ${o}`);};
// un nom trop long rapetisse jusqu'à 14 points, puis finit par des points de suspension
const nom=(x,y,s,t,l,o=GRAS)=>{while(s>14&&large(t,s)>l)s-=.5;let u=t;for(let n=t.length;n>1&&large(u,s)>l;)u=t.slice(0,--n).trimEnd()+'…';return T(x,y,s,u,o);};
// le joueur en gras, le golf dessous ; sans compte, le golf prend la place du nom
const qui=(G,x,y,l,o='')=>G.joueur?nom(x,y,19,G.joueur,l,GRAS+' '+o)+nom(x,y+21,15,G.nom,l,o):nom(x,y,19,G.nom,l,GRAS+' '+o);
// le coup le plus long : un arc, la balle au bout
const ARC=25,arc=(x,y,c)=>`<path d="M${x+1} ${y-1}Q${x+9} ${y-21} ${x+17} ${y-3.5}" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><circle cx="${x+17}" cy="${y-2.8}" r="2.8" fill="${c}"/>`;
// une ligne d'infos, étalée d'un bord à l'autre (al 'e'), à gauche ('g') ou à droite ('f'). Ce que la partie n'a pas (durée, coup le plus long) ne laisse pas de trou.
function ligne(G,q,y,c,{x=24,l=312,s=16,p=600,al='e',e=18}={}){
  const I=q.filter(k=>G[k]).map(k=>[G[k],k==='long'?ARC:0]),w=I.map(([t,a])=>large(t,s,p)+a),pas=al==='e'&&I.length>1?(l-som(w))/(I.length-1):e;let X=al==='f'?x-som(w)-pas*(I.length-1):x;
  return G_(c,I.map(([t,a],i)=>{const h=(a?arc(X,y,c):'')+T((X+a).toFixed(1),y,s,t,`font-weight="${p}"`);X+=w[i]+pas;return h;}).join(''));}
// le logo : le symbole de la page (#tlSym) et le mot, en tracés (une image à partager ne connaît pas la police de la page)
const MOT='M37.02 17Q35.91 17 35.39 16.41Q34.87 15.83 34.87 14.9V10.78H32.62V9.26H34.15Q34.61 9.26 34.8 9.07Q35 8.88 35 8.41V6.53H36.78V9.26H39.94V10.78H36.78V15.48H39.94V17ZM45.68 17.18Q44.75 17.18 44.03 16.89Q43.31 16.61 42.82 16.09Q42.34 15.56 42.08 14.82Q41.83 14.07 41.83 13.14Q41.83 12.2 42.09 11.45Q42.35 10.7 42.83 10.18Q43.31 9.65 43.99 9.37Q44.67 9.08 45.53 9.08Q46.37 9.08 47.05 9.36Q47.72 9.64 48.19 10.15Q48.66 10.66 48.92 11.38Q49.17 12.09 49.17 12.96V13.6H43.74V13.79Q43.74 14.63 44.27 15.15Q44.8 15.66 45.74 15.66Q46.46 15.66 46.98 15.37Q47.49 15.08 47.84 14.6L48.94 15.7Q48.52 16.31 47.71 16.74Q46.91 17.18 45.68 17.18ZM45.55 10.49Q44.73 10.49 44.24 11Q43.74 11.51 43.74 12.35V12.46H47.26V12.32Q47.26 11.48 46.8 10.98Q46.34 10.49 45.55 10.49ZM54.68 17.18Q53.75 17.18 53.03 16.89Q52.31 16.61 51.82 16.09Q51.34 15.56 51.08 14.82Q50.83 14.07 50.83 13.14Q50.83 12.2 51.09 11.45Q51.35 10.7 51.83 10.18Q52.31 9.65 52.99 9.37Q53.67 9.08 54.53 9.08Q55.37 9.08 56.05 9.36Q56.72 9.64 57.19 10.15Q57.66 10.66 57.92 11.38Q58.17 12.09 58.17 12.96V13.6H52.74V13.79Q52.74 14.63 53.27 15.15Q53.8 15.66 54.74 15.66Q55.46 15.66 55.98 15.37Q56.49 15.08 56.84 14.6L57.94 15.7Q57.52 16.31 56.71 16.74Q55.91 17.18 54.68 17.18ZM54.55 10.49Q53.73 10.49 53.24 11Q52.74 11.51 52.74 12.35V12.46H56.26V12.32Q56.26 11.48 55.8 10.98Q55.34 10.49 54.55 10.49ZM69.08 15.48H71.54V7.42H69.08V5.9H73.46V15.48H75.94V17H69.08ZM78.47 15.48H81.02V10.78H78.47V9.26H82.94V15.48H85.31V17H78.47ZM87.12 17V9.26H89.05V10.62H89.12Q89.38 10 89.91 9.54Q90.44 9.08 91.39 9.08Q92.53 9.08 93.24 9.84Q93.95 10.6 93.95 12V17H92.03V12.28Q92.03 10.6 90.58 10.6Q90.28 10.6 90 10.67Q89.73 10.75 89.52 10.9Q89.3 11.06 89.17 11.29Q89.05 11.51 89.05 11.82V17ZM99.68 17.18Q98.75 17.18 98.03 16.89Q97.31 16.61 96.82 16.09Q96.33 15.56 96.08 14.82Q95.83 14.07 95.83 13.14Q95.83 12.2 96.09 11.45Q96.35 10.7 96.83 10.18Q97.31 9.65 97.99 9.37Q98.67 9.08 99.53 9.08Q100.37 9.08 101.05 9.36Q101.72 9.64 102.19 10.15Q102.67 10.66 102.92 11.38Q103.17 12.09 103.17 12.96V13.6H97.75V13.79Q97.75 14.63 98.27 15.15Q98.8 15.66 99.74 15.66Q100.46 15.66 100.98 15.37Q101.5 15.08 101.84 14.6L102.94 15.7Q102.52 16.31 101.71 16.74Q100.91 17.18 99.68 17.18ZM99.55 10.49Q98.73 10.49 98.24 11Q97.75 11.51 97.75 12.35V12.46H101.25V12.32Q101.25 11.48 100.8 10.98Q100.34 10.49 99.55 10.49Z';
const logo=(x,y,c,ac)=>`<g transform="translate(${x} ${y})" fill="${c}" color="${c}"><svg width="24" height="24" viewBox="${$('tlSym').getAttribute('viewBox')}">${$('tlSym').innerHTML}</svg><path d="${MOT}"/><circle cx="81.5" cy="5.8" r="1.35" fill="${ac}"/></g>`;
const tete=(G,c,ac)=>G_(c,qui(G,24,45,190))+logo(231,28,c,ac),TOUT=['coups','long','d','j'];
const chiffre=(x,y,s,t,o='')=>T(x,y,s,t,`font-weight="700" style="font-variant-numeric:tabular-nums" ${o}`);

/* ---------- les sept styles ---------- */
// box : la place de l'image dans la carte (toute la carte sinon) ; oy : ce qu'elle montre de chaque fond, de haut en bas ; z : les zones de texte posées sur l'image ;
// papier : le reste de la carte est en papier ; t(partie, encres des zones, couleur vive, couleur claire, encre, couleur) : le texte
const HAUT=[20,24,320,50,4.5,'h'],BAS=[20,404,320,24,4.5,'b'];
const STYLES=[
  // Le cartel
  {z:[[20,24,120,36,4.5,'h'],[20,362,320,68,4.5,'b']],t:(G,C,ac)=>logo(24,28,C[0],ac)+G_(C[1],qui(G,24,G.joueur?380:401,200)+grand(334,424,46,G.s,96,FIN))+ligne(G,['long','d','j'],424,C[1],{s:15,p:400,al:'g',e:13})},
  // Dans le paysage
  {nu:1,z:[[20,24,320,30,4.5,'h'],[20,378,320,50,4.5,'b']],fond:paysage,t:(G,C,ac)=>logo(24,28,C[0],ac)+G_(C[0],T(336,45,16,G.j,GRAS+' '+FIN))+G_(C[1],G.joueur?nom(24,397,19,G.joueur,170)+nom(336,397,16,G.nom,298-Math.min(170,large(G.joueur,19)),FIN):nom(24,397,19,G.nom,312))+ligne(G,['coups','long','d'],423,C[1])},
  // Passe-partout
  {papier:1,box:()=>[16,16,328,280],oy:[.3,.35,.4,.5,.35,.3,.45,.28],t:(G,C,ac,cl,e)=>G_(e,qui(G,24,332,186)+grand(334,358,64,G.s,120,FIN)+T(336,423,15,G.j,FIN))+ligne(G,['coups','long','d'],383,e,{s:15,p:400,al:'g'})+logo(24,406,e,ac)},
  // Quatre coins
  {z:[HAUT,[80,176,200,120,3,'p'],BAS],t:(G,C,ac)=>G_(C[0],qui(G,24,45,200)+T(336,45,16,G.j,GRAS+' '+FIN))+G_(C[1],grand(177,258,112,G.s,300,MIL)+T(180,288,22,G.coups,GRAS+' '+MIL))+ligne(G,['d'],423,C[2],{al:'g'})+ligne(G,['long'],423,C[2],{x:336,al:'f'})+logo(132,405,C[2],ac)},
  // Deux moitiés
  {box:()=>[0,184,360,266],oy:[.5,.55,.45,.5,.46,.4,.72,.35],plein:1,z:[BAS],t:(G,C,ac,cl)=>tete(G,cl,ac)+G_(cl,grand(20,164,104,G.s,316))+ligne(G,TOUT,423,C[0])},
  // Le tableau : un rond sous le par, un carré au-dessus, deux carrés à partir de deux coups
  {papier:1,box:G=>[0,0,360,G.trous.length>9?142:226],oy:[.3,.3,.4,.5,.3,.26,.42,.12],t:(G,C,ac,cl,e)=>{
    const n=G.trous.length,y0=n>9?142:226,larg=31.2,gris=' fill-opacity=".72"',filet=(y,s=1.2,o=1)=>`<path d="M24 ${y}H336" stroke="${e}" stroke-width="${s}" stroke-opacity="${o}"/>`;
    let h=G_(e,qui(G,24,y0+34,186)+grand(334,y0+62,62,G.s,120,FIN));
    for(let b=0;b<n/9;b++){const y=y0+94+b*86,R=G.trous.slice(b*9,b*9+9);h+=filet(y-12)+filet(y-9)+filet(y+11,.8,.35)+filet(y+66);
      h+=R.map((t,i)=>{const d=ecart(t),x=+(24+larg*(i+.5)).toFixed(1),m=y+47;return G_(e,T(x,y+5,12,t.n,MIL+gris)+T(x,y+26,12,t.par,MIL+gris)+chiffre(x,m+6,17,t.s??'·',MIL))
        +(d<0?`<circle cx="${x}" cy="${m}" r="13" fill="none" stroke="${ac}" stroke-width="1.8"/>`:d>0?`<rect x="${x-11.5}" y="${m-12}" width="23" height="24" fill="none" stroke="${e}" stroke-width="1.1"/>`:'')+(d>1?`<rect x="${x-14}" y="${m-14.5}" width="28" height="29" fill="none" stroke="${e}" stroke-width=".8"/>`:'');}).join('');
      h+=G_(e,T(336,y+26,12,som(R.map(t=>t.par)),FIN+gris)+chiffre(336,y+53,17,som(R.map(t=>t.s||0)),FIN));}
    return h+logo(24,406,e,ac)+G_(e,T(336,423,15,G.j,FIN));}},
  // Les lamelles
  {papier:1,fond:lamelles,t:(G,C,ac,cl,e,c)=>{const n=G.trous.length,p=n>9;return tete(G,e,ac)+G.trous.map((t,i)=>{const x=+(24+312/n*(i+.5)).toFixed(1),sous=ecart(t)<0,[rond,dessus]=c===2?['#e4572e','#fdeedb']:[ac,'#fff8ec'];
      return (sous?`<circle cx="${x}" cy="322" r="${p?9.5:15}" fill="${rond}"/>`:'')+G_(sous?dessus:e,chiffre(x,p?327.2:329,p?15:20,t.s??'·',MIL));}).join('')+G_(e,grand(20,392,62,G.s,220)+T(336,392,15,G.j,FIN))+ligne(G,['coups','long','d'],423,e,{s:15});}}];
export const NB=STYLES.length;

// le score est posé dans le décor : ce qui est devant (d1.webp…) le recouvre. [hauteur du pied du chiffre, sa taille] pour chaque fond
const POSE=[[.51,180],[.445,180],[.78,190],[.60,200],[.44,180],[.43,184],[.475,180],[.80,216]];
async function paysage(cv,g,G,f,c){
  const w=cv.width,h=cv.height,k=w/W,[y,s0]=POSE[f],s=taille(G.s,s0,312),t=toile(w,h),q=ctx(t),m=pixels(await image('d',f),w,h).data;
  q.fillStyle=PALS[c][1];q.textAlign='center';q.font=`700 ${s*k}px ${SF}`;q.letterSpacing=-s*.05*k+'px';
  const M=q.measureText(G.s);q.fillText(G.s,w/2-(M.actualBoundingBoxRight-M.actualBoundingBoxLeft)/2,h*y-(s0-s)*.2*k);
  const D=q.getImageData(0,0,w,h);for(let i=0;i<m.length;i+=4)D.data[i+3]*=1-m[i]/255*(f===7?.16:1);q.putImageData(D,0,0);g.drawImage(t,0,0);}
// le paysage coupé en lames, une par trou : un coup au-dessus du par la monte, un coup en dessous la descend
async function lamelles(cv,g,G,f,c){
  const w=cv.width,h=cv.height,k=w/W,n=G.trous.length,t=toile(1,1),q=312*k,hi=q*1.25,L=q/n,HH=176*k,oy=[.36,.36,.3,.3,.36,.22,.42,.08][f]*(hi-HH);
  await peindre(t,f,c,Math.round(q),Math.round(hi));g.fillStyle=papier(c);g.fillRect(0,0,w,h);
  G.trous.forEach((x,i)=>{const d=Math.max(-2,Math.min(3,ecart(x)));g.drawImage(t,Math.round(i*L),oy,Math.round(L),HH,Math.round(24*k+i*L+.8*k),(114-d*11)*k,Math.round(L-1.6*k),HH);});}

// une carte : {cv, box, papier, svg}, à poser dans la page ou dans une image. w : sa largeur en pixels
async function dessiner(G,{s,f,c},w){
  const S=STYLES[s],B=S.box?S.box(G):[0,0,W,H],cv=toile(Math.round(w*B[2]/W),Math.round(w*B[3]/W)),g=ctx(cv);
  if(!(S.papier&&S.fond)){const t=toile(1,1),h=Math.round(cv.width*1.25);await peindre(t,f,c,cv.width,h,S.nu);g.drawImage(t,0,-Math.round((h-cv.height)*(S.oy?S.oy[f]:0)));}
  if(S.fond)await S.fond(cv,g,G,f,c);
  const C=encres(g,cv.width,cv.height,S.z||[],c,B);
  return {cv,B,papier:S.plein?PALS[c][0][c===NUIT?2:1]:papier(c),texte:S.t(G,C,PALS[c][1],clair(c),encre(c),c)};}
const lue=G=>[G.joueur,G.nom,G.s,G.coups,G.long,G.d,G.j].filter(Boolean).join(', ');
const svg=(t,o)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="${SF}" ${o}>${t}</svg>`;
// posée d'un coup dans son cadre, une fois prête : jamais de carte vide
async function poser(el,G,e,w){
  const k=[e.s,e.f,e.c].join();if(el.dataset.v===k)return;el.dataset.v=k;let r;
  try{r=await dessiner(G,e,w);}catch(x){if(el.dataset.v===k)el.dataset.v='';throw x;}
  if(el.dataset.v!==k)return;const {cv,B}=r;cv.style.cssText=`position:absolute;left:${B[0]/3.6}%;top:${B[1]/4.5}%;width:${B[2]/3.6}%;height:${B[3]/4.5}%`;
  el.style.background=r.papier;el.replaceChildren(cv);el.insertAdjacentHTML('beforeend',svg(r.texte,`role="img" aria-label="${ech(lue(G))}"`));}
// l'image à partager
export async function enImage(G,e){
  const w=1080,h=1350,{cv,B,papier:p,texte}=await dessiner(G,e,w),t=toile(w,h),g=t.getContext('2d'),m=new Image();
  g.fillStyle=p;g.fillRect(0,0,w,h);g.drawImage(cv,Math.round(B[0]*3),Math.round(B[1]*3),cv.width,cv.height);
  m.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(texte,`width="${w}" height="${h}"`));await m.decode();g.drawImage(m,0,0,w,h);
  return new Promise((ok,ko)=>t.toBlob(b=>b?ok(b):ko(new Error('image')),'image/png'));}

/* ---------- ce que le joueur a choisi : gardé dans le téléphone, le même pour toutes ses cartes ---------- */
const CLE='tee.carte',DEBUT={s:1,f:1,c:1};
function choix(){try{const [s,f,c]=localStorage.getItem(CLE).split('.').map(Number);if(STYLES[s]&&f>=0&&f<FONDS&&PALS[c])return {s,f,c};}catch(e){}return {...DEBUT};}
const garder=e=>{try{localStorage.setItem(CLE,[e.s,e.f,e.c].join('.'));}catch(x){}};

/* ---------- l'écran : la carte en grand, qu'on glisse pour changer de style ; les fonds et les couleurs dessous ---------- */
const $=id=>document.getElementById(id);
const fait=(t,c='',h='')=>{const e=document.createElement(t);if(c)e.className=c;if(t==='button')e.type='button';if(h)e.innerHTML=h;return e;};
export const PARTAGE='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.500M8 7l4-3.800L16 7M7 11H5.500v9.500h13V11H17"/></svg>';
const RETOUR='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const CSS=`#carteP{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;padding:var(--tS) var(--md) var(--bS) var(--mg);background:var(--pp);color:var(--ik);transition:opacity .26s;-webkit-user-select:none;user-select:none}
#carteP[hidden]{display:none}html:root body #carteP canvas,html:root body .cpB canvas{touch-action:auto} /* l'app coupe les gestes sur ses dessins : ici ils doivent glisser */
#carteP.part{opacity:0;pointer-events:none}
html:root body #carteP button{flex:none;min-height:0;margin:0;padding:0;border:0;border-radius:0;background:none;color:inherit;-webkit-tap-highlight-color:transparent}
.cpT{flex:none;padding:0 24px;height:44px}html:root body #carteP #cpX{width:44px;height:44px;display:grid;place-items:center;border-radius:50%!important;background:var(--bt);box-shadow:var(--ob)}
.cpC{position:relative;aspect-ratio:4/5;overflow:hidden;flex:none;background:rgba(43,42,38,.06)}.cpC>svg{position:absolute;inset:0;width:100%;height:100%}
.cpS{flex:1 1 0;min-height:0;display:flex;align-items:center;container-type:size}
.cpG{--l:min(340px,78cqw,calc((100cqh - 44px)*.8));width:100%;display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:14px calc(50cqw - var(--l)/2) 30px;touch-action:pan-x;box-sizing:border-box}.cpG::-webkit-scrollbar,.cpF::-webkit-scrollbar{display:none}
.cpG .cpC{width:var(--l);scroll-snap-align:center;box-shadow:0 1px 2px rgba(43,42,38,.13),0 12px 30px rgba(43,42,38,.19)}
.cpF{flex:none;display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding:4px 24px;touch-action:pan-x}
html:root body #carteP .cpF button{width:52px;height:65px;border-radius:2px;outline:2px solid transparent;outline-offset:2px}.cpF canvas{display:block;width:52px;height:65px}
html:root body #carteP .cpF button[aria-pressed="true"],html:root body #carteP .cpK [aria-pressed="true"] i{outline-color:var(--ik)}
.cpK{flex:none;display:flex;justify-content:space-between;width:100%;max-width:440px;box-sizing:border-box;margin:10px auto 14px;padding:0 16px}
html:root body #carteP .cpK button{width:44px;height:48px;display:grid;place-items:center}.cpK i{width:34px;height:34px;border-radius:50%;outline:2px solid transparent;outline-offset:3px}
html:root body #carteP #cpOk{align-self:center;width:calc(100% - 48px);max-width:392px;height:52px;display:flex;align-items:center;justify-content:center;gap:10px;border-radius:26px!important;background:var(--ik);color:var(--cp);font:600 17px/1 var(--sf)}
html:root body #carteP #cpOk:disabled{opacity:.5}.cpM{flex:none;margin:0 24px 10px;font:500 14px/1.4 var(--sf);text-align:center;color:var(--mu)}
html:root body #carteP button:focus-visible{outline:2px solid var(--ac)}
@media(min-width:560px){.cpF{justify-content:center}}
@media(max-height:620px){html:root body #carteP .cpF button,.cpF canvas{height:52px}.cpF canvas{object-fit:cover}.cpK{margin:4px auto 8px}.cpG{padding-top:8px;padding-bottom:20px;--l:min(340px,78cqw,calc((100cqh - 28px)*.8))}}
.cpVol{position:fixed;z-index:71;margin:0;transform-origin:0 0;pointer-events:none}
/* le paysage de la carte derrière un score (fin de partie, coups d'une partie) : il s'arrête sous le score, --ct et --cs sont les encres qui s'y lisent */
html:root body .cpB{position:absolute;z-index:0;left:0;right:0;top:0;width:100%;min-height:0;margin:0;padding:0!important;border:0!important;border-radius:0!important;background:none!important;overflow:hidden;cursor:pointer;-webkit-tap-highlight-color:transparent}.cpB canvas{display:block;width:100%;height:100%}html:root body .cpB:focus-visible{outline:2px solid var(--ik);outline-offset:-4px}`;
export function style(){if($('cpCss'))return;const s=fait('style');s.id='cpCss';s.textContent=CSS;document.head.append(s);}

let file=Promise.resolve(); // une carte à la fois : le téléphone n'en peint pas huit d'un coup
const apres=f=>file=file.then(f).catch(e=>console.warn('carte',e));
let E=null; // la carte ouverte
// dou : l'élément d'où elle part, et où elle revient (l'icône touchée, ou le paysage)
export function ouvrir(G,dou){
  if(!G||E)return;style();E={G,...choix(),dou};const m=fait('div');m.id='carteP';m.hidden=true;m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label',tt('Ma carte'));
  const T=fait('div','cpT'),x=fait('button','',RETOUR),S=fait('div','cpS'),car=fait('div','cpG'),F=fait('div','cpF'),K=fait('div','cpK'),msg=fait('p','cpM'),ok=fait('button','',PARTAGE+`<span>${tt('Partager')}</span>`);
  x.id='cpX';x.setAttribute('aria-label',tt('Retour'));x.onclick=fermer;T.append(x);ok.id='cpOk';ok.onclick=()=>partager(ok,msg);msg.hidden=true;msg.setAttribute('role','status');
  const L=STYLES.map((_,i)=>{const d=fait('div','cpC');d.onclick=()=>aller(i);car.append(d);return d;});S.append(car);
  const px=()=>Math.min(1080,Math.round(L[0].offsetWidth*Math.min(3,devicePixelRatio||1)))||640;
  const x0=i=>L[i].offsetLeft-(car.clientWidth-L[i].offsetWidth)/2,aller=(i,b=calme()?'auto':'smooth')=>car.scrollTo({left:x0(i),behavior:b});
  const voir=()=>[0,1,-1].map(d=>{const i=E.s+d;return L[i]&&apres(()=>E&&E.car===car&&Math.abs(i-E.s)<2&&poser(L[i],G,{...E,s:i},px()));})[0]; // rend la promesse de la carte du milieu
  car.onscroll=()=>{let k=0;const o=car.scrollLeft;L.forEach((_,i)=>{if(Math.abs(x0(i)-o)<Math.abs(x0(k)-o))k=i;});if(k!==E.s&&!m.hidden){E.s=k;garder(E);voir();}};
  const bF=Array.from({length:FONDS},(_,i)=>{const b=fait('button','','<canvas></canvas>');b.setAttribute('aria-label',nomFond(i));b.onclick=()=>{E.f=i;change();};F.append(b);return b;});
  const bK=PALS.map(([p],i)=>{const b=fait('button','',`<i style="background:conic-gradient(from 90deg,${p[0]} 0 25%,${p[1]} 0 50%,${p[2]} 0 75%,${p[3]} 0)"></i>`);b.setAttribute('aria-label',nomCouleur(i));b.onclick=()=>{E.c=i;change();};K.append(b);return b;});
  let vus=-1;const marquer=()=>{bF.forEach((b,i)=>b.setAttribute('aria-pressed',i===E.f));bK.forEach((b,i)=>b.setAttribute('aria-pressed',i===E.c));
    if(vus!==E.c){const c=vus=E.c;bF.forEach((b,i)=>apres(()=>E&&E.car===car&&c===E.c&&peindre(b.firstChild,i,c,104,130)));}};
  const montrerF=b=>F.scrollTo({left:bF[E.f].offsetLeft-(F.clientWidth-52)/2,behavior:b});
  const change=()=>{garder(E);voir();marquer();montrerF(calme()?'auto':'smooth');}; // la grande carte d'abord, les vignettes ensuite
  m.append(T,S,F,K,msg,ok);document.body.append(m);E.car=car;E.m=m;E.L=L;
  m.hidden=false;aller(E.s,'auto');montrerF('auto');const prete=voir();marquer();x.focus({preventScroll:true});arriver(prete);}
const cadre=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width];};
// la carte grandit depuis l'icône touchée, et y retourne
function voler(src,de,vers,op){const v=fait('div','cpC cpVol');v.setAttribute('aria-hidden','true');v.style.cssText=`left:${de[2]>vers[2]?de[0]:vers[0]}px;top:${de[2]>vers[2]?de[1]:vers[1]}px;width:${Math.max(de[2],vers[2])}px;background:${src.style.background}`;
  for(const n of src.childNodes){const c=n.cloneNode(true);if(n.tagName==='CANVAS')c.getContext('2d').drawImage(n,0,0);v.append(c);}document.body.append(v);
  const g=de[2]>vers[2]?de:vers,k=r=>`translate(${r[0]-g[0]}px,${r[1]-g[1]}px) scale(${r[2]/g[2]})`;
  return v.animate({transform:[k(de),k(vers)],opacity:op},{duration:420,easing:'cubic-bezier(.3,.85,.25,1)',fill:'forwards'}).finished.then(()=>v.remove(),()=>v.remove());}
const depart=e=>{const [x,y,l]=cadre(e.dou),h=e.dou.getBoundingClientRect().height,p=Math.min(l,44);return l>200?[x,y,l]:[x+(l-p)/2,y+h/2-p*.625,p];}; // du paysage, elle part à sa largeur ; d'une icône, de son milieu
async function arriver(prete){const e=E,c=e.L[e.s];if(calme())return;e.m.animate([{opacity:0},{opacity:1}],{duration:260});await prete;if(E!==e||!e.dou?.isConnected||!c.firstChild)return;
  c.style.visibility='hidden';await voler(c,depart(e),cadre(c),[0,1]);c.style.visibility='';}
export function fermer(){const e=E;if(!e)return;E=null;const c=e.L[e.s],m=e.m;m.classList.add('part');dispatchEvent(new Event('tee:carte'));
  if(calme()){m.remove();return;}
  if(e.dou?.isConnected&&c.firstChild){const r=e.dou.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<innerHeight){const de=cadre(c);c.style.visibility='hidden';voler(c,de,depart(e),[1,0]);}}
  e.dou?.focus?.({preventScroll:true});setTimeout(()=>m.remove(),280);}
addEventListener('keydown',e=>{if(e.key==='Escape'&&E){e.stopPropagation();fermer();}},true);

/* Partager : la feuille de l'iPhone (Partage.swift par telephone.js), celle du navigateur, ou, faute des deux, l'image se télécharge. */
async function partager(b,msg){
  if(b.disabled||!E)return;b.disabled=true;msg.hidden=true;
  try{const im=await enImage(E.G,E),f=new File([im],'tee-line.png',{type:'image/png'});
    if(window.TeeTel?.partager)await TeeTel.partager(await new Promise((ok,ko)=>{const l=new FileReader();l.onload=()=>ok(l.result.split(',')[1]);l.onerror=ko;l.readAsDataURL(im);}));
    else if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});
    else{const a=fait('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);}}
  catch(e){if(e?.name!=='AbortError'){console.warn('partage',e);msg.textContent=tt('L’image n’a pas pu être préparée. Réessaie.');msg.hidden=false;}} // AbortError : le joueur a refermé la feuille
  b.disabled=false;}

/* ---------- le paysage derrière un score ---------- */
// hote : la page qui le porte ; bas() : où il s'arrête ; zones() : [titre, score] en pixels, pour que l'encre s'y lise. Il suit le fond et la couleur de la dernière carte.
export function fondScore(hote,G,bas,zones){
  style();let b=hote.querySelector(':scope>.cpB');if(!b){b=fait('button','cpB','<canvas></canvas>');b.setAttribute('aria-label',tt('Ma carte'));hote.prepend(b);
    const refaire=()=>{if(b.isConnected&&!b.hidden)b.peindre();};addEventListener('tee:carte',refaire);addEventListener('resize',refaire);}
  b.hidden=false;b.onclick=()=>ouvrir(b.partie,b);b.partie=G;
  b.peindre=()=>apres(async()=>{const h=Math.ceil(bas()),l=hote.clientWidth;if(!h||!l||b.partie!==G)return;const {f,c}=choix(),k=Math.min(2,devicePixelRatio||1),t=toile(1,1);
    // l'image couvre la largeur ; le score est posé sur sa moitié haute, l'horizon passe derrière lui
    const L=Math.max(l,h/.6375),cv=toile(Math.round(l*k),Math.round(h*k)),g=ctx(cv);await peindre(t,f,c,Math.round(L*k),Math.round(L*1.25*k),1);
    g.drawImage(t,Math.round((l-L)/2*k),Math.round((h-L*1.25*.51)*k));const C=encres(g,cv.width,cv.height,zones(),c,[0,0,l]);
    if(b.partie!==G||b.hidden)return;b.style.height=h+'px';b.replaceChildren(cv);hote.style.setProperty('--ct',C[0]);hote.style.setProperty('--cs',C[1]);const neuf=!hote.classList.contains('carte');hote.classList.add('carte');
    if(neuf&&!calme())cv.animate([{opacity:0},{opacity:1}],{duration:320});});
  return b.peindre();}
export function sansFond(hote){const b=hote.querySelector(':scope>.cpB');hote.classList.remove('carte');if(b){b.hidden=true;b.partie=null;}}
