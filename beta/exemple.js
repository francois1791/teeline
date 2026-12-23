// Tee Line : l'exemple de la page Statistiques. Tant qu'un joueur n'a aucune partie, « Voir un exemple » remplit la page d'une saison tirée au
// hasard : un joueur inventé, avec son niveau, ses clubs, son côté faible et ses progrès. À chaque tirage, un autre joueur.
// Ses balles tombent sur les vraies cartes, puis passent par les mêmes calculs qu'une vraie partie (statistiques.js).
// Rien n'est enregistré ni envoyé : tout reste en mémoire, et membre.js l'oublie dès qu'on quitte la page.
import {geo,partie,lie,dist,repere,avance,longueur} from './statistiques.js';

const GOLFS=['phare','chiberta']; // deux dix-huit trous que l'app a toujours avec elle, même sans réseau
const R=Math.random,entre=(a,b)=>a+(b-a)*R();
const cloche=()=>{let s=-3;for(let i=0;i<6;i++)s+=R();return s*1.414;}; // autour de zéro, deux fois sur trois entre -1 et 1
const CLUBS=[['DR',1],['B3',.91],['H4',.82],['F5',.76],['F6',.71],['F7',.66],['F8',.6],['F9',.55],['PW',.49],['GW',.42],['SW',.34]]; // la part du drive que fait chaque club

// le joueur : n = ses coups au-dessus du par quand l'app l'a connu, gagne = ce qu'il a gagné depuis, cote = là où partent ses balles (- à gauche, + à droite)
function joueur(){const n=entre(10,25);return {n,gagne:entre(3,8),drive:240-n*2+cloche()*6,cote:cloche()*5,court:entre(.01,.05),depart:n<14?'white':'yellow'};}

/* un trou, joué par j un jour où il vaut n : la liste des coups, comme l'app les enregistre pendant une partie */
function jouer(g,h,j,n){
  const pin=h.pin,L=[h.tees[j.depart]||h.p[0],...h.p.slice(1)],long=longueur(L),E=[];let pos=L[0];
  const note=(p,genre='coup',club=null)=>{E.push({genre,club,p,m:genre==='coup'||genre==='trou'?dist(pos,p):null});pos=p;};
  const club=(d,i)=>CLUBS.slice(i).reduce((a,c)=>Math.abs(c[1]*j.drive-d)<Math.abs(a[1]*j.drive-d)?c:a),rate=(p,a)=>R()<(.03+n*.005)*p?entre(a,.8):1; // une balle mal touchée de temps en temps
  // dans l'eau, ou perdue loin du trou : une pénalité, puis la balle revient au bord
  const penalite=q=>{const {q:c,u,o}=repere(L,q);if(lie(g,q)!=='water'&&(Math.abs(o)<32||R()<.35))return;
    note(q,'penalite');const bord=[14,8,0,-8,-14].map(x=>[c[0]-u[1]*x*Math.sign(o),c[1]+u[0]*x*Math.sign(o)]).find(p=>lie(g,p)!=='water');note(bord||avance(L,repere(L,q).s-25),'drop');};
  for(let k=0;k<8;k++){
    const ds=dist(pos,pin),s=repere(L,pos).s,reste=long-s;if(ds<=40||lie(g,pos)==='green')break;
    const loin=j.drive*(k?.91:1);let q,c;
    if(k===0&&h.par>3||reste>loin*1.03){ // le long du trou ; un par 4 court se joue avec un club qui laisse une vraie approche
      c=club(Math.min(loin,Math.max(reste-70,reste*.55)),k?1:0);const v=c[1]*j.drive*(1+cloche()*.045)*rate(1,.3),a=avance(L,s+v),u=repere(L,a).u,o=k?j.cote*.5+cloche()*v*(.045+n*.0026):j.cote+cloche()*(11+n*.72);
      q=[a[0]-u[1]*o,a[1]+u[0]*o];}
    else{ // l'approche, droit sur le drapeau
      c=club(ds,1);const u=[(pin[0]-pos[0])/ds,(pin[1]-pos[1])/ds],v=ds*(1-j.court+cloche()*(.055+n*.0036))*rate(.5,.55),o=j.cote*.3+cloche()*ds*(.04+n*.003);
      q=[pos[0]+u[0]*v-u[1]*o,pos[1]+u[1]*v+u[0]*o];}
    note(q,'coup',c[0]);penalite(q);}
  for(let k=0;k<4&&lie(g,pos)!=='green';k++){ // le petit jeu : près du drapeau, ou trop court
    const d=dist(pos,pin),a=entre(0,6.283);let r=.8+Math.abs(cloche())*(1.4+d*.11+n*.06),q=null;
    if(R()<.07+n*.009){const t=entre(.4,.75);q=[pos[0]+(pin[0]-pos[0])*t,pos[1]+(pin[1]-pos[1])*t];}
    else for(let i=0;i<7;i++,r*=.6){q=[pin[0]+Math.cos(a)*r,pin[1]+Math.sin(a)*r];if(lie(g,q)==='green')break;}
    note(q,'coup',d>12&&R()<.75?'SW':'PW');}
  for(let k=0;k<3;k++){ // les putts : plus on est loin, moins ça rentre
    const d=dist(pos,pin);if(R()<Math.exp(-Math.max(0,d-.4)/(2.8-n*.045)))break;
    const r=Math.min(d*.6,.5+Math.abs(cloche())*(.2+d*.1)),a=entre(0,6.283);note([pin[0]+Math.cos(a)*r,pin[1]+Math.sin(a)*r],'coup','PT');}
  note(pin,'trou','PT');return E;}

/* une saison : de quatorze à vingt et une parties, de la plus ancienne à la plus récente. Rejette si aucune carte n'a pu être lue. */
export async function exemple(){
  const G=(await Promise.allSettled(GOLFS.map(geo))).map((r,i)=>r.value&&[GOLFS[i],r.value]).filter(Boolean);if(!G.length)throw Error('cartes');
  if(R()<.5)G.reverse(); // le premier est celui où il joue le plus
  const j=joueur(),nb=14+Math.floor(R()*8),demi=[1,2].map(()=>1+Math.floor(R()*(nb-2))),D=[],P=[]; // demi : une ou deux parties de neuf trous
  for(let k=0,j0=entre(1,6);k<nb;k++,j0+=entre(5,19)){const d=new Date(Date.now()-j0*864e5);d.setHours(8+Math.floor(R()*7),6*Math.floor(R()*10),0,0);D.unshift(+d);}
  for(const [k,t0] of D.entries()){
    const [cid,g]=G[k===nb-2||R()>.68?G.length-1:0],n=j.n-j.gagne*k/(nb-1)+cloche()*1.6,H=Object.values(g.holes).sort((a,b)=>a.n-b.n),scores=H.map(()=>null),coups=[],duree=entre(12,14)*6e4;
    for(const [i0,h] of (demi.includes(k)?H.slice(0,9):H).entries()){const E=jouer(g,h,j,Math.max(2,n)*(.86+i0*.018)); // la fatigue : un peu moins précis à la fin
      scores[h.n-1]=E.filter(e=>e.genre!=='drop').length;
      E.forEach((e,i)=>coups.push({trou:h.n,numero:i+1,genre:e.genre,club:e.club,metres:e.m==null?null:Math.round(e.m),lat:g.proj.lat0-e.p[1]/g.proj.my,lon:g.proj.lon0+e.p[0]/g.proj.mx,joue_le:new Date(t0+duree*(i0+.14+.72*(i+1)/E.length)).toISOString()}));}
    const F=scores.filter(s=>s!=null),l={id:`00000000-0000-4000-8000-${String(k+1).padStart(12,'0')}`,parcours:cid,depart:j.depart,trou_debut:1,debut:new Date(t0).toISOString(),fin:new Date(t0+F.length*duree).toISOString(),total:F.reduce((a,b)=>a+b,0),trous:F.length,scores};
    P.push({...await partie(l,coups,true),attente:false,exemple:true});}
  return P;}
