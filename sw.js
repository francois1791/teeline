const C='golf-phare-v142';
const FONTS=['IBMPlexMono-500','IBMPlexMono-600','IBMPlexSansCondensed-500','IBMPlexSansCondensed-600','IBMPlexSansCondensed-700'].map(f=>`fonts/${f}.woff2`);
const FILES=['./','index.html','nav.js','langue.js','langues/en.js','langues/de.js','langues/es.js','langues/it.js','compte.js','fil.js','pouce.js','clubs.js','parties.js','membre.js','courbe.js','mesparties.js','exemple.js','statistiques.js','vip.js','parcours.js','vendor/supabase.js','config.js','confidentialite.html','credits.html','mentions-legales.html','conditions.html','fonts/fonts.css',...FONTS,'data.json','data-imperatrice.json','data-ilbarritz.json','data-chiberta.json','vendor/three.module.min.js','vendor/OrbitControls.js','vendor/BufferGeometryUtils.js','manifest.webmanifest','icon-192.png','apple-touch-icon.png','carte.js','styles.js','fichiers.js','decouvrir.js','decouvrir-scenes.js','decouvrir-toile.js','decouvrir-carte.js','img/styles/sauge.jpg','img/styles/carnet.jpg','img/styles/lisere.jpg','img/styles/talus.jpg','img/decouvrir/style-sauge.jpg','img/decouvrir/style-carnet.jpg','img/decouvrir/style-lisere.jpg','img/decouvrir/style-talus.jpg','lidar/phare/relief.bin','lidar/phare/contours.json','lidar/phare/canopy_vec.json','lidar/phare/ao.png','lidar/phare/labels.json','lidar/phare/bunkers.json','lidar/phare/hachures.json'];
// les parcours ouverts, gardés à part, sans numéro de version : une mise à jour de l'app ne les efface pas du téléphone
const PARC='tee-parcours',parcours=/\/(data[^/]*\.json|lidar\/.+)$/;
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('golf-phare-')&&n!==C).map(n=>caches.delete(n)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  // seuls les fichiers de l'app sont mis en cache ; le serveur des comptes passe toujours par le réseau
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const garde=(c,r)=>{if(r.ok){const cp=r.clone();c.put(e.request,cp);}return r;};
  if(parcours.test(u.pathname)){ // un parcours : la copie gardée sert tout de suite, puis se rafraîchit pour la fois suivante
    e.respondWith(caches.open(PARC).then(async c=>{const g=await c.match(e.request)||await caches.match(e.request),n=fetch(e.request).then(r=>garde(c,r));
      if(g){e.waitUntil(n.catch(()=>{}));return g;}return n;}));
    return;}
  e.respondWith(caches.open(C).then(async c=>await c.match(e.request,{ignoreSearch:e.request.mode==='navigate'})||garde(c,await fetch(e.request))));
});
