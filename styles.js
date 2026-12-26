// Les quatre styles de la nouvelle carte (noms validés par François le 19 décembre).
// Le choix reste sur ce téléphone ; on le change dans le menu ··· de la partie, sur l'écran de départ ou en repérage.
export const STYLES=[['sauge',tt('Sauge complet')],['carnet',tt('Carnet de parcours')],
 ['lisere',tt('Liseré aquarelle')],['talus',tt('Talus et lèvres')]].map(([id,nom])=>({id,nom}));
export const STY=Object.fromEntries(STYLES.map(s=>[s.id,s]));
export function styleChoisi(){try{const v=localStorage.getItem('tee.carte');return STY[v]?v:'sauge';}catch(e){return 'sauge';}}
export function choisirStyle(id){if(!STY[id])return;try{localStorage.setItem('tee.carte',id);}catch(e){}dispatchEvent(new CustomEvent('tee:carte',{detail:id}));}
// Le survol au début de chaque trou (green en plan serré, puis descente jusqu'au départ) : activé par défaut, on peut le couper dans Réglages.
export function survolActif(){try{return localStorage.getItem('tee.survol')!=='0';}catch(e){return true;}}
export function choisirSurvol(on){try{localStorage.setItem('tee.survol',on?'1':'0');}catch(e){}}
