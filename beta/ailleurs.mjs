// Écrit la table AILLEURS de beta/index.html : les noms des villes, régions et pays dans les autres langues de l'app,
// pour que la recherche de la liste trouve « london » ou « wales » quand l'app est en français.
// À relancer après l'ajout de parcours, ou d'un lieu traduit : node beta/ailleurs.mjs
import fs from 'fs';import vm from 'vm';
const B=new URL('./',import.meta.url),lire=f=>fs.readFileSync(new URL(f,B),'utf8');
// des lieux sans nom étranger, mais qu'on cherche par la grande ville voisine
const EN_PLUS={Eurasburg:'munich munchen',Iffeldorf:'munich munchen'},VIDES=['del','dell'];
const plat=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[-'’.]/g,' ').toLowerCase().replace(/[øłđ]/g,c=>({ø:'o',ł:'l',đ:'d'})[c]);
let page=lire('index.html');
const i=page.indexOf('const COURSES={'),j=page.indexOf('\n};',i);
const C=vm.runInNewContext('('+page.slice(i+14,j+2)+')',{tt:x=>x,ttn:x=>x,ttc:(a,b)=>b,TeeL:{parcours:x=>x}});
const noms=new Set();for(const k of Object.values(C))[k.sub.split(' · ')[0],k.zone,k.region,k.pays].forEach(x=>x&&noms.add(x));
const lieux=['en','de','es','it'].map(l=>{const t=lire(`langues/${l}.js`),a=t.indexOf('\nlieux: {')+8;let d=0,b=a;for(;b<t.length;b++){if(t[b]==='{')d++;if(t[b]==='}'&&!--d)break;}return vm.runInNewContext('('+t.slice(a,b+1)+')');});
const R={};
for(const n of [...noms].sort()){const f=plat(n),S=[];
  for(const L of lieux)if(L[n])for(const m of plat(L[n]).split(' '))if(m.length>2&&!VIDES.includes(m)&&!f.includes(m)&&!S.some(q=>q.includes(m)))S.push(m);
  if(EN_PLUS[n])S.push(EN_PLUS[n]);if(S.length)R[n]=S.join(' ');}
const neuf=page.replace(/const AILLEURS=\{.*?\},ailleurs=/,()=>`const AILLEURS=${JSON.stringify(R)},ailleurs=`);
if(!/const AILLEURS=\{/.test(page))throw new Error('table AILLEURS introuvable dans beta/index.html');
if(neuf!==page)fs.writeFileSync(new URL('index.html',B),neuf);
console.log(`${Object.keys(R).length} lieux${neuf===page?', déjà à jour':', table écrite'}`);
