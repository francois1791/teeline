// Tee Line : les pages « Réglages » et « Profil », les deux ronds en haut à droite de l'accueil, posées sur la même ligne que lui (lot 174).
// Réglages : langue, distances, survol, page Découvrir, position, signaler un problème, informations ; tout se change là, sans page de plus.
// Profil : se connecter ; une fois connecté, son compte (pseudo, Face ID, mon sac, déconnexion, suppression).
// On se connecte (facultatif) avec Apple ou par un code reçu par e-mail, puis Face ID / Touch ID (clé d'accès). Aucune donnée GPS envoyée ici.
// La bienvenue (bienvenue), montrée à chaque lancement tant que personne n'est connecté, est aussi une page d'ici : mêmes boutons, même connexion, puis l'accueil arrive le long du trait.
// On passe d'une page à l'autre sans quitter ce trait (changer) ; les gestes sont dans fil.js.
// Les parties et les statistiques sont ailleurs : « Statistiques », sur l'accueil (membre.js).
import {SUPABASE_URL,SUPABASE_KEY,APPLE} from './config.js';
import {CLUB,court,peutChoisirClub,monSac,choisirSac,profilLocal,setProfilLocal} from './clubs.js';
import {survolActif,choisirSurvol} from './styles.js';
import {lancement,lance} from './ouverture.js';
import {DOUX,calme,attends,sortir,rentrer,passe,entete,duree,place,copie,mener,porter,pousser,replier,couper,bout,nu,PETITE,RENTRE,RESTE,enMain,premier} from './fil.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
addEventListener('tee:vip',()=>{if(user&&!$('acc').hidden)refresh().then(()=>draw(true),()=>{});});
export const ON=!!(SUPABASE_URL&&SUPABASE_KEY)||!!window.__teeMock;
// Face ID (clé d'accès) : liée à l'adresse du site ; dans l'app iPhone (Capacitor), elle attendra un nom de domaine à nous
const PASSKEY=!!window.PublicKeyCredential&&!window.Capacitor?.isNativePlatform?.();
// « Continuer avec Apple » : dans l'app iPhone, par la feuille d'Apple (ConnexionApple.swift) ; sur le site, quand APPLE sera en service (config.js)
const POM=APPLE||!!window.TeeTel?.apple;
const CONTACT='mailto:contact@teeline.eu?subject=';
let sb=null,lu=false,user=null,prof=null,keys=[],rel=null,nRet=0,nCand=0,cand=null,mail='',busy=false,msg='',good=false;
// la vue affichée : '' les réglages, bug, ctb ; Profil : moi (le compte), mbr (se connecter), login (l'e-mail), code, face, del, ps, sac ; bv (la bienvenue)
// direct : une page ouverte d'ailleurs que de son bouton (« Devenir membre » depuis Découvrir ou une partie finie, « Demander l'ajout d'un parcours » depuis la liste) ; bv : la bienvenue du lancement, on n'est pas encore entré ; rejeu : la bienvenue remontrée pour l'essayer (?bienvenue=1), même connecté
let view='',direct=false,bv=false,rejeu=false,html='',loc='';
// d'où l'on vient : la flèche y ramène. Et le mot qui ouvre chaque page : il monte et devient le titre ; au retour il redescend à sa place
const PARENT={login:'mbr',code:'login',bug:'',ctb:'bug',ps:'moi',sac:'moi',del:'moi'};
const MOT={bug:'accBug',ctb:'accCtb',ps:'accPs',sac:'accSac',del:'accDel'};
const profil=()=>/^(moi|mbr|login|code|face|ps|sac|del)$/.test(view); // les pages du bouton Profil ; les autres sont à celui des réglages
let garde=null; // « La garder » d'une partie sans compte : {coups, ecart, golf, cle} finie, {golf, cle, cours:1} en cours (cle : où elle est rangée dans le téléphone)
// La page rechargée perdait cette phrase (26 déc.) : elle est notée pour la durée de l'onglet, et ne revient que si la partie attend toujours un compte.
const GARDE='tee.garde';
function poserGarde(g){garde=g||null;try{garde?sessionStorage.setItem(GARDE,JSON.stringify(garde)):sessionStorage.removeItem(GARDE);}catch(e){}}
function relireGarde(){try{const g=JSON.parse(sessionStorage.getItem(GARDE)||'null'),x=g&&g.cle&&JSON.parse(localStorage.getItem(g.cle)||'null');
  if(x&&!x.owner&&!x.mj&&!x.fin===!!g.cours)return g;sessionStorage.removeItem(GARDE);}catch(e){}return null;}

// la version de l'app, jointe à « Signaler un problème » : le nom du cache sur le site, version.txt dans l'app iPhone ou Android (outils/www.mjs)
export async function version(){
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
// voulu : le joueur se déconnecte lui-même, ou supprime son compte. Ce n'est pas une connexion perdue.
async function refresh(voulu){
  const c=await client(),avant=profilLocal();
  const {data}=await c.auth.getSession(),u=data?.session?.user||null;
  // une connexion se renouvelle toutes les heures ; sans réseau, la bibliothèque répond « aucune session » mais la garde.
  // Le joueur n'est pas déconnecté pour autant : on garde ce qu'on sait, sinon sa partie quitterait l'écran en plein parcours.
  if(!u&&hasSession())return;
  let p=null,k=[],r=null,nr=0,nc=0,cd=null;
  if(u){
    let x=await c.from('profils').select('pseudo,type_compte,contributeur,vip_depuis').eq('id',u.id).maybeSingle();
    if(x.error&&!x.data)x=await c.from('profils').select('pseudo,type_compte').eq('id',u.id).maybeSingle(); // base pas encore à jour
    const old=profilLocal();
    if(x.data)p=x.data;else if(old&&old.id===u.id)p={pseudo:old.pseudo,type_compte:old.type,contributeur:!!old.vip}; // hors ligne : on garde ce qu'on savait
    else p={pseudo:null,type_compte:'gratuit'};
    setProfilLocal({id:u.id,type:p.type_compte,pseudo:p.pseudo,vip:!!p.contributeur,anon:!!u.is_anonymous});
    if(!u.is_anonymous)retenir('tee.membre','1');
    const maitre=p.type_compte==='master',sur=f=>f().catch(()=>{}); // ce qui suit ne sert qu'aux lignes des réglages : sans réponse, la ligne reste sans chiffre
    await Promise.all([
      // contributeur : ses relevés ; master : les demandes en attente
      sur(async()=>{if(!maitre&&!p.contributeur)return;const q=c.from('releves').select('id,statut,precision_m,vu_le,auteur'),y=await (maitre?q.eq('statut','attente'):q.eq('auteur',u.id)).limit(300);if(y.data)r=y.data;}),
      // master : retours « Signaler un problème » pas encore lus
      sur(async()=>{if(!maitre)return;const y=await c.from('retours').select('id',{count:'exact',head:true}).is('lu_le',null);if(!y.error)nr=y.count||0;}),
      // devenir contributeur : candidatures en attente (master) ou la sienne (membre)
      sur(async()=>{if(maitre){const y=await c.from('candidatures').select('auteur',{count:'exact',head:true}).eq('statut','attente');if(!y.error)nc=y.count||0;}
        else if(!p.contributeur&&!u.is_anonymous){const y=await c.from('candidatures').select('statut,cree_le').eq('auteur',u.id).maybeSingle();if(!y.error)cd=y.data;}}),
      sur(async()=>{if(PASSKEY&&c.auth.passkey){const y=await c.auth.passkey.list();k=y.data||[];}})]);
  }else setProfilLocal(null);
  // perdue : ce téléphone tenait un membre pour connecté, et le serveur n'en veut plus (connexion refusée ou retirée ailleurs). La page le dit si une partie quitte l'écran.
  const perdue=!u&&!!avant&&!avant.anon&&voulu!==true;
  try{if(perdue)localStorage.setItem('tee.perdue','1');else if(u||voulu===true)localStorage.removeItem('tee.perdue');}catch(e){} // noté dans le téléphone : la page peut ne pas encore écouter, ou ne montrer l'écran de départ que plus tard
  user=u;prof=p;keys=k;rel=r;nRet=nr;nCand=nc;cand=cd;lu=true;
  dispatchEvent(new CustomEvent('tee:compte',{detail:{perdue}}));
}
// nouveau membre : un pseudo tiré de son e-mail, modifiable ensuite. L'adresse de relais d'Apple (« Masquer mon adresse », deux domaines) n'en donne pas.
async function nommer(c){if(!user||anon()||prof?.pseudo)return;const m=user.email||mail;
  const p=(/@(privaterelay\.appleid|private\.icloud)\.com$/i.test(m)?'':m.split('@')[0].split(/[._+\-]/)[0].slice(0,20))||tt('Joueur');
  try{const r=await c.from('profils').update({pseudo:p[0].toUpperCase()+p.slice(1)}).eq('id',user.id);if(!r.error)await refresh();}catch(e){}}
// le compte à afficher : celui du serveur ou, tant qu'il n'a pas répondu, ce que ce téléphone en sait
function moi(){if(bv&&rejeu)return null;if(lu)return user&&!anon()?prof:null;const p=ON&&profilLocal();return p&&!p.anon?{pseudo:p.pseudo,type_compte:p.type,contributeur:p.vip}:null;}
const errFr=e=>{
  const m=(e&&(e.code||e.error_code||e.message))||'';
  if(/^apple/.test(m))return tt('Apple ne répond pas. Ton iPhone est-il connecté à ton compte Apple ?');
  if(/not enabled|audience/i.test(m+(e?.message||'')))return tt('La connexion Apple n’est pas encore en service.');
  if(/rate|429|too_many|over_email/i.test(m))return tt('Trop de demandes. Attends une minute puis réessaie.');
  if(/expired|invalid|otp/i.test(m))return Date.now()-sentAt<59000?tt('Code incorrect ou expiré.'):tt('Code incorrect ou expiré. Redemande un code.'); // « Renvoyer » compte encore : on ne demande pas ce qu'il refuse
  if(/email_exists|already.{0,10}registered/i.test(m))return tt('Cette adresse a déjà un compte Tee Line : quitte le mode invité pour t’y connecter.');
  if(/not.?authorized|not allowed/i.test(m))return tt('Cette adresse ne peut pas recevoir d’e-mail pour le moment.');
  if(/cancel|abort|NotAllowed/i.test(m))return tt('Opération annulée.');
  if(/passkey_disabled/i.test(m))return tt('Face ID n’est pas encore activé sur le serveur.');
  if(/not_found|credential/i.test(m))return tt('Aucune clé d’accès reconnue pour Tee Line sur cet appareil.');
  return tt('Ça n’a pas marché. Vérifie la connexion internet et réessaie.');
};
async function act(fn){if(busy)return;const de=view;busy=true;msg='';good=false;$('accBody').classList.add('busy');try{await fn();}catch(e){msg=errFr(e);console.warn(e);}busy=false;
  const a=$('acc');if(a.hidden||a.classList.contains('part'))return; // la page s'en va
  if(view!==de)changer(de);else{draw();if(msg&&!calme())sortir($('accBody').querySelectorAll('.accMsg'));}}

const FACE='<svg class="accFace" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 9v1M15 9v1M12 9v4h-1M9 16c1.8 1.3 4.2 1.3 6 0"/></svg>';
// démonstration « Devenir contributeur » : trois temps qui défilent (toucher la scène ou les points pour avancer)
const DEMO=[tt('Au drapeau, ouvre « ··· », puis « Édition du trou ».'),tt('Le téléphone relève sa place en vingt secondes.'),tt('Nous validons : le drapeau bouge pour tout le monde.')];
let demoI=0,demoT=0;
const demo=()=>`<div class="accDemo s${demoI+1}" id="accDemo" role="img" aria-label="${tt("Démonstration du relevé d'un drapeau")}"><svg viewBox="0 0 393 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <path d="M-10 292C70 250 118 206 150 158S250 66 352 34L352 -10H-10z" fill="#ccd2b4" opacity=".55"/><path d="M300 290C330 240 352 210 404 190V290z" fill="#ccd2b4" opacity=".55"/>
  ${[62,92,126,166,212].map(r=>`<ellipse cx="226" cy="112" rx="${r*1.35}" ry="${r*.86}" transform="rotate(-18 226 112)" fill="none" stroke="rgba(43,42,38,.16)"/>`).join('')}
  <path d="M30 330C96 262 150 232 178 176L262 172C258 226 190 282 142 330z" fill="#ddd1b2" stroke="#2b2a26" stroke-width="1.1"/>
  <ellipse cx="225" cy="112" rx="78" ry="52" fill="#c9bd93" stroke="#2b2a26" stroke-width="1.1" transform="rotate(-18 225 112)"/>
  <path d="M318 150c12-8 30-4 32 8s-12 20-24 17-20-17-8-25z" fill="#f7f2e4" stroke="#2b2a26" stroke-width="1"/>
  <g class="dOld"><line x1="190" y1="125" x2="190" y2="85" stroke="#2b2a26" stroke-width="1.6" stroke-dasharray="3 3"/><path d="M190 85h18v11h-18z" fill="#ece4d2" stroke="#2b2a26" stroke-width="1" stroke-dasharray="2 2"/><circle cx="190" cy="125" r="2.6" fill="#2b2a26"/></g>
  <path class="dArr" d="M196 120 Q 225 102 246 103" stroke="#e4572e" stroke-width="1.6" stroke-dasharray="4 4" fill="none"/>
  <circle class="dRing" cx="254" cy="104" r="26" fill="rgba(43,100,176,.12)" stroke="#2b64b0" stroke-width="1.2"/>
  <g class="dNew"><line x1="254" y1="104" x2="254" y2="62" stroke="#2b2a26" stroke-width="1.8"/><path d="M254 62h20v13h-20z" fill="#e4572e" stroke="#2b2a26" stroke-width=".9"/></g>
  <circle class="dMoi" cx="254" cy="104" r="6" fill="#2b64b0" stroke="#fffdf6" stroke-width="2"/>
  <text class="dTx" x="226" y="46" text-anchor="middle" fill="#2b2a26" style="font-family:var(--sf)" font-size="13">${tt('relevé · 20 s')}</text>
  </svg></div><p class="accDmP" id="accDmP">${DEMO[demoI]}</p>
  <div class="accDots">${DEMO.map((_,k)=>`<button type="button" data-dm="${k}" class="${k===demoI?'on':''}" aria-label="${tt('Étape')} ${k+1}"></button>`).join('')}</div>`;
function demoGo(k){demoI=(k+DEMO.length)%DEMO.length;const d=$('accDemo');if(!d)return;d.className='accDemo s'+(demoI+1);
  $('accDmP').textContent=DEMO[demoI];document.querySelectorAll('.accDots button').forEach((b,i)=>b.classList.toggle('on',i===demoI));}
let psT=null; // le pseudo tel qu'on vient de l'écrire : un message ne remet pas l'ancien dans le champ
let sentAt=0,tick=0,bugTxt='',bugS='',pkInfo=false,locInfo=false;
// invité : on ajoute l'e-mail à son compte provisoire (même identifiant, ses parties restent) ; sinon connexion classique
const envoiCode=c=>anon()?c.auth.updateUser({email:mail},{emailRedirectTo:location.origin+location.pathname}):c.auth.signInWithOtp({email:mail,options:{shouldCreateUser:true,emailRedirectTo:location.origin+location.pathname}});

/* ---------- les pages ---------- */
const B=(id,t,cl='')=>`<button id="${id}" type="button" class="accB${cl}">${t}</button>`;
const lien=(id,t)=>`<button id="${id}" type="button" class="accLk">${t}</button>`;
// les façons d'entrer, les mêmes à la bienvenue et dans « Devenir membre ». Celle d'Apple ne se montre que là où elle est en service (POM).
// Le logo est celui qu'Apple fournit pour ce bouton (24 × 44, marges comprises) ; ses règles : noir ou blanc purs, texte à l'identique.
const POMME='<svg viewBox="0 0 24 44" aria-hidden="true"><path fill="currentColor" d="M12.2337427,16.9879688 C12.8896607,16.9879688 13.7118677,16.5445313 14.2014966,15.9532812 C14.6449341,15.4174609 14.968274,14.6691602 14.968274,13.9208594 C14.968274,13.8192383 14.9590357,13.7176172 14.9405591,13.6344727 C14.2107349,13.6621875 13.3330982,14.1241016 12.8065162,14.7430664 C12.3907935,15.2142188 12.012024,15.9532812 12.012024,16.7108203 C12.012024,16.8216797 12.0305005,16.9325391 12.0397388,16.9694922 C12.0859302,16.9787305 12.1598365,16.9879688 12.2337427,16.9879688 Z M9.92417241,28.1662891 C10.8202857,28.1662891 11.2175318,27.5658008 12.3353638,27.5658008 C13.4716724,27.5658008 13.721106,28.1478125 14.7188404,28.1478125 C15.6980982,28.1478125 16.3540162,27.2424609 16.972981,26.3555859 C17.6658521,25.339375 17.9522388,24.3416406 17.9707154,24.2954492 C17.9060474,24.2769727 16.0306763,23.5101953 16.0306763,21.3576758 C16.0306763,19.491543 17.5088013,18.6508594 17.5919459,18.5861914 C16.612688,17.1819727 15.1253248,17.1450195 14.7188404,17.1450195 C13.6194849,17.1450195 12.7233716,17.8101758 12.1598365,17.8101758 C11.5501099,17.8101758 10.7463794,17.1819727 9.79483648,17.1819727 C7.98413335,17.1819727 6.14571538,18.6785742 6.14571538,21.5054883 C6.14571538,23.2607617 6.8293482,25.1176563 7.67003179,26.3186328 C8.39061773,27.3348438 9.01882085,28.1662891 9.92417241,28.1662891 Z"/></svg>';
const entrees=()=>(POM?`<button id="accApple" type="button" class="accB pomme">${POMME}<span>${tt('Continuer avec Apple')}</span></button>`:'')+B('accMl',tt('Continuer avec un e-mail'),POM?' g':'');
const faceId=()=>PASSKEY?B('accPk',tt('Entrer avec Face ID'),' t'):'';
const infos=()=>`<p class="accNote accLeg"><a href="conditions.html" target="_blank">${tt('Conditions')}</a> · <a href="confidentialite.html" target="_blank">${tt('Confidentialité')}</a></p>`;
// ce que le téléphone retient : tee.bienvenue (1 : la bienvenue est passée, 2 : une page de l'accueil a été ouverte), tee.membre (1 : un compte s'est déjà connecté ici)
const retenu=k=>{try{return localStorage.getItem(k);}catch(e){return '';}},retenir=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
// le bouton Profil ouvre « Se connecter » ; « Devenir membre », touché dans Découvrir ou à la fin d'une partie, garde son nom, sauf si un compte s'est déjà connecté ici
const nomMbr=()=>direct&&!retenu('tee.membre')?tt('Devenir membre'):tt('Se connecter');
const PAGES={
  // la bienvenue : le titre, les façons d'entrer, et jouer tout de suite ; ou continuer, si une partie attend sur l'accueil dessous
  bv:()=>[tt('Ton golf,<br>trou par trou.').split('<br>').map(l=>`<i>${l}</i>`).join(''),`${entrees()}${B('accSans',$('pickList').querySelector('.hAb')?tt('Continuer sans compte'):tt('Jouer sans compte'),' t')}${infos()}`],
  mbr:()=>{const g=garde||(garde=relireGarde()); // en cours : le score n'est pas encore celui de la partie, la phrase ne dit que le golf
    return [nomMbr(),`${msg&&good?'':`<p>${g?tt('Ta partie sera gardée : {0}.',g.cours?`<b>${esc(g.golf||'')}</b>`:`<b>${esc(g.coups)}</b>${g.ecart?` (${esc(g.ecart)})`:''}, ${esc(g.golf||'')}`).replace(' :','\u00a0:'):tt('Pour garder tes parties et suivre ton jeu.')}</p>`}
    ${entrees()}${faceId()}${infos()}`];},
  login:()=>[tt('Ton e-mail'),`<input id="accMail" type="email" inputmode="email" autocomplete="email" placeholder="${tt('prenom@exemple.fr')}" value="${esc(mail)}" aria-label="${tt('Adresse e-mail')}"><p class="accMsg accPsM${good?' ok':''}" role="status">${esc(msg)}</p>
    ${B('accSend',tt('Recevoir le code'))}${bv?faceId():''}`],
  code:()=>[tt('Code envoyé'),`<p>${tt('à {0}',`<b>${esc(mail)}</b>`)}</p>
    <label class="accBoxes"><input id="accCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="${tt('Code à 6 chiffres reçu par e-mail')}">${'<span></span>'.repeat(6)}</label><p class="accMsg accPsM${good?' ok':''}" role="status">${esc(msg)}</p>
    <button id="accOk" type="button" class="accB" hidden>${tt('Valider')}</button>
    <div class="accPied">${lien('accBack',tt('Changer d’adresse'))}${lien('accRe','')}</div>`],
  face:()=>['Face ID',`${FACE}<p>${tt('La prochaine fois, entre d’un regard, sans e-mail ni code. Ton visage ne quitte jamais le téléphone.')}</p>
    ${B('accAddPk',tt('Activer'))}${B('accLater',tt('Plus tard'),' g')}`],
  ps:()=>[tt('Pseudo'),`<p>${tt('Le nom affiché dans ton app. Ton e-mail n’est jamais montré.')}</p>
    <input id="accPseudo" maxlength="30" autocomplete="nickname" placeholder="${tt('Ton nom de joueur')}" value="${esc(psT??moi()?.pseudo??'')}" aria-label="${tt('Pseudo')}"><p class="accMsg accPsM" role="status">${esc(msg)}</p>
    ${B('accPsOk',tt('Enregistrer'))}`],
  // le sujet d'abord, puis le message ; sans compte, chaque sujet ouvre un e-mail
  bug:()=>{const S=SUJET();return [tt('Signaler un problème'),`<div class="accT" id="accBugS">${user&&!anon()?(bugS?`<button type="button" class="accL m" data-sj="" aria-expanded="false"><span>${S[bugS][0]}</span>${DEUX}</button>`
      :Object.keys(S).map(k=>`<button type="button" class="accL v" data-sj="${k}"><span>${S[k][0]}</span></button>`).join(''))
      :Object.values(S).map(([t])=>`<a class="accL v" href="${CONTACT}${encodeURIComponent('Tee Line · '+t)}"><span>${t}</span></a>`).join('')}</div>${user&&!anon()&&bugS?`
    <textarea id="accBugT" maxlength="1950" rows="6" placeholder="${S[bugS][1]}" aria-label="${S[bugS][1]}">${esc(bugTxt)}</textarea>
    ${B('accBugOk',tt('Envoyer'))}`:''}
    ${prof&&!prof.contributeur&&prof.type_compte!=='master'?`<div class="accT" style="margin-top:34px">${ligne('accCtb',tt('Devenir contributeur'),'',' v')}</div>`:''}`];},
  ctb(){const st=cand?.statut;return [tt('Devenir contributeur'),`${demo()}
    <p>${tt('Tu places les départs et les drapeaux du jour.')}</p>
    ${st==='attente'?`<div class="accCtbW"><i></i><span><b>${tt('Demande envoyée')}</b><small>${tt('Notre réponse arrivera ici.')}</small></span></div>`
     :`${st==='refusee'?`<div class="accCtbW"><span><b>${tt('Demande non retenue')}</b><small>${tt('Tu peux redemander plus tard.')}</small></span></div>`:''}${B('accCtbOk',st==='refusee'?tt('Redemander'):tt('Demander'))}`}`];},
  // le sac : les clubs qu'on a, en noir ; en partie, seuls ceux-là sont proposés
  sac:()=>[tt('Mon sac'),`<p id="accSacN">${nSac()}</p><p class="accNote accSacP">${tt('Touche un club pour l’ajouter ou le retirer. En partie, l’app ne te proposera que les tiens.')}</p>
    <div class="accT">${SAC.map(([t,K])=>`<div class="accC s" role="group" aria-label="${t}"><span>${t}</span><span class="accSac">${K.map(k=>`<button type="button" role="checkbox" data-k="${k}" aria-checked="${monSac().includes(k)}" aria-label="${CLUB[k].nom}">${/^[BHF]\d/.test(k)?k[1]:court(k)}</button>`).join('')}</span></div>`).join('')}</div>`],
  // la clé Face ID n'existe pas dans l'app iPhone ; la copie des messages est dans la boîte de contact, un an au plus (page Confidentialité)
  del(){const L=[[tt('Ton compte et ton pseudo'),1],[tt('Tes parties et leurs coups'),1],...(PASSKEY?[[tt('Ta clé Face ID'),1]]:[]),[tt('Les messages que tu nous as envoyés'),0,tt('Gardés un an au plus')],[tt('Les parties gardées dans ce téléphone'),0,tt('Gardées 24 heures')]];
    return [tt('Supprimer le compte'),`<p>${tt('C’est définitif.')}</p><div class="accDelL">${L.map(([t,d,g])=>`<div><span>${t}</span><b class="${d?'d':''}">${d?tt('Effacé'):g||tt('Gardé')}</b></div>`).join('')}</div>
    <p>${tt('Pour confirmer, tape <b>SUPPRIMER</b> :')}</p>
    <input id="accDelTx" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${tt('Tape SUPPRIMER pour confirmer')}">
    <button id="accDelOk" type="button" class="accB d" disabled>${tt('Supprimer')}</button>${B('accDelNo',tt('Annuler'),' g')}`];}};

// les sujets de « Signaler un problème » : la ligne, ce que dit le champ vide, et le mot écrit en tête du message reçu (toujours en français)
const SUJET=()=>({parcours:[tt('Demander l’ajout d’un parcours'),tt('Le nom du golf et sa ville'),'Ajout d’un parcours'],bug:[tt('Signaler un bug'),tt('Ce qui s’est passé, et où'),'Bug'],autre:[tt('Autre'),tt('Une idée, une question'),'Autre']});
// un sujet touché reste seul, le champ s'ouvre dessous ; retouché, les trois reviennent, le message écrit est gardé
function sujetBug(x){if(busy)return;const c=$('accBugS'),h=c.offsetHeight,choisi=x.dataset.sj,de=choisi||bugS,y=x.offsetTop;bugS=choisi;msg='';draw();
  const n=$('accBugS');if(choisi)$('accBugT').focus({preventScroll:true});else n.querySelector(`[data-sj="${de}"]`).focus({preventScroll:true});if(calme())return;
  const o={duration:320,easing:'cubic-bezier(.3,.7,.2,1)'},l=choisi?n.firstElementChild:n.querySelector(`[data-sj="${de}"]`),dy=y-l.offsetTop;
  n.style.overflow='hidden';n.animate([{height:h+'px'},{height:n.offsetHeight+'px'}],o).onfinish=()=>{n.style.overflow='';};l.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],o);
  const v=[...n.children].filter(e=>e!==l);for(let e=n.nextElementSibling;e;e=e.nextElementSibling)v.push(e);v.forEach(e=>e.animate([{opacity:0},{opacity:0,offset:.3},{opacity:1}],{...o,duration:420}));}

/* ---------- les réglages : tout est là, une ligne se change sur place ; « Signaler un problème » ouvre sa page ---------- */
// une ligne : son nom, sa valeur en gris ; classe v : un chevron, elle ouvre une page
const ligne=(id,l,v='',cl='',at='')=>`<button id="${id}" type="button" class="accL${cl}"${at}><span>${l}</span>${v===''?'':`<em>${v}</em>`}</button>`;
// un choix à deux réponses : une capsule, la case claire glisse sous celle qu'on touche. L : [valeur, texte, choisie]
const choix=(q,l,L)=>`<div class="accC"><span>${l}</span><div class="iSegD" role="radiogroup" aria-label="${l}"><div class="iSeg" style="--n:${L.length};--k:${L.findIndex(x=>x[2])}">${L.map(([v,t,on])=>`<button type="button" role="radio" data-q="${q}" data-v="${v}" aria-checked="${!!on}">${t}</button>`).join('')}</div></div></div>`;
// le nom d'une langue, écrit dans cette langue : les lecteurs d'écran le disent avec son accent, et un traducteur de page n'y touche pas
const nomLg=c=>`<span lang="${c}" translate="no">${TeeL.nomLangue(c)}</span>`;
// oui ou non : un interrupteur ; data-v est ce que le toucher donnera
const ouiNon=(q,l,on)=>`<div class="accC"><span>${l}</span><button type="button" class="accSw" role="switch" data-q="${q}" data-v="${on?0:1}" aria-checked="${!!on}" aria-label="${l}"></button></div>`;
const DEUX='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 9.5 12 5.500l4 4M8 14.500l4 4 4-4"/></svg>';
const lu0=k=>{try{return localStorage.getItem(k)!=='0';}catch(e){return true;}};
const statut=m=>m.type_compte==='master'?'Master':m.contributeur?tt('Contributeur'):tt('Membre');
// ce qui attend : les demandes (master), ses relevés tranchés (contributeur)
const nouveau=m=>m.type_compte==='master'?(rel||[]).length+nRet+nCand:m.contributeur?(rel||[]).filter(x=>x.statut!=='attente'&&!x.vu_le).length:0;
const SAC=[[tt('Bois'),['DR','B3','B5','B7']],[tt('Hybrides'),['H3','H4','H5']],[tt('Fers'),['F4','F5','F6','F7','F8','F9']],[tt('Wedges'),['PW','GW','SW','LW']],[tt('Putter'),['PT']]];
const nSac=()=>ttn(monSac().length,'{n} club','{n} clubs');
const LOC={granted:()=>tt('Autorisée'),denied:()=>tt('Refusée'),prompt:()=>tt('À autoriser')};
const bloc=(...L)=>{const x=L.filter(Boolean).join('');return x?`<div class="accT">${x}</div>`:'';};
// langue, distances, survol, page Découvrir, position (lot 174 : avant, une page « Affichage » de plus) ; la langue s'ouvre en menu sous sa ligne, chacune écrite dans sa langue
const reglages=()=>[tt('Réglages'),
    bloc(`<div class="accLgW"><button id="accLg" type="button" class="accL m" aria-haspopup="true" aria-expanded="${lgOuv}"><span>${tt('Langue')}</span><em>${nomLg(TeeL.langue)}</em>${DEUX}</button>
      <div class="accMn" role="radiogroup" aria-label="${tt('Langue')}"${lgOuv?'':' hidden'}>${TeeL.langues.map(c=>`<button type="button" role="radio" data-q="lg" data-v="${c}" aria-checked="${c===TeeL.langue}">${nomLg(c)}</button>`).join('')}</div></div>`,
      choix('un',tt('Distances'),[['m',tt('Mètres'),!(window.TeeU&&TeeU.yd)],['yd',tt('Yards'),window.TeeU&&TeeU.yd]]))
    +bloc(ouiNon('sv',tt('Survol des trous'),survolActif()),ouiNon('dec',tt('Mode d’emploi'),lu0('tee.decouvrir')))
    +(window.TeeGeo?bloc(ligne('accLoc',tt('Position'),loc?LOC[loc]():'',' v')):'')
    +(locInfo?`<p class="accNote accSous" role="status">${loc==='granted'?tt('L’app voit où tu es. Pour l’interdire, passe par les réglages du téléphone.'):tt('L’app ne voit pas où tu es. Autorise la localisation dans les réglages du téléphone.')}</p>`:'')
    +`<button id="accBug" type="button" class="accM"><i class="hPt"></i><span>${tt('Signaler un problème')}</span></button>`
    +`<div class="accPied bas">${[['credits',tt('Crédits')],['mentions-legales',tt('Mentions')],['conditions',tt('Conditions')],['confidentialite',tt('Confidentialité')]].map(([h,t])=>`<a href="${h}.html" target="_blank">${t}</a>`).join('')}</div>`];
let lgOuv=false; // le menu des langues est ouvert ; un toucher ailleurs le referme, sans rien faire d'autre
function menuLg(o){if(o===lgOuv)return;lgOuv=o;const b=$('accLg'),m=b&&b.nextElementSibling;if(!m)return;b.setAttribute('aria-expanded',o);clearTimeout(m._t);
  if(o){TeeL.preparer();m.classList.remove('out');m.hidden=false;}else if(calme())m.hidden=true;else{m.classList.add('out');m._t=setTimeout(()=>{m.hidden=true;m.classList.remove('out');},140);}}
let lgAvale=false;
addEventListener('pointerdown',e=>{lgAvale=lgOuv&&!e.target.closest('.accLgW');if(!lgAvale)return;menuLg(false);e.preventDefault();e.stopPropagation();},true);
addEventListener('click',e=>{if(!lgAvale)return;lgAvale=false;e.preventDefault();e.stopPropagation();},true);
addEventListener('keydown',e=>{if(e.key==='Escape')menuLg(false);});
// le compte : ce qui est à soi, ce qu'on y fait, et tout en bas partir. Des parties pas encore envoyées (pas de réseau) se disent sous le premier bloc
PAGES.moi=()=>{const m=moi(),mst=m.type_compte==='master',n=nouveau(m),wait=Object.keys(enAttenteMoi()).length;
  return [tt('Profil'),
    bloc(ligne('accPs',tt('Pseudo'),esc(m.pseudo||tt('À choisir')),' v'),user?.email?`<div class="accL"><span>${tt('E-mail')}</span><em>${esc(user.email)}</em></div>`:'',
      `<div class="accL"><span>${tt('Statut')}</span><em>${statut(m)}</em></div>`,PASSKEY&&user?ligne(keys.length?'accPkOn':'accAddPk','Face ID',keys.length?tt('Activé'):tt('Activer'),' v'):'')
    +(pkInfo&&keys.length?`<p class="accNote accSous" role="status">${tt('Face ID est activé sur ce téléphone. On ne peut pas encore le retirer depuis l’app.')}</p>`:'')
    +(wait?`<p class="accNote accSous">${ttn(wait,"{n} partie en attente d'envoi : elle partira dès que le réseau revient.","{n} parties en attente d'envoi : elles partiront dès que le réseau revient.")}</p>`:'')
    +bloc(peutChoisirClub(profilLocal())?ligne('accSac',tt('Mon sac'),nSac(),' v'):'',mst?ligne('accVM',tt('Espace master'),n||'',n?' v n':' v'):m.contributeur?ligne('accVR',tt('Mes relevés'),n?ttn(n,'{n} nouveau','{n} nouveaux'):(rel||[]).length||'',n?' v n':' v'):'')
    +(user?bloc(ligne('accOut',tt('Se déconnecter')),ligne('accDel',tt('Supprimer le compte'),'',' r v')):'')];};

// la page d'avant : null = l'écran d'où l'on est entré (l'accueil, Découvrir, la partie finie), undefined = on ne revient pas (la bienvenue, Face ID)
const avant=v=>v===''||v==='moi'||v==='mbr'||direct&&v==='bug'?null:v==='login'&&bv?'bv':PARENT[v];
const dessous=()=>{const t=document.querySelector('#pick .hAll:not([hidden]) .hTi span');return $('pick').hidden?tt('Retour'):t?t.textContent:tt('Accueil');};
const nomPage=v=>v===null?dessous():v==='bv'?tt('Retour'):v?PAGES[v]()[0]:tt('Réglages');
let finA=0,tD=0; // finA : l'heure où le mouvement en cours sera fini
// « si » : redessiner seulement si quelque chose a changé (le serveur a répondu pendant qu'on lit ou qu'on écrit), et jamais pendant un mouvement
function draw(si){
  if(si&&performance.now()<finA){clearTimeout(tD);tD=setTimeout(()=>{if(!$('acc').hidden&&!busy)draw(true);},finA-performance.now()+20);return;}
  if(moi()?/^(bv|mbr|login|code)$/.test(view):/^(face|del|ctb|ps|moi|sac)$/.test(view)){if(bv){accueillir();return;}view=moi()?'moi':view==='ctb'?'':'mbr';direct=false;} // le compte a changé entre-temps
  const b=$('accBody'),[t,c]=view?PAGES[view]():reglages(),h=(msg&&!/^(ps|login|code)$/.test(view)?`<p class="accMsg${good?' ok':''}" role="status">${esc(msg)}</p>`:'')+c;
  b.classList.toggle('busy',busy);if(si&&h===html)return;
  clearInterval(tick);clearInterval(demoT);html=h;
  const av=avant(view),f=$('accFil'),m=$('accFm');f.hidden=m.hidden=av===undefined;$('acc').classList.toggle('bt',av!==undefined); // bt : on peut revenir, le titre est un bouton
  if(av!==undefined){m.innerHTML=nomPage(av);f.setAttribute('aria-label',m.textContent===tt('Retour')?m.textContent:`${tt('Retour')} · ${m.textContent}`);}
  $('accTl').innerHTML=`<i class="hPt on"></i><span>${t}</span>`;
  {const c=$('acc').classList;[...c].forEach(x=>{if(x.startsWith('v-')&&x!=='v-'+view)c.remove(x);});if(view)c.add('v-'+view);} // nav.js suit les pages par la classe
  b.innerHTML=h;brancher(b);
}
// changer de page, ou revenir à celle d'avant
function aller(v,anime=true){const de=view;view=v;psT=null;lgOuv=false;msg='';pkInfo=locInfo=false;if(anime)changer(de);else{pas++;draw();$('acc').scrollTop=0;}}
function retour(){const v=avant(view);if(busy||v===undefined)return;if(v===null)fermer();else{if(view==='code')sentAt=0;aller(v);}}
const titre=()=>$('accTl').querySelector('span'),point=()=>$('accTl').querySelector('.hPt'),lignes=()=>[...$('accBody').children];
// ce qui rentre dans le trait sous le pouce : les lignes, et le titre s'il ne redescend pas jusqu'à son mot
RENTRE.acc=()=>{const v=avant(view),part=v===null?$('pick').hidden:!(PARENT[view]===v&&MOT[view]);return [...lignes(),...(part?[titre()]:[])];};
RESTE.acc=()=>{const v=avant(view);return v!=null&&avant(v)!==undefined;}; // d'une page des réglages à une autre qui a aussi son rond retour : il ne bouge pas
const tic=ms=>{if(window.teeTic)setTimeout(teeTic,ms);};
let pas=0;const hauteur={};
/* D'une page à l'autre, sans quitter le trait : le point orange reste en haut, les mots vont à lui. « de » : la page encore à l'écran ; view : celle qui vient.
   - un mot l'ouvre : le reste rentre dans le trait, le mot le remonte et devient le titre ; une fois arrivé, pas avant, la page sort ;
   - on revient : le titre redescend à la place de son mot, puis les autres lignes ressortent ;
   - les étapes de la connexion : le titre et les lignes rentrent, les suivants sortent. Depuis la bienvenue, le point, le logo et le bout du trait vont à leur place. */
async function changer(de){
  const a=$('acc'),n=++pas,v=view,m=$('accFm'),pg=a.firstElementChild;a.querySelectorAll('.filV,.filE').forEach(e=>e.remove());a.classList.remove('bouge');
  const mot=PARENT[v]===de&&MOT[v]&&$(MOT[v]),revient=PARENT[de]===v&&!!MOT[de];
  if(calme()||a.hidden){draw();a.scrollTop=revient&&hauteur[v]||0;return;}
  const logo=a.querySelector('.tlLogo'),trait=a.querySelector('.hLn'),R=e=>e.getBoundingClientRect(),bienv=de==='bv'||v==='bv';
  const gr=()=>getComputedStyle(logo.firstElementChild).scale,g0=gr(),L0=R(logo),G0=R(trait),P0=R(point()),T0=place(titre()),hd=a.querySelector('.hHd'),y0=a.scrollTop,loin=passe(T0,hd),dit=t=>{finA=performance.now()+t;};
  let dep=null,vole=null,rond=null;hauteur[de]=a.scrollTop;const vol=(x,cl)=>{x.className=cl;x.setAttribute('aria-hidden','true');return x;};
  if(mot){const x=mot.querySelector('span'),p=mot.querySelector('.hPt');dep=place(x);vole=copie(a,dep); // le bouton touché reste seul un instant (une copie, posée sur lui)
    if(p){const r=R(p);rond=vol(document.createElement('i'),'hPt filV filP');rond.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/2}px`;trait.after(rond);p.style.visibility='hidden';}
    x.style.visibility='hidden';}
  // 1 · la page rentre dans le trait
  a.classList.add('bouge');const L=lignes(),pied=bienv?35:0,t1=premier(170+pied*Math.max(0,L.length-1));dit(3000);
  const X=[...rentrer(bienv?L.reverse():L,pied),...rentrer(revient&&!loin?[]:[titre()],0,170,t1-170),...(v==='bv'?replier(pg,0,{monte:false}):rentrer([m]))];
  await attends(t1);if(n!==pas)return;
  // 2 · la page suivante est écrite, chaque chose repart de l'endroit où elle était
  draw();if(n!==pas)return;X.forEach(x=>x.cancel());a.scrollTop=revient&&hauteur[v]||0;a.classList.remove('bouge');entete(hd,y0-a.scrollTop);
  if(mot){const T=place(titre()),ms=mener(vole,dep,T,duree(T.top-dep.top),0,titre());tic(ms);sortir(lignes(),ms);dit(ms+700); // il monte à la place du titre, s'élargit, et y reste
    if(rond){const r=R(rond),p=R(point());rond.animate([{transform:'none'},{transform:`translateY(${p.top+p.height/2-r.top-r.height/2}px)`}],{duration:ms,easing:DOUX,fill:'forwards'}).onfinish=()=>rond.remove();}
    return;}
  const w=revient&&$(MOT[de]);
  if(w){const x=w.querySelector('span'),p=w.querySelector('.hPt'),ici=w.closest('.accT')||w,X1=place(x),ms=loin?p?500:0:porter(a,T0,X1,duree(T0.top-X1.top,640),0,x);tic(ms);dit(ms+700);if(loin)sortir([x],ms); // le titre redescend à la place de son bouton
    if(p){const r=R(p),h=R(point());p.animate([{transform:`translateY(${h.top+h.height/2-r.top-r.height/2}px)`},{transform:'none'}],{duration:ms,easing:DOUX,fill:'backwards'});}
    sortir(w.querySelectorAll('em'),ms);chevron(w,ms);
    if(ici!==w){for(const e of [ici,w])e.animate([{borderColor:'transparent'},{}],{duration:320,delay:ms,fill:'backwards'});sortir([...ici.children].filter(e=>e!==w),ms);}
    sortir([titre()],ms);sortir(lignes().filter(e=>e!==ici),ms+40);return;}
  const P=R(point()),va=Math.abs(P0.top-P.top)>1?640:0,O={duration:640,easing:DOUX,fill:'backwards'};dit(va+900);
  if(va){point().animate([{transform:`translateY(${P0.top-P.top}px)`},{transform:'none'}],O);tic(va);}
  if(bienv){const G=R(trait),t=getComputedStyle(logo).transform,l=R(logo);logo.animate([{transform:v==='bv'?'none':`translate(${L0.left-l.left}px,${L0.top-l.top}px)`},{transform:t}],O);logo.firstElementChild.animate([{scale:g0},{scale:gr()}],O);
    trait.animate([{transformOrigin:'0 100%',transform:`scaleY(${G0.height/G.height})`},{transformOrigin:'0 100%',transform:'none'}],O);if(v!=='bv')pousser(pg,va,{monte:false});} // le trait de la bienvenue part du bord de l'écran : il raccourcit jusqu'au rond, d'un seul mouvement
  else sortir([m],80);
  const T=titre(),lg=T.querySelectorAll('i');sortir(lg.length?lg:[T],va,70);
  sortir(lignes(),va+(lg.length?150:80));
}
const chevron=(x,delai)=>{try{x.animate([{opacity:0,transform:'translateX(-10px) rotate(45deg)'},{opacity:1,transform:'rotate(45deg)'}],{duration:420,delay:delai,easing:'ease-out',fill:'backwards',pseudoElement:'::after'});}catch(e){}};

/* ---------- la bienvenue, à chaque lancement sans compte ---------- */
// à montrer ? à chaque lancement de l'app, tant que personne n'est connecté (demande de François, 26 déc. ; avant : une seule fois, au premier lancement).
// Une partie en attente ne la cache plus (27 déc., francois : « je ne peux plus revenir vers la première landing page ») : « Reprendre » est sur l'accueil, juste derrière elle.
// Ce qu'est un lancement : ouverture.js. ?bienvenue=1 dans l'adresse la remontre, pour l'essayer
const rejouer=()=>/[?&]bienvenue/.test(location.search);
export const aAccueillir=()=>ON&&(rejouer()||lancement()&&!fromLink&&!hasSession()&&!profilLocal());
/* Elle s'ouvre par-dessus l'accueil déjà dessiné : le trait se tire, le point le descend, le titre sort du point, puis les boutons */
export function bienvenue(){
  const a=$('acc');bv=true;rejeu=rejouer();direct=false;view='bv';msg='';a.classList.add('bv');draw();a.hidden=false;a.scrollTop=0;if(calme())return;
  const p=point();pas++;finA=performance.now()+1900;
  // dans l'app iPhone, le trait est déjà là, posé par l'écran de lancement à la place de celui de l'accueil : il monte jusqu'en haut
  const la=window.TeeTel?`inset(${$('pick').querySelector('.hLn').getBoundingClientRect().top}px 0 0 0)`:'inset(0 0 100% 0)';
  a.querySelector('.hLn').animate([{clipPath:la},{clipPath:'inset(0 0 0 0)'}],{duration:900,easing:DOUX,fill:'backwards'});
  p.animate([{transform:`translateY(${-p.getBoundingClientRect().bottom}px)`},{transform:'none'}],{duration:840,delay:100,easing:DOUX,fill:'backwards'});
  const g=a.querySelector('.tlLogo svg');g.animate([{opacity:0,transform:`translateX(${-10/(+getComputedStyle(g).scale||1)}px)`},{}],{duration:420,delay:700,easing:'ease-out',fill:'backwards'}); // le logo sort du trait juste avant le titre
  sortir(titre().querySelectorAll('i'),920,90);sortir(lignes(),1120,70);}
/* Le choix est fait (compte ou pas) : la page rentre dans le trait, le logo va à sa place, en haut, le point descend jusqu'au premier mot de l'accueil, et les mots sortent du trait */
async function accueillir(){
  const a=$('acc'),pk=$('pick'),n=++pas;if(a.classList.contains('part'))return;a.classList.add('part');$('accBody').classList.remove('busy');
  if(!retenu('tee.bienvenue'))retenir('tee.bienvenue','1');lance();
  if(rejouer()){retenir('tee.bienvenue','1');history.replaceState(history.state,'',location.pathname);}
  rejeu=false;dispatchEvent(new Event('tee:accueil')); // dessous, l'accueil se redessine : Découvrir d'abord, et Statistiques si on vient de se connecter
  const fin=()=>{a.hidden=true;a.classList.remove('part','bv','glis');bv=false;view='';pk.classList.remove('attend');X.forEach(x=>x.cancel());},X=[],but=pk.querySelector('.hLi .hPt.on');
  if(calme()||pk.hidden||pk.classList.contains('all')||!but){fin();PETITE.entrer('trace');return;}
  const logo=a.querySelector('.tlLogo'),trait=a.querySelector('.hLn'),R=e=>e.getBoundingClientRect(),L=lignes().reverse(),t1=170+35*L.length;
  X.push(...rentrer(L,35),...rentrer([titre()],0,170,t1-170));const nu=pk.classList.contains('nu');if(!$('accFil').hidden)X.push(...replier(a.firstElementChild,0,{monte:!nu,logo:!nu}));
  await attends(t1);if(n!==pas)return;
  pk.classList.add('attend');pk.classList.remove('casc');a.classList.add('glis');
  const O={duration:720,easing:DOUX,fill:'forwards'},P=point(),t=getComputedStyle(logo).transform,y=R(pk.querySelector('.hLn')).top-R(trait).top;
  X.push(P.animate([{transform:'none'},{transform:`translateY(${R(but).top-R(P).top}px)`}],O),trait.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:`inset(${Math.max(0,y)}px 0 0 0)`}],{...O,duration:600}));
  const s=logo.firstElementChild,g=nu&&t!=='none'&&pk.querySelector('.hLg svg'),q=g&&R(g),r=R(s),m=new DOMMatrix(t==='none'?'':t); // g : l'accueil n'a pas de golf à proposer, le logo reste grand et descend au-dessus de ses boutons
  if(t!=='none')X.push(logo.animate([{transform:t},{transform:g?`translate(${m.e+q.left-r.left}px,${m.f+q.top-r.top}px)`:'none'}],O),s.animate([{scale:getComputedStyle(s).scale},{scale:g?String(q.width/26):'1'}],O)); // sinon il rapetisse jusqu'à l'en-tête
  if(nu){if(!g)X.push(bout(-1,{duration:600,fill:'both'}));} // venu d'une étape de la connexion : le fil remonte jusqu'au bord de l'écran
  else X.push(logo.lastElementChild.animate([{opacity:0},{opacity:1}],{...O,duration:300,delay:410})); // et son nom revient
  await attends(710);if(n!==pas)return;
  fin();tic(0);PETITE.entrer('trace',260); // les mots sortent du trait, puis son haut se détache et trace le golf
  if(nu&&!g)sortir([pk.querySelector('.hLg')]);sortir(pk.querySelectorAll('.hLi .hNo'));
  [...pk.querySelectorAll('.hLi .hL,.hLi .hAb')].forEach((e,k)=>k?sortir([e],k*110):sortir(e.querySelectorAll('.hT,s'),0,60));
  pk.querySelectorAll('.hHd .memB').forEach(e=>e.animate([{opacity:0},{opacity:1}],{duration:420,delay:160,easing:'ease-out',fill:'backwards'}));
}

/* Ouvrir, fermer : l'accueil et les réglages glissent ensemble le long du trait, comme un seul ruban ; le trait et l'en-tête ne bougent pas.
   entre : les réglages arrivent (l'accueil sort par le bas) et le logo devient la flèche, au bout du trait ; sinon la flèche redevient le logo et l'accueil remonte. */
let gl=0,ruban=[];
function glisser(entre,fin){
  const a=$('acc'),pk=$('pick'),pg=a.firstElementChild,f=$('accFen'),n=++gl;ruban.forEach(x=>x.cancel());ruban=[];while($('accX').children.length>1)$('accX').firstElementChild.remove();a.querySelectorAll('.jum').forEach(e=>e.remove());
  const D=Math.max(innerHeight,f.offsetHeight),hd=pk.querySelector('.hHd'),L=[...pk.firstElementChild.children].filter(e=>e!==hd&&!/hLn|hMap/.test(e.className));
  const O={duration:1000,easing:'cubic-bezier(.5,0,.2,1)',fill:'both'},de=y=>`translateY(${y}px)`,va=(e,y0,y1)=>ruban.push(e.animate([{transform:de(y0)},{transform:de(y1)}],O));
  // Y, y : de combien la page du dessous (Découvrir, la liste) et celle des réglages étaient descendues. Ce qui dépasse de la première, plus haut que l'écran, reste caché ;
  // son en-tête n'était plus à l'écran (bas) : celui des réglages arrive et s'en va avec eux ; sinon il revient seulement à sa hauteur
  const Y=pk.scrollTop,y=a.scrollTop,H=a.querySelector('.hHd'),bas=Y>=H.offsetTop+H.offsetHeight,seul=!entre&&y>0&&!bas;if(Y>0)L.forEach(e=>{const y=-e.getBoundingClientRect().top;if(y>0){const c={clipPath:`inset(${y}px -60px 0 -60px)`};ruban.push(e.animate([c,c],O));}});
  a.classList.add('glis');pk.classList.add('glis');finA=performance.now()+1020;
  L.forEach(e=>va(e,0,D));[...f.children].forEach(e=>va(e,-D,0));if(Y>0&&!seul)va(H,bas?-D:-Y,0);
  if(!entre)ruban.forEach(x=>x.effect.updateTiming({direction:'reverse',easing:'cubic-bezier(.8,0,.5,1)'}));
  // en haut à droite, les deux ronds de l'accueil se rejoignent et n'en font plus qu'un, la croix : dans le rond touché, le dessin tourne et lui laisse la place ;
  // l'autre passe dessous (jum, sa copie). Au retour ils se séparent, et chacun retrouve sa place et son dessin
  const X=$('accX'),croix=X.lastElementChild,P=hd.querySelector('.profB'),G=hd.querySelector('.acctBtn'),pr=profil(),ecart=G.getBoundingClientRect().left-P.getBoundingClientRect().left;
  const ico=X.insertBefore((pr?P:G).firstElementChild.cloneNode(true),croix),jum=(pr?G:P).cloneNode(true),T=[{transform:'none'},{transform:'rotate(90deg) scale(0)'}],o={easing:DOUX,fill:'both'},[part,vient]=entre?[ico,croix]:[croix,ico];
  ruban.push(part.animate(T,{...o,duration:260}),vient.animate([{transform:'rotate(-90deg) scale(0)'},{transform:'none'}],{...o,duration:420,delay:260}));
  if(!P.hidden){jum.className='memB jum';jum.setAttribute('aria-hidden','true');jum.style.right=(pr?0:ecart)+'px';X.before(jum);
    // celui de droite reste en place : c'est toujours celui de gauche (Profil) qui va sur lui, ou dessous, et qui en revient
    const O2={easing:DOUX,fill:'both',duration:460,delay:entre?0:120},K=(pr?[-ecart,0]:[0,ecart]).map(x=>({transform:`translateX(${x}px)`}));
    ruban.push((pr?X:jum).animate(entre?K:K.reverse(),O2),jum.animate(entre?[{opacity:1},{opacity:1,offset:.85},{opacity:0}]:[{opacity:0},{opacity:1,offset:.15},{opacity:1}],O2));} // l'un sur l'autre, leurs deux ombres n'en font qu'une
  // les réglages étaient descendus : l'en-tête et le bout du trait reviennent en haut pendant le glissement
  if(seul){va(H,0,y-Y);ruban.push(a.querySelector('.hLn').animate([{clipPath:'inset(0 0 0 0)'},{clipPath:`inset(${Math.max(0,y-Y)}px 0 0 0)`}],O));}
  // Crédits, Mentions… restent en bas de l'écran pendant que le ruban passe : ils montent du bord, l'un après l'autre, et y redescendent les premiers
  const pied=f.querySelector('.accPied.bas');if(pied){ruban.push(pied.animate([{transform:de(D)},{transform:de(0)}],entre?O:{...O,direction:'reverse',easing:'cubic-bezier(.8,0,.5,1)'}));
    const B=[{opacity:0,transform:de(48)},{opacity:1,transform:'none'}];if(entre||!enMain())[...pied.children].forEach((e,k)=>ruban.push(entre?e.animate(B,{duration:560,delay:520+k*60,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}):e.animate([...B].reverse(),{duration:240,delay:k*25,easing:'ease-in',fill:'forwards'})));}
  const C=PETITE.coupe();let k=null;
  if(entre){ruban.push(...(nu(pg)?pousser(pg,200):pousser(pg,0,{fil:720}))); // le logo devient le bouton retour pendant que les deux ronds deviennent la croix ; le trait monte jusqu'à lui une fois la petite carte rentrée
    tic(960);if(C){k=couper(pg,C);PETITE.rentrer().then(()=>k.cancel());}}else PETITE.ressortir({delai:560,si:()=>n===gl,debut:C=>{k=couper(pg,C);}}).then(()=>k&&k.cancel());
  const sous=pk.classList.contains('all')&&[...pk.querySelectorAll('.hAll')].find(e=>!e.hidden)?.querySelector('.filR');if(sous)ruban.push(sous.animate([{visibility:'hidden'},{visibility:'hidden'}],{duration:1e5})); // ouverts par-dessus Découvrir ou la liste : un seul rond, celui des réglages, qui ne bouge pas
  if(!entre)ruban.push(...replier(pg,0,{lent:true}),...(enMain()?rentrer(lignes()):[])); // le pouce les a déjà rentrées
  setTimeout(()=>{if(n!==gl)return;fin();ruban.forEach(x=>x.cancel());ruban=[];ico.remove();jum.remove();a.classList.remove('glis');pk.classList.remove('glis');if(!entre&&window.teeTic)teeTic();},1010);}
// connecté : « Se connecter » devient la page du compte ; depuis la bienvenue, on entre dans l'app ; ouverte depuis Découvrir, la page rend l'écran d'où l'on vient
function entre(){msg='';if(bv){accueillir();return;}if(garde){const c=garde.cours;poserGarde(null);msg=c?tt('Ta partie est gardée.'):tt('Ta partie est rangée dans tes statistiques.');good=true;}else if(direct){fermer();return;}view='moi';direct=false;}
// « part » : la page est en train de sortir, elle ne compte plus comme ouverte (nav.js)
function fermer(net){const a=$('acc');if(a.hidden||a.classList.contains('part'))return;poserGarde(null);clearInterval(tick);clearInterval(demoT);
  const n=++pas,fin=()=>{a.hidden=true;a.classList.remove('part','bouge');a.querySelectorAll('.filV').forEach(e=>e.remove());direct=false;view='';};a.classList.add('part');
  if(net===true||calme()){fin();if(!$('pick').hidden)PETITE.ressortir({net:true});return;}
  if(!$('pick').hidden){dispatchEvent(new Event('tee:accueil'));glisser(false,fin);return;} // l'accueil qui revient est déjà le bon : connecté, « Statistiques » y est, à sa place ; déconnecté, elle n'y est plus
  const X=[...rentrer([titre(),...lignes()]),...replier(a.firstElementChild,0,{logo:false})];setTimeout(()=>{if(n===pas)fin();X.forEach(x=>x.cancel());},premier(170));} // par-dessus une partie finie
// l'app a-t-elle le droit de lire la position ? granted, denied, prompt (pas encore demandé), '' si le téléphone ne le dit pas
async function lirePos(){let v='';try{const G=window.TeeGeo;if(!G)return;if(G.natif)v=await G.permise()?'granted':'prompt';else if(navigator.permissions)v=(await navigator.permissions.query({name:'geolocation'})).state;}catch(e){}
  if(v===loc)return;loc=v;if(!$('acc').hidden&&view===''&&!busy)draw(true);}

const dire=()=>{if(!calme())sortir($('accBody').querySelectorAll('.accSous'));}; // une explication sort sous sa ligne
function brancher(b){
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  /* réglages */
  b.querySelectorAll('[data-q]').forEach(x=>x.onclick=()=>{const q=x.dataset.q,v=x.dataset.v;const inter=x.classList.contains('accSw');if(!inter&&x.getAttribute('aria-checked')==='true'){if(q==='lg')menuLg(false);return;}
    if(q==='lg'){TeeL.choisir(v);return;} // la page se recharge, puis nav.js rouvre les réglages
    if(q==='un'){if(!window.TeeU)return;TeeU.set(v);}
    else if(q==='sv')choisirSurvol(v==='1');
    else{try{v==='1'?localStorage.removeItem('tee.decouvrir'):localStorage.setItem('tee.decouvrir','0');}catch(e){} // remise : Découvrir repose sa question à la fin
      dispatchEvent(new Event('tee:accueil'));}
    if(inter){x.setAttribute('aria-checked',v==='1');x.dataset.v=v==='1'?0:1;return;}
    [...x.parentNode.children].forEach((y,k)=>{y.setAttribute('aria-checked',y===x);if(y===x)x.parentNode.style.setProperty('--k',k);});});
  on('accLoc',()=>{const G=window.TeeGeo;if(loc==='granted'||loc==='denied'){if(G.natif&&G.reglages){G.reglages();return;}locInfo=!locInfo;draw();dire();return;}
    G.une(()=>{loc='granted';if(view==='')draw(true);},e=>{if(e&&e.code===1){loc='denied';locInfo=true;}if(view===''){draw(true);dire();}},{timeout:20000,maximumAge:300000});});
  b.querySelectorAll('[data-k]').forEach(x=>x.onclick=()=>{const S=monSac(),k=x.dataset.k,o=S.includes(k);if(o&&S.length===1)return; // au moins un club
    choisirSac(o?S.filter(y=>y!==k):[...S,k]);x.setAttribute('aria-checked',!o);$('accSacN').textContent=nSac();});
  on('accLg',()=>menuLg(!lgOuv));on('accSac',()=>aller('sac'));on('accSans',accueillir);
  on('accMl',()=>aller(mail&&Date.now()-sentAt<600000?'code':'login')); // un code demandé il y a moins de dix minutes : on revient l'écrire
  on('accPs',()=>aller('ps'));on('accBug',()=>{if(!bugTxt)bugS='';aller('bug');});b.querySelectorAll('[data-sj]').forEach(x=>x.onclick=()=>sujetBug(x));on('accCtb',()=>{demoI=0;aller('ctb');});on('accDel',()=>aller('del'));on('accDelNo',()=>aller('moi'));
  on('accPkOn',()=>{pkInfo=!pkInfo;draw();dire();}); // Face ID déjà activé : on explique qu'il reste activé
  on('accOut',()=>act(async()=>{const c=await client(),id=user?.id,{error}=await c.auth.signOut();if(error)await c.auth.signOut({scope:'local'});oublierFinies(id);view='mbr';await refresh(true);}));
  // la fenêtre suivante s'ouvre avant que les réglages se ferment : Précédent y ramène (nav.js)
  on('accVM',()=>import('./vip.js').then(m=>{const dem=(rel||[]).some(x=>x.statut==='attente');m.ouvrirMaster({retour:auProfil,joueurs:!dem&&nCand>0,retours:!dem&&!nCand&&nRet>0,nbRet:nRet,nbCand:nCand});fermer(true);}));
  on('accVR',()=>import('./vip.js').then(m=>{m.ouvrirMesReleves(auProfil);fermer(true);}));
  /* connexion */
  on('accSend',()=>act(async()=>{
    mail=($('accMail').value||'').trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)){msg=tt('Adresse e-mail invalide.');return;}
    const c=await client();const {error}=await envoiCode(c);
    if(error)throw error;sentAt=Date.now();view='code';}));
  const ml=$('accMail');if(ml)ml.onkeydown=e=>{if(e.key==='Enter')$('accSend').click();};
  on('accBack',retour);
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
    if(error)throw error;sentAt=0;rejeu=false;await refresh();await nommer(c);
    if(PASSKEY&&c.auth.passkey&&!keys.length)view='face';else entre();}));
  on('accPk',()=>act(async()=>{const c=await client();const {error}=await c.auth.signInWithPasskey();if(error)throw error;rejeu=false;await refresh();entre();}));
  on('accApple',()=>act(async()=>{const c=await client();
    if(window.TeeTel?.apple){const r=await TeeTel.apple();if(!r)return; // la feuille a été refermée
      const {error}=await c.auth.signInWithIdToken({provider:'apple',token:r.jeton,nonce:r.grain});if(error)throw error;
      rejeu=false;await refresh();await nommer(c);entre();return;}
    if(bv){retenir('tee.bienvenue','1');lance();}const {error}=await c.auth.signInWithOAuth({provider:'apple',options:{redirectTo:location.href.split('#')[0]}});if(error)throw error;}));
  on('accAddPk',()=>act(async()=>{const c=await client();const {error}=await c.auth.registerPasskey();if(error)throw error;await refresh();
    if(view==='face')entre();else{msg=tt('Face ID est activé sur ce téléphone.');good=true;}}));
  on('accLater',plusTard);
  /* pseudo, retours, contributeur, suppression */
  on('accPsOk',()=>act(async()=>{const p=psT=$('accPseudo').value.trim();if(!p){msg=tt('Choisis un pseudo.');return;}
    const c=await client();const {error}=await c.from('profils').update({pseudo:p}).eq('id',user.id);if(error)throw error;await refresh();view='moi';psT=null;}));
  const bt=$('accBugT');if(bt)bt.oninput=()=>{bugTxt=bt.value;};
  on('accBugOk',()=>act(async()=>{const t=($('accBugT').value||'').trim();if(!t){msg=tt('Écris quelques mots.');return;}
    const ctx=[window.TEE_CID||'',(navigator.userAgent.match(/iPhone OS [\d_]+|Android [\d.]+/)||[''])[0].replace(/_/g,'.'),await version()].filter(Boolean).join(' · ');
    const c=await client();const {error}=await c.from('retours').insert({auteur:user.id,texte:`${SUJET()[bugS][2]} : ${t}`.slice(0,2000),contexte:ctx.slice(0,300)||null});if(error)throw error;
    bugTxt=bugS='';view='';msg=tt('Merci, c’est envoyé.');good=true;}));
  if($('accDemo')){$('accDemo').onclick=()=>{clearInterval(demoT);demoGo(demoI+1);};b.querySelectorAll('[data-dm]').forEach(x=>x.onclick=()=>{clearInterval(demoT);demoGo(+x.dataset.dm);});
    if(!calme())demoT=setInterval(()=>{if($('acc').hidden)return clearInterval(demoT);demoGo(demoI+1);},3200);}
  on('accCtbOk',()=>act(async()=>{const c=await client();const {data,error}=await c.rpc('demander_contributeur');if(error)throw error;
    if(data==='acceptee'){await refresh();view='';return;}cand={statut:'attente',cree_le:new Date().toISOString()};}));
  const dt=$('accDelTx'),ok=()=>(dt.value||'').trim().toUpperCase()===tt('SUPPRIMER');if(dt)dt.oninput=()=>{$('accDelOk').disabled=!ok();};
  on('accDelOk',()=>act(async()=>{if(!ok())return;const c=await client(),pomme=user?.app_metadata?.providers?.includes('apple');const {error}=await c.rpc('supprimer_mon_compte');if(error)throw error;
    const id=user?.id;await c.auth.signOut({scope:'local'});try{localStorage.removeItem('tee.membre');}catch(e){}view='mbr';await refresh(true);rendreParties(id);good=true;
    // Apple garde le lien de son côté : c'est au joueur de l'effacer dans son iPhone (note technique TN3194 d'Apple)
    msg=pomme?tt('Ton compte a été supprimé. Pour qu’Apple l’oublie aussi : Réglages de l’iPhone, ton nom, « Se connecter avec Apple », Tee Line, « Supprimer ».'):tt('Ton compte a été supprimé.');}));
}
// « Se déconnecter » : les parties FINIES de ce compte quittent le téléphone (26 déc. : la dernière y restait, avec l'identifiant du joueur et la place de ses coups,
// sans qu'aucun écran la montre). Le serveur les garde, « Statistiques » les rend à la reconnexion. Une partie EN COURS reste, cachée : elle ne se reprend que d'ici
// (« Me reconnecter »). Ce qui attend d'être envoyé (tee.envoi.v1) reste aussi : sans réseau, une partie finie serait perdue.
function oublierFinies(id){if(!id)return;try{
  for(const k of Object.keys(localStorage))if(k.endsWith('.partie.v1')){const g=JSON.parse(localStorage.getItem(k));if(g&&g.owner===id&&g.fin)localStorage.removeItem(k);}
 }catch(e){console.warn('parties du téléphone',e);}}
// compte supprimé : la partie gardée dans le téléphone redevient une partie sans compte (24 heures), au lieu d'y rester sans que personne puisse l'ouvrir ; ce qui attendait d'être envoyé s'en va.
// Les 24 heures d'une partie finie partent de la suppression (g.rendu) : son heure de fin reste la vraie, sinon son « Temps » s'allongeait d'autant.
function rendreParties(id){if(!id)return;try{
  for(const k of Object.keys(localStorage))if(k.endsWith('.partie.v1')){const g=JSON.parse(localStorage.getItem(k));if(g&&g.owner===id){g.owner=null;g.vu=Date.now();if(g.fin)g.rendu=g.vu;localStorage.setItem(k,JSON.stringify(g));}}
  for(const k of ['tee.envoi.v1','tee.effacees']){const o=JSON.parse(localStorage.getItem(k)||'{}');for(const p in o)if((o[p]?.owner||o[p])===id)delete o[p];localStorage.setItem(k,JSON.stringify(o));}
 }catch(e){console.warn('parties du téléphone',e);}
 dispatchEvent(new CustomEvent('tee:compte'));}
// un e-mail à écrire : si rien ne s'est ouvert (pas d'application e-mail), on donne l'adresse au lieu de laisser le bouton sans effet
function parEmail(url){const a=document.createElement('a');a.href=url;let parti=false;const oui=()=>{parti=true;},fin=()=>{removeEventListener('blur',oui);removeEventListener('pagehide',oui);document.removeEventListener('visibilitychange',oui);};
  addEventListener('blur',oui);addEventListener('pagehide',oui);document.addEventListener('visibilitychange',oui);a.click();
  setTimeout(()=>{fin();if(parti||document.hidden)return;const m=CONTACT.slice(7).split('?')[0];
    teeConfirme(tt('Écris-nous'),tt('Aucune application e-mail ne s’est ouverte. Notre adresse : {0}',m),tt('Copier l’adresse'),()=>{
      // la fenêtre se fermait sans un mot : elle reste une seconde, son bouton dit que l'adresse est copiée
      const d=$('cfm'),b=$('cfmOk'),p=navigator.clipboard?.writeText(m),fait=tt('Adresse copiée');if(!p)return;
      d.hidden=false;b.onclick=null;p.then(()=>{b.textContent=fait;setTimeout(()=>{if(b.textContent===fait)teeFermer(d);},1100);},()=>{d.hidden=true;});},true);},1600);}
$('acc').addEventListener('click',e=>{const a=e.target.closest('a[href^="mailto:"]');if(!a)return;e.preventDefault();parEmail(a.href);});
function enAttenteMoi(){try{const o=JSON.parse(localStorage.getItem('tee.envoi.v1'))||{},id=profilLocal()?.id;return Object.fromEntries(Object.entries(o).filter(([,e])=>e.owner===id));}catch(e){return {};}}
addEventListener('tee:envoi',()=>{if(!$('acc').hidden&&user&&!busy)draw(true);});
// ouvre directement « Devenir membre » : à la fin d'une partie sans compte (info = la partie, rangée dans le compte ensuite), ou depuis Découvrir
export function devenirMembre(info){poserGarde(info);open('mbr',true);}
// ouvre « Demander l'ajout d'un parcours », le nom cherché déjà écrit ; sans compte, un e-mail
export function demanderParcours(nom){if(!moi()){parEmail(CONTACT+encodeURIComponent('Tee Line · '+SUJET().parcours[0])+'&body='+encodeURIComponent(nom));return;}
  bugS='parcours';bugTxt=nom;open('bug',true);}
// la page s'affiche tout de suite avec ce que le téléphone sait ; le compte est relu à chaque ouverture et la page n'est redessinée que s'il a changé
function open(v='',d=false){const a=$('acc');gl++;pas++;a.classList.remove('part','glis','bouge');a.querySelectorAll('.filV').forEach(e=>e.remove());
  direct=d;view=v;msg='';pkInfo=locInfo=false;draw();a.hidden=false;a.scrollTop=0;lirePos();
  if(!calme()){if(!$('pick').hidden)glisser(true,()=>{});
    else{finA=performance.now()+1000;a.querySelector('.hLn').animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:520,easing:DOUX,fill:'backwards'});sortir([titre()],260);sortir(lignes(),340);pousser(a.firstElementChild,480,{logo:false});}} // par-dessus une partie : pas d'accueil dessous, donc pas de logo
  if(ON&&(user||!lu&&profilLocal()))refresh().then(()=>{if(!$('acc').hidden&&!busy)draw(true);},e=>console.warn(e));
}
// de retour de « Mes relevés » ou de l'espace master : le Profil est déjà là, ses lignes ressortent du trait
function auProfil(){const a=$('acc');gl++;pas++;a.classList.remove('part','glis','bouge');direct=false;view='moi';msg='';draw();a.hidden=false;a.scrollTop=0;if(!calme()&&view==='moi'){finA=performance.now()+700;sortir([titre(),...lignes()]);}}
function plusTard(){const de=view;entre();if(!$('acc').classList.contains('part'))changer(de);} // Face ID : pas maintenant
$('accX').onclick=()=>view==='face'?plusTard():fermer();
$('accFil').onclick=$('accFm').onclick=retour; // le titre ne se touche plus (lot 162)
// Précédent du navigateur : la page affichée (nav.js). Lire, ou y aller. « Se connecter », ses étapes et le compte sont une seule page, le Profil (moi) : se connecter ne laisse pas de trace.
// Une page qui n'existe plus (« Affichage », gardée dans l'onglet par une version d'avant) : les réglages.
window.TEE_ACC=v=>{if(v===undefined)return /^(mbr|login|code|face)$/.test(view)?'moi':view;if(!busy)aller(v==='moi'?racine():PAGES[v]?v:'',!$('acc').classList.contains('glis'));};
const racine=()=>moi()?'moi':'mbr'; // ce que le bouton Profil ouvre
document.querySelector('.acctBtn').onclick=()=>open();document.querySelector('.profB').onclick=()=>open(racine());
lirePos(); // dès maintenant : la ligne « Position » a sa valeur quand les réglages s'ouvrent
// retour depuis le lien de l'e-mail : la session arrive dans l'adresse de la page
const fromLink=/access_token=|[?&]code=|error_description=/.test(location.hash+location.search);
addEventListener('online',()=>{if(ON&&!lu&&hasSession())refresh().catch(()=>{});}); // la connexion n'avait pas pu être renouvelée
if(ON&&(hasSession()||fromLink||window.__teeMock))refresh().then(()=>{if(fromLink&&user&&retenu('tee.bienvenue')!=='1')open(racine());}).catch(()=>{}); // Apple, depuis la bienvenue : on arrive sur l'accueil
