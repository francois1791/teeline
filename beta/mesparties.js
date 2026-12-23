// Tee Line : une partie, trou par trou : les coups et leurs clubs. S'ouvre depuis l'espace membre (membre.js, « Voir les coups »).
// Toucher un trou le rejoue sur la carte ; la partie se supprime ici. Les parties sont lues dans statistiques.js.
import {ON,client} from './compte.js';
import {court,matiere} from './clubs.js';
import {PARCOURS,nomParcours} from './parcours.js';
import {chargerUne} from './statistiques.js';
import {effacerPlusTard} from './parties.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let voulue='',cur=null,erreur='',supp=0; // la partie demandée, celle qui est lue ; supp : 1 la question, 2 en cours
const ecart=x=>x===0?'par':(x>0?'+':'')+x;
const jourC=d=>new Date(d).toLocaleDateString(TeeL.loc,{day:'numeric',month:'short'});
// symbole du score : rond birdie, double rond eagle, carré bogey, double carré au-delà
const symb=(s,p,fini)=>{if(!fini)return `<span class="mpS">${s||'·'}</span>`;const x=s-p;return `<span class="mpS ${x<=-2?'e':x===-1?'b':x===1?'o':x>=2?'d':''}">${s}</span>`;};
function pastille(c){
  const m=c.metres!=null?`${window.TeeU?TeeU.n(c.metres):c.metres}`:'';
  if(c.genre==='penalite')return `<span class="mpC"><span class="mpP pen">+1</span><small>${tt('pén.')}</small></span>`;
  if(c.genre==='drop')return `<span class="mpC"><span class="mpP drop">D</span><small>${tt('drop')}</small></span>`;
  if(c.genre==='perdu')return `<span class="mpC"><span class="mpP lost">✕</span><small>${m||tt('perdue')}</small></span>`;
  if(c.club)return `<span class="mpC"><span class="mpP"><b>${esc(court(c.club))}</b><u style="background:${matiere(c.club)}"></u></span><small>${m}</small></span>`;
  return `<span class="mpC"><span class="mpP nu"><i></i></span><small>${m}</small></span>`;}
function detail(p){
  const par=PARCOURS[p.cid]?.par||[],n=p.finis.length,parTrou={};for(const c of p.coups)(parTrou[c.trou]=parTrou[c.trou]||[]).push(c);
  const rows=p.ordre.filter(k=>parTrou[k]).map(k=>{const l=parTrou[k].sort((a,b)=>a.numero-b.numero),fini=l.some(c=>c.genre==='trou'),s=l.filter(c=>c.genre!=='drop').length;
      const r=`<b class="mpN">${k}</b>${symb(s,par[k-1],fini)}<span class="mpChain">${l.map(pastille).join('')}</span>`;
      return p.exemple?`<div class="mpRow">${r}</div>`:`<button class="mpRow" data-trou="${k}" aria-label="${tt('Revoir le trou {0} sur la carte',k)}">${r}</button>`;}).join('')
      ||`<p class="mpVide">${tt('Aucun coup enregistré dans cette partie.')}</p>`;
  return `<div class="mpSum"><em>${n?p.s:(p.total??0)}</em>${n?`<span class="mpDv${p.e<0?' u':p.e>0?' o':''}">${ecart(p.e)}</span>`:''}${p.enCours?`<small>${ttn(n,'{n} trou · en cours','{n} trous · en cours')}</small>`:''}</div>
  <div class="mpRows">${rows}</div>
  ${p.exemple?'':`<div class="mpDel">${supp===1?`<p>${tt('La partie, ses coups et ses statistiques seront effacés.')}</p><div><button id="mpDelNo" class="mpDelB">${tt('Annuler')}</button><button id="mpDelOk" class="mpDelB d">${tt('Supprimer')}</button></div>`
    :supp===2?`<p>${tt('Suppression…')}</p>`:`<button id="mpDelA" class="mpDelA">${tt('Supprimer cette partie')}</button>`}</div>`}`;}
function dessiner(){
  const el=$('mpBody');$('mpT').textContent=cur?nomParcours(cur.cid):'';$('mpSub').textContent=cur?jourC(cur.date)+(cur.exemple?' · '+tt('Exemple'):''):'';
  el.innerHTML=(erreur?`<p class="mpErr" role="status">${esc(erreur)}</p>`:'')+(cur?detail(cur):erreur?'':`<p class="mpVide" role="status" aria-label="${tt('Chargement des coups…')}"><span class="teeFil"><i></i></span></p>`);
  el.querySelectorAll('button.mpRow').forEach(r=>r.onclick=()=>revoir(cur,+r.dataset.trou));
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f;};
  on('mpDelA',()=>{supp=1;dessiner();el.scrollTop=el.scrollHeight;});on('mpDelNo',()=>{supp=0;dessiner();});on('mpDelOk',()=>supprimer(cur));}
// effacer une partie : ses coups partent avec (et donc ses statistiques) ; l'espace membre se met à jour (tee:efface). Rend faux si le serveur n'a pas pu.
export async function effacer(p){
  try{const o=JSON.parse(localStorage.getItem('tee.envoi.v1'))||{};if(o[p.id]){delete o[p.id];localStorage.setItem('tee.envoi.v1',JSON.stringify(o));}}catch(e){}
  try{const c=await client();const {error}=await c.from('parties').delete().eq('id',p.id);if(error)throw error;}
  catch(e){if(!p.attente)return false;effacerPlusTard(p.id);}
  // la partie se jouait encore : sans cela « Reprendre » la ramènerait
  try{for(const k of Object.keys(localStorage))if(k.endsWith('.partie.v1')&&JSON.parse(localStorage.getItem(k))?.id===p.id){localStorage.removeItem(k);dispatchEvent(new Event('tee:accueil'));}}catch(e){}
  dispatchEvent(new CustomEvent('tee:efface',{detail:p.id}));return true;
}
async function supprimer(p){
  supp=2;erreur='';dessiner();const ok=await effacer(p);supp=0;if(cur!==p)return;
  if(ok)fermer();else{erreur=tt('Suppression impossible (pas de réseau ?). Réessaie.');dessiner();$('mpBody').scrollTop=0;}
}
function revoir(p,trou){
  const g=p.ligne;
  try{localStorage.setItem('tee.revoir',JSON.stringify({id:p.id,parcours:p.cid,depart:g.depart,trou_debut:g.trou_debut,debut:g.debut,coups:p.coups}));}catch(e){return;}
  document.body.style.opacity=.6;
  teeGo(`${location.pathname}?golf=${encodeURIComponent(p.cid)}&revoir=${encodeURIComponent(p.id)}&trou=${trou}`);
}
const fermer=()=>{$('mp').hidden=true;voulue='';cur=null;};
export async function ouvrir(id){
  if(!ON||!id)return;
  voulue=id;cur=null;erreur='';supp=0;$('mp').hidden=false;dessiner();$('mpBody').scrollTop=0;
  let p=null;try{p=await chargerUne(id);if(!p)erreur=tt('Cette partie n’existe plus.');}catch(e){erreur=tt('Impossible de lire les coups (pas de réseau ?).');}
  if(voulue!==id)return;cur=p;dessiner();
}
window.TEE_MP=()=>$('mp').hidden?'':voulue; // précédent / suivant (nav.js)
$('mpX').onclick=fermer;
