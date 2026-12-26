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
// l'app est gratuite (22 déc.) : tout membre connecté choisit ses clubs ; l'invité (pas de compte, ou connexion anonyme) non
export const peutChoisirClub=p=>!!p&&!p.anon;

// le sac : les clubs qu'on a, gardés dans ce téléphone (tee.sac). Sans choix, quatorze clubs, le maximum de la règle (25 déc., choix de francois ;
// avant, les dix-huit) : tous sauf le bois 7, les hybrides 3 et 5 et le lob wedge. Un toucher dans « Mon sac » en ajoute ou en retire, sans limite.
const HORS_SAC=['B7','H3','H5','LW'];
export function monSac(){let l=null;try{l=JSON.parse(localStorage.getItem('tee.sac'));}catch(e){}const S=CLUBS.map(c=>c[0]);l=Array.isArray(l)?S.filter(k=>l.includes(k)):[];return l.length?l:S.filter(k=>!HORS_SAC.includes(k));}
export function choisirSac(l){try{localStorage.setItem('tee.sac',JSON.stringify(l));}catch(e){}} // toujours écrit : dix-huit clubs choisis ne doivent pas retomber à quatorze

// parties en attente d'envoi (hors ligne) : { id: {owner, p, c} }
export const ENVOI='tee.envoi.v1';
export function enAttente(){try{return JSON.parse(localStorage.getItem(ENVOI))||{};}catch(e){return {};}}
export function setEnAttente(o){try{localStorage.setItem(ENVOI,JSON.stringify(o));}catch(e){}}

