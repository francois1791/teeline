// Tee Line : la page « Réglages » (le carré en haut à droite), posée sur la même ligne que l'accueil : affichage, position, aide, informations.
// Une fois connecté, le nom du joueur ouvre la page de son compte (pseudo, Face ID, mon sac, déconnexion, suppression).
// On s'y connecte (facultatif) : un code reçu par e-mail, puis Face ID / Touch ID (clé d'accès). Aucune donnée GPS envoyée ici.
// Les parties et les statistiques sont ailleurs : « Statistiques », sur l'accueil (membre.js).
import {SUPABASE_URL,SUPABASE_KEY,APPLE} from './config.js';
import {CLUB,court,peutChoisirClub,monSac,choisirSac,profilLocal,setProfilLocal} from './clubs.js';
import {survolActif,choisirSurvol} from './styles.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
addEventListener('tee:vip',()=>{if(user&&!$('acc').hidden)refresh().then(()=>draw(true),()=>{});});
export const ON=!!(SUPABASE_URL&&SUPABASE_KEY)||!!window.__teeMock;
// Face ID (clé d'accès) : liée à l'adresse du site ; dans l'app iPhone (Capacitor), elle attendra un nom de domaine à nous
const PASSKEY=!!window.PublicKeyCredential&&!window.Capacitor?.isNativePlatform?.();
const CONTACT='mailto:contact@teeline.eu?subject=Tee%20Line';
let sb=null,lu=false,user=null,prof=null,keys=[],rel=null,nRet=0,nCand=0,cand=null,mail='',busy=false,msg='',good=false;
// la vue affichée : '' les réglages, aff (l'affichage), moi (le compte), login, code, face, del, bug, ctb, ps, sac ; direct : ouverte sans passer par les réglages
let view='',direct=false,html='',arrive=false,loc='';
// d'où l'on vient : le petit mot au-dessus du titre y ramène
const PARENT={moi:'',aff:'',login:'',code:'',bug:'',ctb:'bug',ps:'moi',sac:'moi',del:'moi'};
let garde=null; // fin de partie sans compte : la partie jouée est gardée ({coups, ecart, golf})

// la version de l'app, jointe à « Signaler un problème » : le nom du cache sur le site, version.txt dans l'app iPhone ou Android (outils/www.mjs)
async function version(){
  const beta=location.pathname.includes('/beta/');
  try{const k=(await caches.keys()).find(k=>k.startsWith(beta?'tee-line-beta-':'golf-phare-'));if(k)return k;}catch(e){}
  if(window.Capacitor?.isNativePlatform?.())try{const r=await fetch(beta?'../version.txt':'version.txt');if(r.ok)return (await r.text()).trim().slice(0,80);}catch(e){}
  return '';}

// la bibliothèque Supabase n'est téléchargée que si on s'en sert
const hasSession=()=>{try{return Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k));}catch(e){return false;}};
export async function client(){
  if(sb)return sb;
  if(window.__teeMock)return sb=window.__teeMock;
  const {createClient}=await import('../vendor/supabase.js');
  sb=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
  return sb;
}
export const rafraichir=()=>refresh();
// invité d'une partie à plusieurs (connexion anonyme) : en se connectant, il garde ses parties
const anon=()=>!!user?.is_anonymous;
async function refresh(){
  const c=await client();
  const {data}=await c.auth.getSession(),u=data?.session?.user||null;
  let p=null,k=[],r=null,nr=0,nc=0,cd=null;
  if(u){
    let x=await c.from('profils').select('pseudo,type_compte,contributeur,vip_depuis').eq('id',u.id).maybeSingle();
    if(x.error&&!x.data)x=await c.from('profils').select('pseudo,type_compte').eq('id',u.id).maybeSingle(); // base pas encore à jour
    const old=profilLocal();
    if(x.data)p=x.data;else if(old&&old.id===u.id)p={pseudo:old.pseudo,type_compte:old.type,contributeur:!!old.vip}; // hors ligne : on garde ce qu'on savait
    else p={pseudo:null,type_compte:'gratuit'};
    setProfilLocal({id:u.id,type:p.type_compte,pseudo:p.pseudo,vip:!!p.contributeur,anon:!!u.is_anonymous});
    const maitre=p.type_compte==='master',sur=f=>f().catch(()=>{}); // ce qui suit ne sert qu'aux lignes des réglages : sans réponse, la ligne reste sans chiffre
    await Promise.all([
      // VIP contributeur : ses relevés ; master : les demandes en attente
      sur(async()=>{if(!maitre&&!p.contributeur)return;const q=c.from('releves').select('id,statut,precision_m,vu_le,auteur'),y=await (maitre?q.eq('statut','attente'):q.eq('auteur',u.id)).limit(300);if(y.data)r=y.data;}),
      // master : retours « Signaler un problème » pas encore lus
      sur(async()=>{if(!maitre)return;const y=await c.from('retours').select('id',{count:'exact',head:true}).is('lu_le',null);if(!y.error)nr=y.count||0;}),
      // devenir contributeur : candidatures en attente (master) ou la sienne (membre)
      sur(async()=>{if(maitre){const y=await c.from('candidatures').select('auteur',{count:'exact',head:true}).eq('statut','attente');if(!y.error)nc=y.count||0;}
        else if(!p.contributeur&&!u.is_anonymous){const y=await c.from('candidatures').select('statut,cree_le').eq('auteur',u.id).maybeSingle();if(!y.error)cd=y.data;}}),
      sur(async()=>{if(PASSKEY&&c.auth.passkey){const y=await c.auth.passkey.list();k=y.data||[];}})]);
  }else setProfilLocal(null);
  user=u;prof=p;keys=k;rel=r;nRet=nr;nCand=nc;cand=cd;lu=true;
  dispatchEvent(new CustomEvent('tee:compte'));
}
// le compte à afficher : celui du serveur ou, tant qu'il n'a pas répondu, ce que ce téléphone en sait
function moi(){if(lu)return user&&!anon()?prof:null;const p=ON&&profilLocal();return p&&!p.anon?{pseudo:p.pseudo,type_compte:p.type,contributeur:p.vip}:null;}
const errFr=e=>{
  const m=(e&&(e.code||e.error_code||e.message))||'';
  if(/rate|429|too_many|over_email/i.test(m))return tt('Trop de demandes. Attends une minute puis réessaie.');
  if(/expired|invalid|otp/i.test(m))return tt('Code incorrect ou expiré. Redemande un code.');
  if(/email_exists|already.{0,10}registered/i.test(m))return tt('Cette adresse a déjà un compte Tee Line : quitte le mode invité pour t’y connecter.');
  if(/not.?authorized|not allowed/i.test(m))return tt('Cette adresse ne peut pas encore recevoir d’e-mail (phase de test).');
  if(/cancel|abort|NotAllowed/i.test(m))return tt('Opération annulée.');
  if(/passkey_disabled/i.test(m))return tt('Face ID n’est pas encore activé sur le serveur.');
  if(/not_found|credential/i.test(m))return tt('Aucune clé d’accès reconnue pour Tee Line sur cet appareil.');
  return tt('Ça n’a pas marché. Vérifie la connexion internet et réessaie.');
};
async function act(fn){if(busy)return;busy=true;msg='';good=false;$('accBody').classList.add('busy');try{await fn();}catch(e){msg=errFr(e);console.warn(e);}busy=false;draw();}

const FACE='<svg class="accFace" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 9v1M15 9v1M12 9v4h-1M9 16c1.8 1.3 4.2 1.3 6 0"/></svg>';
// démonstration « Devenir contributeur » : trois temps qui défilent (toucher la scène ou les points pour avancer)
const DEMO=[tt('Au drapeau, touche le rond orange.'),tt('Le téléphone relève sa place en vingt secondes.'),tt('Nous validons : le drapeau bouge pour tout le monde.')];
let demoI=0,demoT=0;
const demo=()=>`<div class="accDemo s${demoI+1}" id="accDemo" role="img" aria-label="${tt("Démonstration du relevé d'un drapeau")}"><svg viewBox="0 0 393 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  ${[40,80,125,175,230].map(r=>`<ellipse cx="200" cy="130" rx="${r*1.3}" ry="${r*.8}" transform="rotate(-18 200 130)" fill="none" stroke="rgba(236,228,210,.10)"/>`).join('')}
  <path d="M60 300 C 120 220, 170 190, 200 140 S 300 50, 330 20" stroke="#3b5a32" stroke-width="70" fill="none" stroke-linecap="round"/>
  <ellipse cx="225" cy="110" rx="70" ry="48" fill="#4f7a40" transform="rotate(-20 225 110)"/>
  <g class="dOld"><line x1="190" y1="125" x2="190" y2="85" stroke="#ece4d2" stroke-width="2"/><path d="M190 85 l16 6 -16 6z" fill="#ece4d2"/><circle cx="190" cy="125" r="3" fill="#ece4d2"/></g>
  <path class="dArr" d="M196 120 Q 225 102 248 102" stroke="#e4572e" stroke-width="1.6" stroke-dasharray="4 4" fill="none"/>
  <circle class="dRing" cx="254" cy="104" r="26" fill="rgba(228,87,46,.15)" stroke="#e4572e" stroke-width="1.5"/>
  <g class="dNew"><line x1="254" y1="104" x2="254" y2="64" stroke="#ece4d2" stroke-width="2.4"/><path d="M254 64 l18 7 -18 7z" fill="#e4572e"/></g>
  <circle cx="254" cy="104" r="5" fill="#ece4d2" stroke="#e4572e" stroke-width="2"/>
  <text class="dTx" x="254" y="150" text-anchor="middle" fill="#ece4d2" font-family="IBM Plex Mono,monospace" font-size="12">${tt('relevé · 20 s')}</text>
  </svg><p><i>${demoI+1}/3</i><span>${DEMO[demoI]}</span></p></div>
  <div class="accDots">${DEMO.map((_,k)=>`<button type="button" data-dm="${k}" class="${k===demoI?'on':''}" aria-label="${tt('Étape')} ${k+1}"></button>`).join('')}</div>`;
function demoGo(k){demoI=(k+DEMO.length)%DEMO.length;const d=$('accDemo');if(!d)return;d.className='accDemo s'+(demoI+1);
  d.querySelector('p').innerHTML=`<i>${demoI+1}/3</i><span>${DEMO[demoI]}</span>`;document.querySelectorAll('.accDots button').forEach((b,i)=>b.classList.toggle('on',i===demoI));}
let sentAt=0,tick=0,bugTxt='',pkInfo=false,locInfo=false;
// invité : on ajoute l'e-mail à son compte provisoire (même identifiant, ses parties restent) ; sinon connexion classique
const envoiCode=c=>anon()?c.auth.updateUser({email:mail},{emailRedirectTo:location.origin+location.pathname}):c.auth.signInWithOtp({email:mail,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname}});

/* ---------- les pages ---------- */
const B=(id,t,cl='')=>`<button id="${id}" type="button" class="accB${cl}">${t}</button>`;
const lien=(id,t)=>`<button id="${id}" type="button" class="accLk">${t}</button>`;
const PAGES={
  login:()=>[tt('Se connecter'),`<p>${garde?tt('Ta partie sera gardée : {0}.',`<b>${esc(garde.coups)}</b>${garde.ecart?` (${esc(garde.ecart)})`:''}, ${esc(garde.golf||'')}`).replace(' :','\u00a0:'):tt('Pour garder tes parties et suivre ton jeu.')}</p>
    <input id="accMail" type="email" inputmode="email" autocomplete="email" placeholder="${tt('prenom@exemple.fr')}" value="${esc(mail)}" aria-label="${tt('Adresse e-mail')}">
    ${B('accSend',tt('Recevoir le code'))}${APPLE?B('accApple',tt('Se connecter avec Apple'),' g'):''}
    ${PASSKEY?lien('accPk',tt('Entrer avec Face ID')):''}
    <p class="accNote"><a href="confidentialite.html" target="_blank">${tt('Tes données')}</a> · <a href="conditions.html" target="_blank">${tt('Conditions')}</a></p>`],
  code:()=>[tt('Code envoyé'),`<p>${tt('à {0}',`<b>${esc(mail)}</b>`)}</p>
    <label class="accBoxes"><input id="accCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="${tt('Code à 6 chiffres reçu par e-mail')}">${'<span></span>'.repeat(6)}</label>
    <button id="accOk" type="button" class="accB" hidden>${tt('Valider')}</button>
    <div class="accPied">${lien('accBack',tt('Changer d’adresse'))}${lien('accRe','')}</div>`],
  face:()=>['Face ID',`${FACE}<p>${tt('La prochaine fois, entre d’un regard, sans e-mail ni code. Ton visage ne quitte jamais le téléphone.')}</p>
    ${B('accAddPk',tt('Activer'))}${B('accLater',tt('Plus tard'),' g')}`],
  ps:()=>[tt('Pseudo'),`<p>${tt('Le nom affiché aux autres joueurs. Ton e-mail n’est jamais montré.')}</p>
    <input id="accPseudo" maxlength="30" autocomplete="nickname" placeholder="${tt('Ton nom de joueur')}" value="${esc(moi()?.pseudo||'')}" aria-label="${tt('Pseudo')}">
    ${B('accPsOk',tt('Enregistrer'))}`],
  bug:()=>[tt('Signaler un problème'),`<textarea id="accBugT" maxlength="2000" rows="6" placeholder="${tt('Ce qui ne va pas, ou une idée')}" aria-label="${tt('Ce qui ne va pas, ou une idée')}">${esc(bugTxt)}</textarea>
    ${B('accBugOk',tt('Envoyer'))}
    ${prof&&!prof.contributeur&&prof.type_compte!=='master'?`<div class="accT" style="margin-top:34px">${ligne('accCtb',tt('Devenir contributeur'),'',' v')}</div>`:''}`],
  ctb(){const st=cand?.statut;return [tt('Devenir contributeur'),`${demo()}
    <p>${tt('Tu places les départs et les drapeaux du jour.')}</p>
    ${st==='attente'?`<div class="accCtbW"><i></i><span><b>${tt('Demande envoyée')}</b><small>${tt('Notre réponse arrivera ici.')}</small></span></div>`
     :`${st==='refusee'?`<div class="accCtbW"><span><b>${tt('Demande non retenue')}</b><small>${tt('Tu peux redemander plus tard.')}</small></span></div>`:''}${B('accCtbOk',st==='refusee'?tt('Redemander'):tt('Demander'))}`}`];},
  // le sac : les clubs qu'on a, soulignés ; en partie, seuls ceux-là sont proposés
  sac:()=>[tt('Mon sac'),`<p id="accSacN">${nSac()}</p><p class="accNote accSacP">${tt('Touche ceux que tu n’as pas. En partie, l’app ne te proposera que les tiens.')}</p>
    <div class="accT">${SAC.map(([t,K])=>`<div class="accC" role="group" aria-label="${t}"><span>${t}</span><span class="accO sac">${K.map(k=>`<button type="button" role="checkbox" data-k="${k}" aria-checked="${monSac().includes(k)}" aria-label="${CLUB[k].nom}"><b>${/^[BHF]\d/.test(k)?k[1]:court(k)}</b></button>`).join('')}</span></div>`).join('')}</div>`],
  del(){const L=[[tt('Ton compte et ton pseudo'),1],[tt('Tes parties et leurs coups'),1],[tt('Ta clé Face ID'),1],[tt('Les parties gardées dans ce téléphone'),0]];
    return [tt('Supprimer le compte'),`<p>${tt('C’est définitif.')}</p><div class="accDelL">${L.map(([t,d])=>`<div><span>${t}</span><b class="${d?'d':''}">${d?tt('Effacé'):tt('Gardé')}</b></div>`).join('')}</div>
    <p>${tt('Pour confirmer, tape <b>SUPPRIMER</b> :')}</p>
    <input id="accDelTx" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${tt('Tape SUPPRIMER pour confirmer')}">
    <button id="accDelOk" type="button" class="accB d" disabled>${tt('Supprimer')}</button>${B('accDelNo',tt('Annuler'),' g')}`];}};

/* ---------- les réglages : des mots posés sur la ligne, chacun ouvre sa page ---------- */
// une ligne : son nom, sa valeur en gris ; classe v : un chevron, elle ouvre une page
const ligne=(id,l,v='',cl='',at='')=>`<button id="${id}" type="button" class="accL${cl}"${at}><span>${l}</span>${v===''?'':`<em>${v}</em>`}</button>`;
// un choix : les réponses côte à côte, celle qu'on a prise est en noir et soulignée. L : [valeur, texte, choisie, langue]
const choix=(q,l,L)=>`<div class="accC" role="radiogroup" aria-label="${l}"><span>${l}</span><span class="accO">${L.map(([v,t,on,lg])=>`<button type="button" role="radio" data-q="${q}" data-v="${v}" aria-checked="${!!on}"${lg?` lang="${lg}" translate="no"`:''}><b>${t}</b></button>`).join('')}</span></div>`;
const ouiNon=(q,l,on)=>choix(q,l,[[1,ttc('réglage','Oui'),on],[0,ttc('réglage','Non'),!on]]);
// un grand mot sur la ligne, avec son petit rond : il ouvre une page
const motL=(t,s,cl='',at='')=>`<${at.startsWith('href')?'a':'button type="button"'} class="accM${cl}" ${at}><i class="hPt"></i><span>${t}</span><em>${s}</em></${at.startsWith('href')?'a':'button'}>`;
const lu0=k=>{try{return localStorage.getItem(k)!=='0';}catch(e){return true;}};
const statut=m=>m.type_compte==='master'?'Master':m.contributeur?'VIP':m.type_compte==='abonne'?tt('Abonné'):tt('Membre');
// ce qui attend : les demandes (master), ses relevés tranchés (contributeur)
const nouveau=m=>m.type_compte==='master'?(rel||[]).length+nRet+nCand:m.contributeur?(rel||[]).filter(x=>x.statut!=='attente'&&!x.vu_le).length:0;
const SAC=[[tt('Bois'),['DR','B3','B5','B7']],[tt('Hybrides'),['H3','H4','H5']],[tt('Fers'),['F4','F5','F6','F7','F8','F9']],[tt('Wedges'),['PW','GW','SW','LW']],[tt('Putter'),['PT']]];
const nSac=()=>ttn(monSac().length,'{n} club','{n} clubs');
const LOC={granted:()=>tt('Autorisée'),denied:()=>tt('Refusée'),prompt:()=>tt('À autoriser')};
function reglages(){
  const m=moi(),n=m?nouveau(m):0,wait=m?Object.keys(enAttenteMoi()).length:0;
  return [tt('Réglages'),
    (!ON?'':m?motL(esc(m.pseudo||tt('Mon compte')),n||statut(m),n?' g n':' g','id="accMoi"'):`<button id="accIn" type="button" class="accB accIn">${tt('Se connecter')}</button>`)
    +motL(tt('Affichage'),'','','id="accAff"')
    +(user&&!anon()?motL(tt('Signaler un problème'),'','','id="accBug"'):motL(tt('Signaler un problème'),'','',`href="${CONTACT}"`))
    +(wait?`<p class="accNote">${ttn(wait,"{n} partie en attente d'envoi : elle partira dès que le réseau revient.","{n} parties en attente d'envoi : elles partiront dès que le réseau revient.")}</p>`:'')
    +`<div class="accPied bas">${[['credits',tt('Crédits')],['mentions-legales',tt('Mentions')],['conditions',tt('Conditions')],['confidentialite',tt('Confidentialité')]].map(([h,t])=>`<a href="${h}.html" target="_blank">${t}</a>`).join('')}</div>`];
}
// l'affichage : langue, distances, survol, page Découvrir, position
PAGES.aff=()=>[tt('Affichage'),`<div class="accT">${choix('lg',tt('Langue'),TeeL.langues.map(c=>[c,TeeL.nomLangue(c),c===TeeL.langue,c]))}${
      choix('un',tt('Distances'),[['m',tt('Mètres'),!(window.TeeU&&TeeU.yd)],['yd',tt('Yards'),window.TeeU&&TeeU.yd]])}${
      ouiNon('sv',tt('Survol des trous'),survolActif())}${ouiNon('dec',tt('Page Découvrir'),lu0('tee.decouvrir'))}${
      window.TeeGeo?ligne('accLoc',tt('Position'),loc?LOC[loc]():'',' v'):''}</div>${
      locInfo?`<p class="accNote accSous" role="status">${loc==='granted'?tt('L’app voit où tu es. Pour l’interdire, passe par les réglages du téléphone.'):tt('L’app ne voit pas où tu es. Autorise la localisation dans les réglages du téléphone.')}</p>`:''}`];
// le compte : ce qui est à soi, ce qu'on y fait, et tout en bas partir
PAGES.moi=()=>{const m=moi(),mst=m.type_compte==='master',n=nouveau(m),T=(...L)=>{const x=L.filter(Boolean).join('');return x?`<div class="accT">${x}</div>`:'';};
  return [esc(m.pseudo||tt('Mon compte')),
    T(ligne('accPs',tt('Pseudo'),esc(m.pseudo||tt('À choisir')),' v'),user?.email?`<div class="accL"><span>${tt('E-mail')}</span><em>${esc(user.email)}</em></div>`:'',
      `<div class="accL"><span>${tt('Statut')}</span><em>${statut(m)}</em></div>`,PASSKEY&&user?ligne(keys.length?'accPkOn':'accAddPk','Face ID',keys.length?tt('Activé'):tt('Activer'),' v'):'')
    +(pkInfo&&keys.length?`<p class="accNote accSous" role="status">${tt('Face ID est activé sur ce téléphone. On ne peut pas encore le retirer depuis l’app.')}</p>`:'')
    +T(peutChoisirClub(profilLocal())?ligne('accSac',tt('Mon sac'),nSac(),' v'):'',mst?ligne('accVM',tt('Espace master'),n||'',n?' v n':' v'):m.contributeur?ligne('accVR',tt('Mes relevés'),n?ttn(n,'{n} nouveau','{n} nouveaux'):(rel||[]).length||'',n?' v n':' v'):'')
    +(user?T(ligne('accOut',tt('Se déconnecter')),ligne('accDel',tt('Supprimer le compte'),'',' v')):'')];};

const calme=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||!document.body.animate;
// « si » : redessiner seulement si quelque chose a changé (le serveur a répondu pendant qu'on lit ou qu'on écrit)
function draw(si){
  if(moi()?/^(login|code)$/.test(view):/^(face|del|bug|ctb|ps|moi|sac)$/.test(view)){view='';direct=false;} // le compte a changé entre-temps
  const b=$('accBody'),[t,c]=view?PAGES[view]():reglages(),h=(msg?`<p class="accMsg${good?' ok':''}" role="status">${esc(msg)}</p>`:'')+c;
  b.classList.toggle('busy',busy);if(si&&h===html)return;
  clearInterval(tick);clearInterval(demoT);html=h;
  const pa=direct?undefined:PARENT[view],f=$('accFil');f.hidden=pa===undefined;
  if(pa!==undefined){f.innerHTML=`<i class="hPt"></i><span>${pa?PAGES[pa]()[0]:tt('Réglages')}</span>`;f.onclick=()=>aller(pa);}
  $('accTl').innerHTML=`<i class="hPt on"></i><span>${t}</span>`;
  {const c=$('acc').classList;[...c].forEach(x=>{if(x.startsWith('v-')&&x!=='v-'+view)c.remove(x);});if(view)c.add('v-'+view);} // nav.js suit les pages par la classe
  b.innerHTML=h;brancher(b);
  if(arrive&&!view){arrive=false;arriver();}
}
// changer de page : elle commence en haut, ses lignes sortent du trait
function aller(v,d=false,anime=true){view=v;direct=d;msg='';pkInfo=locInfo=false;draw();$('acc').scrollTop=0;if(anime)entrer();}
function entrer(){if(calme())return;[$('accTl'),...$('accBody').querySelectorAll('.accL,.accC,.accM,h2,.accNote,.accPied,#accBody>:not(.accT):not(section):not(.accM)')].forEach((e,k)=>e.animate([{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:320,delay:Math.min(k,12)*26,easing:'ease-out',fill:'backwards'}));}
/* On vient de se connecter : la case noire se retire, un point descend le trait depuis le titre, puis le nom sort du point (le geste de « Reprendre » sur l'accueil) */
function arriver(){const x=$('accMoi');$('acc').scrollTop=0;if(!x||calme())return;
  const c=document.createElement('span');c.className='accB accIn accGh';c.setAttribute('aria-hidden','true');c.textContent=tt('Se connecter');x.appendChild(c);
  c.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 100% 0 0)'}],{duration:600,delay:250,easing:'cubic-bezier(.45,0,.25,1)',fill:'both'}).onfinish=()=>c.remove();
  const p=x.querySelector('.hPt'),d=$('accTl').querySelector('.hPt').getBoundingClientRect().top-p.getBoundingClientRect().top;
  p.animate([{transform:`translateY(${d}px)`,opacity:0},{opacity:1,offset:.12},{transform:'none',opacity:1}],{duration:1300,delay:800,easing:'cubic-bezier(.45,0,.25,1)',fill:'backwards'});
  x.querySelectorAll('.accM>span:not(.accGh),em').forEach(e=>e.animate([{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:600,delay:2050,easing:'ease-out',fill:'backwards'}));
  try{x.animate([{opacity:0},{opacity:1}],{duration:600,delay:2050,fill:'backwards',pseudoElement:'::after'});}catch(e){}}
/* Ouvrir, fermer : l'accueil et les réglages glissent ensemble le long du trait, comme un seul ruban ; le trait et l'en-tête ne bougent pas.
   entre : les réglages arrivent (l'accueil sort par le bas) ; sinon l'accueil remonte. Rend faux si rien n'a glissé. */
let gl=0;
function glisser(entre,fin){
  const a=$('acc'),pk=$('pick'),f=$('accFen');if(calme()||!pk||pk.hidden){fin();return false;}
  const n=++gl,D=Math.max(innerHeight,f.offsetHeight),hd=pk.querySelector('.hHd'),L=[...pk.firstElementChild.children].filter(e=>e!==hd&&!e.classList.contains('hLn'));
  const O={duration:1000,easing:'cubic-bezier(.5,0,.2,1)',fill:'both'},de=y=>`translateY(${y}px)`;
  a.classList.add('glis');pk.classList.add('glis');
  const A=[...L.map(e=>e.animate([{transform:de(0)},{transform:de(D)}],O)),...[...f.children].map(e=>e.animate([{transform:de(-D)},{transform:de(0)}],O)),$('accX').firstElementChild.animate([{opacity:0},{opacity:1}],{...O,easing:'linear'})];
  if(!entre)A.forEach(x=>{x.effect.updateTiming({direction:'reverse',easing:x.effect.getTiming().easing==='linear'?'linear':'cubic-bezier(.8,0,.5,1)'});});
  setTimeout(()=>{if(n!==gl)return;fin();A.forEach(x=>x.cancel());a.classList.remove('glis');pk.classList.remove('glis');},1010);
  return true;}
// connecté : le compte arrive sur la ligne ; ouverte sans passer par les réglages (Découvrir), la page rend l'écran d'où l'on vient
function entre(){view='';msg='';if(garde){garde=null;msg=tt('Ta partie est rangée dans tes statistiques.');good=true;}else if(direct){fermer();return;}arrive=true;direct=false;}
// « part » : la page est en train de sortir, elle ne compte plus comme ouverte (nav.js)
function fermer(net){const a=$('acc');if(a.hidden||a.classList.contains('part'))return;garde=null;direct=false;arrive=false;clearInterval(tick);clearInterval(demoT);
  const fin=()=>{a.hidden=true;a.classList.remove('part');};a.classList.add('part');if(net)fin();else glisser(false,fin);}
// l'app a-t-elle le droit de lire la position ? granted, denied, prompt (pas encore demandé), '' si le téléphone ne le dit pas
async function lirePos(){let v='';try{const G=window.TeeGeo;if(!G)return;if(G.natif)v=await G.permise()?'granted':'prompt';else if(navigator.permissions)v=(await navigator.permissions.query({name:'geolocation'})).state;}catch(e){}
  if(v===loc)return;loc=v;if(!$('acc').hidden&&view==='aff'&&!busy)draw(true);}

function brancher(b){
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  /* réglages */
  b.querySelectorAll('[data-q]').forEach(x=>x.onclick=()=>{const q=x.dataset.q,v=x.dataset.v;if(x.getAttribute('aria-checked')==='true')return;
    if(q==='lg'){TeeL.choisir(v);return;} // la page se recharge, puis nav.js rouvre les réglages
    if(q==='un'){if(!window.TeeU)return;TeeU.set(v);}
    else if(q==='sv')choisirSurvol(v==='1');
    else{try{v==='1'?localStorage.removeItem('tee.decouvrir'):localStorage.setItem('tee.decouvrir','0');}catch(e){} // remise : Découvrir repose sa question à la fin
      dispatchEvent(new Event('tee:accueil'));}
    x.parentNode.querySelectorAll('button').forEach(y=>y.setAttribute('aria-checked',y===x));});
  on('accLoc',()=>{const G=window.TeeGeo;if(loc==='granted'||loc==='denied'){if(G.natif&&G.reglages){G.reglages();return;}locInfo=!locInfo;draw();return;}
    G.une(()=>{loc='granted';if(view==='aff')draw(true);},e=>{if(e&&e.code===1){loc='denied';locInfo=true;}if(view==='aff')draw(true);},{timeout:20000,maximumAge:300000});});
  b.querySelectorAll('[data-k]').forEach(x=>x.onclick=()=>{const S=monSac(),k=x.dataset.k,o=S.includes(k);if(o&&S.length===1)return; // au moins un club
    choisirSac(o?S.filter(y=>y!==k):[...S,k]);x.setAttribute('aria-checked',!o);$('accSacN').textContent=nSac();});
  on('accMoi',()=>aller('moi'));on('accAff',()=>aller('aff'));on('accSac',()=>aller('sac'));
  on('accIn',()=>aller(mail&&Date.now()-sentAt<600000?'code':'login')); // un code demandé il y a moins de dix minutes : on revient l'écrire
  on('accPs',()=>aller('ps'));on('accBug',()=>aller('bug'));on('accCtb',()=>{demoI=0;aller('ctb');});on('accDel',()=>aller('del'));on('accDelNo',()=>aller('moi'));
  on('accPkOn',()=>{pkInfo=!pkInfo;draw();}); // Face ID déjà activé : on explique qu'il reste activé
  on('accOut',()=>act(async()=>{const c=await client();await c.auth.signOut();view='';await refresh();}));
  // la fenêtre suivante s'ouvre avant que les réglages se ferment : Précédent y ramène (nav.js)
  on('accVM',()=>import('./vip.js').then(m=>{const dem=(rel||[]).some(x=>x.statut==='attente');m.ouvrirMaster({joueurs:!dem&&nCand>0,retours:!dem&&!nCand&&nRet>0,nbRet:nRet,nbCand:nCand});fermer(true);}));
  on('accVR',()=>import('./vip.js').then(m=>{m.ouvrirMesReleves();fermer(true);}));
  /* connexion */
  on('accSend',()=>act(async()=>{
    mail=($('accMail').value||'').trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)){msg=tt('Adresse e-mail invalide.');return;}
    const c=await client();const {error}=await envoiCode(c);
    if(error)throw error;sentAt=Date.now();view='code';}));
  const ml=$('accMail');if(ml)ml.onkeydown=e=>{if(e.key==='Enter')$('accSend').click();};
  on('accBack',()=>{sentAt=0;aller('login',direct);});
  const ci=$('accCode');
  if(ci){const sp=[...b.querySelectorAll('.accBoxes span')];
    const paint=()=>{ci.value=ci.value.replace(/\D/g,'').slice(0,6);sp.forEach((e,i)=>{e.textContent=ci.value[i]||'';e.classList.toggle('cur',i===Math.min(ci.value.length,5)&&document.activeElement===ci);});};
    ci.oninput=()=>{paint();if(ci.value.length===6)$('accOk').click();};ci.onfocus=ci.onblur=paint;paint();setTimeout(()=>ci.focus(),60);
    const re=$('accRe'),upd=()=>{const r=59-Math.floor((Date.now()-sentAt)/1000);re.disabled=r>0;re.textContent=r>0?`${tt('Renvoyer dans 0:')}${String(r).padStart(2,'0')}`:tt('Renvoyer le code');};
    upd();tick=setInterval(upd,1000);
    re.onclick=()=>act(async()=>{const c=await client();const {error}=await envoiCode(c);if(error)throw error;sentAt=Date.now();msg=tt('Nouveau code envoyé.');good=true;});}
  on('accOk',()=>act(async()=>{
    const code=($('accCode').value||'').replace(/\D/g,'');
    if(code.length<6){msg=tt('Écris le code à 6 chiffres reçu par e-mail.');return;}
    const c=await client();let {error}=await c.auth.verifyOtp({email:mail,token:code,type:anon()?'email_change':'email'});
    // Compte d'essai (contrôle d'Apple, App Store) : son mot de passe est un code fixe à 6 chiffres, écrit dans les notes de l'envoi.
    // Si le code reçu par e-mail est refusé, on essaie ce code comme mot de passe. Les comptes des joueurs n'ont pas de mot de passe : rien ne change pour eux.
    if(error&&!anon()){const r=await c.auth.signInWithPassword({email:mail,password:code});if(!r.error)error=null;}
    if(error)throw error;sentAt=0;await refresh();
    if(user&&!anon()&&!prof?.pseudo){ // nouveau membre : pseudo tiré de l'e-mail, modifiable ensuite
      const p=(mail.split('@')[0].split(/[._+\-]/)[0]||tt('Joueur')).slice(0,20),ps=p[0].toUpperCase()+p.slice(1);
      try{const r=await c.from('profils').update({pseudo:ps}).eq('id',user.id);if(!r.error)await refresh();}catch(e){}}
    if(PASSKEY&&c.auth.passkey&&!keys.length)view='face';else entre();}));
  on('accPk',()=>act(async()=>{const c=await client();const {error}=await c.auth.signInWithPasskey();if(error)throw error;await refresh();entre();}));
  on('accApple',()=>act(async()=>{const c=await client();const {error}=await c.auth.signInWithOAuth({provider:'apple',options:{redirectTo:location.href.split('#')[0]}});if(error)throw error;}));
  on('accAddPk',()=>act(async()=>{const c=await client();const {error}=await c.auth.registerPasskey();if(error)throw error;await refresh();
    if(view==='face')entre();else{msg=tt('Face ID est activé sur ce téléphone.');good=true;}}));
  on('accLater',()=>{entre();draw();});
  /* pseudo, retours, contributeur, suppression */
  on('accPsOk',()=>act(async()=>{const p=$('accPseudo').value.trim();if(!p){msg=tt('Choisis un pseudo.');return;}
    const c=await client();const {error}=await c.from('profils').update({pseudo:p}).eq('id',user.id);if(error)throw error;await refresh();view='moi';}));
  const bt=$('accBugT');if(bt)bt.oninput=()=>{bugTxt=bt.value;};
  on('accBugOk',()=>act(async()=>{const t=($('accBugT').value||'').trim();if(!t){msg=tt('Écris quelques mots.');return;}
    const ctx=[window.TEE_CID||'',(navigator.userAgent.match(/iPhone OS [\d_]+|Android [\d.]+/)||[''])[0].replace(/_/g,'.'),await version()].filter(Boolean).join(' · ');
    const c=await client();const {error}=await c.from('retours').insert({auteur:user.id,texte:t.slice(0,2000),contexte:ctx.slice(0,300)||null});if(error)throw error;
    bugTxt='';view='';msg=tt('Merci, c’est envoyé.');good=true;}));
  if($('accDemo')){$('accDemo').onclick=()=>{clearInterval(demoT);demoGo(demoI+1);};b.querySelectorAll('[data-dm]').forEach(x=>x.onclick=()=>{clearInterval(demoT);demoGo(+x.dataset.dm);});
    if(!calme())demoT=setInterval(()=>{if($('acc').hidden)return clearInterval(demoT);demoGo(demoI+1);},3200);}
  on('accCtbOk',()=>act(async()=>{const c=await client();const {data,error}=await c.rpc('demander_contributeur');if(error)throw error;
    if(data==='acceptee'){await refresh();view='';return;}cand={statut:'attente',cree_le:new Date().toISOString()};}));
  const dt=$('accDelTx'),ok=()=>(dt.value||'').trim().toUpperCase()===tt('SUPPRIMER');if(dt)dt.oninput=()=>{$('accDelOk').disabled=!ok();};
  on('accDelOk',()=>act(async()=>{if(!ok())return;const c=await client();const {error}=await c.rpc('supprimer_mon_compte');if(error)throw error;
    await c.auth.signOut({scope:'local'});view='';await refresh();msg=tt('Ton compte a été supprimé.');good=true;}));
}
function enAttenteMoi(){try{const o=JSON.parse(localStorage.getItem('tee.envoi.v1'))||{},id=profilLocal()?.id;return Object.fromEntries(Object.entries(o).filter(([,e])=>e.owner===id));}catch(e){return {};}}
addEventListener('tee:envoi',()=>{if(!$('acc').hidden&&user&&!busy)draw(true);});
// ouvre directement la connexion : à la fin d'une partie sans compte (info = la partie, rangée dans le compte ensuite), ou depuis Découvrir
export function devenirMembre(info){garde=info||null;open('login');}
// la page s'affiche tout de suite avec ce que le téléphone sait ; le compte est relu à chaque ouverture et la page n'est redessinée que s'il a changé
function open(v=''){const a=$('acc');gl++;a.classList.remove('part','glis');
  a.hidden=false;const seul=!v&&!$('pick').hidden&&!calme();aller(v,!!v,!seul);if(seul)glisser(true,()=>{});lirePos();
  if(ON&&(user||!lu&&profilLocal()))refresh().then(()=>{if(!$('acc').hidden&&!busy)draw(true);},e=>console.warn(e));
}
$('accX').onclick=()=>{if(view==='face'){entre();draw();}else fermer();};
// Précédent du navigateur : la page affichée (nav.js). Lire, ou y aller ; se connecter ne laisse pas de trace.
window.TEE_ACC=v=>{if(v===undefined)return /^(login|code|face)$/.test(view)?'':view;if(!busy)aller(v);};
document.querySelectorAll('.acctBtn').forEach(b=>b.onclick=()=>open());
// retour depuis le lien de l'e-mail : la session arrive dans l'adresse de la page
const fromLink=/access_token=|[?&]code=|error_description=/.test(location.hash+location.search);
if(ON&&(hasSession()||fromLink||window.__teeMock))refresh().then(()=>{if(fromLink&&user)open();}).catch(()=>{});
