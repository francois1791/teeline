// Écrit les tracés du mur de teeline.eu : vitrine/golfs-1.json (ce qu'on voit en arrivant) et vitrine/golfs-2.json (la suite).
//   node outils/vitrine/golfs.mjs
// À relancer après l'ajout de parcours. Source : la liste COURSES de app.html et lidar/<golf>/trace.json, allégés (à 1 mètre près).
// Les parcours de l'île Maurice sont laissés de côté par prudence : relief sans licence, et deux parcours tracés d'après la photo Esri.
import fs from 'fs';import vm from 'vm';import path from 'path';
const R=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..')+'/',lire=f=>fs.readFileSync(R+f,'utf8');
const s=lire('app.html'),i=s.indexOf('const COURSES={')+14;
let d=0,j=i,q=null;
for(;;j++){const c=s[j];if(q){if(c==='\\')j++;else if(c===q)q=null;continue;}
  if(c==="'"||c==='"'||c==='`'){q=c;continue;}if(s.startsWith('/*',j)){j=s.indexOf('*/',j)+1;continue;}if(s.startsWith('//',j)){j=s.indexOf('\n',j);continue;}
  if(c==='{')d++;if(c==='}'&&!--d)break;}
const C=vm.runInNewContext('('+s.slice(i,j+1)+')',{});

/* ---------- alléger les formes ---------- */
const ecart=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/l)):0;return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y);};
const alleger=(P,e)=>{if(P.length<3)return P;let m=0,k=0;for(let i=1;i<P.length-1;i++){const v=ecart(P[i],P[0],P.at(-1));if(v>m)[m,k]=[v,i];}return m>e?[...alleger(P.slice(0,k+1),e).slice(0,-1),...alleger(P.slice(k),e)]:[P[0],P.at(-1)];};
const ferme=(P,e)=>{const h=P.length>>1;return [...alleger(P.slice(0,h+1),e).slice(0,-1),...alleger([...P.slice(h),P[0]],e).slice(0,-1)];};
// chaque point s'écrit d'après le précédent, au mètre
const pas=P=>{const o=[];let a=0,b=0;for(const p of P){const x=Math.round(p[0]),y=Math.round(p[1]);o.push(x-a,y-b);a=x;b=y;}return o;};

/* ---------- la liste ---------- */
const L=[],pays=new Set();
for(const [k,c] of Object.entries(C)){if(c.zone==='Île Maurice')continue;const f=`lidar/${k}/trace.json`;if(!fs.existsSync(R+f)){console.warn('sans tracé, laissé de côté :',k);continue;}
  const t=JSON.parse(lire(f)),p=c.pays||'France';pays.add(p);
  L.push({k,n:c.short,v:c.sub.split(' · ')[0],p,h:c.nh,par:c.par,l:t.t.map(h=>pas(h.l)),f:t.t.map(h=>h.f.map(f=>pas(ferme(f.p,3)))),g:t.t.map(h=>h.g?pas(ferme(h.g.p,1.5)):0),w:t.w.map(w=>pas(ferme(w.p,4)))});}
// un ordre mêlé, toujours le même ; quelques golfs choisis pour l'arrivée. PAR_RANG : combien de golfs avant de revenir au même dans la rangée du dessous
const PAR_RANG=Math.round(Math.sqrt(L.length)),O=L.map((g,i)=>[Math.abs(Math.sin(i*91.7+4)*1e4)%1,g]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);
for(const [k,x,y] of [['moliets',1,1],['phare',3,1],['ballybunionold',5,1],['chiberta',4,2],['hossegor',0,2],['aberdovey',2,2],['seignosse',1,0]]){const a=O.findIndex(g=>g.k===k),b=y*PAR_RANG+x;if(a>=0)[O[a],O[b]]=[O[b],O[a]];}

/* ---------- les noms des pays, dans les langues de l'app ---------- */
const langues=['en','de','es','it'],noms={};
for(const p of pays){noms[p]=[p,...langues.map(l=>{const t=lire(`langues/${l}.js`),m=t.match(new RegExp(`(?:^|[\\s,{])(?:'${p}'|"${p}"|${p})\\s*:\\s*(?:'((?:[^'\\\\]|\\\\.)*)'|"([^"]*)")`,'m'));const v=m&&(m[1]??m[2]);if(!v&&p!=='France')console.warn('pays sans traduction :',l,p);return v?v.replace(/\\'/g,"'"):p;})];}
const PREMIERS=(i)=>i%PAR_RANG<9&&i/PAR_RANG<6,ecrire=(f,o,G)=>{fs.writeFileSync(R+f,`{${Object.entries(o).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',')},"golfs":[\n${G.map(([i,{k,...g}])=>JSON.stringify([i,g])).join(',\n')}\n]}\n`);console.log(f,G.length,'golfs',Math.round(fs.statSync(R+f).size/1024)+' Ko');};
const T=O.map((g,i)=>[i,g]);
const licence="© les contributeurs d'OpenStreetMap, ODbL 1.0, https://opendatacommons.org/licenses/odbl/1-0/";
ecrire('vitrine/golfs-1.json',{licence,total:O.length,rang:PAR_RANG,pays:noms},T.filter(([i])=>PREMIERS(i)));ecrire('vitrine/golfs-2.json',{licence,total:O.length},T.filter(([i])=>!PREMIERS(i)));
