// Tee Line · les textes de la vitrine, en cinq langues, et le choix de la langue.
// La page est écrite en français dans index.html (à la racine) ; ce script, chargé en tête, remplace les textes pour les autres langues.
// Le choix se fait comme dans l'app et sur les pages d'information (langue.js) : le choix gardé dans le navigateur (« tee.langue »),
// sinon la première langue du téléphone que la vitrine connaît, sinon l'anglais.
(()=>{
const TEXTES={
fr:{h1:'Le GPS de golf dessiné comme une carte.',film:'Un parcours de golf se dessine trou par trou, un trou se joue, puis tous les départs s’y posent.',langue:'Langue',infos:'Informations',
  ph:[['Repérer','Le parcours entier, trou par trou.'],['Jouer','La distance au drapeau, d’un regard.'],['Analyser','Chaque coup retrouvé sur la carte.']],
  store:'Bientôt sur l’App Store',plus:'Plus de 300 parcours',le:['Confidentialité','Conditions','Mentions légales','Crédits'],carte:'Carte',
  mots:{trous:'trous',parcours:'Le parcours',longueur:'Longueur',drapeau:'Au drapeau',trou:'Trou 15 · Par 4',coups:['1 coup','2 coups','3 coups'],fairway:'Fairway',acote:'À côté'}},
en:{h1:'The golf GPS drawn like a map.',film:'A golf course is drawn hole by hole, one hole is played, then every tee shot lands on it.',langue:'Language',infos:'Information',
  ph:[['Explore','The whole course, hole by hole.'],['Play','The distance to the pin, at a glance.'],['Analyse','Every shot, back on the map.']],
  store:'Coming soon to the App Store',plus:'Over 300 courses',le:['Privacy','Terms','Legal notice','Credits'],carte:'Map',
  mots:{trous:'holes',parcours:'The course',longueur:'Length',drapeau:'To the pin',trou:'Hole 15 · Par 4',coups:['1 shot','2 shots','3 shots'],fairway:'Fairway',acote:'Missed'}},
de:{h1:'Das Golf-GPS, gezeichnet wie eine Karte.',film:'Ein Golfplatz wird Loch für Loch gezeichnet, ein Loch wird gespielt, dann landen alle Abschläge darauf.',langue:'Sprache',infos:'Informationen',
  ph:[['Erkunden','Der ganze Platz, Loch für Loch.'],['Spielen','Die Distanz zur Fahne, auf einen Blick.'],['Auswerten','Jeder Schlag, zurück auf der Karte.']],
  store:'Bald im App Store',plus:'Über 300 Plätze',le:['Datenschutz','Bedingungen','Impressum','Credits'],carte:'Karte',
  mots:{trous:'Löcher',parcours:'Der Platz',longueur:'Länge',drapeau:'Zur Fahne',trou:'Loch 15 · Par 4',coups:['1 Schlag','2 Schläge','3 Schläge'],fairway:'Fairway',acote:'Daneben'}},
es:{h1:'El GPS de golf dibujado como un mapa.',film:'Un campo de golf se dibuja hoyo a hoyo, se juega un hoyo y después caen en él todos los golpes de salida.',langue:'Idioma',infos:'Información',
  ph:[['Explorar','El campo entero, hoyo a hoyo.'],['Jugar','La distancia a la bandera, de un vistazo.'],['Analizar','Cada golpe, de nuevo en el mapa.']],
  store:'Próximamente en el App Store',plus:'Más de 300 campos',le:['Privacidad','Condiciones','Aviso legal','Créditos'],carte:'Mapa',
  mots:{trous:'hoyos',parcours:'El campo',longueur:'Longitud',drapeau:'A la bandera',trou:'Hoyo 15 · Par 4',coups:['1 golpe','2 golpes','3 golpes'],fairway:'Calle',acote:'Fuera'}},
it:{h1:'Il GPS da golf disegnato come una mappa.',film:'Un campo da golf si disegna buca per buca, si gioca una buca, poi vi si posano tutti i colpi di partenza.',langue:'Lingua',infos:'Informazioni',
  ph:[['Esplorare','Il campo intero, buca per buca.'],['Giocare','La distanza dalla bandiera, a colpo d’occhio.'],['Analizzare','Ogni colpo ritrovato sulla mappa.']],
  store:'Presto sull’App Store',plus:'Più di 300 campi',le:['Privacy','Condizioni','Note legali','Crediti'],carte:'Mappa',
  mots:{trous:'buche',parcours:'Il campo',longueur:'Lunghezza',drapeau:'Alla bandiera',trou:'Buca 15 · Par 4',coups:['1 colpo','2 colpi','3 colpi'],fairway:'Fairway',acote:'Fuori'}}};

const CLE='tee.langue',$=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const garder=c=>{try{localStorage.setItem(CLE,c);}catch(e){}};
let choix=''; // la langue choisie à la main, s'il y en a une
try{const g=localStorage.getItem(CLE);if(TEXTES[g])choix=g;}catch(e){}
const voulue=new URLSearchParams(location.search).get('langue');if(TEXTES[voulue]){choix=voulue;garder(voulue);}
const duTelephone=()=>{const L=[...(navigator.languages||[]),navigator.language].filter(Boolean).map(l=>String(l).toLowerCase().split(/[-_]/)[0]);return L.length?L.find(l=>TEXTES[l])||'en':'fr';};

const V=window.vitrine={mots:TEXTES.fr.mots,poser(c){const t=TEXTES[c];V.mots=t.mots;document.documentElement.lang=c;
  $('h1').textContent=t.h1;$('.film').setAttribute('aria-label',t.film);$('.lg').setAttribute('aria-label',t.langue);$('.le').setAttribute('aria-label',t.infos);
  $$('.ph button').forEach((b,i)=>{b.querySelector('b').textContent=t.ph[i][0];b.querySelector('i').textContent=t.ph[i][1];});
  $$('.st b,.ann b').forEach(b=>{b.textContent=t.store;});$$('.st span,.ann span').forEach(b=>{b.textContent=t.plus;});$('.ca span').textContent=t.carte;
  // les pages d'information s'ouvrent dans la langue choisie ici
  $$('.le a').forEach((a,i)=>{a.textContent=t.le[i];});$$('.le a,.ca').forEach(a=>{a.href=a.getAttribute('href').split('?')[0]+(choix?'?langue='+choix:'');});
  $$('.lg a').forEach(a=>{if(a.lang===c)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});
  dispatchEvent(new Event('vitrine:langue'));},
 // appelé au bas de la page, avant le premier affichage
 ouvrir(){V.poser(choix||duTelephone());
  $('.lg').addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();choix=a.lang;garder(choix);V.poser(choix);});}};
})();
