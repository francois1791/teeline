const C='golf-phare-v112';
const FONTS=['IBMPlexMono-500','IBMPlexMono-600','IBMPlexSansCondensed-500','IBMPlexSansCondensed-600','IBMPlexSansCondensed-700'].map(f=>`fonts/${f}.woff2`);
const FILES=['./','index.html','nav.js','compte.js','clubs.js','parties.js','mesparties.js','statistiques.js','vip.js','parcours.js','vendor/supabase.js','config.js','confidentialite.html','credits.html','mentions-legales.html','conditions.html','traces/phare.svg','traces/ilbarritz.svg','traces/chiberta.svg','traces/imperatrice.svg','fonts/fonts.css',...FONTS,'data.json','data-imperatrice.json','data-ilbarritz.json','data-chiberta.json','vendor/three.module.min.js','vendor/OrbitControls.js','vendor/BufferGeometryUtils.js','manifest.webmanifest','icon-192.png','apple-touch-icon.png'];
// Les parcours sont gardés à part, sans numéro de version : une mise à jour de l'app ne les efface pas du téléphone.
const PARC='tee-parcours',parcours=/\/(data[^/]*\.json|lidar\/.+)$/;
// Une nouvelle version attend que l'app soit fermée et sert au lancement suivant : prendre la main tout de suite mélangerait deux versions dans une page ouverte.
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
