// Tee Line : parler aux apps déjà installées (1er janv. 2027, demande de francois). Une app posée sur un iPhone ne change plus : si une version a un gros défaut,
// ou si le serveur doit bouger, il faut pouvoir dire au joueur de la mettre à jour.
// À chaque ouverture, l'app lit https://teeline.eu/annonce.json (à la racine du dépôt) :
//   min     la plus petite version qui va bien : le numéro de golf-phare-vNNN (sw.js) au moment où cette app a été construite. Les apps en dessous voient le message. 0 : personne.
//   lien    la page de l'app dans l'App Store (https://apps.apple.com/…). Sans elle, rien ne s'affiche : le bouton ne mènerait nulle part.
//   textes  facultatif, pour dire pourquoi : {"fr":["titre","texte"],"en":[…]}. Une langue absente prend la phrase écrite ici.
// Le message vient une fois par ouverture, sur l'accueil seulement, jamais par-dessus une partie, et se referme toujours (« Plus tard »).
// Fichier à part de la liste des golfs : il doit passer même si c'est elle qui est abîmée. Contrôlé par outils/annonce.mjs.
import {DANS_APP,SITE} from './fichiers.js';
import {version} from './compte.js';

const VUE='tee.annonce'; // déjà dit pendant cette ouverture (effacé par ouverture.js à la suivante)
const $=id=>document.getElementById(id);
const libre=()=>{const p=$('pick');return p&&!p.hidden&&!p.matches('.all,.busy')&&$('acc').hidden&&$('cfm').hidden;};
const dite=()=>{try{return !!sessionStorage.getItem(VUE);}catch(e){return false;}};

async function lireAnnonce(){
  const fin=new AbortController(),t=setTimeout(()=>fin.abort(),10000);
  try{const r=await fetch(SITE+'/annonce.json',{cache:'no-store',signal:fin.signal});return r.ok?await r.json():null;}
  catch(e){return null;}finally{clearTimeout(t);} // pas de réseau : rien à dire, on redemandera à la prochaine ouverture
}
export async function annonce(){
  if(!DANS_APP||dite())return;
  const [a,v]=await Promise.all([lireAnnonce(),version()]),n=+(/golf-phare-v(\d+)/.exec(v)||[])[1];
  if(!a||!n||!(n<a.min)||!/^https:\/\/apps\.apple\.com\//.test(a.lien))return;
  const mots=a.textes&&a.textes[TeeL.langue],[titre,texte]=Array.isArray(mots)&&mots.length===2&&mots.every(x=>typeof x==='string'&&x)?mots
    :[tt('Nouvelle version'),tt('Cette version de Tee Line n’est plus à jour. Fais la mise à jour pour continuer à bien jouer.')];
  const dire=()=>{if(dite()||!libre())return;
    try{sessionStorage.setItem(VUE,'1');}catch(e){}
    for(const m of ['tee:accueil','tee:retour'])removeEventListener(m,plusTard);
    teeConfirme(titre,texte,tt('Mettre à jour'),()=>open(a.lien,'_blank'),true,[tt('Plus tard'),()=>{}]);};
  const plusTard=()=>setTimeout(dire,600); // la bienvenue ou une page vient de se refermer
  for(const m of ['tee:accueil','tee:retour'])addEventListener(m,plusTard);
  dire();
}
