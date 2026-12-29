// Refait vitrine/partage.jpg, l'image du lien partagé, à partir du mur. Servir le site (python3 -m http.server 8125), puis : node outils/vitrine/partage.cjs
const {chromium}=require('playwright'),path=require('path');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1200,height:630},locale:'fr-FR'});await p.goto('http://localhost:8125/index.html');await p.waitForTimeout(2500);
await p.addStyleTag({content:`.lg,h1,.st,.ml,.le{display:none!important}.p{left:44px;bottom:44px;width:auto;padding:34px 44px 22px}.bas{border:0;padding:10px 0 0;font-size:16px}.logo{height:76px;gap:24px}.logo svg{width:76px;height:76px}.nm{font-size:46px}`});
await p.waitForTimeout(400);await p.evaluate(()=>{document.querySelector('.ca').textContent='© OpenStreetMap · openstreetmap.org/copyright';mur.aller(60,20);});await p.waitForTimeout(1500);
await p.screenshot({path:path.join(__dirname,'../../vitrine/partage.jpg'),type:'jpeg',quality:86});await b.close();})();
