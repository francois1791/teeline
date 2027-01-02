// Tee Line : une partie, trou par trou : les coups et leurs clubs. S'ouvre depuis l'espace membre (membre.js, « Voir les coups »).
// Toucher un trou le rejoue sur la carte ; la partie se supprime ici. Les parties sont lues dans statistiques.js.
import {ON,client} from './compte.js';
import {court} from './clubs.js';
import {parDe,nomParcours} from './parcours.js';
import {chargerUne} from './statistiques.js';
import {effacerPlusTard} from './parties.js';
import {donnees,fondScore,sansFond} from './cartepartie.js';
import {calme,sortir,rentrer,RENTRE} from './fil.js';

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
  if(c.genre==='perdu')return `<span class="mpC"><span class="mpP lost">✕</span><small>${m||(c.motif==='hors'?tt('dehors'):tt('perdue'))}</small></span>`;
  if(c.club)return `<span class="mpC"><span class="mpP"><b>${esc(court(c.club))}</b></span><small>${m}</small></span>`;
  return `<span class="mpC nu"><small>${m||'·'}</small></span>`;}
function resume(p){const n=p.finis.length;return `<div class="mpSum"><em>${n?p.s:(p.total??0)}</em>${n?`<span class="mpDv${p.e<0?' u':p.e>0?' o':''}">${ecart(p.e)}</span>`:''}${p.enCours?`<small>${ttn(n,'{n} trou · en cours','{n} trous · en cours')}</small>`:''}</div>`;}
// la partie telle que sa carte à partager la montre ; rien pour l'exemple, une partie en cours, ou un parcours que cette version ne connaît pas
export function carteDe(p){const par=p.par||parDe(p.cid);if(!par.length||p.exemple||p.enCours||!p.finis.length)return null;const S=Object.fromEntries(p.finis.map(x=>[x.n,x.s]));
  return donnees({golf:nomParcours(p.cid),debut:p.date,fin:p.ligne.fin,long:Math.max(0,...p.coups.map(c=>c.metres||0)),trous:par.map((v,i)=>({n:i+1,par:v,s:S[i+1]}))});}
function paysage(){const m=$('mp'),G=cur&&carteDe(cur);if(!G){sansFond(m);return;}
  const pl=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height];};
  fondScore(m,G,()=>{if(m.hidden)return 0;const [,y,,h]=pl($('mpHaut'));return y+h-14;},()=>{const [x,y]=pl($('mpT')),s=$('mpHaut').querySelector('.mpSum'),[a,b,l,h]=pl(s);return [[x,y-6,m.clientWidth-x-24,26,4.5,'h'],[a,b,l*.6,h,4.5,'p']];});}
function detail(p){
  const par=p.par||parDe(p.cid),parTrou={};for(const c of p.coups)(parTrou[c.trou]=parTrou[c.trou]||[]).push(c);
  const rows=p.ordre.filter(k=>parTrou[k]).map(k=>{const l=parTrou[k].sort((a,b)=>a.numero-b.numero),fini=l.some(c=>c.genre==='trou'),s=l.filter(c=>c.genre!=='drop').length;
      const r=`<b class="mpN">${k}</b>${symb(s,par[k-1],fini)}<span class="mpChain">${l.map(pastille).join('')}</span>`;
      return p.exemple?`<div class="mpRow">${r}</div>`:`<button class="mpRow" data-trou="${k}" aria-label="${tt('Revoir le trou {0} sur la carte',k)}">${r}</button>`;}).join('')
      ||`<p class="mpVide">${tt('Aucun coup enregistré dans cette partie.')}</p>`;
  return `<div class="mpRows">${rows}</div>
  ${p.exemple?'':`<div class="mpDel">${supp===1?`<p>${tt('La partie, ses coups et ses statistiques seront effacés.')}</p><div><button id="mpDelNo" class="mpDelB">${tt('Annuler')}</button><button id="mpDelOk" class="mpDelB d">${tt('Supprimer')}</button></div>`
    :supp===2?`<p>${tt('Suppression…')}</p>`:`<button id="mpDelA" class="mpDelA">${tt('Supprimer cette partie')}</button>`}</div>`}`;}
function dessiner(){
  const el=$('mpBody');$('mpT').textContent=cur?nomParcours(cur.cid):'';$('mpSub').textContent=cur?jourC(cur.date)+(cur.exemple?' · '+tt('Exemple'):''):'';
  $('mpHaut').innerHTML=cur?resume(cur):'';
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
  try{localStorage.setItem('tee.revoir',JSON.stringify({id:p.id,parcours:p.cid,depart:g.depart,trou_debut:g.trou_debut,debut:g.debut,par:p.par,coups:p.coups}));}catch(e){return;}
  document.body.style.opacity=.6;
  teeGo(`${location.pathname}?golf=${encodeURIComponent(p.cid)}&revoir=${encodeURIComponent(p.id)}&trou=${trou}`);
}
/* Comme les autres pages : les lignes rentrent dans le trait, puis celles de l'écran suivant en sortent. Les deux fonds sont du même papier, on ne voit que les lignes. */
const vues=E=>[...E].filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.bottom>0&&r.top<innerHeight;});
const coups=()=>vues([...$('mpBody').children].flatMap(e=>e.classList.contains('mpRows')?[...e.children]:[e]));
const statistiques=()=>{const p=$('pickMb');return !$('pick').hidden&&p&&!p.hidden&&RENTRE.pickMb?vues(RENTRE.pickMb()):[];};
RENTRE.mp=()=>[$('mpT'),$('mpSub'),...$('mpHaut').children,...coups()];
let tour=0;
function fermer(){
  const m=$('mp');if(m.hidden||m.classList.contains('part'))return;const n=++tour;
  const fin=X=>{m.hidden=true;m.classList.remove('part');sansFond(m);X.forEach(x=>x.cancel());voulue='';cur=null;};
  if(calme()){fin([]);return;}
  m.classList.add('part'); // elle ne compte plus comme ouverte (nav.js)
  const X=rentrer(RENTRE.mp(),12);setTimeout(()=>{if(n!==tour){X.forEach(x=>x.cancel());return;}fin(X);sortir(statistiques());},Math.max(0,...X.map(x=>x.effect.getComputedTiming().endTime)));
}
export async function ouvrir(id){
  if(!ON||!id)return;
  const m=$('mp');tour++;m.classList.remove('part');voulue=id;cur=null;erreur='';supp=0;const venait=m.hidden;m.hidden=false;sansFond(m);dessiner();$('mpBody').scrollTop=0;
  if(venait&&!calme())sortir([$('mpX')]);
  let p=null;try{p=await chargerUne(id);if(!p)erreur=tt('Cette partie n’existe plus.');}catch(e){erreur=tt('Impossible de lire les coups (pas de réseau ?).');}
  if(voulue!==id)return;cur=p;dessiner();paysage();if(!calme())sortir(RENTRE.mp());
}
window.TEE_MP=()=>$('mp').hidden?'':voulue; // précédent / suivant (nav.js)
$('mpX').onclick=()=>fermer();
