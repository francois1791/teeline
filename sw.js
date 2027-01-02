const C='golf-phare-v206';
const FONTS=['IBMPlexMono-500','IBMPlexMono-600','IBMPlexSansCondensed-500','IBMPlexSansCondensed-600','IBMPlexSansCondensed-700','Newsreader-500','Newsreader-600'].map(f=>`fonts/${f}.woff2`);
const FILES=['app.html','nav.js','ouverture.js','langue.js','langues/en.js','langues/de.js','langues/es.js','langues/it.js','compte.js','fil.js','pouce.js','petitecarte.js','clubs.js','parties.js','membre.js','courbe.js','mesparties.js','cartepartie.js','exemple.js','statistiques.js','vip.js','annonce.js','empreinte.js','catalogue.js','catalogue.json','parcours.js','vendor/supabase.js','config.js','confidentialite.html','credits.html','mentions-legales.html','conditions.html','fonts/fonts.css',...FONTS,'data.json','data-imperatrice.json','data-ilbarritz.json','data-chiberta.json','vendor/three.module.min.js','vendor/OrbitControls.js','vendor/BufferGeometryUtils.js','manifest.webmanifest','icon-192.png','apple-touch-icon.png','carte.js','styles.js','fichiers.js','regles.js','decouvrir.js','decouvrir-scenes.js','decouvrir-toile.js','decouvrir-carte.js','img/styles/sauge.jpg','img/styles/carnet.jpg','img/styles/lisere.jpg','img/styles/talus.jpg','img/decouvrir/style-sauge.jpg','img/decouvrir/style-carnet.jpg','img/decouvrir/style-lisere.jpg','img/decouvrir/style-talus.jpg','img/cartes/f1.webp','img/cartes/d1.webp','img/cartes/a1.webp','img/cartes/f2.webp','img/cartes/d2.webp','img/cartes/a2.webp','img/cartes/f3.webp','img/cartes/d3.webp','img/cartes/f4.webp','img/cartes/d4.webp','img/cartes/f5.webp','img/cartes/d5.webp','img/cartes/a5.webp','img/cartes/f6.webp','img/cartes/d6.webp','img/cartes/f7.webp','img/cartes/d7.webp','img/cartes/a7.webp','img/cartes/f8.webp','img/cartes/d8.webp','img/cartes/a8.webp','lidar/phare/relief.bin','lidar/phare/contours.json','lidar/phare/canopy_vec.json','lidar/phare/ao.png','lidar/phare/labels.json','lidar/phare/bunkers.json','lidar/phare/hachures.json','lidar/phare/trace.json'];
// les parcours ouverts, gardés à part, sans numéro de version : une mise à jour de l'app ne les efface pas du téléphone
const PARC='tee-parcours',parcours=/\/(data[^/]*\.json|lidar\/.+)$/;
// La racine du site est la vitrine (index.html, dossier vitrine/) ; l'app est app.html. La vitrine n'est jamais gardée ici : elle vient toujours du site.
const RACINE=new URL('./',location).pathname,VITRINE=[RACINE,RACINE+'index.html'],APPLI=RACINE+'app.html';
// vrai s'il reste une copie d'avant la vitrine, du temps où la racine ouvrait l'app
const avantVitrine=async()=>{for(const k of await caches.keys())if(k.startsWith('golf-phare-')&&k!==C&&!await(await caches.open(k)).match(APPLI))return true;return false;};
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(C);await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
  if(await avantVitrine())await self.skipWaiting();})());}); // une fois : sinon la racine montrerait encore l'ancienne app jusqu'à sa fermeture
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const avant=await avantVitrine();
  for(const n of await caches.keys())if(n.startsWith('golf-phare-')&&n!==C)await caches.delete(n);
  await self.clients.claim();
  // une ancienne page restée à l'adresse nue (accueil, aucun golf ouvert) repasse par le site ; une partie en cours (?golf=…) n'est pas touchée
  if(avant)for(const p of await self.clients.matchAll({type:'window'})){const u=new URL(p.url);if(VITRINE.includes(u.pathname)&&!u.search&&!u.hash)p.navigate(p.url).catch(()=>{});}})());});
// L'adresse nue : la vitrine, prise sur le site. L'icône posée sur l'écran d'accueil d'un iPhone (index.html le note dans « tee-installe ») ouvre l'app ;
// sans réseau, ou s'il ne répond pas, tout le monde retrouve l'app.
async function accueil(e,u){const app=()=>Response.redirect(APPLI+u.search);
  if(await caches.match('installe',{cacheName:'tee-installe'}))return app();
  return Promise.race([fetch(u.href,{cache:'no-cache'}).catch(app),new Promise(r=>setTimeout(()=>r(app()),8000))]);}
self.addEventListener('fetch',e=>{
  // seuls les fichiers de l'app sont mis en cache ; le serveur des comptes passe toujours par le réseau
  const u=new URL(e.request.url),page=e.request.mode==='navigate';if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.startsWith(RACINE+'vitrine/')||VITRINE.includes(u.pathname)){if(page)e.respondWith(accueil(e,u));return;}
  const garde=(c,r)=>{if(r.ok){const cp=r.clone();c.put(e.request,cp);}return r;};
  if(u.pathname===RACINE+'catalogue.json'&&u.search)return; // la liste des golfs du jour (catalogue.js) : toujours le site ; sans « ? », la copie gardée ici
  if(parcours.test(u.pathname)){ // un parcours : la copie gardée sert tout de suite, puis se rafraîchit pour la fois suivante
    e.respondWith(caches.open(PARC).then(async c=>{const g=await c.match(e.request)||await caches.match(e.request),n=fetch(e.request).then(r=>garde(c,r));
      if(g){e.waitUntil(n.catch(()=>{}));return g;}return n;}));
    return;}
  const clef=page&&u.pathname===RACINE+'app'?APPLI:e.request; // teeline.eu/app et teeline.eu/app.html : la même page
  e.respondWith(caches.open(C).then(async c=>await c.match(clef,{ignoreSearch:page})||garde(c,await fetch(e.request))));
});
