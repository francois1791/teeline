const {chromium,webkit,devices}=require('playwright');
(async()=>{for(const [n,m] of [['chromium',chromium],['webkit',webkit]]){const b=await m.launch();
 for(const [t,o] of [['ordi',{viewport:{width:1440,height:900}}],['iphone',{...devices['iPhone 15']}]]){const c=await b.newContext({...o,locale:'fr-FR'}),p=await c.newPage(),e=[],r=[];p.on('pageerror',x=>e.push(x.message));p.on('response',x=>x.status()>399&&r.push(x.url()));
  await p.goto('https://teeline.eu/');await p.waitForFunction(()=>window.film,null,{timeout:20000});await p.waitForTimeout(5000);await p.screenshot({path:`${n}-${t}-1.png`});await p.locator('[data-p="2"]').click();await p.waitForTimeout(8000);await p.screenshot({path:`${n}-${t}-2.png`});
  const f=await p.evaluate(()=>new Promise(z=>{let k=0,a=performance.now();const g=()=>{k++;performance.now()-a<2000?requestAnimationFrame(g):z(k/2);};g();}));
  console.log('RES',n,t,'|',await p.title(),'|',await p.locator('h1').textContent(),'| images/s',f,'| erreurs',JSON.stringify(e),'| manquants',JSON.stringify(r));
  if(t==='iphone'){await p.goto('https://teeline.eu/app');await p.waitForSelector('#pickList .hL,#bv:not([hidden])',{timeout:30000}).then(()=>console.log('RES',n,'app web ouverte',p.url()),()=>console.log('RES',n,'APP PAS VUE'));await p.screenshot({path:`${n}-app.png`});
   await p.goto('https://teeline.eu/?golf=phare');await p.waitForURL(/app\.html\?golf=phare/,{timeout:20000}).then(()=>console.log('RES',n,'ancien lien',p.url()),()=>console.log('RES',n,'ANCIEN LIEN',p.url()));}
  await c.close();}await b.close();}})().catch(e=>{console.log('RES ARRET',e.message);process.exit(1);});
