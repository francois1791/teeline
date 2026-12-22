// Tee Line : la page « Réglages » (le carré en haut à droite), la même pour tous : langue, distances, survol, aide, informations.
// On s'y connecte (facultatif) : un code reçu par e-mail, puis Face ID / Touch ID (clé d'accès). Aucune donnée GPS envoyée ici.
// Les parties et les statistiques sont ailleurs : « Espace membre », sur l'accueil (membre.js).
import {SUPABASE_URL,SUPABASE_KEY,APPLE} from './config.js';
import {profilLocal,setProfilLocal} from './clubs.js';
import {survolActif,choisirSurvol} from './styles.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
addEventListener('tee:vip',()=>{if(user&&!$('acc').hidden)refresh().then(()=>draw(true),()=>{});});
export const ON=!!(SUPABASE_URL&&SUPABASE_KEY)||!!window.__teeMock;
// Face ID (clé d'accès) : liée à l'adresse du site ; dans l'app iPhone (Capacitor), elle attendra un nom de domaine à nous
const PASSKEY=!!window.PublicKeyCredential&&!window.Capacitor?.isNativePlatform?.();
const CONTACT='mailto:contact@teeline.eu?subject=Tee%20Line';
let sb=null,lu=false,user=null,prof=null,keys=[],rel=null,nRet=0,nCand=0,cand=null,mail='',busy=false,msg='',good=false;
// la vue affichée : '' les réglages, login, code, face, del, bug, ctb, ps ; direct : ouverte sans passer par les réglages ; pli : la ligne dépliée
let view='',direct=false,pli='',html='';
let garde=null; // fin de partie sans compte : la partie jouée est gardée ({coups, ecart, golf})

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
let sentAt=0,tick=0,bugTxt='',pkInfo=false;
// invité : on ajoute l'e-mail à son compte provisoire (même identifiant, ses parties restent) ; sinon connexion classique
const envoiCode=c=>anon()?c.auth.updateUser({email:mail},{emailRedirectTo:location.origin+location.pathname}):c.auth.signInWithOtp({email:mail,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname}});

/* ---------- les pages ---------- */
const B=(id,t,cl='')=>`<button id="${id}" type="button" class="accB${cl}">${t}</button>`;
const lien=(id,t)=>`<button id="${id}" type="button" class="accLk">${t}</button>`;
const PAGES={
  login:()=>[tt('Se connecter'),`<p>${garde?tt('Ta partie sera gardée : {0}.',`<b>${esc(garde.coups)}</b>${garde.ecart?` (${esc(garde.ecart)})`:''}, ${esc(garde.golf||'')}`):tt('Pour garder tes parties et suivre ton jeu.')}</p>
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
    ${prof&&!prof.contributeur&&prof.type_compte!=='master'?`<div class="accG" style="margin-top:34px">${ligne('accCtb',tt('Devenir contributeur'),'',' v')}</div>`:''}`],
  ctb(){const st=cand?.statut;return [tt('Devenir contributeur'),`${demo()}
    <p>${tt('Tu places les départs et les drapeaux du jour. Les fonctions abonné te sont offertes.')}</p>
    ${st==='attente'?`<div class="accCtbW"><i></i><span><b>${tt('Demande envoyée')}</b><small>${tt('Notre réponse arrivera ici.')}</small></span></div>`
     :`${st==='refusee'?`<div class="accCtbW"><span><b>${tt('Demande non retenue')}</b><small>${tt('Tu peux redemander plus tard.')}</small></span></div>`:''}${B('accCtbOk',st==='refusee'?tt('Redemander'):tt('Demander'))}`}`];},
  del(){const L=[[tt('Ton compte et ton pseudo'),1],[tt('Tes parties et leurs coups'),1],[tt('Ta clé Face ID'),1],[tt('Les parties gardées dans ce téléphone'),0]];
    return [tt('Supprimer le compte'),`<p>${tt('C’est définitif.')}</p><div class="accDelL">${L.map(([t,d])=>`<div><span>${t}</span><b class="${d?'d':''}">${d?tt('Effacé'):tt('Gardé')}</b></div>`).join('')}</div>
    <p>${tt('Pour confirmer, tape <b>SUPPRIMER</b> :')}</p>
    <input id="accDelTx" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${tt('Tape SUPPRIMER pour confirmer')}">
    <button id="accDelOk" type="button" class="accB d" disabled>${tt('Supprimer')}</button>${B('accDelNo',tt('Annuler'),' g')}`];}};

/* ---------- les réglages : des lignes, en trois groupes ---------- */
// une ligne : son nom, sa valeur en gris ; classe v : un chevron, elle ouvre une page ou se déplie
const ligne=(id,l,v='',cl='',at='')=>`<button id="${id}" type="button" class="accL${cl}"${at}><span>${l}</span>${v===''?'':`<em>${v}</em>`}</button>`;
const vers=(h,l,cl='')=>`<a class="accL v${cl}" href="${h}"${/^mailto/.test(h)?'':' target="_blank"'}><span>${l}</span></a>`;
const ouiNon=b=>b?ttc('réglage','Oui'):ttc('réglage','Non'),unite=()=>window.TeeU&&TeeU.yd?tt('Yards'):tt('Mètres');
function reglages(){
  const m=moi(),mst=m?.type_compte==='master',vip=!!m?.contributeur,rv=rel||[],nn=rv.filter(x=>x.statut!=='attente'&&!x.vu_le).length,nT=rv.length+nRet+nCand;
  const wait=m?Object.keys(enAttenteMoi()).length:0;
  const groupe=(...L)=>`<div class="accG">${L.filter(Boolean).join('')}</div>`;
  return [tt('Réglages'),
    groupe(ligne('accLg',tt('Langue'),TeeL.nomLangue(TeeL.langue),'',` aria-expanded="${pli==='lg'}"`),
      pli==='lg'?`<div class="accPli" role="radiogroup" aria-label="${tt('Langue')}" translate="no">${TeeL.langues.map(c=>`<button type="button" role="radio" class="accL o" data-lg="${c}" lang="${c}" aria-checked="${c===TeeL.langue}"><span>${TeeL.nomLangue(c)}</span></button>`).join('')}</div>`:'',
      ligne('accUn',tt('Distances'),unite()),
      ligne('accSv',tt('Survol des trous'),ouiNon(survolActif()),'',` role="switch" aria-checked="${survolActif()}"`))
    +(!ON?'':m?groupe(ligne('accPs',tt('Pseudo'),esc(m.pseudo||tt('À choisir'))),
      PASSKEY?ligne(keys.length?'accPkOn':'accAddPk','Face ID',ouiNon(keys.length),'',` role="switch" aria-checked="${!!keys.length}"`)+(pkInfo&&keys.length?`<p class="accNote" role="status">${tt('Face ID est activé sur ce téléphone. On ne peut pas encore le retirer depuis l’app.')}</p>`:''):'')
      :groupe(ligne('accIn',tt('Se connecter'),'',' v')))
    +(mst?groupe(ligne('accVM',tt('Espace master'),nT||'',nT?' v n':' v')):vip?groupe(ligne('accVR',tt('Mes relevés'),nn?ttn(nn,'{n} nouveau','{n} nouveaux'):rv.length||'',nn?' v n':' v')):'')
    +groupe(user&&!anon()?ligne('accBug',tt('Signaler un problème'),'',' v'):vers(CONTACT,tt('Signaler un problème')),
      ligne('accInf',tt('Crédits et mentions'),'',' v',` aria-expanded="${pli==='inf'}"`),
      pli==='inf'?`<div class="accPli">${vers('credits.html',tt('Crédits'),' o')}${vers('mentions-legales.html',tt('Mentions légales'),' o')}${vers('conditions.html',tt('Conditions'),' o')}</div>`:'',
      vers('confidentialite.html',tt('Confidentialité')))
    +(wait?`<p class="accNote">${ttn(wait,"{n} partie en attente d'envoi : elle partira dès que le réseau revient.","{n} parties en attente d'envoi : elles partiront dès que le réseau revient.")}</p>`:'')
    +(user&&!anon()?`<div class="accPied">${lien('accOut',tt('Se déconnecter'))}${lien('accDel',tt('Supprimer le compte'))}</div>`:'')];
}

const calme=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||!document.body.animate;
// « si » : redessiner seulement si quelque chose a changé (le serveur a répondu pendant qu'on lit ou qu'on écrit)
function draw(si){
  if(moi()?/^(login|code)$/.test(view):/^(face|del|bug|ctb|ps)$/.test(view)){view='';direct=false;} // le compte a changé entre-temps
  const b=$('accBody'),[t,c]=view?PAGES[view]():reglages(),h=(msg?`<p class="accMsg${good?' ok':''}" role="status">${esc(msg)}</p>`:'')+c;
  b.classList.toggle('busy',busy);if(si&&h===html)return;
  clearInterval(tick);clearInterval(demoT);html=h;
  $('accTl').innerHTML=`<i class="hPt on"></i><span>${t}</span>`;$('accX').setAttribute('aria-label',view&&!direct?tt('Retour'):tt('Fermer'));
  b.innerHTML=h;brancher(b);
}
// changer de page : elle commence en haut, ses lignes sortent du trait
function aller(v,d=false){view=v;direct=d;msg='';pli='';pkInfo=false;draw();$('acc').scrollTop=0;entrer();}
function entrer(){if(calme())return;[$('accTl'),...$('accBody').querySelectorAll('.accL,.accG>.accNote,.accPied,#accBody>:not(.accG)')].forEach((e,k)=>e.animate([{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:320,delay:Math.min(k,12)*26,easing:'ease-out',fill:'backwards'}));}
function deplier(q){pli=pli===q?'':q;if(pli==='lg')TeeL.preparer();draw();const e=$('accBody').querySelector('.accPli');$(q==='lg'?'accLg':'accInf').focus({preventScroll:true});if(!e||calme())return;
  e.animate([{height:0,opacity:0,overflow:'hidden'},{height:e.offsetHeight+'px',opacity:1,overflow:'hidden'}],{duration:240,easing:'cubic-bezier(.45,0,.25,1)'});}
// connecté : on retrouve l'accueil, où « Espace membre » vient d'arriver ; à la fin d'une partie, un mot dit où elle est rangée
function entre(){view='';if(garde){garde=null;msg=tt('Ta partie est rangée dans ton espace membre.');good=true;}else fermer();}
function fermer(){$('acc').hidden=true;garde=null;direct=false;clearInterval(tick);clearInterval(demoT);}

function brancher(b){
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  /* réglages */
  on('accLg',()=>deplier('lg'));on('accInf',()=>deplier('inf'));
  b.querySelectorAll('[data-lg]').forEach(x=>x.onclick=()=>x.dataset.lg===TeeL.langue?deplier('lg'):TeeL.choisir(x.dataset.lg)); // la page se recharge, puis nav.js rouvre les réglages
  on('accUn',()=>{if(!window.TeeU)return;TeeU.set(TeeU.yd?'m':'yd');$('accUn').querySelector('em').textContent=unite();});
  on('accSv',()=>{choisirSurvol(!survolActif());const e=$('accSv'),o=survolActif();e.setAttribute('aria-checked',o);e.querySelector('em').textContent=ouiNon(o);});
  on('accIn',()=>aller(mail&&Date.now()-sentAt<600000?'code':'login')); // un code demandé il y a moins de dix minutes : on revient l'écrire
  on('accPs',()=>aller('ps'));on('accBug',()=>aller('bug'));on('accCtb',()=>{demoI=0;aller('ctb');});on('accDel',()=>aller('del'));on('accDelNo',()=>aller(''));
  on('accPkOn',()=>{pkInfo=!pkInfo;draw();}); // Face ID déjà activé : on explique qu'il reste activé
  on('accOut',()=>act(async()=>{const c=await client();await c.auth.signOut();view='';await refresh();}));
  // la fenêtre suivante s'ouvre avant que les réglages se ferment : Précédent y ramène (nav.js)
  on('accVM',()=>import('./vip.js').then(m=>{const dem=(rel||[]).some(x=>x.statut==='attente');m.ouvrirMaster({joueurs:!dem&&nCand>0,retours:!dem&&!nCand&&nRet>0,nbRet:nRet,nbCand:nCand});fermer();}));
  on('accVR',()=>import('./vip.js').then(m=>{m.ouvrirMesReleves();fermer();}));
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
    const c=await client();const {error}=await c.auth.verifyOtp({email:mail,token:code,type:anon()?'email_change':'email'});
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
    const c=await client();const {error}=await c.from('profils').update({pseudo:p}).eq('id',user.id);if(error)throw error;await refresh();view='';}));
  const bt=$('accBugT');if(bt)bt.oninput=()=>{bugTxt=bt.value;};
  on('accBugOk',()=>act(async()=>{const t=($('accBugT').value||'').trim();if(!t){msg=tt('Écris quelques mots.');return;}
    const ctx=[window.TEE_CID||'',(navigator.userAgent.match(/iPhone OS [\d_]+|Android [\d.]+/)||[''])[0].replace(/_/g,'.'),(document.querySelector('script[data-v]')?.dataset.v)||''].filter(Boolean).join(' · ');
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
function open(v=''){
  $('acc').hidden=false;aller(v,!!v);
  if(ON&&(user||!lu&&profilLocal()))refresh().then(()=>{if(!$('acc').hidden&&!busy)draw(true);},e=>console.warn(e));
}
$('accX').onclick=()=>{if(view==='ctb')aller('bug');else if(view==='face'){entre();draw();}else if(view&&!direct)aller('');else fermer();};
document.querySelectorAll('.acctBtn').forEach(b=>b.onclick=()=>open());
// retour depuis le lien de l'e-mail : la session arrive dans l'adresse de la page
const fromLink=/access_token=|[?&]code=|error_description=/.test(location.hash+location.search);
if(ON&&(hasSession()||fromLink||window.__teeMock))refresh().then(()=>{if(fromLink&&user)open();}).catch(()=>{});
