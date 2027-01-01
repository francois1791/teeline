// catalogue.js : la liste des golfs (lot 198, 1er janvier 2027).
//
// Elle n'est plus écrite dans l'app. C'est un fichier du site, catalogue.json, qui dit tout d'un parcours avant qu'on l'ouvre : nom, place,
// par de chaque trou, téléphone, sources. Un golf ajouté sur le site arrive donc chez tous les joueurs, sans nouvelle version de l'app.
//   1. à l'ouverture, l'app lit la liste qu'elle emporte et la dernière reçue du site : la plus récente sert, même sans réseau ;
//   2. une fois l'accueil affiché, elle demande au site la liste du jour. Nouvelle et en bon état, elle est gardée et l'accueil se met à jour ;
//   3. une liste abîmée n'est jamais gardée : l'app continue avec la dernière bonne. Un golf mal écrit est laissé de côté, les autres restent.
// Écrite par outils/parcours/brancher.py et outils/catalogue.mjs, qui la vérifie avec le même code (« lire ») avant chaque envoi.
// Règle à tenir : les apps déjà installées lisent ce fichier. Y ajouter un champ est sans risque ; en retirer un ou changer son sens demande
// un autre fichier (catalogue-2.json), à côté de celui-ci.
import {DANS_APP,SITE,garde,garder,suivre} from './fichiers.js';
const RACINE='../',FORMAT=1;
export const COURSES={};      // id → parcours ; toujours le même objet, rempli par charger() puis par poser()
export const AILLEURS={};     // les noms des lieux dans les autres langues, pour la recherche
let LE='';                    // la date de la liste affichée

/* ---------- vérifier ---------- */
// ces textes sont posés dans la page : ni balise ni guillemet, même si le site était piraté
const mot=v=>typeof v==='string'&&v.length>0&&v.length<1200&&!/[<>"`]/.test(v),entier=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
const TEES=['white','yellow','blue','red','orange','black'];
export const bon=(id,c)=>/^[a-z]+$/.test(id)&&!!c&&Array.isArray(c.ll)&&c.ll.length===2&&Math.abs(c.ll[0])<=90&&Math.abs(c.ll[1])<=180
  &&(c.nh===9||c.nh===18)&&Array.isArray(c.pars)&&c.pars.length===c.nh&&c.pars.every(p=>entier(p,3,6))&&c.pars.reduce((a,b)=>a+b,0)===c.par
  &&/^data(-[a-z]+)?\.json$/.test(c.file)&&/^lidar\/[a-z]+\/$/.test(c.lidar)&&/^[A-Za-z]+$/.test(c.key)
  &&['len','lenT','full','zone','pk','name','short','sub'].every(k=>mot(c[k]))&&['pays','region','cr'].every(k=>c[k]===undefined||mot(c[k]))
  &&Array.isArray(c.tees)&&c.tees.length>0&&c.tees.every(t=>TEES.includes(t))&&c.tees.includes(c.main)&&Array.isArray(c.notes)&&c.notes.every(mot)
  &&(c.tel===undefined||/^\+\d[\d ]{6,18}$/.test(c.tel))&&entier(c.taille,1,2e7)&&/^[0-9a-f]{8,40}$/.test(c.v);
const propre=o=>typeof o==='string'?!/[<>]/.test(o):!o||typeof o!=='object'||Object.entries(o).every(([k,v])=>!/[<>]/.test(k)&&propre(v));
const date=t=>(/^.{0,40}?"le":"([^"]+)"/s.exec(t)||[])[1]||''; // sans tout lire
// le texte du fichier → la liste, ou une erreur. min : en dessous de ce nombre de golfs, elle est tenue pour abîmée
export function lire(t,min=1){
  const c=JSON.parse(t);if(!c||c.format!==FORMAT||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(c.le))throw new Error('catalogue : format inconnu');
  const parcours={},refuses=[];for(const [id,p] of Object.entries(c.parcours||{}))if(bon(id,p))parcours[id]=p;else refuses.push(id);
  const n=Object.keys(parcours).length;if(n<min)throw new Error(`catalogue : ${n} golfs, ${min} attendus`);
  return {le:c.le,parcours,refuses,langues:propre(c.langues)&&c.langues||{},ailleurs:propre(c.ailleurs)&&c.ailleurs||{}};}

/* ---------- l'ouverture ---------- */
const url=()=>new URL(RACINE+'catalogue.json',location.href),CLE=()=>url().pathname;
const vider=(o,n)=>{for(const k in o)delete o[k];Object.assign(o,n);};
// la liste devient celle de l'app : notes et lieux traduits, COURSES rempli. Le dessin est l'affaire de la page.
export function poser(c){TeeL.completer(c.langues[TeeL.langue]);vider(COURSES,TeeL.parcours(c.parcours));vider(AILLEURS,c.ailleurs);LE=c.le;}
// une mémoire du téléphone qui ne répond pas ne retarde pas l'ouverture : la liste emportée suffit
const gardee=()=>Promise.race([garde(CLE()).then(l=>l?new TextDecoder().decode(l.d):''),new Promise(r=>setTimeout(r,1500,''))]).catch(()=>'');
export async function charger(){
  const emportee=fetch(url()).then(r=>r.ok?r.text():'').catch(()=>'');
  const L=(await Promise.all([emportee,gardee()])).filter(Boolean).sort((a,b)=>date(b)>date(a)?1:-1);
  for(const t of L){try{poser(lire(t));return;}catch(e){console.warn(e);}}
  throw new Error('catalogue introuvable');}

/* ---------- la liste du jour ---------- */
// rend la nouvelle liste, déjà gardée dans le téléphone, ou null (pas de réseau, rien de neuf, fichier abîmé)
export async function duJour(){
  if(navigator.onLine===false)return null;
  const fin=new AbortController(),t=setTimeout(()=>fin.abort(),30000);
  try{const r=await fetch(DANS_APP?SITE+CLE():url().href+'?frais',{cache:'no-cache',signal:fin.signal});if(!r.ok)return null; // rien de neuf : le site répond en quelques octets
    const s=await r.text();if(!(date(s)>LE))return null; // la même, ou plus vieille que celle de l'app
    const c=lire(s,Math.ceil(Object.keys(COURSES).length*.9)); // un fichier qui perd d'un coup un golf sur dix est une erreur, pas une mise à jour
    await garder({c:CLE(),d:new TextEncoder().encode(s).buffer,t:'application/json',v:c.le,q:Date.now()});return c;
  }catch(e){console.warn('catalogue du jour',e);return null;}finally{clearTimeout(t);}}

/* ---------- l'empreinte de chaque parcours : fichiers.js ne reprend sur le site que les parcours qui ont changé ---------- */
suivre(c=>{const m=/\/lidar\/([a-z]+)\//.exec(c),f=c.split('/').pop(),p=m?COURSES[m[1]]:Object.values(COURSES).find(p=>p.file===f);return p?p.v:'';});
