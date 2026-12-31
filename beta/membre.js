// Tee Line : « Statistiques » (« Espace membre » jusqu'au lot 103), la page du joueur connecté. Une seule page de l'accueil, qu'on fait défiler :
// le score, puis six sujets posés sur le trait (parties, jeu, départs, approches, clubs, trous). Chacun s'ouvre sur place et reste ouvert.
// Une règle partout : toucher une ligne l'ouvre (une partie, une mesure, un club, un trou). Une partie ouverte se revoit au fil des heures (courbe.js).
// Elle s'ouvre comme la liste des parcours : le mot touché remonte le long du trait et devient le titre.
// Les calculs sont dans statistiques.js, la carte de score d'une partie (« Voir les coups ») dans mesparties.js.
// La rubrique Swing (montre) viendra quand on saura quelles mesures elle donne.
import {ON} from './compte.js';
import {profilLocal,CLUB} from './clubs.js';
import {PARCOURS,nomParcours} from './parcours.js';
import {charger,oublier,garderExemple,stats,records,parClub,planTrou,lateral,LARGE,moy} from './statistiques.js';
import {preparer,html as heures,poser} from './courbe.js';
import {ouvrir as ouvrirCarte,PARTAGE} from './cartepartie.js';
import {carteDe} from './mesparties.js';
import {DOUX,calme,attends,sortir,fleche,ouvrirPage,fermerPage,RENTRE} from './fil.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const INK='#2b2a26',MUT='#6b665a',VER='#e4572e',PAP='#ece4d2',FIL='rgba(43,42,38,.18)',PALE='#b7ae99';
const CHB='<svg class="ch" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>';

/* ---------- nombres et dates ---------- */
const rond=(v,d)=>Math.round(v*10**d)/10**d+0;
const FN=[0,1].map(d=>new Intl.NumberFormat(TeeL.loc,{minimumFractionDigits:d,maximumFractionDigits:d})),nf=(v,d=0)=>v==null||isNaN(v)?'–':FN[d].format(rond(v,d));
const sg=(v,d=0)=>{if(v==null||isNaN(v))return '–';const r=rond(v,d);return (r>0?'+':r<0?'−':'')+nf(Math.abs(r),d);};
const pc=v=>v==null?'–':tt('{0} %',nf(v));
const FJ=new Intl.DateTimeFormat(TeeL.loc,{day:'numeric',month:'short'}),FM=new Intl.DateTimeFormat(TeeL.loc,{month:'short'}),jour=d=>FJ.format(new Date(d)),mois=d=>FM.format(new Date(d));
// les deux dates au bout d'une courbe : les mois, ou les jours si tout tient dans le même mois
const bornes=(a,b)=>{const m=mois(a)===mois(b)&&Math.abs(new Date(b)-new Date(a))<32*864e5;return m?[jour(a),jour(b)]:[mois(a),mois(b)];};
const U=()=>TeeU.yd?.9144:1; // mètres dans une unité affichée (mètre ou yard)

/* ---------- l'état de la page ---------- */
let D=null,L=317,tour=0,sig='',tirage=0;   // les parties lues, la largeur utile, la dernière lecture demandée, le dernier exemple demandé
const NEUF=()=>({ouv:[],tous:false,golf:null,n:null,partie:null,toutes:false,jeu:null,club:null,gt:null,trou:{},menu:null}),V=NEUF();
const moi=()=>{const p=profilLocal();return p&&!p.anon?p:null;};
const page=()=>$('pickMb');
// l'écart, les pénalités et les coups par tour se comptent sur 9 trous si on n'a que des parties de neuf trous, sur 18 sinon ; la page dit toujours lequel
let BASE=18;const surN=()=>tt('sur {0} trous',BASE),e18=p=>p.e18*BASE/18;
// ce que montre le filtre : G toutes les parties du parcours choisi, F celles qui comptent (neuf trous joués ou plus), S la saison (douze mois), W la fenêtre
function vue(){
  const G=D.parties.filter(p=>!V.golf||p.cid===V.golf),N=G.filter(p=>p.e18!=null),F=N.length?N:G.filter(p=>p.finis.length),an=Date.now()-365*864e5;
  const S=F.filter(p=>+new Date(p.date)>=an),choix=[5,10,20].filter(n=>n<F.length);if(S.length&&S.length<F.length)choix.push('an');choix.push('tout');
  let n=V.n??5;if(!choix.includes(n))n='tout';
  const W=n==='tout'?F:n==='an'?S:F.slice(-n),T=P=>P.flatMap(p=>p.trous);
  BASE=F.length&&F.every(p=>p.finis.length<=9)?9:18;
  return {G,F,S:n==='tout'?F:S.length?S:F,W,n,choix,tw:T(W),ts:T(n==='tout'?F:S.length?S:F),tf:T(F)};
}
const nomN=(n,k)=>n==='tout'?(k<=5?ttn(k,'{n} partie','{n} parties'):tt('Toutes')):n==='an'?tt('Saison'):ttn(n,'{n} partie','{n} parties');

/* ---------- petites briques ---------- */
const svg=(h,c,o={})=>`<svg${o.cl?` class="${o.cl}"`:''}${o.at||''} width="${o.w||L}" height="${h}" viewBox="0 0 ${o.w||L} ${h}" ${o.alt?`role="img" aria-label="${esc(o.alt)}"`:'aria-hidden="true"'}>${c}</svg>`;
const f1=v=>(+v).toFixed(1);
const tx=(x,y,t,a='',c='')=>`<text x="${f1(x)}" y="${f1(y)}"${a?` text-anchor="${a}"`:''}${c?` class="${c}"`:''}>${t}</text>`;
const hor=(x1,x2,y,c=FIL)=>`<path d="M${f1(x1)} ${Math.round(y)+.5}H${f1(x2)}" stroke="${c}"/>`;
const rec=(x,y,w,h,c)=>`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${c}"/>`;
const car=(x,y,r,c,b)=>(b?rec(x-r-1.5,y-r-1.5,2*r+3,2*r+3,PAP):'')+rec(x-r,y-r,2*r,2*r,c);
const creux=(x,y,r,c)=>`<rect x="${f1(x-r)}" y="${f1(y-r)}" width="${f1(2*r)}" height="${f1(2*r)}" fill="${PAP}" stroke="${c}"/>`;
const drapeau=(x,y,s=1)=>`<path d="M${f1(x)} ${f1(y)}v${f1(-19*s)}" stroke="${INK}" stroke-width="1.4"/>${rec(x,y-19*s,12*s,8*s,INK)}`;
const titre=(a,b='',id='')=>`<p class="mbT"><span>${a}</span><span${id?` data-ct="${id}"`:''}>${b}</span></p>`;
const grand=(v,l)=>`<div><b>${v}</b><span>${l}</span></div>`;
// des nombres entiers dont la somme fait cent : le reste des arrondis va aux plus grandes fractions
function cent(A){const n=A.reduce((a,b)=>a+b,0)||1,x=A.map(a=>a/n*100),e=x.map(Math.floor);let r=100-e.reduce((a,b)=>a+b,0);
  x.map((v,i)=>[v-e[i],i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(r-->0)e[i]++;});return e.map(v=>tt('{0} %',v));}
// graduations rondes : 3 à 5 lignes
function grad(lo,hi,min=0){const e=Math.max(hi-lo,min*2,1e-6);let p=10**Math.floor(Math.log10(e/4));for(const k of [1,2,5,10])if(e/(p*k)<=4){p*=k;break;}p=Math.max(p,min);
  const a=Math.floor(lo/p+1e-6)*p;let b=Math.ceil(hi/p-1e-6)*p;if(b-a<p*2)b=a+p*2;const R=[];for(let v=a;v<=b+p/100;v+=p)R.push(+v.toFixed(4));return R;}

/* une courbe : un carré par point, la moyenne glissante en trait épais ; le doigt suit les points, celui qu'il touche passe en vermillon */
const COURBES={};
function courbe(id,P,{m=5,f=nf,min=0,h=168,g=36,alt=''}){
  const k=P.length,v=P.map(p=>p.v),R=grad(Math.min(...v),Math.max(...v),min),lo=R[0],hi=R.at(-1),dec=R.some(x=>Math.abs(x-Math.round(x))>.01)?1:0;
  const X=i=>g+6+(L-g-14)*(k>1?i/(k-1):.5),Y=x=>10+(hi-x)/(hi-lo)*(h-36),A=v.map((_,i)=>moy(v.slice(Math.max(0,i-m+1),i+1)));
  const pt=(a,b)=>a.map((x,i)=>`${f1(X(i))},${f1(Y(x))}`).join(' '),[d0,d1]=bornes(P[0].d,P[k-1].d);
  COURBES[id]={X:P.map((_,i)=>X(i)),Y:v.map(Y),t:P.map(p=>p.t),h,i:k-1};
  return svg(h,R.map(x=>hor(g,L,Y(x))+tx(0,Y(x)+4,f(x,dec))).join('')
    +`<polyline points="${pt(v)}" fill="none" stroke="${MUT}" stroke-opacity=".6"/>`
    +(k>2?`<polyline points="${pt(A)}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`:'')
    +v.map((x,i)=>car(X(i),Y(x),k>40?1.5:2.5,MUT)).join('')
    +`<g class="cu">${curseur(COURBES[id],k-1)}</g>`+tx(g,h-3,d0,'','m')+tx(L,h-3,d1,'end','m'),{cl:'mbCo',at:` data-c="${id}"`,alt});}
const curseur=(c,i,t)=>(t?`<path d="M${Math.round(c.X[i])+.5} 4V${c.h-24}" stroke="${VER}"/>`:'')+car(c.X[i],c.Y[i],5,VER,1);
function suivre(s,e){const c=COURBES[s.dataset.c];if(!c)return;const r=s.getBoundingClientRect(),x=(e.clientX-r.left)*(L/r.width);
  let i=0;c.X.forEach((v,k)=>{if(Math.abs(v-x)<Math.abs(c.X[i]-x))i=k;});if(i===c.i&&c.vu)return;c.i=i;c.vu=1;
  s.querySelector('.cu').innerHTML=curseur(c,i,1);const t=page().querySelector(`[data-ct="${s.dataset.c}"]`);if(t){t.innerHTML=c.t[i];t.classList.add('on');t.parentNode.classList.add('tc');}}
// « 5 de moins depuis juin » : la différence entre les deux bouts du trait épais
function tendance(P,m,f,u=''){const v=P.map(p=>p.v),k=v.length;if(k<4)return '';const d=moy(v.slice(-m))-v[0],t=f(Math.abs(d));
  return t===f(0)?'':`${d<0?'↓':'↑'} ${tt('{0} depuis {1}',t+u,bornes(P[0].d,P[k-1].d)[0])}`;}
const epais=n=>`<i class="mbTr"></i>${tt('Moyenne sur {0}',n)}`;

/* ---------- 1 · score ---------- */
function filtres(v){
  const golfs=[...new Set(D.parties.map(p=>p.cid))],nb=id=>D.parties.filter(p=>p.cid===id).length;golfs.sort((a,b)=>nb(b)-nb(a));
  const g1=golfs.length>1,n1=v.choix.length>1,opt=(a,val,t,on,d='')=>`<button type="button" class="mbR mbOp" data-a="${a}" data-v="${val}" aria-pressed="${on}"><span>${t}</span><span>${d}</span></button>`;
  const b=(a,t,o)=>o?`<button type="button" data-a="menu" data-v="${a}" aria-expanded="${V.menu===a}"><span>${t}</span>${CHB}</button>`:`<span class="b"><span>${t}</span></span>`;
  return `<div class="mbFm"><div class="mbF">${b('golf',V.golf||!g1?esc(nomParcours(V.golf||golfs[0])):tt('Tous les parcours'),g1)}${b('n',nomN(v.n,v.F.length),n1)}</div>`
    +(V.menu==='golf'&&g1?`<div class="mbO mbM">${opt('golf','',tt('Tous les parcours'),!V.golf,D.parties.length)}${golfs.map(id=>opt('golf',id,esc(nomParcours(id)),V.golf===id,nb(id))).join('')}</div>`:'')
    +(V.menu==='n'&&n1?`<div class="mbO mbM">${v.choix.map(c=>opt('n',c,c==='tout'?tt('Toutes'):c==='an'?tt('Les douze derniers mois'):ttn(c,'{n} partie','{n} dernières parties'),c===v.n,c==='tout'?v.F.length:c==='an'?v.S.length:'')).join('')}</div>`:'')+'</div>';}
function score(v){
  const P=v.W.filter(p=>p.e18!=null),m=P.length?moy(P.map(e18)):v.W.reduce((a,p)=>a+p.e,0);
  let h=`<div class="mbN"><b>${sg(m)}</b><p>${tt('Écart au par')}${P.length?`<br>${surN()}`:''}</p></div>`;
  const C=v.S.filter(p=>p.e18!=null).slice(-60).map(p=>({v:e18(p),d:p.date,t:`<b>${sg(e18(p))}</b> · ${esc(nomParcours(p.cid))} · ${jour(p.date)}`}));
  if(C.length>1)h+=titre(C.length>2?epais(Math.min(5,C.length)):'','','sc')+courbe('sc',C,{f:sg,min:1,alt:tt('Écart au par de chaque partie, ramené à {0} trous',BASE)});
  else if(!D.exemple)h+=`<p class="mbV">${tt('La courbe apparaît à partir de deux parties de neuf trous ou plus.')}</p><button type="button" class="mbBt g" data-a="exemple">${tt('Voir un exemple')}</button>`;
  return h;}
function repartition(v){const T=v.W.flatMap(p=>p.finis),r=[x=>x<0,x=>x===0,x=>x===1,x=>x===2,x=>x>2].map(q=>T.length?T.filter(t=>q(t.e)).length/T.length*BASE:0);
  return titre(tt('Répartition'),surN())+colonnes([tt('Birdie'),tt('Par'),tt('Bogey'),tt('Double'),tt('Triple +')],r);}
// barres verticales, une valeur par barre
function colonnes(N,R,h=186){const mx=Math.max(...R,1),pas=L/N.length,lb=Math.min(38,pas-18),b=h-24;
  return svg(h,R.map((v,i)=>{const x=pas*(i+.5),H=(b-22)*v/mx;return rec(x-lb/2,b-H,lb,H,INK)+tx(x,b-H-7,nf(v,1),'middle','g')+tx(x,h-4,N[i],'middle','m');}).join('')+hor(0,L,b,INK),{alt:N.map((n,i)=>`${n} ${nf(R[i],1)}`).join(', ')});}

/* ---------- 2 · parties et records ---------- */
const POUB='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7h14M10 4h4M7 7l1 13h8l1-13M10.500 10.500v6M13.500 10.500v6"/></svg>';
function parties(v){
  const G=v.G.slice().reverse(),R=V.toutes?G:G.slice(0,5);
  const cel=(p,s)=>`<span>${pc(s.fw)}</span><span>${pc(s.gir)}</span>`;
  const li=p=>{const s=stats(p.trous),o=V.partie===p.id,nom=nomParcours(p.cid),lg=Math.max(...nom.split(/[ -]/).map(x=>x.length)),n=p.finis.length;
    const em=Math.min(1,Math.floor((L*104/317-(D.exemple||innerWidth<=350?5:27))/(lg*.6*Math.max(11,Math.min(13,innerWidth*.033)))*100)/100); // un nom long se resserre plutôt que d'être coupé
    const suite=[p.enCours?`<em></em>${tt('Trou')} ${p.suivant}`:n&&n<p.n?tt('{0} trous',n):'',p.attente?tt('En attente'):''].filter(Boolean).join(' · '),sous=jour(p.date)+(suite?'<br>'+suite:'');
    const po=o?'<i class="mbPo"></i>':'',carte=carteDe(p),l=`<button type="button" class="mbR mbP" data-a="partie" data-v="${esc(p.id)}" aria-expanded="${o}"><span class="n"><b style="font-size:${em}em">${esc(nom)}</b><i>${sous}</i></span><span>${p.enCours?'—':n?p.s:p.total??'—'}</span><span>${n?sg(p.e):'–'}</span>${cel(p,s)}<span>${p.trous.length?nf(p.trous.reduce((a,t)=>a+t.putts,0)):'–'}</span></button>`;
    return po+(D.exemple?`<div class="mbGl">${l}</div>`:`<div class="mbGl${carte?' av':''}">${l}${carte?`<button type="button" class="mbPc" data-a="carte" data-v="${esc(p.id)}" aria-label="${tt('Ma carte')}">${PARTAGE}</button>`:''}<button type="button" class="mbEf" data-a="effacer" data-v="${esc(p.id)}" tabindex="-1" aria-label="${tt('Supprimer cette partie')}">${POUB}</button></div>`)+(o?ouverte(p):'');};
  const s=stats(v.tw),W=v.W.filter(p=>p.e18!=null);
  return `<div class="mbTb"><div class="mbH mbP"><span></span><span>${ttc('colonne','Score')}</span><span>+/−</span><span>${tt('Fair.')}</span><span>${tt('Green')}</span><span>${tt('Putts')}</span></div>`
    +R.map(li).join('')
    +(G.length>5?`<button type="button" class="mbR mbTo" data-a="toutes" aria-expanded="${V.toutes}"><span>${tt('Toutes les parties')} · ${G.length}</span><span>${V.toutes?'−':'+'}</span></button>`:'')
    +(W.length>1?`<div class="mbR mbP mbS"><span class="n"><b>${tt('Moyenne')}</b><i>${surN()}</i></span><span>${sg(moy(W.map(e18)))}</span>${cel(0,s)}<span>${s.putts==null?'–':nf(s.putts*BASE)}</span></div>`:'')+'</div>'+lesRecords(v);}
// une partie ouverte : la carte et la courbe de précision, au fil des heures ; sans coups datés, une barre par trou
const HEURES=new WeakMap(),surHeures=p=>{if(!HEURES.has(p))HEURES.set(p,preparer(p));return HEURES.get(p);};
const ouverte=p=>`<div class="mbO mbTt">${surHeures(p)?heures():parTrous(p)+(p.coups.filter(c=>c.genre==='coup').length<4?`<p class="mbV">${tt('La courbe de précision apparaît à partir de quatre longs coups marqués.')}</p>`:'')}<div class="mbBx"><button type="button" class="p" data-a="coups" data-v="${esc(p.id)}">${tt('Voir les coups')}</button>${D.exemple?'':`<button type="button" class="s" data-a="effacer" data-v="${esc(p.id)}">${tt('Supprimer')}</button>${carteDe(p)?`<button type="button" class="c" data-a="carte" data-v="${esc(p.id)}" aria-label="${tt('Ma carte')}">${PARTAGE}</button>`:''}`}</div></div>`;
// vers le haut un coup perdu, vers le bas un birdie
function parTrous(p){
  const pas=L/p.n,lb=Math.min(12,pas-5),E=Object.fromEntries(p.finis.map(x=>[x.n,x.e])),hx=Math.max(2,...p.finis.map(x=>x.e)),bx=Math.max(1,...p.finis.map(x=>-x.e)),u=Math.min(19,70/hx),b=8+hx*u,h=b+bx*u+22;let c='';
  for(let y=1;y<=hx;y++)c+=hor(0,L,b-y*u);
  for(let n=1;n<=p.n;n++){const e=E[n],x=pas*(n-.5);if(e)c+=rec(x-lb/2,e>0?b-e*u:b,lb,Math.abs(e)*u,INK);c+=tx(x,h-4,n,'middle',e==null?'p s':'s');}
  return p.finis.length?titre(tt('Trou par trou'))+svg(h,c+hor(0,L,b,INK),{alt:p.finis.map(x=>`${x.n} : ${sg(x.e)}`).join(', ')}):'';}
const tableau=(t,R)=>`<div class="mbTb"><div class="mbH mbK"><span>${t}</span><span></span></div>${R.map(([a,b])=>`<div class="mbR mbK"><span>${a}</span><span>${b}</span></div>`).join('')}</div>`;
function lesRecords(v){
  const r=records(v.G),R=[];
  if(r.b18!=null)R.push([tt('Meilleure carte 18 trous'),sg(r.b18)]);
  if(r.b9!=null)R.push([tt('Meilleure carte 9 trous'),sg(r.b9)]);
  if(r.drive!=null)R.push([tt('Plus long drive'),TeeU.f(r.drive)]);
  if(r.putt>=1)R.push([tt('Plus long putt rentré'),TeeU.f(r.putt)]);
  R.push([tt('Birdies ou mieux'),nf(r.birdies)]);if(r.serie>1)R.push([tt('Pars ou mieux d’affilée'),nf(r.serie)]); // la série compte les trous au par ou mieux : le mot le dit, comme « Birdies ou mieux » (26 déc.)
  return tableau(tt('Records'),R);}

/* ---------- 3 · jeu ---------- */
const MESURES=()=>[['fw',tt('Fairways'),pc,1],['gir',tt('Greens'),pc,1],['putts',tt('Putts par trou'),v=>nf(v,1),.1],['sauves',tt('Pars sauvés'),pc,1],['drive',tt('Drive moyen'),v=>nf(v)+(v==null?'':' '+TeeU.u),1],['pen',`${tt('Pénalités')} <small>${surN()}</small>`,v=>nf(v,1),.1]];
const val=(k,s)=>s[k]==null?null:k==='drive'?s[k]/U():k==='pen'?s[k]*BASE/18:s[k];
function jeu(v){
  const sw=stats(v.tw),ss=stats(v.ts),seul=v.W.length===v.S.length,C=v.S.slice(-60).map(p=>({p,s:stats(p.trous)}));
  const li=([k,n,f,min],i)=>{const P=C.filter(x=>val(k,x.s)!=null).map(x=>({v:val(k,x.s),d:x.p.date,t:`<b>${f(val(k,x.s))}</b> · ${esc(nomParcours(x.p.cid))} · ${jour(x.p.date)}`})),o=V.jeu===k&&P.length>1;
    return `<button type="button" class="mbR mbJ${seul?' un':''}" data-a="jeu" data-v="${k}" aria-expanded="${o}"${P.length>1?'':' disabled'}><span>${n}</span><span>${P.length>1?etincelle(P.map(p=>p.v)):''}</span><span>${f(val(k,sw))}</span>${seul?'':`<span class="m">${f(val(k,ss))}</span>`}</button>`
      +(o?`<div class="mbO">${titre(P.length>2?epais(Math.min(5,P.length)):'',tendance(P,5,x=>k==='putts'||k==='pen'?nf(x,1):nf(x),k==='drive'?' '+TeeU.u:''),'je')}${courbe('je',P,{f:k==='drive'?nf:f,min,g:42,alt:n.replace(/<[^>]+>/g,'')})}</div>`:'');};
  const col=v.n==='an'?tt('12 mois'):v.n==='tout'?ttn(v.W.length,'{n} partie','{n} parties'):tt('{0} dern.',v.W.length);
  let h=`<div class="mbTb"><div class="mbH mbJ${seul?' un':''}"><span></span><span>${seul?'':ttn(v.S.length,'{n} partie','{n} parties')}</span><span>${col}</span>${seul?'':`<span class="m">${ttc('colonne','Saison')}</span>`}</div>${MESURES().map(li).join('')}</div>`;
  if(!v.tw.length)return h+repartition(v);
  const c=sw.coups,R=[[tt('Putts'),c.put],[tt('Approches'),c.app],[tt('Départs'),c.dep],[tt('Petit jeu'),c.aut],[tt('Pénalités'),c.pen]].map(([a,b])=>[a,b*BASE/18]),mx=Math.max(...R.map(r=>r[1]),1),lw=Math.round(L*.42);
  return h+`<div class="mbTb"><div class="mbH mbQ"><span>${tt('Tes coups')}</span><span>${surN()}</span><span>${nf(R.reduce((a,r)=>a+Math.round(r[1]),0))}</span></div>${R.map(([a,b])=>`<div class="mbR mbQ"><span>${a}</span><span>${svg(14,rec(0,0,Math.max(1.5,lw*b/mx),14,INK),{w:lw})}</span><span>${nf(b)}</span></div>`).join('')}</div>`+repartition(v);}
function etincelle(vs,w=70,h=30){const lo=Math.min(...vs),hi=Math.max(...vs),X=i=>3+(w-8)*i/(vs.length-1),Y=v=>hi===lo?h/2:h-5-(h-10)*(v-lo)/(hi-lo);
  return svg(h,`<polyline points="${vs.map((v,i)=>`${f1(X(i))},${f1(Y(v))}`).join(' ')}" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`+car(X(vs.length-1),Y(vs.at(-1)),3.2,VER),{w});}

/* ---------- 4 · départs et approches ---------- */
function departs(v){
  const s=stats(v.tw),A=s.drives;if(!A.length)return '';
  const u=U(),B=A.filter(t=>t.fin1).map(t=>({x:lateral(t),y:t.drive/u,ok:t.fw})),g=B.filter(b=>!b.ok&&b.x<0).length,dr=B.filter(b=>!b.ok&&b.x>=0).length,perdu=A.length-B.length,q=[g,A.filter(t=>t.fw).length,dr,perdu].map(x=>pc(x/A.length*100)); // chaque part arrondie pour elle-même : « Fairway » dit ici le même chiffre que « Fairways » dans le Jeu (83 %, et non 84 pour faire cent)
  let h=`<div class="mbG">${grand(q[0],tt('Gauche'))}${grand(q[1],tt('Fairway'))}${grand(q[2],tt('Droite'))}${perdu?grand(q[3],tt('Perdues')):''}</div>`;
  if(!B.length)return h;
  // hauteur = distance ; largeur = le fairway ramené à une largeur commune, puis les mètres après son bord
  const H=236,y=B.map(b=>b.y).sort((a,b)=>a-b),k=y.length;let lo=Math.floor((y[Math.floor(k*.08)]-4)/25)*25,hi=Math.ceil((y[Math.ceil(k*.96)-1]+4)/25)*25;while(hi-lo<75)lo-=25;lo=Math.max(0,lo);const pas=hi-lo>150?50:25;if(pas===50){lo=Math.floor(lo/50)*50;hi=Math.ceil(hi/50)*50;}
  const X=x=>L/2+x*(L/2-8)/40,Y=d=>24+(hi-d)/(hi-lo)*(H-74),bas=Y(lo),bor=[-LARGE,LARGE].map(X);let c=rec(bor[0],4,bor[1]-bor[0],bas+16,'rgba(43,42,38,.06)');
  for(let d=hi;d>=lo;d-=pas)c+=hor(0,L,Y(d))+tx(0,Y(d)-5,d+(d===hi?' '+TeeU.u:''));
  for(const x of bor)c+=`<path d="M${Math.round(x)+.5} 4V${f1(bas+20)}" stroke="rgba(43,42,38,.42)" stroke-dasharray="4 4"/>`;
  for(const b of B){const x=X(Math.max(-39,Math.min(39,b.x))),k=b.ok?INK:VER;c+=b.y<lo?creux(x,bas+12,2.8,k):b.y>hi?creux(x,12,2.8,k):car(x,Y(b.y),3,k);}
  for(const m of [20,10])for(const z of [-1,1])c+=tx(X(z*(LARGE+m*u)),H-6,m+(m===20?' '+TeeU.u:''),'middle');
  return h+svg(H,c+tx(L/2,H-6,tt('fairway'),'middle'),{alt:tt('Où tombent tes départs : à gauche, sur le fairway, à droite')});}
function approches(v){
  const A=stats(v.tw).approches;if(!A.length)return '';const q=cent(['green','court','cote','long'].map(z=>A.filter(t=>t.app.q===z).length));
  const u=U(),B=34*u,ry=Math.min(L/2-46,130),H=Math.round(2*ry+44),cx=L/2,cy=H/2,k=ry/B;let c=''; // trente mètres autour du drapeau ; plus loin, un carré creux au bord
  for(const r of [10,20,30])c+=`<circle cx="${cx}" cy="${cy}" r="${f1(r*u*k)}" fill="none" stroke="${FIL}"/>`;
  c+=`<path d="M${cx} ${f1(cy-30*u*k)}V${f1(cy+30*u*k)}M${f1(cx-30*u*k)} ${cy}H${f1(cx+30*u*k)}" stroke="${FIL}"/>`;
  for(const t of A){const r=Math.hypot(t.app.x,t.app.y),z=r>B?B/r:1,e=t.app.q==='green'?INK:VER,x=cx+t.app.x*z*k,y=cy-t.app.y*z*k;c+=z<1?creux(x,y,2.8,e):car(x,y,3,e);}
  for(const r of [10,20,30]){const x=cx+r*u*k*.7071,y=cy-r*u*k*.7071,t=`${r} ${TeeU.u}`;c+=rec(x-4,y-9,t.length*6.7+8,14,PAP)+tx(x,y+2,t);} // les distances se posent par-dessus les points
  c+=tx(cx,cy-ry-8,tt('long'),'middle')+tx(cx,cy+ry+16,tt('court'),'middle')+tx(0,cy+4,tt('gauche'))+tx(L,cy+4,tt('droite'),'end');
  return `<div class="mbG">${grand(q[0],tt('Green'))}${grand(q[1],tt('Court'))}${grand(q[2],tt('Côtés'))}${grand(q[3],tt('Long'))}</div>`
    +svg(H,c,{alt:tt('Où finissent tes approches autour du drapeau')});}

/* ---------- 5 · clubs ---------- */
function clubs(v){
  const R=parClub(v.ts);if(!R.length)return `<p class="mbV">${tt('Choisis le club de chaque coup : sa distance s’affichera ici.')}</p>`;
  const u=U(),lw=Math.round((L+22)*(L<280?.3:.4)),mx=Math.max(...R.map(r=>r.mx))/u*1.03,X=m=>m/mx*lw,T=[100,200,300].filter(t=>t<mx),H=48,cid=V.club;
  // l'échelle : le chiffre sous son trait, l'unité une fois au bout ; trop serrés, on en saute
  const saut=Math.ceil(27/Math.max(1,X(100))),ax=T.map((t,i)=>(T.length-1-i)%saut?'':tx(X(t),12,t,'middle')).join('')+(T.length?tx(X(T.at(-1))+14,12,TeeU.u):'');
  const li=(r,i)=>{const nx=R[i+1],e=nx?(r.m-nx.m):0,o=cid===r.c&&r.L.length>1,y=H/2;
    const c=T.map(t=>`<path d="M${Math.round(X(t))+.5} 0V${H}" stroke="${FIL}"/>`).join('')+`<path d="M.5 0V${H}" stroke="rgba(43,42,38,.42)"/>`+rec(0,y-6,X(r.m/u),12,INK)+`<path d="M${f1(X(r.m/u))} ${y+.5}H${f1(X(r.mx/u))}m0 -4.5v9" fill="none" stroke="${INK}"/>`;
    return `<button type="button" class="mbR mbC" data-a="club" data-v="${r.c}" aria-expanded="${o}"${r.L.length>1?'':' disabled'}><span>${esc(CLUB[r.c]?.nom||r.c)}</span><span>${svg(H,c,{w:lw})}</span><span>${TeeU.f(r.m)}</span>${e>18&&!o?`<em>${tt('Écart {0}',TeeU.f(e))}</em>`:''}</button>`+(o?unClub(r):'');};
  return `<div class="mbTb mbCl"><div class="mbC mbCh"><span></span><span>${svg(22,ax,{w:lw})}</span><span></span></div>${R.map(li).join('')}</div>`
    +`<p class="mbLg"><span><i class="b"></i>${tt('Moyenne')}</span><span><i class="l"></i>${tt('Plus long coup')}</span></p>`;}
function unClub(r){const u=U(),P=r.L.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(-30).map(s=>({v:s.m/u,d:s.date,t:`<b>${TeeU.f(s.m)}</b> · ${jour(s.date)}`}));
  return `<div class="mbO">${titre(P.length>2?epais(Math.min(10,P.length)):'',r.L.length>P.length?tt('{0} derniers coups',P.length):ttcn('club',P.length,'{n} coup','{n} coups'),'cl')}${courbe('cl',P,{m:10,min:5,g:36,alt:CLUB[r.c]?.nom||r.c})}</div>`;}

/* ---------- 6 · trous et impacts ---------- */
const PLANS={};
const plan=(c,n,d)=>PLANS[c+n+d]=PLANS[c+n+d]||planTrou(c,n,d);
function golfTrous(){const T=D.parties.flatMap(p=>p.trous),nb={};for(const t of T)nb[t.cid]=(nb[t.cid]||0)+1;const G=Object.keys(nb).sort((a,b)=>nb[b]-nb[a]);
  return {G,cid:V.golf&&nb[V.golf]?V.golf:G.includes(V.gt)?V.gt:G[0]};}
// les chiffres de chaque trou du parcours, sur toutes les parties
function parTrou(cid){const T=D.parties.filter(p=>p.cid===cid),par=PARCOURS[cid]?.par||[];
  return par.map((p,i)=>{const n=i+1,S=T.flatMap(x=>x.finis.filter(f=>f.n===n).map(f=>f.s)),J=T.flatMap(x=>x.trous.filter(t=>t.n===n)),s=stats(J),m=moy(S),D1=J.filter(t=>t.fw!=null);
    return {n,par:p,S,J,m,e:m==null?null:m-p,fw:D1.length?`${D1.filter(t=>t.fw).length}/${D1.length}`:'–',gir:J.length?`${J.filter(t=>t.gir).length}/${J.length}`:'–',putts:s.putts,drive:s.drive};});}
function trous(){
  const {G,cid}=golfTrous();if(!cid)return '';const R=parTrou(cid),jou=R.filter(r=>r.e!=null),n=leTrou(cid,R);if(!n)return '';
  const choix=G.length>1&&!V.golf,ou=V.menu==='gt'&&choix,signe=x=>x.e!=null&&rond(x.e,1)>=1?' r':'';
  return (choix?`<div class="mbFm"><button type="button" class="mbGf" data-a="menu" data-v="gt" aria-expanded="${ou}">${esc(nomParcours(cid))}${CHB}</button>${ou?`<div class="mbO mbM">${G.map(g=>`<button type="button" class="mbR mbOp" data-a="gt" data-v="${g}" aria-pressed="${g===cid}"><span>${esc(nomParcours(g))}</span><span></span></button>`).join('')}</div>`:''}</div>`:'')
    +ligne(jou)+`<div id="mbTr">${carteEtChiffres(cid,R[n-1])}</div><button type="button" class="mbPl" data-a="tous" data-v="" aria-expanded="${V.tous}">${tt('Tous les trous')}${CHB}</button><div class="mbTa"${V.tous?' style="height:auto"':''}>`
    +`<div class="mbTb mbTs"><div class="mbH mbI"><span>${tt('Trou')}</span><span>${tt('Par')}</span><span>${tt('Moy.')}</span><span>+/−</span><span>${tt('Fair.')}</span><span>${tt('Green')}</span><span>${tt('Putts')}</span></div>`
    +R.map(x=>`<button type="button" class="mbR mbI" data-a="trou" data-v="${x.n}" aria-pressed="${x.n===n}"${x.e==null?' disabled':''}><span>${x.n}</span><span>${x.par}</span><span>${nf(x.m,1)}</span><span class="${signe(x)}">${sg(x.e,1)}</span><span>${x.fw}</span><span>${x.gir}</span><span>${nf(x.putts,1)}</span></button>`).join('')+'</div></div>';}
// le trou montré : celui qu'on a choisi, d'office celui qui coûte le plus cher ; 0 si aucun trou n'est joué
function leTrou(cid,R=parTrou(cid)){const jou=R.filter(r=>r.e!=null),n=V.trou[cid];return !jou.length?0:R[n-1]&&R[n-1].e!=null?n:jou.reduce((a,r)=>r.e>a.e?r:a).n;}
// la ligne des trous joués : la barre (les coups perdus) et son numéro ne font qu'un, et la ligne défile sous le doigt
const PAS=48;
function ligne(jou){const mx=Math.max(1,...jou.map(r=>r.e)),mn=Math.min(0,...jou.map(r=>r.e)),u=66/(mx-mn),z0=20+mx*u;
  return `<div class="mbLi" role="group" aria-label="${tt('Coups perdus par trou')}"><i class="rd"></i><i class="dz" style="top:${f1(z0)}px"></i><div class="bd">${jou.map(r=>{const h=Math.max(1.5,Math.abs(r.e)*u),y=r.e<0?z0:z0-h;
    return `<button type="button" data-a="trouL" data-v="${r.n}" aria-label="${tt('Trou')} ${r.n} : ${sg(r.e,1)}"><s style="top:${f1((r.e<0?z0:z0-h)-17)}px">${sg(r.e,1)}</s><u style="top:${f1(y)}px;height:${f1(h)}px"></u><b>${r.n}</b></button>`;}).join('')}</div></div>`;}
// le trou sous le rond : sa colonne passe au noir tout de suite, sa carte vient quand la ligne s'arrête
function brancherLigne(){const b=page().querySelector('.mbLi .bd');if(!b)return;const {cid}=golfTrous(),B=[...b.children];let n=leTrou(cid),tm=0;
  const marque=()=>{B.forEach(x=>{const on=+x.dataset.v===n;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});page().querySelectorAll('.mbTs button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.v===n));};
  marque();b.scrollLeft=B.findIndex(x=>+x.dataset.v===n)*PAS;let vu=n;
  b.onscroll=()=>{const e=$('mbTr'),k=+B[Math.max(0,Math.min(B.length-1,Math.round(b.scrollLeft/PAS)))].dataset.v;if(k!==n){n=k;marque();e.classList.add('x');window.teeTic?.();}
    clearTimeout(tm);tm=setTimeout(()=>{if(!e.isConnected)return;if(n!==vu){vu=n;V.trou[cid]=n;e.innerHTML=carteEtChiffres(cid,parTrou(cid)[n-1]);}e.classList.remove('x');},130);};}
function allerTrou(n){const b=page().querySelector('.mbLi .bd'),i=[...b.children].findIndex(x=>+x.dataset.v===n);if(i>=0)b.scrollTo({left:i*PAS,behavior:calme()?'auto':'smooth'});}
function carteEtChiffres(cid,r){
  const J=r.J,d=J.length?J.at(-1).depart:'white',pl=plan(cid,r.n,d),u=U(),long=r.par>3,wm=Math.round((L+22)*.565),wd=L+22-wm-10,H=Math.max(388,Math.round(L*1.33));
  const C=[[tt('Par'),r.par],[tt('Moyenne'),nf(r.m,1)],[tt('Meilleur'),Math.min(...r.S)],...(long?[[tt('Fairway'),r.fw]]:[]),[tt('Green'),r.gir],[tt('Putts'),nf(r.putts,1)],...(long?[[tt('Drive'),r.drive==null?'–':TeeU.f(r.drive)]]:[])];
  const fiche=`<h3>${tt('Trou')} ${r.n}</h3><div class="mbTb">${C.map(([a,b])=>`<div class="mbR mbK"><span>${a}</span><span>${b}</span></div>`).join('')}</div>`;
  if(!pl)return `<div class="mbD"><div></div><div style="width:${wd}px">${fiche}</div></div>`;
  // la carte : départ en bas, drapeau en haut ; le trait de la page devient la règle du trou
  const pts=pl.zones.filter(z=>z.k!=='water').flatMap(z=>z.p).concat(pl.ligne),x0=Math.min(...pts.map(p=>p[0])),x1=Math.max(...pts.map(p=>p[0])),y1=Math.max(...pts.map(p=>p[1])),y0=Math.min(0,...pts.map(p=>p[1]));
  const gx=50,ech=Math.min((H-44)/(y1-y0),(wm-gx-6)/(x1-x0)),cx=gx+(wm-gx-6)/2-(x0+x1)/2*ech,by=(H+(y1-y0)*ech)/2+4+y0*ech,f=p=>[cx+p[0]*ech,by-p[1]*ech];
  const borne=(p,m)=>{const [x,y]=f(p);return [Math.max(gx-4,Math.min(wm-m,x)),Math.max(m,Math.min(H-m,y))];};
  let c='';for(let k=0;k*50*u<=y1;k++){const y=f([0,k*50*u])[1],g=k%2===0;c+=`<path d="M0 ${Math.round(y)+.5}h${g?9:5}" stroke="${INK}"/>`+(g?tx(14,y+4,k*50+((k+2)*50*u>y1?' '+TeeU.u:'')):'');}
  c+=terrain(pl,f)+`<path d="M${pl.ligne.map(p=>f(p).map(f1).join(' ')).join('L')}" fill="none" stroke="${INK}" stroke-dasharray="2 5"/>`+drapeau(...f(pl.pin));
  if(long)for(const t of J)if(t.fin1){const [x,y]=borne(pl.loc(t.fin1),6);c+=`<circle cx="${f1(x)}" cy="${f1(y)}" r="4.6" fill="${t.fw?INK:VER}" stroke="${PAP}" stroke-width="1.6"/>`;}
  if(!long)for(const t of J)if(t.app)c+=car(...borne(pl.loc(t.app.end),6),3.8,t.app.q==='green'?INK:VER,1);
  // le green en gros plan : trente mètres autour du drapeau
  const zh=Math.max(120,H-52-C.length*35-14),k=wd/60,cz=wd/2,cy=zh/2+6,F=p=>[cz+(p[0]-pl.pin[0])*k,cy-(p[1]-pl.pin[1])*k];
  let z=`<clipPath id="mbZo"><rect width="${wd}" height="${zh}"/></clipPath><g clip-path="url(#mbZo)">${terrain(pl,F)}</g><rect x=".5" y=".5" width="${wd-1}" height="${zh-1}" fill="none" stroke="${INK}"/>`+drapeau(...F(pl.pin),.9);
  let na=0;for(const t of J)if(t.app){na++;const [x,y]=F(pl.loc(t.app.end));z+=car(Math.max(7,Math.min(wd-7,x)),Math.max(7,Math.min(zh-7,y)),3.8,t.app.q==='green'?INK:VER,1);}
  return `<div class="mbD">${svg(H,c,{w:wm,cl:'mbCa',alt:tt('Carte du trou {0} avec tes impacts',r.n)})}<div style="width:${wd}px">${fiche}${svg(zh,z,{w:wd,alt:tt('Le green du trou {0} avec tes approches',r.n)})}</div></div>`
    +`<p class="mbLg">${long?`<span><i class="o"></i>${tt('Départ')}</span>`:''}${na?`<span><i class="q"></i>${tt('Approche')}</span>`:''}<span class="v">${long?'<i class="o"></i>':''}${na?'<i class="q"></i>':''}${tt('À côté')}</span></p>`;}
const COUL={water:'#c6d3cf',fairway:'#e0d6bd',tee:'#e0d6bd',bunker:'#f5efdf',green:'#cfc39f'};
const terrain=(pl,f)=>pl.zones.map(z=>`<path d="M${z.p.map(p=>f(p).map(f1).join(' ')).join('L')}Z" fill="${COUL[z.k]}" stroke="${INK}" stroke-linejoin="round"/>`).join('');

/* ---------- la page ---------- */
const BLOCS={sc:v=>filtres(v)+score(v),pa:parties,je:jeu,de:departs,ap:approches,cl:clubs,tr:trous};
const SUJETS=()=>[['pa',tt('Parties')],['je',tt('Jeu')],['de',tt('Départs')],['ap',tt('Approches')],['cl',tt('Clubs')],['tr',tt('Trous')]];
const RIEN={de:v=>!stats(v.tw).drives.length,ap:v=>!stats(v.tw).approches.length,tr:()=>{const {cid}=golfTrous();return !cid||!leTrou(cid);}}; // un sujet qui n'a rien à montrer ne se montre pas
// redessine un bloc (ou tous) ; la ligne touchée reste sous le doigt et garde le focus
function dessiner(ids,garde,joue){
  const d=page();if(!d||d.hidden||!D)return;const pk=$('pick');L=Math.max(230,Math.round(d.clientWidth-76));
  const cle=garde&&garde.dataset.a?`[data-a="${garde.dataset.a}"][data-v="${garde.dataset.v||''}"]`:'',av=garde?garde.getBoundingClientRect().top:0;
  if(!D.parties.length){vide(d);return;}
  if(!$('mb-sc'))d.querySelector('.mbC0').innerHTML=(D.exemple?`<p class="mbT mbX"><span>${D.exemple.parties.length?tt('Exemple'):tt('Exemple au hasard')}</span><button type="button" class="mbLk" data-a="exemple">${tt('Un autre')}</button>${D.exemple.parties.length?`<button type="button" class="mbLk" data-a="reel">${tt('Mes parties')}</button>`:''}</p>`:D.reseau?'':`<p class="mbV">${tt('Pas de réseau : des parties peuvent manquer.')}</p>`)+'<section id="mb-sc"></section>'
    +SUJETS().map(([k,t])=>{const o=V.ouv.includes(k);return `<section class="mbSu"><button type="button" class="mbSt" data-a="sujet" data-v="${k}" aria-expanded="${o}" aria-controls="mb-${k}"><i></i><span>${t}</span></button><div class="mbCt${o?' o':''}"${o?' style="height:auto"':''}><div id="mb-${k}"></div></div></section>`;}).join('');
  const v=vue();for(const k of ids||Object.keys(BLOCS)){const e=$('mb-'+k);if(!e)continue;if(k!=='sc')e.closest('.mbSu').hidden=!!RIEN[k]?.(v);
    if(k!=='sc'&&!V.ouv.includes(k)){e.innerHTML='';continue;} // un sujet fermé se dessine quand on l'ouvre
    try{e.innerHTML=BLOCS[k](v);if(k==='tr')brancherLigne();if(k==='pa')brancherHeures(joue);}catch(x){e.innerHTML='';console.error(x);}}
  if(cle){const b=d.querySelector(cle);if(b){const y=b.getBoundingClientRect().top-av;if(Math.abs(y)>1)pk.scrollTop+=y;b.focus({preventScroll:true});}}
}
function brancherHeures(joue){const e=page().querySelector('.mbHe'),p=e&&D.parties.find(p=>p.id===V.partie);if(p)poser(e,surHeures(p),L,joue);}
/* Un sujet s'ouvre et se referme seul, les autres ne bougent pas. Ouvert en bas de l'écran, il monte juste assez pour se montrer. */
const FINIR={};
function sujet(k){FINIR[k]?.();const b=page().querySelector(`.mbSt[data-v="${k}"]`),C=b.nextElementSibling,pk=$('pick'),o=!V.ouv.includes(k),h0=C.offsetHeight;
  V.ouv=o?[...V.ouv,k]:V.ouv.filter(x=>x!==k);b.setAttribute('aria-expanded',o);let h1=0;
  if(o){C.classList.add('o');C.style.height='auto';dessiner([k]);h1=C.offsetHeight;}else{C.classList.remove('o');C.style.visibility='visible';}
  const y=b.getBoundingClientRect().top-pk.getBoundingClientRect().top,y0=pk.scrollTop,m=o&&y>pk.clientHeight*.4?Math.min(y-90,Math.max(0,y+b.offsetHeight+h1-pk.clientHeight+24)):0;
  let id=0;const fin=()=>{cancelAnimationFrame(id);delete FINIR[k];C.style.visibility='';C.style.height=o?'auto':'0px';if(!o)$('mb-'+k).innerHTML='';};
  if(calme()){fin();if(m)pk.scrollTop=y0+m;return;}
  C.style.height=h0+'px';FINIR[k]=fin;const t0=performance.now();
  (function im(t){const x=Math.min(1,Math.max(0,(t-t0)/420)),e=x<.5?4*x**3:1-(2-2*x)**3/2;C.style.height=h0+(h1-h0)*e+'px';if(m)pk.scrollTop=y0+m*e;if(x<1)id=requestAnimationFrame(im);else fin();})(t0);}
function vide(d,ko){d.querySelector('.mbC0').innerHTML=D?.reseau?`<p class="mbV">${ko?tt('Pas de réseau'):tt('Ta première partie s’affichera ici.')}</p><button type="button" class="mbBt" data-a="parcours">${tt('Choisir un parcours')}</button><button type="button" class="mbBt g" data-a="exemple">${tt('Voir un exemple')}</button>`
  :`<p class="mbV">${tt('Pas de réseau. Tes parties reviendront avec la connexion.')}</p><button type="button" class="mbBt" data-a="relire">${tt('Réessayer')}</button>`;}
const ATTENTE=()=>`<p class="mbAt" role="status" aria-label="${tt('Chargement…')}"><span class="teeFil"><i></i></span></p>`;
/* Aucune partie encore, ou pas assez pour une courbe : « Voir un exemple » remplit la page de parties tirées au hasard (exemple.js). D.exemple garde la vraie lecture, « Mes parties » y ramène.
   L'exemple ne dure que le temps de la visite : la page refermée, ou une vraie partie arrivée, il n'en reste rien. */
async function montrerExemple(){
  const c=page().querySelector('.mbC0'),t=++tirage,vraies=()=>(D.exemple||D).parties.length,nb=vraies();if(!D.exemple)c.innerHTML=ATTENTE();
  let P=null;try{P=await (await import('./exemple.js')).exemple();}catch(e){console.warn('exemple',e);}
  if(t!==tirage||vraies()!==nb)return;
  if(!P){if(!D.exemple){if(nb){c.innerHTML='';dessiner();}else vide(page(),1);}return;}
  garderExemple(P);D={parties:P,reseau:true,qui:D.qui,exemple:D.exemple||D};sig='';Object.assign(V,NEUF());
  c.innerHTML='';$('pick').scrollTop=0;dessiner();entrer(c);c.querySelector('[data-a="exemple"]')?.focus({preventScroll:true});}
function sansExemple(){tirage++;if(!D?.exemple)return;D=D.exemple;sig='';Object.assign(V,NEUF());garderExemple([]);}
const deplier=e=>{if(!e||calme())return;const h=e.offsetHeight;e.animate([{height:0,paddingBottom:0,opacity:0,overflow:'hidden'},{height:h+'px',paddingBottom:getComputedStyle(e).paddingBottom,opacity:1,overflow:'hidden'}],{duration:280,easing:DOUX});};

// tout se touche ici : chaque bouton porte son action (data-a) et sa valeur (data-v)
const ACTES={
  menu(v,b){if(V.menu===v)return fermerMenu();V.menu=v;dessiner(v==='gt'?['tr']:['sc'],b);
    const m=page().querySelector('.mbM');if(!m)return;if(v==='n')m.classList.add('d');if(!calme())m.animate([{opacity:0,transform:'scale(.86)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.9,.3,1)'});},
  sujet(v){sujet(v);},
  tous(v,b){const e=b.nextElementSibling;V.tous=!V.tous;b.setAttribute('aria-expanded',V.tous);const h=V.tous?e.firstElementChild.offsetHeight+30:0;if(calme()){e.style.height=V.tous?'auto':'0px';return;}
    e.getAnimations().forEach(a=>a.cancel());const h0=e.offsetHeight;e.style.height=V.tous?'auto':'0px';e.animate([{height:h0+'px'},{height:h+'px'}],{duration:400,easing:DOUX});},
  golf(v){fermerMenu(()=>{V.golf=v||null;V.partie=null;V.toutes=false;fondre();});},
  n(v){fermerMenu(()=>{V.n=/^\d+$/.test(v)?+v:v;fondre();});},
  partie(v,b){const o=V.partie===v,av=$('mb-pa').querySelector('.mbO'),suite=()=>{V.partie=o?null:v;dessiner(['pa'],b,true);if(!o){const e=$('mb-pa').querySelector('.mbO');monterVers(e?.previousElementSibling,e);deplier(e);}};
    if(o&&av)replier(av,suite);else suite();},
  effacer(v){const p=D.parties.find(p=>p.id===v);if(!p)return;
    const demander=t=>teeConfirme(tt('Supprimer cette partie'),t,tt('Supprimer'),async()=>{const {effacer}=await import('./mesparties.js');if(!await effacer(p))demander(tt('Suppression impossible (pas de réseau ?). Réessaie.'));});
    demander(tt('La partie, ses coups et ses statistiques seront effacés.'));},
  carte(v,b){const p=D.parties.find(p=>p.id===v);if(p)ouvrirCarte(carteDe(p),b);},
  toutes(v,b){V.toutes=!V.toutes;dessiner(['pa'],V.toutes?null:b);},
  coups(v){import('./mesparties.js').then(m=>m.ouvrir(v));},
  jeu(v,b){const o=V.jeu===v;V.jeu=o?null:v;dessiner(['je'],b);if(!o)deplier($('mb-je').querySelector('.mbO'));},
  club(v,b){const o=V.club===v;V.club=o?null:v;dessiner(['cl'],b);if(!o)deplier($('mb-cl').querySelector('.mbO'));},
  gt(v){fermerMenu(()=>{V.gt=v;dessiner(['tr']);});},
  trou(v){allerTrou(+v);const pk=$('pick');pk.scrollTo({top:pk.scrollTop+page().querySelector('.mbLi').getBoundingClientRect().top-pk.getBoundingClientRect().top-110,behavior:calme()?'auto':'smooth'});},
  trouL(v){allerTrou(+v);},
  exemple(){montrerExemple();},
  reel(){sansExemple();const c=page().querySelector('.mbC0');c.innerHTML='';$('pick').scrollTop=0;dessiner();entrer(c);},
  relire(){page().querySelector('.mbC0').innerHTML=ATTENTE();relire();},
  parcours(){fermer(true);document.querySelector('#pickList [data-act="all"]')?.click();},
  retour(){fermer();}};
// le menu se referme en s'effaçant, puis la suite se dessine
function fermerMenu(suite){const m=page()?.querySelector('.mbM'),k=V.menu,fin=()=>{V.menu=null;if(suite)suite();else dessiner(k==='gt'?['tr']:['sc']);};if(!m||calme())return fin();
  V.menu=null;m.style.pointerEvents='none';m.animate([{opacity:1},{opacity:0,transform:'scale(.92)'}],{duration:150,fill:'forwards'}).onfinish=fin;}
function fondre(){dessiner();if(!calme())page().querySelector('.mbC0').animate([{opacity:0},{opacity:1}],{duration:280});}
// la ligne touchée monte si ce qu'elle ouvre dépasse le bas de l'écran
function monterVers(l,o){if(!l||!o)return;const pk=$('pick'),y=l.getBoundingClientRect().top-pk.getBoundingClientRect().top,bas=y+l.offsetHeight+o.offsetHeight+24,m=Math.min(y-96,bas-pk.clientHeight),y0=pk.scrollTop;if(m<=0)return;
  if(calme()){pk.scrollTop=y0+m;return;}const t0=performance.now();let stop=false;const arret=()=>{stop=true;};pk.addEventListener('pointerdown',arret,{once:true});
  (function im(t){const x=Math.min(1,Math.max(0,(t-t0)/460)),e=x<.5?4*x**3:1-(2-2*x)**3/2;if(stop)return;pk.scrollTop=y0+m*e;if(x<1)requestAnimationFrame(im);else pk.removeEventListener('pointerdown',arret);})(t0);}
const replier=(e,fin)=>{if(calme())return fin();e.style.overflow='hidden';e.animate([{height:e.offsetHeight+'px',paddingBottom:getComputedStyle(e).paddingBottom,opacity:1},{height:0,paddingBottom:0,opacity:0}],{duration:260,easing:DOUX,fill:'forwards'}).onfinish=fin;};
// une partie glissée vers la gauche laisse voir la corbeille ; un toucher ailleurs, ou une autre ligne glissée, la referme
const TIRE=76;let ouverteG=null;
const placer=(w,x,anime)=>{for(const l of [...w.children].slice(0,-1)){l.style.transition=anime&&!calme()?'transform .24s cubic-bezier(.2,.8,.2,1)':'none';l.style.transform=x?`translateX(${x}px)`:'';} // la ligne et son icône, pas la corbeille
  clearTimeout(w._t);if(x)w.classList.add('gl');else w._t=setTimeout(()=>w.classList.remove('gl'),anime&&!calme()?260:0);}; // gl : le rouge n'est là que pendant le glissement, sinon il dépasse sous la ligne
function refermer(sauf){if(!ouverteG||ouverteG===sauf)return;placer(ouverteG,0,true);ouverteG.lastElementChild.tabIndex=-1;ouverteG=null;}
function glisser(d){let w=null,x0=0,y0=0,x=0,base=0,pris=false,avale=false;
  d.addEventListener('pointerdown',e=>{avale=false;w=e.button>0||e.target.closest('.mbEf')?null:e.target.closest('.mbGl');if(!e.target.closest('.mbEf')&&ouverteG&&w!==ouverteG){refermer();avale=true;w=null;}
    if(w){x0=e.clientX;y0=e.clientY;pris=false;base=x=w===ouverteG?-TIRE:0;}});
  d.addEventListener('pointermove',e=>{if(!w)return;const dx=e.clientX-x0;
    if(!pris){if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(e.clientY-y0)*1.2)return;pris=true;refermer(w);try{w.setPointerCapture(e.pointerId);}catch(_){}}
    x=base+dx;if(x>0)x*=.15;if(x<-TIRE)x=-TIRE+(x+TIRE)*.3;placer(w,x);});
  const fin=()=>{if(!w)return;if(pris||w===ouverteG){avale=true;const o=pris&&x<-TIRE/2;placer(w,o?-TIRE:0,true);w.lastElementChild.tabIndex=o?0:-1;ouverteG=o?w:null;}w=null;};
  d.addEventListener('pointerup',fin);d.addEventListener('pointercancel',fin);
  d.addEventListener('click',e=>{if(!avale||e.target.closest('.mbEf'))return;avale=false;e.preventDefault();e.stopPropagation();},true);}
function brancher(d){
  glisser(d);
  d.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(V.menu&&!e.target.closest('.mbM')&&b?.dataset.a!=='menu')return fermerMenu(); // toucher à côté du menu le referme, rien d'autre
    if(b&&!b.disabled)ACTES[b.dataset.a](b.dataset.v||'',b);});
  // les courbes suivent le doigt ; le défilement vertical reste au téléphone (touch-action)
  let s=null;const va=e=>suivre(s,e);
  d.addEventListener('pointerdown',e=>{s=e.target.closest('.mbCo');if(s)va(e);});
  addEventListener('pointermove',e=>{if(s&&e.buttons)va(e);});
  for(const n of ['pointerup','pointercancel'])addEventListener(n,()=>{s=null;});}
// l'app se recharge (revoir un trou, changer de langue) : au retour, nav.js rouvre la page et elle se retrouve comme on l'avait laissée
addEventListener('pagehide',()=>{if(!page()||page().hidden||D?.exemple)return;try{sessionStorage.setItem('tee.mb',JSON.stringify({V:{...V,menu:null},y:$('pick').scrollTop}));}catch(e){}});
function retrouver(){try{const m=JSON.parse(sessionStorage.getItem('tee.mb'));sessionStorage.removeItem('tee.mb');if(m){Object.assign(V,NEUF(),m.V);return m.y||0;}}catch(e){}return 0;}

// un serveur qui ne répond pas (réseau muet, connexion du compte bloquée) : après douze secondes, la page le dit et propose de réessayer ; s'il répond enfin, les parties arrivent
const PATIENCE=12000;
async function relire(y){
  const t=++tour,p=charger();let r=await Promise.race([p,attends(PATIENCE)]);if(t!==tour)return;
  if(r===undefined){if(!D&&page()&&!page().hidden)vide(page());r=await p;if(t!==tour)return;}
  if(!r)return;if(D?.exemple){if(r.parties.length===D.exemple.parties.length)return;sansExemple();}
  const s=JSON.stringify([r.reseau,r.parties.map(p=>[p.id,p.attente,p.enCours,p.s,p.trous.length])]),neuf=s!==sig||!$('mb-sc'),premier=!D;D={...r,qui:moi()?.id};sig=s;if(!neuf)return;
  const c=page()?.querySelector('.mbC0');if(!c||page().hidden)return;c.innerHTML='';dessiner();if(y)$('pick').scrollTop=y;else if(premier)entrer(c);}
let arrive=0; // l'heure où le titre sera en haut du trait : rien ne sort avant
const entrer=c=>{const t=Math.max(0,arrive-performance.now());if(!calme())sortir([...c.children].slice(0,7),t,60);};

const motAccueil=()=>document.querySelector('#pickList [data-act="membre"] .hT');
export function ouvrir(net){
  const pk=$('pick');if(!ON||!moi()||!pk||pk.hidden||pk.classList.contains('all')||pk.classList.contains('busy'))return;
  style();let d=page();if(!d){d=document.createElement('div');d.id='pickMb';d.className='hAll hMb';d.hidden=true;$('pickAll').after(d);brancher(d);}
  net=net===true;
  ouvrirPage(motAccueil(),net,()=>{pk.classList.add('all');d.hidden=false;pk.scrollTop=0;dispatchEvent(new Event('tee:accueil'));const y=net?retrouver():0;
    d.innerHTML=`${fleche(tt('Accueil'),' data-a="retour"')}<h1 class="hTi"><i class="hPt on"></i><span>${tt('Statistiques')}</span></h1><div class="mbC0">${D?'':ATTENTE()}</div>`;
    if(D){dessiner();if(y)pk.scrollTop=y;}relire(y);return d;},
    ms=>{arrive=performance.now()+ms;entrer(d.querySelector('.mbC0'));});}
RENTRE.pickMb=()=>page().querySelector('.mbC0').children;
export function fermer(net){
  const pk=$('pick'),d=page();if(!pk||!d||d.hidden||net!==true&&pk.classList.contains('busy'))return;
  fermerPage(d,net===true,RENTRE.pickMb(),motAccueil,()=>{pk.classList.remove('all');d.hidden=true;d.innerHTML='';pk.scrollTop=0;V.menu=null;tour++;sansExemple();});}

addEventListener('tee:unite',()=>dessiner());
addEventListener('tee:envoi',()=>{if(page()&&!page().hidden)relire();});
addEventListener('tee:efface',e=>{oublier(e.detail);if(V.partie===e.detail)V.partie=null;if(page()&&!page().hidden)relire();}); // partie supprimée (mesparties.js)
addEventListener('tee:compte',()=>{const p=moi();if(D&&D.qui!==p?.id){sansExemple();D=null;sig='';Object.assign(V,NEUF());}
  if(!page()||page().hidden)return;if(!p)fermer(true);else if(D)dessiner();else{page().querySelector('.mbC0').innerHTML=ATTENTE();relire();}});
{let l=innerWidth;addEventListener('resize',()=>{if(innerWidth!==l){l=innerWidth;dessiner();}});}

function style(){
  if($('mbCss'))return;const s=document.createElement('style');s.id='mbCss';
  s.textContent=`.hMb{color:var(--ik);font:500 13px/1.2 var(--sf);--t:clamp(11px,3.3vw,13px);--p:clamp(9.5px,2.8vw,11px)}
.home .hMb button{min-height:0;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none;color:inherit;font:inherit;letter-spacing:inherit;text-align:left;text-transform:inherit;-webkit-tap-highlight-color:transparent}
.home .hMb button:focus-visible{outline:2px solid var(--ac);outline-offset:-2px}
.hMb svg{display:block;overflow:visible}.hMb .mbCa{overflow:hidden}
.hMb svg text{font:500 11px var(--sf);fill:var(--mu)}
.hMb svg text.g{font-size:13px;fill:var(--ik);paint-order:stroke;stroke:var(--pp);stroke-width:4px;stroke-linejoin:round}.hMb svg text.m{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase}
.hMb svg text.s{font-size:10px}.hMb svg text.p{opacity:.45}
.mbCo{touch-action:pan-y;-webkit-user-select:none;user-select:none;cursor:pointer}
.home .hMb .mbLk{font:500 11px/1 var(--sf);letter-spacing:.1em;text-transform:uppercase}
.home .hMb .mbLk{display:inline-flex;align-items:center;gap:6px;margin:-16px 0;padding:16px 0 16px 12px;white-space:nowrap}
.hMb .ch{flex:none;transition:transform .2s ease-out}.hMb [aria-expanded="true"] .ch{transform:rotate(180deg)}
.mbT{display:flex;justify-content:space-between;align-items:center;gap:12px;height:16px;margin:22px 0 10px;font-size:11px;line-height:1;letter-spacing:.08em;text-transform:uppercase;color:var(--mu);white-space:nowrap}
.mbT>span:first-child{display:flex;align-items:center;color:var(--ik)}
.mbT>span+span{overflow:hidden;text-overflow:ellipsis;padding:2px 0}.mbT [data-ct]{letter-spacing:.02em}.mbT [data-ct].on{color:var(--ik);text-transform:none;letter-spacing:0;font-size:12px}.mbT.tc>span:first-child{display:none}.mbT b{font-weight:600}
.mbTr{display:block;width:18px;height:2.6px;margin-right:8px;background:var(--ik)}
/* le filtre : parcours, puis nombre de parties */
.mbF{display:flex;gap:10px;height:44px;margin:4px 0 0}
.home .hMb .mbF>*{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;padding:0 16px;border-radius:22px!important;background:var(--gr);font:500 15px/1 var(--sf);letter-spacing:0;text-transform:none}
.home .hMb .mbF>:first-child{flex:1}.home .hMb .mbF>.b{padding:0;border-radius:0!important;background:none}.home .hMb .mbF>.b+.b{color:var(--mu)}
.mbF span>span,.mbF button>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mbFm{position:relative;z-index:4}.hMb .mbM{position:absolute;z-index:6;left:0;top:52px;min-width:min(270px,100%);max-width:100%;max-height:min(420px,60vh);overflow-y:auto;transform-origin:20% 0;margin:0;border-radius:26px;background:#fcf8ee;box-shadow:0 10px 30px rgba(43,42,38,.16)}
.mbGl{position:relative;overflow:hidden;clip-path:inset(0 0 0 1px)}.home .hMb .mbGl .mbR{position:relative;z-index:1;background:linear-gradient(90deg,transparent 1px,var(--pp) 1px);touch-action:pan-y}.home .hMb .mbGl .mbR:active{background:linear-gradient(90deg,transparent 1px,#e3dac6 1px)}
.home .hMb .mbEf{position:absolute;right:0;top:0;bottom:1px;width:76px;display:grid;place-items:center;padding:0;border:0;border-radius:0;background:none;color:#fff}.home .hMb .mbGl.gl .mbEf{background:var(--rg)}
.hMb .mbM.d{left:auto;right:0;transform-origin:80% 0}
/* les six sujets : un point du trait chacun, qui passe à l'orange quand le sujet est ouvert. Lot 162 (26 déc., demande de francois : « les boutons pour les catégories
   comme tous les autres menus ») : chaque sujet est un bouton, crème avec son ombre légère ; il s'ouvre sur place, et son point dit s'il est ouvert : plus de flèche
   au bout de la ligne.
   Lot 168 (26 déc. au soir, demande de francois : « tous de la même taille que le titre et qu'il devienne en trait quand ouvert ») : le bouton n'est plus resserré sur
   son mot, il a la taille du titre de la page (toute la largeur, --tB, le mot au milieu). Ouvert, il prend le dessin du titre : la couleur de la page, cerclée d'un
   trait d'encre, sans ombre. Ses deux ombres répondent à celles du titre (l'ombre, puis le trait) : il passe d'un dessin à l'autre d'un fondu régulier. */
.mbSu{position:relative}#mb-sc+.mbSu{margin-top:30px}
.home .hMb .mbSt{position:relative;display:flex;width:100%;min-height:0;padding:7px 0;align-items:center;font:600 var(--tB)/52px var(--sf)}
.hMb .mbSt>span{display:block;flex:1;min-width:0;box-sizing:border-box;height:52px;padding:0 20px;border-radius:26px;background:var(--bt);box-shadow:var(--ob),inset 0 0 0 1px rgba(43,42,38,0);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:background-color .25s,box-shadow .25s}
.hMb .mbSt[aria-expanded="true"]>span{background:var(--pp);box-shadow:0 1px 8px rgba(43,42,38,0),inset 0 0 0 1px var(--ik)}
.hMb .mbSt:active>span{background:var(--ba);transition:none}.home .hMb .mbSt:focus-visible{outline:0}.hMb .mbSt:focus-visible>span{outline:2px solid var(--ac);outline-offset:2px}
.mbSt i{position:absolute;left:-25.5px;top:50%;box-sizing:border-box;width:8px;height:8px;margin-top:-4px;border-radius:50%;background:var(--pp);border:1px solid var(--ik);transition:background .25s,border-color .25s,transform .3s}
.mbSt[aria-expanded="true"] i{background:var(--ac);border-color:var(--ac);transform:scale(1.15)}
.mbCt{height:0;overflow:hidden;visibility:hidden;margin:0 -24px 0 -32px;padding:0 24px 0 32px}.mbCt.o{visibility:visible}.mbCt>div{padding:2px 0 26px;opacity:0;transition:opacity .28s}.mbCt.o>div{opacity:1}
.mbCt .mbTb:first-child{margin-top:8px}.mbCt .mbG{margin-top:10px}
/* la ligne des trous */
.mbLi{position:relative;height:150px;margin:4px -24px 0 -21px}.mbLi .bd{position:absolute;inset:0;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;padding:0 calc(50% - 24px);-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}.mbLi .bd::-webkit-scrollbar{display:none}
.home .hMb .mbLi button[aria-pressed]{background:none!important}.home .hMb .mbLi button{position:relative;flex:none;width:48px;height:150px;scroll-snap-align:center}
.mbLi b{position:absolute;left:0;right:0;bottom:10px;text-align:center;font:500 18px/28px var(--sf);transition:color .2s}.mbLi .on b{color:var(--cp);font-weight:600}
.mbLi u{position:absolute;left:14px;width:20px;background:#b9b09b;transition:background .2s}.mbLi .on u{background:var(--ik)}
.mbLi s{position:absolute;left:0;right:0;text-align:center;text-decoration:none;font:600 13px/1 var(--sf);opacity:0;transition:opacity .2s}.mbLi .on s{opacity:1}
.mbLi .dz{position:absolute;left:0;right:0;height:1px;background:var(--ik)}.mbLi .rd{position:absolute;left:50%;bottom:2px;width:44px;height:44px;margin-left:-22px;border-radius:50%;background:var(--ik)}
#mbTr{transition:opacity .16s}#mbTr.x{opacity:0}#mbTr .mbD{border:0;box-shadow:none;padding-top:6px}
.home .hMb .mbPl{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:48px;margin:20px 0 0;border-radius:24px!important;background:var(--gr);font:600 15px var(--sf);text-align:center}.mbTa{height:0;overflow:hidden;margin-left:-22px;padding-left:22px}
.home .hMb .mbGf{display:inline-flex;align-items:center;gap:8px;height:40px;margin:4px 0 0;padding:0 16px;border-radius:20px!important;background:var(--gr);font:500 15px var(--sf)}
/* une partie ouverte, au fil des heures (courbe.js) */
.mbHe{position:relative;-webkit-user-select:none;user-select:none}.mbHe canvas{display:block;margin:-6px 0 0 -21px}.mbHe .tr{display:block;margin:2px 0 26px;font:600 20px/1 var(--sf)}
.hMb .mbHe .gr text{letter-spacing:.02em}.hMb .mbHe .gr text:not([text-anchor]){text-transform:uppercase;letter-spacing:.06em}
.mbHe .pi{position:relative;height:52px;margin:22px 0 0;border-radius:26px;background:var(--gr);touch-action:none;cursor:grab;outline-offset:3px}
.mbHe .pi b{position:absolute;top:4px;height:44px;border-radius:22px;background:var(--ik);color:var(--cp);font:600 16px/44px var(--sf);text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap;transition:transform .25s cubic-bezier(.3,1.4,.5,1),box-shadow .25s}
.mbHe .pi.on{cursor:grabbing}.mbHe .pi.on b{transform:scale(1.1);box-shadow:0 6px 18px rgba(43,42,38,.3)}
.mbBx{display:flex;gap:10px;padding:16px 0 4px}.home .hMb .mbBx button{height:46px;padding:0 20px;border-radius:23px!important;background:var(--gr);font:600 15px var(--sf);text-align:center}.home .hMb .mbBx .p{flex:1;background:var(--ik)!important;color:var(--cp)}.home .hMb .mbBx .s{color:var(--rg)}.home .hMb .mbBx:has(.c) button{padding:0 12px;white-space:nowrap}.home .hMb .mbBx button.c{flex:none;width:46px;padding:0;display:grid;place-items:center;background:var(--bt)!important;box-shadow:var(--ob)}
@media(max-width:350px){.mbBx:has(.c){flex-wrap:wrap}.home .hMb .mbBx:has(.c) .p{flex-basis:100%}.home .hMb .mbBx:has(.c) .s{flex:1}}
/* le point de la partie ouverte est posé sur le trait, à côté de la ligne : elle se glisse sans l'emporter, et le trait reste entier */
.mbPo{position:relative;z-index:3;display:block;height:0}.mbPo::before{content:"";position:absolute;left:-4px;top:22px;width:8px;height:8px;border-radius:50%;background:var(--ac)}
/* le grand chiffre */
.mbN{display:flex;align-items:flex-end;gap:16px;margin:34px 0 0}
.mbN b{flex:none;margin-left:-4px;font:600 108px/.74 var(--sf);letter-spacing:-.02em}
.mbN p{margin:0 0 6px;font-size:11px;line-height:1.5;letter-spacing:.1em;text-transform:uppercase}
.mbN~.mbT{margin-top:34px}
/* les tableaux : doubles filets, colonnes, une ligne = un bouton */
.mbTb{position:relative;margin:20px 0 0 -22px;padding:2px 0;border-top:1px solid var(--ik);border-bottom:1px solid var(--ik)}
.home .hMb .mbR,.mbH,.mbCh{position:relative;display:grid;align-items:stretch;width:100%;box-sizing:border-box;padding-left:22px}
.home .hMb .mbR{min-height:44px;border-bottom:1px solid rgba(43,42,38,.24);font-size:var(--t)}
.mbTb>:last-child{border-bottom-color:var(--ik)!important}
.mbH{height:34px;border-top:1px solid var(--ik);border-bottom:1px solid var(--ik);font-size:clamp(9px,2.55vw,10.5px);letter-spacing:0;text-transform:uppercase;color:var(--mu)}
.mbR>span,.mbH>span{display:flex;align-items:center;justify-content:flex-end;min-width:0;padding:0 5px;white-space:nowrap}
.mbR>span:first-child,.mbH>span:first-child{justify-content:flex-start;padding-left:0}
.mbR>span+span,.mbH>span+span{border-left:1px solid rgba(43,42,38,.24)}
.mbR .m,.mbH .m{color:var(--mu)}.mbR .r{color:var(--rg);font-weight:600}
.home .hMb button.mbR:active{background:rgba(43,42,38,.06)}
.home .hMb button.mbR[aria-expanded="true"]:not(.mbTo){border-bottom-color:transparent}
.mbP{grid-template-columns:104fr 42fr 38fr 45fr 45fr 43fr}
/* l'icône de la carte de partie, dans la case du nom */
.home .hMb .mbPc{position:absolute;z-index:2;left:calc(22px + (100% - 22px)*104/317 - 44px);top:0;width:44px;height:100%;min-height:0;display:grid;place-items:center;padding:0 0 0 16px;border:0;border-radius:0;background:none;color:var(--ik)}.mbPc svg{width:17px;height:17px;opacity:.72}.home .hMb .mbPc:active svg{opacity:1}.mbGl.av .n{padding-right:26px!important}@media(max-width:350px){.mbGl.av .n{padding-right:4px!important}.home .hMb .mbPc{padding-top:19px}.mbPc svg{width:15px;height:15px}} /* petit écran : l'icône à côté de la date, le nom garde sa place */
.home .hMb .mbR.mbP{min-height:52px}
.mbP .n{flex-direction:column;align-items:flex-start!important;justify-content:center!important;gap:4px;padding:6px 4px 6px 0;white-space:normal}
.mbP .n b{font-weight:500;overflow-wrap:anywhere}.mbP .n i{font-style:normal;font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--mu);line-height:1.35}
.mbP .n em{display:inline-block;width:10px;height:2px;margin:0 4px 3px 0;background:var(--ac)}
.home .hMb .mbS{font-weight:600}.mbS .n{grid-column:1/3}.mbS .n b{font-weight:600}
.mbTo{grid-template-columns:minmax(0,1fr) 48fr;grid-template-columns:minmax(0,1fr) 48px}
.mbK{grid-template-columns:minmax(0,1fr) auto}.mbK>span+span{min-width:74px;box-sizing:border-box}.home .hMb .mbR.mbK{min-height:36px}
.mbJ{grid-template-columns:127fr 74fr 60fr 56fr}.mbJ.un{grid-template-columns:127fr 74fr 82fr}.home .hMb .mbR.mbJ{min-height:54px}.mbJ>span:nth-child(2){justify-content:center;padding:0}.mbJ>span:first-child{flex-wrap:wrap}.mbJ small{flex-basis:100%;font-size:11px;line-height:1.3;color:var(--mu)}
.mbQ{grid-template-columns:124fr 146fr 44fr}.mbQ>span:nth-child(2){justify-content:flex-start;padding-left:8px}.home .hMb .mbR.mbQ{min-height:40px}
.mbC{grid-template-columns:minmax(0,1fr) auto 64px}.mbC>span{border:0!important;padding:0!important}.home .hMb .mbR.mbC{min-height:48px}.mbCh{height:22px;border-top:1px solid var(--ik)}
.mbC em{position:absolute;right:0;bottom:-7px;z-index:1;padding-left:10px;background:var(--pp);font-style:normal;font-size:10.5px;line-height:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--ik)}
.mbI{grid-template-columns:55fr 34fr 42fr 45fr 47fr 47fr 47fr}.home .hMb .mbI[aria-pressed="true"]{background:rgba(43,42,38,.08);font-weight:600}
.home .hMb .mbOp{grid-template-columns:minmax(0,1fr) auto;min-height:46px;padding:0 8px 0 44px;border:0;font:400 17px var(--sf);letter-spacing:0;text-transform:none}.home .hMb .mbOp>span{color:var(--ik)}.home .hMb .mbOp>span+span{color:var(--mu);font-size:15px}.mbOp>span+span{border:0;padding-right:12px}.home .hMb .mbOp[aria-pressed="true"]{color:var(--ik)}
.mbOp[aria-pressed="true"]::before{content:"";position:absolute;left:21px;top:14px;width:6px;height:12px;border:solid var(--ik);border-width:0 2px 2px 0;transform:rotate(42deg)}
.mbO:not(.mbM){display:flow-root;margin-left:22px;padding-bottom:14px}.mbTb>.mbO{border-bottom:1px solid rgba(43,42,38,.24);margin-left:0;padding-left:22px}
.mbO .mbT{margin-top:12px}
/* départs et approches */
.mbG{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;margin:20px 0 18px}
.mbG>div{text-align:center}.mbG>div:first-child{text-align:left}.mbG>div:last-child{text-align:right}.mbG:has(>:nth-child(4))>div{text-align:left}
.mbG b{display:block;font:600 26px/1 var(--sf)}.mbG span{display:block;margin-top:6px;font-size:var(--p);letter-spacing:.08em;text-transform:uppercase;color:var(--mu)}
/* le trou : la carte à gauche, ses chiffres et le gros plan du green à droite */
.mbD{display:flex;justify-content:space-between;margin:14px 0 0 -22px;padding-top:14px;border-top:1px solid var(--ik);box-shadow:inset 0 2px 0 var(--pp),inset 0 3px 0 var(--ik)}
.mbD h3{margin:6px 0 14px;font:600 28px/1 var(--sf)}
.mbD .mbTb{margin:0 0 14px}.mbD .mbTb::before{content:"";display:block;border-top:1px solid var(--ik)}.home .hMb .mbD .mbR{min-height:35px;padding-left:0}.mbD .mbK>span+span{min-width:0;border:0;padding-right:0}
.mbLg{display:flex;flex-wrap:wrap;gap:6px 18px;margin:16px 0 0;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--mu)}
.mbLg span{display:flex;align-items:center;gap:7px}.mbLg i{display:block;background:var(--ik)}.mbLg .b{width:20px;height:10px}.mbLg .l{width:20px;height:1px}.mbLg .q{width:8px;height:8px}.mbLg .o{width:9px;height:9px;border-radius:50%}.mbLg .v{color:var(--ik)}.mbLg .v i{background:var(--ac)}
.hMb .mbTs{margin-top:26px}.home .hMb .mbTs .mbR{min-height:38px}
/* messages, retour */
.mbV{margin:22px 0;line-height:1.6;color:var(--mu)}.mbX{margin:14px 0 18px}.home .hMb .mbX .mbLk{letter-spacing:.08em;color:var(--mu)}.mbAt{margin:80px 0}.mbAt .teeFil{margin:0}
.home .hMb .mbBt{display:block;width:100%;height:52px;margin:0 0 12px;background:var(--ik);color:var(--pp);font-size:12px;letter-spacing:.2em;text-align:center;text-transform:uppercase}.home .hMb .mbBt.g{border:1px solid var(--ik);background:none;color:var(--ik)}
/* écrans de 320 points : petit iPhone, ou iPhone réglé sur « Texte agrandi » */
@media (max-width:350px){.hMb .mbSt>span{padding:0 12px}.hMb svg text.m{font-size:9px;letter-spacing:0}.hMb svg text.s{font-size:8.5px}.mbH{font-size:8px}.mbT{gap:8px;font-size:10px;letter-spacing:.02em}.mbT [data-ct].on{font-size:11px}
.mbN b{font-size:92px}.mbG b{font-size:18px;letter-spacing:-.02em}.mbG span{letter-spacing:.02em}.home .hMb .mbF>*{gap:6px;padding:0 12px;font-size:14px}.mbLg{gap:6px 12px;font-size:10px;letter-spacing:.02em}}`;
  document.head.appendChild(s);}
