// Tee Line · les textes de la vitrine, en cinq langues, et le choix de la langue.
// La page est écrite en français dans index.html (à la racine) ; ce script, chargé en tête, remplace les textes pour les autres langues.
// Le choix se fait comme dans l'app et sur les pages d'information (langue.js) : le choix gardé dans le navigateur (« tee.langue »),
// sinon la première langue du téléphone que la vitrine connaît, sinon l'anglais.
(()=>{
const TEXTES={
fr:{h1:'Le GPS de golf dessiné comme une carte.',mur:'Tous les parcours de Tee Line dessinés côte à côte. Touche un golf pour l’agrandir.',langue:'Langue',infos:'Informations',
  store:'Bientôt sur l’App Store',plus:'Plus de 300 parcours',le:['Confidentialité','Conditions','Mentions légales','Crédits'],carte:'Carte',
  mots:{trous:'trous',par:'par'}},
en:{h1:'The golf GPS drawn like a map.',mur:'Every Tee Line course drawn side by side. Tap a course to enlarge it.',langue:'Language',infos:'Information',
  store:'Coming soon to the App Store',plus:'Over 300 courses',le:['Privacy','Terms','Legal notice','Credits'],carte:'Map',
  mots:{trous:'holes',par:'par'}},
de:{h1:'Das Golf-GPS, gezeichnet wie eine Karte.',mur:'Alle Plätze von Tee Line nebeneinander gezeichnet. Tippe auf einen Platz, um ihn zu vergrößern.',langue:'Sprache',infos:'Informationen',
  store:'Bald im App Store',plus:'Über 300 Plätze',le:['Datenschutz','Bedingungen','Impressum','Credits'],carte:'Karte',
  mots:{trous:'Löcher',par:'Par'}},
es:{h1:'El GPS de golf dibujado como un mapa.',mur:'Todos los campos de Tee Line dibujados uno al lado del otro. Toca un campo para ampliarlo.',langue:'Idioma',infos:'Información',
  store:'Próximamente en el App Store',plus:'Más de 300 campos',le:['Privacidad','Condiciones','Aviso legal','Créditos'],carte:'Mapa',
  mots:{trous:'hoyos',par:'par'}},
it:{h1:'Il GPS da golf disegnato come una mappa.',mur:'Tutti i campi di Tee Line disegnati uno accanto all’altro. Tocca un campo per ingrandirlo.',langue:'Lingua',infos:'Informazioni',
  store:'Presto sull’App Store',plus:'Più di 300 campi',le:['Privacy','Condizioni','Note legali','Crediti'],carte:'Mappa',
  mots:{trous:'buche',par:'par'}}};

const CLE='tee.langue',$=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const garder=c=>{try{localStorage.setItem(CLE,c);}catch(e){}};
let choix=''; // la langue choisie à la main, s'il y en a une
try{const g=localStorage.getItem(CLE);if(TEXTES[g])choix=g;}catch(e){}
const voulue=new URLSearchParams(location.search).get('langue');if(TEXTES[voulue]){choix=voulue;garder(voulue);}
const duTelephone=()=>{const L=[...(navigator.languages||[]),navigator.language].filter(Boolean).map(l=>String(l).toLowerCase().split(/[-_]/)[0]);return L.length?L.find(l=>TEXTES[l])||'en':'fr';};

const V=window.vitrine={mots:TEXTES.fr.mots,rang:0,poser(c){const t=TEXTES[c];V.mots=t.mots;V.rang=Object.keys(TEXTES).indexOf(c);document.documentElement.lang=c;
  $('h1').textContent=t.h1;$('.mur').setAttribute('aria-label',t.mur);$('.lg').setAttribute('aria-label',t.langue);$('.le').setAttribute('aria-label',t.infos);
  $('.st b').textContent=t.store;$('.st span').textContent=t.plus;$('.ca span').textContent=t.carte;
  // les pages d'information s'ouvrent dans la langue choisie ici
  $$('.le a').forEach((a,i)=>{a.textContent=t.le[i];});$$('.le a,.ca').forEach(a=>{a.href=a.getAttribute('href').split('?')[0]+(choix?'?langue='+choix:'');});
  $$('.lg a').forEach(a=>{if(a.lang===c)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
  dispatchEvent(new Event('vitrine:langue'));},
 // appelé au bas de la page, avant le premier affichage
 ouvrir(){V.poser(choix||duTelephone());
  $('.lg').addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();choix=a.lang;garder(choix);V.poser(choix);});}};
})();
