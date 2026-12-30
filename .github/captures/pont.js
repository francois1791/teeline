/* imite l'app iPhone : pont de Capacitor, fil de TeeViewController */
window.__msgs=[];
window.webkit={messageHandlers:{tee:{postMessage:m=>{window.__msgs.push(m);}},teeApple:{postMessage:()=>Promise.resolve(window.__appleRep||null)}}};
(()=>{let n=0;const S={},pos=p=>({coords:{latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy:p.coords.accuracy,altitude:null,heading:null,speed:null},timestamp:p.timestamp});
const etat=async()=>{try{const r=await navigator.permissions.query({name:'geolocation'});return r.state==='granted'?'granted':r.state==='denied'?'denied':'prompt';}catch(e){return 'prompt';}};
window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',Plugins:{
 Geolocation:{checkPermissions:async()=>{const l=await etat();return {location:l,coarseLocation:l};},requestPermissions:async()=>{const l=await etat();return {location:l,coarseLocation:l};},
  watchPosition:(o,cb)=>{const id='w'+(++n);S[id]=navigator.geolocation.watchPosition(p=>cb(pos(p)),e=>cb(null,{code:e.code===1?'OS-PLUG-GLOC-0003':e.code===3?'OS-PLUG-GLOC-0010':'OS-PLUG-GLOC-0002',message:e.message}),o);return id;},
  clearWatch:async({id})=>{navigator.geolocation.clearWatch(S[id]);},
  getCurrentPosition:o=>new Promise((ok,ko)=>navigator.geolocation.getCurrentPosition(p=>ok(pos(p)),e=>ko({code:e.code===1?'OS-PLUG-GLOC-0003':'OS-PLUG-GLOC-0002'}),o))},
 Haptics:{selectionStart:async()=>{},selectionChanged:async()=>{},selectionEnd:async()=>{},impact:async()=>{},vibrate:async()=>{},notification:async()=>{}}}};})();
/*TELEPHONE*/
