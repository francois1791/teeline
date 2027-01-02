// Tee Line : l'ouverture de l'app (lot 172, 27 déc.). Ce qui ne vaut que le temps d'une ouverture est noté dans la mémoire de l'onglet, et s'oublie à la suivante :
//   tee.lance    la bienvenue a eu sa réponse, ou ne viendra pas cette fois (compte.js)
//   tee.quitte   une partie vient d'être abandonnée ou terminée : l'accueil ne propose plus « Jouer » (francois : il revient « la prochaine fois que le joueur réouvre l'application »)
//   tee.geo      le téléphone a déjà posé sa question sur la position
//   tee.annonce  « mets l'app à jour » a été dit (annonce.js)
//   tee.pos      où était le joueur, et à quelle heure : au bout de 30 minutes, elle ne sert plus
// Une ouverture, c'est une page neuve (cette mémoire est vide), l'accueil que le joueur recharge, un onglet que le navigateur avait gardé et rouvre, ou l'app retrouvée après une absence (en bas).
// Quand c'est l'app qui se recharge (retour d'un parcours, langue choisie, page d'information dans l'app iPhone), elle le dit d'abord (teeSuite, index.html) : ce n'en est pas une.
const lis=k=>{try{return sessionStorage.getItem(k);}catch(e){return null;}},note=(k,v='1')=>{try{v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v);}catch(e){}};
const LONGUE=30*60e3; // une absence qui compte comme une fermeture, même si le téléphone a gardé l'app ouverte
{const suite=lis('tee.suite');note('tee.suite',null);if(!suite&&!/[?&]golf=/.test(location.search))for(const k of ['tee.lance','tee.quitte','tee.geo','tee.annonce'])note(k,null);}

// la bienvenue. Sans mémoire d'onglet, elle ne vient qu'une fois, au tout premier lancement
export const lancement=()=>{try{return !sessionStorage.getItem('tee.lance');}catch(e){try{return !localStorage.getItem('tee.bienvenue');}catch(x){return false;}}};
export const lance=()=>note('tee.lance');
// une partie abandonnée ou terminée
export const quitter=()=>note('tee.quitte'),quittee=()=>!!lis('tee.quitte');
// la position : [latitude, longitude, heure], ou null ; et la question du téléphone, posée une seule fois (demandee la note, et dit si elle l'était déjà)
export const position=()=>{try{const p=JSON.parse(lis('tee.pos'));return p&&Date.now()-p[2]<LONGUE?p:null;}catch(e){return null;}},garderPosition=p=>note('tee.pos',p&&JSON.stringify(p));
export const demandee=()=>{const d=!!lis('tee.geo');note('tee.geo');return d;};

/* Le retour dans l'app. Y revenir, même vite, c'est la rouvrir : « Jouer » est de nouveau sur l'accueil (2 secondes : un aller et retour par erreur ne compte pas).
   Au bout de 30 minutes, l'accueil repart du début : la bienvenue sans compte, la question de la position, et la nouvelle version s'il y en a une.
   tee:retour : l'accueil relit la position et se met à jour (index.html). */
const $=id=>document.getElementById(id);
let parti=0;
const retour=rouverte=>{const d=parti?Date.now()-parti:0,longue=d>LONGUE,ici=!$('pick').hidden;parti=0;
  if(longue||ici&&(rouverte||d>2000))note('tee.quitte',null);
  if(longue){note('tee.geo',null);
    if(ici&&!$('pick').matches('.all,.busy')&&$('acc').hidden&&$('cfm').hidden&&(window.Capacitor?.isNativePlatform?.()||navigator.onLine!==false)){note('tee.suite',null);location.reload();return;}} // dans un navigateur sans réseau, la page pourrait ne pas revenir
  dispatchEvent(new Event('tee:retour'));};
document.addEventListener('visibilitychange',()=>{if(document.hidden)parti=Date.now();else retour(false);});
document.addEventListener('resume',()=>retour(true)); // l'app iPhone (Capacitor) le dit elle-même quand on la rouvre
