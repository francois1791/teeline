// Tee Line : envoi des parties d'un joueur connecté vers le serveur.
// La partie est d'abord rangée dans le téléphone (file d'attente), puis envoyée
// dès qu'il y a du réseau. Sans compte : rien n'est envoyé, rien ne change.
import {ON,client} from './compte.js';
import {profilLocal,enAttente,setEnAttente} from './clubs.js';

const RELANCE=[1,5,15]; // minutes avant un nouvel essai, quand l'envoi n'a pas marché
let timer=0,running=false,essais=0; // essais : combien de ces attentes sont passées
export const joueurConnecte=()=>ON?profilLocal()?.id||null:null;

// Partie supprimée pendant que le serveur ne répondait pas : il en a peut-être déjà reçu les premiers trous.
// Le téléphone retient qu'elle est à effacer là-bas aussi, et le fait avant le prochain envoi. { id: compte }
const EFFACEES='tee.effacees';
export function effacees(){try{return JSON.parse(localStorage.getItem(EFFACEES))||{};}catch(e){return {};}}
const setEffacees=o=>{try{Object.keys(o).length?localStorage.setItem(EFFACEES,JSON.stringify(o)):localStorage.removeItem(EFFACEES);}catch(e){}};
export function effacerPlusTard(id){const me=joueurConnecte();if(me)setEffacees({...effacees(),[id]:me});}
// son seul coup annulé, une partie n'existe plus (27 déc.) : elle quitte la file et, si le serveur l'a déjà reçue, elle s'y efface aussi
export function retirer(id){const o=enAttente();if(o[id]){delete o[id];setEnAttente(o);}effacerPlusTard(id);clearTimeout(timer);timer=setTimeout(envoyer,2500);}
// ce qui reste à dire au serveur pour ce joueur : les parties à envoyer, celles à effacer
const aEnvoyer=me=>Object.entries(enAttente()).filter(([,e])=>e.owner===me);
const aEffacer=me=>Object.entries(effacees()).filter(([,q])=>q===me).map(([id])=>id);
// le serveur a répondu et refuse ces données-là (codes 22, 23, 42, P0) : ce n'est pas une panne, le reste peut partir
const refus=e=>/^(2|4|P0)/.test(e.code||'');

// Partie gardée dans le téléphone : elle appartient au compte qui l'a lancée (g.owner).
// Trois règles (27 déc., francois : les parties laissées en plan s'accumulaient sur l'accueil).
// 1. Sans aucun coup, elle n'est pas gardée (commencee ; index.html, save).
// 2. Une seule à la fois : au « Départ » d'un autre golf, l'app demande de terminer celle qui attend (index.html, seule).
// 3. Elle vit 24 h après le dernier geste (iOS recharge souvent l'app pendant une pause), puis se termine seule, avec ou sans compte (finieSeule). Celle d'un membre
//    reste dans ses statistiques : ses coups sont au serveur, ou dans la file. av : lancée sans compte, pas encore versée ; elle attend que son parcours s'ouvre.
// Quand le joueur devient membre ou se connecte : finie, sa copie part dans « Mes parties » (adopter) ; en cours, elle passe à son compte
// et continue (lirePartie ; jusqu'au 26 déc. elle s'effaçait sans un mot). Une partie de compte reste cachée quand on est déconnecté.
const VIE_MS=24*3600e3,INVITE_FIN_MS=24*3600e3;
const fraiche=g=>Date.now()-(g.fin?Math.max(g.fin,g.rendu||0):g.vu||g.t0||0)<(g.fin?INVITE_FIN_MS:VIE_MS); // g.rendu : partie finie rendue par un compte supprimé (compte.js)
export const commencee=g=>!!g&&(!!g.mj||Object.keys(g.strokes||{}).length>0||Object.values(g.shots||{}).some(s=>s&&s.length));
export const finieSeule=g=>!!g&&!g.fin&&!g.av&&!g.mj&&!fraiche(g);
export function partieVisible(g){
  if(!g)return false;const me=joueurConnecte();
  if(g.owner)return g.owner===me&&!finieSeule(g);
  if(g.mj)return true; // partie à plusieurs : le compte (même anonyme) est rattaché au premier envoi
  return !me&&fraiche(g);
}

// Partie finie sans compte : gardée 24 h. Si un compte est créé (ou ouvert) dans ce délai,
// elle part dans « Mes parties » de ce compte au moment de la connexion.
const FINIES='tee.invite.finies';
const lireFinies=()=>{try{return JSON.parse(localStorage.getItem(FINIES))||{};}catch(e){return {};}};
const ecrireFinies=o=>{try{Object.keys(o).length?localStorage.setItem(FINIES,JSON.stringify(o)):localStorage.removeItem(FINIES);}catch(e){}};
export function garderInvite(partie,coups,rendu){
  const o=lireFinies();o[partie.id]={p:partie,c:coups,t:Math.max(Date.parse(partie.fin)||0,rendu||0)||Date.now()};ecrireFinies(o);
}
// le dernier trou rouvert (« Annuler », balle dans le trou supprimée) : la partie n'est plus finie, sa copie ne doit plus partir dans un compte créé ensuite
export function oublierInvite(id){const o=lireFinies();if(!id||!o[id])return;delete o[id];ecrireFinies(o);}
export function adopter(){
  const o=lireFinies(),ids=Object.keys(o);if(!ids.length)return 0;
  const me=profilLocal()?.anon?null:joueurConnecte();let n=0;
  const att=enAttente();
  for(const id of ids){const e=o[id];
    if(Date.now()-e.t>INVITE_FIN_MS){delete o[id];continue;}
    if(!me)continue;
    att[id]={owner:me,p:e.p,c:e.c};delete o[id];n++;}
  if(n)setEnAttente(att);
  ecrireFinies(o);
  return n;
}
export function lirePartie(key){
  let g=null;try{g=JSON.parse(localStorage.getItem(key));}catch(e){}
  if(!g)return null;
  if(!g.fin&&!commencee(g)||g.owner&&finieSeule(g)){try{localStorage.removeItem(key);}catch(e){}return null;} // gardée sans aucun coup par une version d'avant ; ou finie seule, et déjà dans les statistiques de son compte
  if(partieVisible(g))return g;
  if(!g.owner&&!g.mj){
    // lancée sans compte, encore en cours, et un membre vient d'entrer (pas la connexion anonyme d'une partie à plusieurs) : elle est à lui.
    // C'est fait ici, là où elle s'effaçait : le profil du membre est connu avant le signal « tee:compte », et tout ce qui lit la partie passe par cette fonction.
    // av : pas encore versée au serveur ; la page du parcours l'envoie dès qu'elle l'ouvre (index.html, verser), sans attendre le prochain coup
    const p=ON?profilLocal():null,me=p&&!p.anon?p.id:null;
    if(me&&!g.fin&&fraiche(g)){g.owner=me;g.av=1;try{localStorage.setItem(key,JSON.stringify(g));}catch(e){}return g;}
    try{localStorage.removeItem(key);}catch(e){} // partie invité expirée ; ou finie quand un compte entre : sa copie part par adopter()
  }
  return null;
}

// Une vieille copie n'écrase plus la récente (1er janv., francois : « que personne ne perde ses parties »). Un iPhone remis depuis une sauvegarde, ou l'ancien
// téléphone rouvert, garde parfois une partie plus vieille que celle du serveur ; la dernière arrivée remplaçait tout.
// Chaque envoi porte sa version (une empreinte de son contenu) et celles que ce téléphone connaît : s, la dernière que le serveur a confirmée ; t, celles parties
// depuis sans réponse. Le serveur en garde une autre : il ne change rien et répond « autre ». Alors rien ne se perd (autreVersion) :
// 1. rien de neuf ici (c'est s, ou le serveur a déjà tous ces coups) : le téléphone prend la partie du serveur ; 2. des coups ont été joués ici aussi : les deux parties restent, celle d'ici sous un autre numéro.
const CONNUES='tee.connues';
const connues=()=>{try{return JSON.parse(localStorage.getItem(CONNUES))||{};}catch(e){return {};}};
const setConnues=o=>{try{localStorage.setItem(CONNUES,JSON.stringify(o));}catch(e){}};
const partiesIci=()=>{const l=[];try{for(const k of Object.keys(localStorage))if(k.endsWith('.partie.v1')){const g=JSON.parse(localStorage.getItem(k));if(g)l.push([k,g]);}}catch(e){}return l;};
function empreinte(p,c){let a=0xdeadbeef,b=0x41c6ce57;const s=JSON.stringify([p,c]);
  for(let i=0;i<s.length;i++){const x=s.charCodeAt(i);a=Math.imul(a^x,2654435761);b=Math.imul(b^x,1597334677);}
  a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);
  return (4294967296*(2097151&b)+(a>>>0)).toString(36);}
// le serveur a rangé cette version ; les parties qui ne sont plus dans ce téléphone n'ont plus besoin de leur ligne
function confirmer(id,v){const o=connues(),la=new Set([...partiesIci().map(([,g])=>g.id),...Object.keys(enAttente())]);
  for(const k in o)if(!la.has(k))delete o[k];o[id]={s:v,t:[]};setConnues(o);}
export const SORTE={coup:'',trou:'',penalite:'p',perdu:'x',drop:'d',originale:'q',provisoire:'v'}; // genre d'un coup au serveur → dans le téléphone
// la partie du serveur, telle que le téléphone la garde. ll : ses coups sont encore en longitude et latitude, la page du parcours les met en mètres (index.html, load)
function duServeur(g,p,c){
  const shots={},done={},strokes={},dep={},nh=p.scores?.length||18,o=Array.from({length:g.nb||nh},(_,i)=>(p.trou_debut-1+i)%nh+1);
  for(const x of c){(shots[x.trou]=shots[x.trou]||[]).push([x.lon,x.lat,SORTE[x.genre]||'',x.club,Date.parse(x.joue_le),x.sur_place==null?null:+x.sur_place,x.precision_m??null,x.cle??null,x.motif??null]);if(x.genre==='trou')done[x.trou]=true;
    if(x.depart_lat!=null)dep[x.trou]=[x.depart_lon,x.depart_lat,x.depart_precision_m??null];}
  for(const n in shots)strokes[n]=shots[n].filter(e=>e[2]!=='d').length;
  return {...g,start:p.trou_debut,i:Math.max(0,o.findLastIndex(n=>shots[n])),shots,done,strokes,dep,drop:null,tee:p.depart||g.tee,par:p.par||g.par,carte:p.carte||g.carte,app:p.app||g.app,fin:null,vu:Date.parse(p.maj),parti:1,ll:1};}
const dire=d=>{dispatchEvent(new CustomEvent('tee:partie',{detail:d}));dispatchEvent(new Event('tee:accueil'));};
// prend la partie du serveur à la place de celle d'ici, sauf si celle-ci a du neuf (neuve, à qui on montre les coups du serveur). Rend vrai si c'est réglé.
async function prendre(c,id,neuve){
  const r=await c.from('parties').select('id,depart,trou_debut,fin,scores,maj,version,par,carte,app').eq('id',id).maybeSingle();if(r.error)throw r.error;if(!r.data)return true; // effacée entre-temps : rien à prendre
  const q=await c.from('coups').select('trou,numero,genre,lat,lon,club,joue_le,sur_place,precision_m,depart_lat,depart_lon,depart_precision_m,cle,motif').eq('partie',id).order('trou').order('numero');if(q.error)throw q.error;
  if(neuve(q.data))return false;
  const att=enAttente();if(att[id]){delete att[id];setEnAttente(att);}
  for(const [k,g] of partiesIci())if(g.id===id)r.data.fin?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(duServeur(g,r.data,q.data)));
  confirmer(id,r.data.version);dire({id,finie:!!r.data.fin});return true;}
async function autreVersion(c,id){
  const la=(x,l)=>l.some(y=>y.trou===x.trou&&y.lat===x.lat&&y.lon===x.lon&&(!x.joue_le||Date.parse(y.joue_le)===Date.parse(x.joue_le)));
  if(await prendre(c,id,l=>{const e=enAttente()[id];return !!e&&empreinte(e.p,e.c)!==connues()[id]?.s&&!e.c.every(x=>la(x,l));}))return;
  const o=enAttente(),e=o[id],n=crypto.randomUUID();delete o[id];o[n]={...e,p:{...e.p,id:n}};setEnAttente(o);
  for(const [k,g] of partiesIci())if(g.id===id)localStorage.setItem(k,JSON.stringify({...g,id:n}));
  dire({id,nouveau:n});}
// La partie en cours a-t-elle continué sur un autre téléphone ? On le demande à l'ouverture et au retour dans l'app, avant que le joueur ne reparte d'une vieille copie.
let vuA=0,quiA=null;
async function verifier(){
  const me=joueurConnecte();if(!me||navigator.onLine===false||me===quiA&&Date.now()-vuA<5*60e3)return;
  const sues=connues(),l=partiesIci().map(([,g])=>g).filter(g=>g.owner===me&&!g.fin&&sues[g.id]?.s);if(!l.length)return;
  vuA=Date.now();quiA=me;
  try{const c=await client(),r=await c.from('parties').select('id,version').in('id',l.map(g=>g.id));if(r.error)throw r.error;
    for(const {id,version} of r.data){const neuve=()=>!!enAttente()[id]||connues()[id]?.s!==sues[id].s;if(version&&version!==sues[id].s&&!neuve())await prendre(c,id,neuve);}
  }catch(e){vuA=0;console.warn('partie ailleurs',e);}}

// range la dernière version de la partie et programme l'envoi
export function ranger(partie,coups){
  const me=joueurConnecte();if(!me)return;
  const o=enAttente();o[partie.id]={owner:me,p:partie,c:coups};setEnAttente(o);
  clearTimeout(timer);timer=setTimeout(envoyer,2500);
}

export async function envoyer(){
  clearTimeout(timer);
  const me=joueurConnecte();if(!me||running)return;
  if(navigator.onLine===false)return;
  const mine=aEnvoyer(me),mortes=aEffacer(me);if(!mine.length&&!mortes.length)return;
  running=true;let echec=false;
  try{
    const c=await client();
    if(mortes.length){const {error}=await c.from('parties').delete().in('id',mortes);
      if(!error){const o=effacees();for(const id of mortes)delete o[id];setEffacees(o);}
      else if(refus(error)){echec=true;console.warn('effacer partie',error);}else throw error;}
    for(const [id,e] of mine){
      const v=empreinte(e.p,e.c),k=connues(),q=k[id]||{t:[]},su=[q.s,...q.t].filter(Boolean);
      if(!q.t.includes(v))q.t=[...q.t,v].slice(-20);k[id]=q;setConnues(k); // noté avant de partir : si la réponse se perd, le serveur a peut-être déjà cette version
      const envoi={...e.p,version:v,connues:su},{data,error}=await c.rpc('enregistrer_partie',{p:envoi,c:e.c});
      if(error){echec=true;console.warn('envoi partie',error);
        if(refus(error))continue; // cette partie-là est refusée : les suivantes partent quand même
        break;} // pas de réponse, ou serveur en panne : inutile d'insister
      if(data==='autre'){await autreVersion(c,id);continue;}
      confirmer(id,v);
      const o=enAttente();if(o[id]&&JSON.stringify(o[id].p)===JSON.stringify(e.p)&&JSON.stringify(o[id].c)===JSON.stringify(e.c))delete o[id];setEnAttente(o);
    }
  }catch(err){echec=true;console.warn('envoi partie',err);}
  running=false;
  dispatchEvent(new CustomEvent('tee:envoi'));
  if(!echec)essais=0;
  const qui=joueurConnecte();
  if(qui&&(aEnvoyer(qui).length||aEffacer(qui).length)){clearTimeout(timer);
    timer=echec?setTimeout(()=>{essais++;envoyer();},RELANCE[Math.min(essais,2)]*60e3):setTimeout(envoyer,2500);} // sans échec : une partie a changé pendant l'envoi
}

// autres relances : retour du réseau, retour dans l'app, connexion au compte
addEventListener('online',()=>envoyer());
addEventListener('tee:compte',()=>{adopter();envoyer();verifier();});
document.addEventListener('visibilitychange',()=>{envoyer();if(!document.hidden)verifier();});
setTimeout(()=>{adopter();envoyer();verifier();},4000);
