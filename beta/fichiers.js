// fichiers.js : les fichiers d'un parcours (données, tracé, carte LiDAR).
//
// Sur le site web, rien de spécial : on demande le fichier, le navigateur et le service worker font le reste.
//
// Dans l'app iPhone ou Android, l'app n'emporte que quelques parcours. Pour chaque fichier :
//   1. il est dans l'app : on le prend là ;
//   2. sinon, il a déjà été téléchargé et gardé dans le téléphone : on prend cette copie, même sans réseau ;
//   3. sinon, on le télécharge sur le site (teeline.eu) et on le garde pour la suite.
// Quand le site a changé depuis (nouvelle version du cache dans son sw.js), les fichiers gardés qui viennent de
// servir sont téléchargés de nouveau, en arrière-plan : la nouvelle copie sert à l'ouverture suivante du parcours.
//
// La copie est gardée dans la mémoire du navigateur de l'app (IndexedDB) : aucun module natif à ajouter.
// Règle à tenir côté site : ne jamais changer le format d'un fichier déjà en ligne sans garder l'ancien,
// car les apps déjà installées continuent de le lire.
const SITE='https://teeline.eu'; // le site, qui est aussi le dépôt des parcours pour l'app
const cap=window.Capacitor;
export const DANS_APP=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform());

/* ---------- la mémoire du téléphone : une petite base, une ligne par fichier ----------
   c : chemin sur le site, d : contenu, t : type, v : version du site au téléchargement, q : date */
let base=null;
const ouvrir=()=>base||(base=new Promise((ok,ko)=>{const q=indexedDB.open('tee-fichiers',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('f',{keyPath:'c'});
  q.onsuccess=()=>ok(q.result);q.onerror=q.onblocked=()=>ko(q.error);}));
const acces=(mode,f)=>ouvrir().then(db=>new Promise((ok,ko)=>{const t=db.transaction('f',mode),r=f(t.objectStore('f'));
  t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>ko(t.error);}));
// lire : une base qui ne répond pas en 5 secondes ne doit pas bloquer l'ouverture d'un parcours (on fait alors sans elle)
const muette=()=>new Promise((_,ko)=>setTimeout(()=>ko(new Error('base muette')),5000));
const garde=c=>Promise.race([acces('readonly',s=>s.get(c)),muette()]).catch(()=>null);
// garder : si la place manque ou si la base est fermée, tant pis, le fichier sera redemandé au site
let tenu=false;
const garder=l=>acces('readwrite',s=>s.put(l)).then(()=>{if(tenu)return;tenu=true;
  // demandé une fois : que le téléphone ne jette pas ces copies quand la place manque (il peut refuser, sans rien afficher)
  try{navigator.storage.persist().catch(()=>{});}catch(e){}}).catch(()=>{});

/* ---------- la version du site : le nom du cache écrit dans son sw.js (10 secondes au plus pour répondre) ---------- */
let vSite=null;
const versionSite=()=>vSite||(vSite=(async()=>{
  const fin=new AbortController(),t=setTimeout(()=>fin.abort(),10000);
  try{const r=await fetch(SITE+new URL('sw.js',location.href).pathname,{cache:'no-store',signal:fin.signal});
    const v=r.ok?((await r.text()).match(/const C='([^']+)'/)||[])[1]:'';if(v)return v;}catch(e){}finally{clearTimeout(t);}
  vSite=null;return '';})()); // pas de réponse : on redemandera

const TYPES={json:'application/json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg'};
const type=(c,r)=>(r&&r.headers.get('content-type'))||TYPES[c.split('.').pop()]||'application/octet-stream';
const chemin=url=>new URL(url,location.href).pathname;
// le fichier tel qu'il est sur le site, sans passer par les copies du navigateur (elles peuvent dater de 10 minutes)
const surLeSite=c=>fetch(SITE+c,{cache:'no-store'});

/* ---------- mètres vrais ----------
   Les cartes sont dessinées avec 110 574 m par degré de latitude : c'est la valeur de l'équateur. Ailleurs un degré est plus long,
   et les distances lues sur la carte étaient trop courtes (2 m sur 450 en France, 4 m sur 520 en Suède).
   echelle : par combien multiplier l'est-ouest et le nord-sud d'une carte pour compter en vrais mètres (ellipsoïde du GPS). */
export function echelle({lat0,mx,my}){const f=lat0*Math.PI/180;
  return [(111412.84*Math.cos(f)-93.5*Math.cos(3*f))/mx,(111132.92-559.82*Math.cos(2*f)+1.175*Math.cos(4*f))/my];}

/* ---------- lire un fichier de parcours ---------- */
export async function lire(url){
  if(!DANS_APP)return fetch(url);
  try{const r=await fetch(url);if(r.ok)return r;}catch(e){} // 1. dans l'app (absent : l'iPhone lève une erreur, Android répond 404)
  const c=chemin(url),l=await garde(c);
  if(l){servi(c,l.v);return new Response(l.d,{headers:{'content-type':l.t}});} // 2. gardé dans le téléphone
  const r=await surLeSite(c); // 3. sur le site ; sans réseau, l'erreur remonte : l'app affiche « Pas de réseau »
  if(!r.ok)throw new Error('HTTP '+r.status+' '+c);
  // la copie n'est gardée qu'une fois le fichier reçu en entier
  const copie=r.clone();
  Promise.all([copie.arrayBuffer(),versionSite()]).then(([d,v])=>garder({c,d,t:type(c,r),v,q:Date.now()})).catch(()=>{});
  return r;
}
/* ---------- un réseau très faible peut ne jamais répondre, sans erreur : l'écran de chargement restait là pour toujours, sans bouton ----------
   travail(vivant) : la lecture d'un ou plusieurs fichiers, qui appelle vivant() à chaque morceau reçu. Rien depuis « silence » : on abandonne avec une erreur.
   Un réseau lent mais vivant n'est jamais coupé. */
export async function veiller(travail,silence=20000){let t,ko;const muet=new Promise((_,k)=>{ko=k;}),
    vivant=()=>{clearTimeout(t);t=setTimeout(()=>ko(new Error('réseau muet')),silence);};
  vivant();try{return await Promise.race([travail(vivant),muet]);}finally{clearTimeout(t);}}
// le contenu d'une réponse, morceau par morceau ; recu(octets) : combien sont arrivés
export async function morceaux(r,recu){const rd=r.body.getReader(),L=[];let n=0;
  for(;;){const {done,value}=await rd.read();if(done)return new Blob(L);L.push(value);n+=value.length;recu(n);}}
// Pour une image : l'adresse à donner à <img>. Dans l'app, l'image passe par lire(), puis est posée en mémoire
// (adresse « blob: », à rendre avec URL.revokeObjectURL une fois l'image chargée).
export async function adresse(url){
  if(!DANS_APP)return url;
  return URL.createObjectURL(await (await lire(url)).blob());
}

/* ---------- rafraîchir : si le site a changé, les fichiers gardés qui viennent de servir sont repris, un par un ---------- */
const servis=new Map();let attente=0;
function servi(c,v){servis.set(c,v);clearTimeout(attente);attente=setTimeout(rafraichir,6000);} // une fois le parcours affiché
async function rafraichir(){
  if(navigator.onLine===false||!servis.size)return;
  const v=await versionSite();if(!v)return;
  for(const [c,vu] of [...servis]){
    if(vu!==v){
      try{const r=await surLeSite(c);if(r.ok)await garder({c,d:await r.arrayBuffer(),t:type(c,r),v,q:Date.now()});}
      catch(e){return;} // réseau coupé : on réessaiera à la prochaine ouverture
    }
    servis.delete(c);
  }
}
