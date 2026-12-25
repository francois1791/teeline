// Version beta de la refonte : le réseau d'abord, pour voir chaque nouveau lot dès qu'il est en ligne.
// Sans réseau (sur le parcours), on se sert de la dernière copie gardée. Ce service worker ne gère que beta/.
const C='tee-line-beta-v175';
// Les parcours ouverts sont gardés à part, sans numéro de version : une mise à jour de l'app ne les efface pas du téléphone.
const PARC='tee-parcours',parcours=/\/(data[^/]*\.json|lidar\/.+)$/;
// Le code de l'app (beta/ et beta/langues/) est redemandé au site à chaque fois, et rendu « à revérifier ». Sans cela, le navigateur garde
// chaque fichier 10 minutes (GitHub Pages) : juste après une mise en ligne, il mélangeait deux versions et l'app ne s'ouvrait plus.
const code=/\/beta\/(langues\/)?[^/]*$/;
const frais=async url=>{const r=await fetch(url,{cache:'no-cache'});if(!r.ok)return r;
  try{const h=new Headers(r.headers);h.set('cache-control','no-cache');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h});}catch(e){return r;}};
const sansQuestion=url=>url.split('?')[0]; // ?golf=… ouvre la même page : une seule copie
// La nouvelle version reprend ce que l'ancienne gardait : le reste de l'app est redemandé au site, les parcours sont recopiés.
async function reprendre(){const ici=await caches.open(C),parc=await caches.open(PARC);
  for(const k of await caches.keys()){if(!k.startsWith('tee-line-beta-')||k===C)continue;
    const avant=await caches.open(k),L=await avant.keys();
    await Promise.all(L.filter(q=>parcours.test(q.url)).map(async q=>{if(!await parc.match(q))await parc.put(q,await avant.match(q));}));
    await Promise.all([...new Set(L.filter(q=>!parcours.test(q.url)).map(q=>sansQuestion(q.url)))].map(async u=>{try{const r=await frais(u);if(r.ok)await ici.put(u,r);}catch(e){}}));}}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(reprendre().catch(()=>{}));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('tee-line-beta-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url),page=e.request.mode==='navigate';
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((code.test(u.pathname)?frais(u.href):fetch(e.request)).then(r=>{
      if(r.ok){const cp=r.clone();caches.open(parcours.test(u.pathname)?PARC:C).then(c=>c.put(page?sansQuestion(u.href):e.request,cp));}return r;})
    .catch(()=>caches.match(e.request,{ignoreSearch:page})));
});
