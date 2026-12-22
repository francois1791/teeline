// Tee Line : catalogue des clubs et petites mémoires partagées du téléphone.
// [code, nom, gros texte sur le rond, petite légende]
export const CLUBS=[
  ['DR','Driver','Dr','driver'],
  ['B3',tt('Bois 3'),ttc('club','B3'),'bois'],['B5',tt('Bois 5'),ttc('club','B5'),'bois'],['B7',tt('Bois 7'),ttc('club','B7'),'bois'],
  ['H3',tt('Hybride 3'),ttc('club','H3'),'hybride'],['H4',tt('Hybride 4'),ttc('club','H4'),'hybride'],['H5',tt('Hybride 5'),ttc('club','H5'),'hybride'],
  ['F4',tt('Fer 4'),'4','fer'],['F5',tt('Fer 5'),'5','fer'],['F6',tt('Fer 6'),'6','fer'],
  ['F7',tt('Fer 7'),'7','fer'],['F8',tt('Fer 8'),'8','fer'],['F9',tt('Fer 9'),'9','fer'],
  ['PW','Pitching wedge','PW','wedge'],['GW','Gap wedge','GW','wedge'],['SW','Sand wedge','SW','wedge'],['LW','Lob wedge','LW','wedge'],
  ['PT','Putter','Pt','putter']];
export const CLUB=Object.fromEntries(CLUBS.map(c=>[c[0],{code:c[0],nom:c[1],gros:c[2],leg:c[3]}]));
// abrégé pour les étiquettes : « F7 », « Dr », « Pt »
const ABR={B3:ttc('club','B3'),B5:ttc('club','B5'),B7:ttc('club','B7'),H3:ttc('club','H3'),H4:ttc('club','H4'),H5:ttc('club','H5'),F4:ttc('club','F4'),F5:ttc('club','F5'),F6:ttc('club','F6'),F7:ttc('club','F7'),F8:ttc('club','F8'),F9:ttc('club','F9')};
export const court=c=>c==='DR'?'Dr':c==='PT'?'Pt':ABR[c]||c;

// profil gardé dans le téléphone, pour savoir hors ligne qui joue et son type de compte
const PK='tee.profil';
export function profilLocal(){try{return JSON.parse(localStorage.getItem(PK))||null;}catch(e){return null;}}
export function setProfilLocal(p){try{p?localStorage.setItem(PK,JSON.stringify(p)):localStorage.removeItem(PK);}catch(e){}}
// niveaux : invité (pas de compte) < membre (gratuit) < abonné ; master et VIP contributeur ont tout ce qu'a l'abonné
export const estAbonne=p=>!!p&&(['abonne','master'].includes(p.type)||!!p.vip);
// choix du club : abonnés (master et VIP compris)
export const peutChoisirClub=estAbonne;

// le sac : les clubs qu'on a, gardés dans ce téléphone (tee.sac) ; sans choix, tous
export function monSac(){let l=null;try{l=JSON.parse(localStorage.getItem('tee.sac'));}catch(e){}const S=CLUBS.map(c=>c[0]);l=Array.isArray(l)?S.filter(k=>l.includes(k)):[];return l.length?l:S;}
export function choisirSac(l){try{l.length<CLUBS.length?localStorage.setItem('tee.sac',JSON.stringify(l)):localStorage.removeItem('tee.sac');}catch(e){}}

// parties en attente d'envoi (hors ligne) : { id: {owner, p, c} }
export const ENVOI='tee.envoi.v1';
export function enAttente(){try{return JSON.parse(localStorage.getItem(ENVOI))||{};}catch(e){return {};}}
export function setEnAttente(o){try{localStorage.setItem(ENVOI,JSON.stringify(o));}catch(e){}}

// mini illustration de la famille du club : couleurs de matière en pastel papier (viewBox 48)
// [forme de la tête, attache du manche x, y, haut du manche x]
const TETE={
  driver:['M7 33C7 25 15 21 25 22L35 24C40 25 41 31 38 34C33 39 13 40 7 33Z',35,24],
  bois:['M10 35C10 30 16 27 24 28L34 29C38 30 38 35 35 37C31 39 14 40 10 35Z',34,29],
  hybride:['M11 36C11 32 15 30 22 30L35 30C38 31 38 36 35 38L14 39C12 39 11 38 11 36Z',35,30],
  fer:['M10 33L34 28L38 30L37 39L12 41C9 41 9 38 10 33Z',35,28.6],
  wedge:['M10 29L33 23L37 26L36 39L13 41C9 41 9 36 10 29Z',34,23.5],
  putter:['M8 35L40 35L40 41L8 41Z',24,35,30]};
// carbone, vert anglais, bleu acier, chrome, bronze, orange Tee Line (adoucis)
const MATIERE={driver:'#5b5850',bois:'#8fae94',hybride:'#9cb3cc',fer:'#c9cdd1',wedge:'#d8b48c',putter:'#f0a083'};
export function dessinClub(code){const f=CLUB[code]?.leg||'fer',[d,hx,hy,tx]=TETE[f];
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M${hx} ${hy}L${tx||44} 4" stroke="#a49d8c" stroke-width="2.4" stroke-linecap="round"/><path d="${d}" fill="${MATIERE[f]}" stroke="#2b2a26" stroke-width="1.3" stroke-linejoin="round"/></svg>`;}
export const matiere=code=>MATIERE[CLUB[code]?.leg||'fer'];
