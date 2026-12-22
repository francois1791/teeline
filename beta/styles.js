// Les quatre styles de la nouvelle carte (noms validés par François le 19 décembre).
// Le choix reste sur ce téléphone ; on le change dans le menu ··· de la partie, sur l'écran de départ ou en repérage.
export const STYLES=[['sauge',123,tt('Sauge complet'),tt('par défaut · relief vert sauge')],['carnet',124,tt('Carnet de parcours'),tt('le plus lisible au soleil')],
 ['lisere',204,tt('Liseré aquarelle'),tt('encre verte, liseré de couleur')],['talus',223,tt('Talus et lèvres'),tt('encre seule, talus au trait')]].map(([id,n,nom,desc])=>({id,n,nom,desc}));
export const STY=Object.fromEntries(STYLES.map(s=>[s.id,s]));
export function styleChoisi(){try{const v=localStorage.getItem('tee.carte');return STY[v]?v:'sauge';}catch(e){return 'sauge';}}
export function choisirStyle(id){if(!STY[id])return;try{localStorage.setItem('tee.carte',id);}catch(e){}dispatchEvent(new CustomEvent('tee:carte',{detail:id}));}
// Le survol au début de chaque trou (green en plan serré, puis descente jusqu'au départ) : activé par défaut, on peut le couper dans Réglages.
export function survolActif(){try{return localStorage.getItem('tee.survol')!=='0';}catch(e){return true;}}
export function choisirSurvol(on){try{localStorage.setItem('tee.survol',on?'1':'0');}catch(e){}}
