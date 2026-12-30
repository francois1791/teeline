// Tee Line : « Mode d'emploi », le trou où l'on suit la balle (choix de francois, 30 décembre 2026 : « un truc interactif, suivre la balle, qui défile au fur et à mesure »).
// La balle orange part du trait de la page, tombe sur la carte d'Europe, joue le trou 15 du Phare et revient au trait. Chaque geste de l'app s'explique quand il arrive.
//
// UNE SEULE HORLOGE : u, l'endroit où en est le défilement, en pas ; un pas = PAS hauteur d'écran. dessin(t) calcule tout depuis u et ne garde rien d'une image à
// l'autre : défiler vers le haut rejoue le trou à l'envers. Rien n'avance tout seul, sauf le fanion, la position et la balle qui attend.
// On peut aussi FAIRE le geste : glisser le bouton (GLISSE), déplacer le point de mesure, toucher une ligne ou un bouton dessiné (TOUCHE).
//
// Changer un texte ou un moment : la table MOTS. Le dessin de l'app (panneau, boutons, étiquette) vient de decouvrir-toile.js, comme dans les scènes : un écran
// de l'app qui change s'y change une fois pour les deux. Le trou vient de decouvrir-trou.js (écrit par outils/decouvrir/trou.py).
import {sur,IK,PP,AC,MU,LN,borne,sort,entre1,droit,va,ressort,mix,suite,dist,cadre,boite,rond,trait,filet,mot,large,compteur,drapeau,joueur,marque,doigt,etiquette,capsule,arrondi,bouton,panneau,passe} from './decouvrir-toile.js';
import {COTES,ICI,COS} from './decouvrir-carte.js';
import {N,A as ANGLE,TROUS,S as SURF,L as COURBES,LIP,H as HACH} from './decouvrir-trou.js';

/* ---------- le déroulé ---------- */
const PAS=.5,FIN=19.7;
const MOTS=()=>[ // de, à, titre, phrase
 [.75,3.2,tt('Choisir un parcours'),tt('Les golfs les plus proches de toi sont en tête.')],
 [3.5,5.35,tt('Préparer la partie'),tt('Le nombre de trous, puis la couleur des repères d’où tu joues.')],
 [5.8,7.4,tt('Lire l’écran de jeu'),tt('Le point bleu, c’est toi. Le grand chiffre, c’est la distance jusqu’au drapeau.')],
 [7.7,11.5,tt('Marquer un coup'),tt('Marche jusqu’à ta balle, puis glisse le bouton vers la droite.')],
 [11.8,13.55,tt('Mesurer'),tt('Déplace le point au doigt : la distance jusqu’à lui, puis de lui au drapeau.')],
 [13.85,17.85,tt('Finir le trou'),tt('À droite, un coup de plus. À gauche, la balle est dans le trou.')],
 [18.1,99,tt('La carte de score'),tt('À la fin, chaque trou est dessiné avec tes coups.')]];
// ce qui se fait aussi au doigt. GLISSE : [début, fin, sens] du bouton. TOUCHE : [de, à, haut, bas, où aller, hauteur du panneau], dans les 317 points du dessin
const GLISSE=[[10,10.7,1],[15.6,16.1,1],[17.1,17.7,-1]],TOUCHE=[[1.9,3,0,51,3.75,153],[3.9,5.3,107,163,6.3,163],[18.4,19.8,70,134,FIN+1.75,150]];
const DEP=[0,0],B1=[9,213],B2=[-3,N-5.4],PIN=[0,N]; // le départ, où tombent les deux coups, le drapeau : en mètres, le trou debout vers le bas de l'écran
const PT=[[12.1,[-10,262]],[12.5,[-16,318]],[12.9,[10,300]],[13.3,[-2,338]]]; // le point de mesure, tant qu'on ne le prend pas

/* ---------- les formes de la carte ---------- */
const COUL={bois:'#cdceb2',water:'#cfd8d3',fairway:'#e0d6bd',tee:'#e0d6bd',bunker:'#f7f1e2',green:'#cbbf98'};
const lire=E=>{const P=[];let a=0,b=0;for(let i=0;i<E.length;i+=2)P.push((a+=E[i])/10,(b+=E[i+1])/10);return P;}; // des écarts en décimètres aux points en mètres
const bornes=P=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<P.length;i+=2){a=Math.min(a,P[i]);c=Math.max(c,P[i]);b=Math.min(b,P[i+1]);d=Math.max(d,P[i+1]);}return [a,b,c,d];};
const rondi=P=>{const p=new Path2D(),n=P.length/2,q=i=>[P[2*(i%n)],P[2*(i%n)+1]],m=i=>mix(q(i),q(i+1),.5);p.moveTo(...m(0));for(let i=1;i<=n;i++)p.quadraticCurveTo(...q(i),...m(i));p.closePath();return p;};
const brut=(P,ferme)=>{const p=new Path2D();p.moveTo(P[0],P[1]);for(let i=2;i<P.length;i+=2)p.lineTo(P[i],P[i+1]);if(ferme)p.closePath();return p;};
const souple=P=>{const n=P.length/2;if(n<3)return brut(P);const p=new Path2D(),q=i=>[P[2*i],P[2*i+1]];p.moveTo(...q(0));for(let i=1;i<n-1;i++)p.quadraticCurveTo(...q(i),...(i===n-2?q(n-1):mix(q(i),q(i+1),.5)));return p;};
// le repère du trou : d'un point du parcours (nord en haut, en mètres) vers lui, et d'une position (latitude, longitude) vers lui
const T0=[124.5,-73.8],Ca=Math.cos(-ANGLE),Sa=Math.sin(-ANGLE),pl=p=>{const X=p[0]-T0[0],Y=p[1]-T0[1];return [X*Ca-Y*Sa,X*Sa+Y*Ca];};
const place=q=>pl([(q[1]-ICI[1])*111320*COS,-(q[0]-ICI[0])*111320]),MOI=pl([2100,900]);
let F=null,L,cote,GOLFS,PRES,PHARE; // faits une fois, à la première ouverture
function preparer(){if(F)return;F={};L={};
  for(const k in COUL)F[k]=(SURF[k]||[]).map(E=>{const P=lire(E);return {p:k==='tee'||P.length<12?brut(P,1):rondi(P),b:bornes(P)};});
  const lignes=M=>M.map(E=>{const P=lire(E);return {p:souple(P),b:bornes(P)};});for(const k in COURBES)L[k]=lignes(COURBES[k]);L.lip=lignes(LIP);cote=new Path2D(COTES);
  GOLFS=Object.entries(window.TEE_COURSES||{}).map(([id,g])=>({id,n:g.short,p:place(g.ll)})).map(g=>({...g,d:dist(g.p,MOI)/1000})).sort((a,b)=>a.d-b.d);
  PRES=GOLFS.filter((g,i)=>!GOLFS.slice(0,i).some(o=>dist(o.p,g.p)<1000)).slice(0,3);PHARE=GOLFS.find(g=>g.id==='phare')||{p:pl([0,0])};} // un seul point par endroit
const m2=v=>TeeU.yd?v/.9144:v,rd=v=>Math.round(m2(v));

/* ---------- la page ---------- */
const lie=t=>t.replace(/« /g,'«\u00a0').replace(/ ([»:;?!])/g,'\u00a0$1');
const LISTE='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M6 8h12M6 12h12M6 16h12"/></svg>';
// ce qui reste à l'écran quand on défile : la balle du trait, et le rond qui mène à la liste. À poser en premier dans la page
export const SUIT=()=>`<div class="dSuit"><i class="dBi" aria-hidden="true"></i><button type="button" class="dSom" tabindex="-1" aria-label="${tt('Tous les sujets')}">${LISTE}</button></div>`;
// après le titre. Le dessin n'est pas lu par VoiceOver : les mots disent tout, et la liste reprend chaque sujet en entier
export const PISTE=()=>`<p class="dDit">${tt('Suis la balle.')}</p><button type="button" class="dTous">${tt('Tous les sujets')}</button><section class="dPiste"><div class="dEcran"><canvas aria-hidden="true"></canvas><div class="dMots">${MOTS().map(([,,t,p])=>`<div><h2>${t}</h2><p>${lie(p)}</p></div>`).join('')}</div><i class="dPrise"></i><i class="dPrise rd"></i></div></section>`;
export const CSS=`.hDec .dSuit{position:sticky;z-index:10;top:0;height:0;margin:calc(-76px - var(--tS)) -24px calc(76px + var(--tS)) -52px;pointer-events:none}
.hDec .dBi{position:absolute;left:30.5px;top:0;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:var(--ac);visibility:hidden}
html:root body .home .hDec .dSom{position:absolute;right:24px;top:var(--tS);width:44px;height:44px;min-height:0;margin:0;padding:0;display:grid;place-items:center;border:0!important;border-radius:50%!important;background:var(--bt)!important;box-shadow:var(--ob)!important;color:var(--ik)!important;pointer-events:auto;visibility:hidden;translate:0 calc(-60px - var(--tS));transition:translate .32s cubic-bezier(.45,0,.25,1),visibility .32s;-webkit-tap-highlight-color:transparent}
html:root body .home .hDec .dSom.la{visibility:visible;translate:0 0}html:root body .home .hDec .dSom:active{background:var(--ba)!important}
.hDec .dSom:focus-visible,.hDec .dTous:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
#pick.all.desc .hDec .filR::after{height:40px} /* le trait redessiné sous le rond rejoint celui de la liste, dont la carte cache les premiers points */
.hDec .hTi{z-index:2}
.hDec .dDit{position:relative;z-index:2;margin:7vh 0 0;font:600 34px/1.1 var(--sf);letter-spacing:-.015em;color:var(--ik);pointer-events:none}
.home .hDec .dTous{position:relative;z-index:2;align-self:flex-start;height:44px;min-height:0!important;margin:8px 0 0!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--mu)!important;font:500 15px/44px var(--sf)!important;letter-spacing:0!important;text-transform:none!important;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px;-webkit-tap-highlight-color:transparent}
.hDec .dPiste{position:relative;margin:0 -24px 0 -52px}.hDec .dEcran{position:sticky;top:0;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.hDec .dEcran canvas{position:absolute;left:0;top:0;display:block}
.hDec .dMots{position:absolute;left:52px;right:24px;top:calc(var(--tS) + 54px);overflow:hidden;pointer-events:none}
.hDec .dMots>div{position:absolute;left:0;right:0;top:0;visibility:hidden;will-change:transform}
.hDec .dMots h2{margin:0;font:600 26px/34px var(--sf);letter-spacing:-.005em;color:var(--ik)}.hDec .dMots p{margin:4px 0 0;font:500 15px/1.45 var(--sf);color:#3d3a34;text-wrap:pretty}
@media(max-width:350px){.hDec .dMots h2{font-size:23px}.hDec .dMots p{font-size:14px}}
.hDec .dPrise{position:absolute;left:0;top:0;display:none}.hDec .dPrise.rd{width:92px;height:92px;margin:-46px 0 0 -46px}`;

/* Le trou suit la page d tant qu'elle est ouverte. pk : ce qui défile ; ligne() : la hauteur, à l'écran, du sujet ouvert (null : aucun) ; monte : la feuille de la carte
   monte à l'ouverture (monter), sinon elle est déjà là. Rend {monter, arreter} */
export function suivre(pk,d,{calme,ligne,monte}){
  preparer();const q=s=>d.querySelector(s),piste=q('.dPiste'),scene=q('.dEcran'),cv=q('canvas'),x=cv.getContext('2d'),mots=q('.dMots'),bi=q('.dBi'),som=q('.dSom'),pt=q('.hTi .hPt'),[pBtn,pPt]=d.querySelectorAll('.dPrise'),QUAND=MOTS();
  let Lp,W,H,dp,e,tS,Y0,Zt,S; // la largeur de la page, celle de la feuille et la hauteur, la finesse de l'écran, l'échelle des panneaux (dessinés pour 317), le haut de la page, la balle du titre, la place des mots, les vues
  let u=0,vise=0,prec=0,der=-1,libre=null,point=null,tenu=0,pris=null,arr=monte?0:1,vif=true,im=0,by=null;
  const ec=(v,p)=>{const X=(p[0]-v.p[0])*v.z,Y=(p[1]-v.p[1])*v.z,C=Math.cos(v.r),Q=Math.sin(v.r);return [v.cx+X*C-Y*Q,v.cy+X*Q+Y*C];};
  const haut=()=>PAS*H,bout=()=>FIN*PAS*H;

  function mesurer(){Lp=d.clientWidth;H=pk.clientHeight;dp=Math.min(3,window.devicePixelRatio||1);
    scene.style.height=H+'px';piste.style.height=bout()+H+'px';tS=pk.querySelector('.hHd').offsetTop;Y0=tS+102;
    piste.style.marginTop='0';piste.style.marginTop=-piste.offsetTop+'px'; // la carte commence en haut de la page, sous le titre
    const top=tS+54;Zt=top+Math.max(...[...mots.children].map(m=>m.offsetHeight))+16;mots.style.height=Zt-top-6+'px';
    // dans une fenêtre d'ordinateur peu haute, la feuille se resserre comme un petit téléphone : sinon les panneaux du bas prennent la place de la carte. Sur un téléphone, toute la largeur
    W=Lp<pk.clientWidth?Math.min(Lp,Math.max(220,Math.round((H-Zt)*.81))):Lp;e=W/317;cv.width=Math.round(W*dp);cv.height=Math.round(H*dp);cv.style.width=W+'px';cv.style.height=H+'px';
    const h=Math.max(90,H-150*e-Zt),cx=W/2,cy=Zt+h*.5,V=(p,z,r=0,y=cy)=>({p,z,r,cx,cy:y});
    S={h,loin:V(pl([330000,-520000]),W/2940000,ANGLE,Zt+(H-Zt)*.5),pres:V(mix(MOI,PHARE.p,.5),W/21000,ANGLE,Zt+(H-153*e-Zt)*.5),plan:V(pl([0,6]),Math.min(W*.92/1090,h/760),ANGLE,Zt+(H-163*e-Zt)*.5),
      trou:V([-6,N*.5],Math.max(.1,(h-92)/N),0,cy+24),coup:V([0,0],h/62),arc:V([2,(B1[1]+N)/2+4],Math.max(.2,(h-84)/(N-B1[1]+22)),0,cy+22),green:V(mix(B2,PIN,.5),h/27,0,cy+8)};}

  /* la carte : les côtes de loin, le parcours de près, et ses pentes au plus près */
  function carte(v){const p1=1/v.z,z=v.z,ray=Math.hypot(W,H)/z*.62,m=v.p,vu=b=>b[2]>m[0]-ray&&b[0]<m[0]+ray&&b[3]>m[1]-ray&&b[1]<m[1]+ray;
    x.save();x.translate(v.cx,v.cy);x.rotate(v.r);x.scale(z,z);x.translate(-m[0],-m[1]);x.lineJoin=x.lineCap='round';
    if(z<.03){x.save();x.rotate(-ANGLE);x.translate(-T0[0],-T0[1]);x.scale(1000,1000);x.strokeStyle='rgba(43,42,38,.55)';x.lineWidth=p1/1000;x.stroke(cote);x.restore();}
    if(z>.012){const t=(M,c,l)=>{x.strokeStyle=c;x.lineWidth=l*p1;for(const o of M)if(vu(o.b))x.stroke(o.p);};
      for(const k in COUL){x.fillStyle=COUL[k];for(const o of F[k])if(vu(o.b))x.fill(o.p);if(k==='fairway'&&z>.5){t(L.minor,'rgba(43,42,38,.2)',.8);t(L.major,'rgba(43,42,38,.34)',1.1);}}
      const pr=borne((z-2.4)/3);if(pr){x.strokeStyle=`rgba(43,42,38,${.3*pr})`;x.lineWidth=.8*p1;x.beginPath();for(let i=0;i<HACH.length;i+=4){const Y=HACH[i+1]/10;if(Y<m[1]-ray)continue;if(Y>m[1]+ray)break;const X=HACH[i]/10;x.moveTo(X,Y);x.lineTo(X+HACH[i+2]/10,Y+HACH[i+3]/10);}x.stroke();t(L.lip,`rgba(43,42,38,${.7*pr})`,1.4);t(L.green,`rgba(43,42,38,${.42*pr})`,.8);}
      const f=borne((z-.05)*8);if(f)for(const k in COUL)if(k!=='bois')t(F[k],`rgba(43,42,38,${(k==='green'?.9:.6)*f})`,k==='green'?1.3:1);}
    x.restore();}

  /* la balle qu'on suit : orange, du trait jusqu'au trou */
  const bille=([a,b],r=5,h=0)=>{if(h>0)rond(a,b,r*.7,'rgba(43,42,38,.24)');rond(a,b-h,r+h*.022,AC,r>5.4?IK:null,1.1);};
  const volee=(a,b,k,h)=>{const P=q=>{const g=mix(a,b,q);return [g[0],g[1],Math.sin(Math.PI*q)*h];},g=P(k);
    for(let i=18;i>0;i--){const q=k-i*.012;if(q<=0)continue;const p=P(q);rond(p[0],p[1]-p[2],(1-i/19)*3.6,`rgba(228,87,46,${.36*(1-i/19)})`);}bille(g,6.4,g[2]);};
  const bas=(y,h,f)=>{if(y<=0)return;x.save();x.translate(0,H-h*e*y);x.scale(e,e);f();x.restore();}; // un panneau du bas, à l'échelle des scènes. y : 0 rangé, 1 en place
  const TX={dans:tt('dans le trou'),encore:tt('encore un coup'),glisser:tt('Glisser pour marquer'),annuler:tt('Glisser pour annuler')},TB=k=>({k,par:4,sc:'+3',mot:k?[tt("pour l'eagle"),tt('pour le birdie')][k-1]:tt('Départ')}),
    REP=[['#fff',tt('Blancs')],['#f2c230',tt('Jaunes')],['#2b6fd6',tt('Bleus')],['#d6362b',tt('Rouges')]],NB=['18','9'].map(n=>tt('{0} trous',n)),DE=[{t:tt('Trou {0}',15)},{t:tt('Par {0}',4)},{t:'GPS',rond:'#4f8a3c'}];
  const pointe=()=>point||suite(u,PT,entre1);

  function dessin(t){
    sur(x);x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H); // au-dessus de la feuille rien n'est peint : le trait de la page se voit, et la corde du retour au pouce avec lui
    const top=mix(mix(H,H*.6,arr),Zt,va(u,.05,.9));x.fillStyle=PP;x.fillRect(0,top,W,H-top);
    let v=passe(S.loin,S.pres,va(u,1.35,2.15));
    if(u>3)v=passe(S.pres,S.plan,va(u,3.02,3.5));if(u>5.3)v=passe(S.plan,S.trou,va(u,5.4,6.35));if(u>7.4)v=passe(S.trou,S.coup,va(u,7.45,7.95));
    const f1=va(u,8.05,9.05,k=>1-(1-k)**1.4),f2=va(u,14.05,15,k=>1-(1-k)**1.4),aB1={...S.coup,p:B1};
    if(f1>0)v={...S.coup,p:mix(DEP,B1,f1)};if(u>11.4)v=passe(aB1,S.arc,va(u,11.5,12.05));if(u>13.4)v=passe(S.arc,aB1,va(u,13.45,13.95));
    if(f2>0){const a={...S.coup,p:mix(B1,B2,f2)};v=passe(a,{...S.green,p:mix(a.p,S.green.p,va(u,14.7,15.1))},va(u,14.6,15.15));}
    if(u>17.8)v=passe(S.green,S.trou,va(u,17.95,18.75));
    const P=p=>ec(v,p);let b=null; // b : où est la balle, à l'écran
    x.save();x.beginPath();x.rect(0,top,W,H-top);x.clip();carte(v);
    /* choisir : tous les golfs, puis les plus proches */
    const go=1-va(u,3.1,3.5);if(go>0){const me=P(MOI),R=va(u,.1,1.2,droit);if(R>0&&R<1)rond(...me,R*W*1.1,null,`rgba(43,100,176,${.35*(1-R)})`,1.4);
      for(const g of GOLFS){const [a,c]=P(g.p);if(a<-9||a>W+9||c<top-9||c>H+9||u<1.35&&(a<4||a>W-4))continue;const i=PRES.indexOf(g),k=i<0?0:va(u,1.95+i*.1,2.25+i*.1)*(1-va(u,3,3.2));if(k>0)trait(me,[a,c],k,{e:1.3,tirets:[2,4]});if(g===PHARE&&u>.6)continue;rond(a,c,(2.2+k*3+va(u,1.35,2.1))*go,IK,PP,.8);}
      joueur(me,t,1.1*go);b=P(PHARE.p);}
    /* préparer : les dix-huit trous */
    const ko=1-va(u,5.45,5.8);if(u>3.2&&ko>0)TROUS.forEach((l,i)=>{const k=ressort(u,3.35+i*.045,.4)*ko;if(k<=0)return;const Q=l.map(P),on=i===14;for(let j=1;j<Q.length;j++)trait(Q[j-1],Q[j],Math.min(1,k),{e:1.3});const f=Q.at(-1);rond(...f,8.4*k,on?IK:PP,IK,1);if(k>.6)mot(f[0],f[1]+3.4,i+1,{s:9.5,w:600,m:1,col:on?PP:IK});});
    if(u>3)b=mix(P(PHARE.p),P(DEP),va(u,3.02,3.5));
    /* sur le trou */
    const tr=va(u,5.75,6.2);
    if(tr>0){const a=P(DEP),f=P(PIN),p1=P(B1),p2=P(B2);
      drapeau(f,t,ressort(u,6.1,.35),{s:u>14.7&&u<18.4?1.9:1.35});
      // les deux mots de l'écran de jeu, le temps de les lire, calés à droite
      const l1=va(u,6.45,6.75)*(1-va(u,7.3,7.45));if(l1>0)for(const [y,n,de] of [[a[1],tt('Toi'),a[0]+16],[f[1]-8,tt('Drapeau'),f[0]+26]]){const l=large(n,{s:17,w:600});trait([de,y],[W-l-32,y],l1,{e:1});cadre(W-l-24,y-14,(l+2)*l1,28,()=>mot(W-l-24,y+5.5,n,{s:17,w:600}));}
      // le joueur suit sa balle à pied
      const w1=va(u,8.75,9.7,entre1),w2=va(u,14.75,15.45,entre1),j=P(w2>0?mix(B1,B2,w2):mix(DEP,B1,w1)),mes=va(u,11.75,12.1)*(1-va(u,13.35,13.6)),fini=va(u,17.9,18.2);
      if(fini<=0&&mes<=0&&u<16.35)trait(j,f,tr,{e:1.5,tirets:[3,6]});
      if(u>10.7)trait(p1,a,va(u,10.75,11.2),{e:1.7});if(u>16.1)trait(p2,p1,va(u,16.1,16.35),{e:1.7});if(u>17.9)trait(p2,f,va(u,18.5,18.9),{e:1.7});
      if(u>10.7)marque(p1,1,u,10.7,{gauche:1,s:1.25});if(u>16.1)marque(p2,2,u,16.1,{gauche:1,s:1.25});
      if(fini<1)joueur(j,t,1.25*tr*(1-fini));
      if(mes>0){const c=pointe(),o=P(c),lab=(m,g,n)=>{const r=large(n,{s:14,w:600}),l=r+large(TeeU.u,{s:11})+25,X=Math.min(W-l-10,Math.max(10,g?m[0]-l-14:m[0]+14));arrondi(X,m[1]-14,l,28,PP,IK,6);mot(X+11,m[1]+5,n,{s:14,w:600});mot(X+14+r,m[1]+5,TeeU.u,{s:11,col:MU});};
        trait(p1,o,mes,{e:1.7,tirets:[3,5]});trait(o,f,mes,{e:1.7,tirets:[3,5]});rond(...o,(13+(tenu===2?7:0))*mes,'rgba(236,228,210,.65)',IK,1.6);rond(...o,2.6*mes,IK);
        if(mes>.6){lab(mix(p1,o,.5),0,rd(dist(B1,c)));lab(mix(o,f,.5),o[0]>W/2+20,rd(dist(c,PIN)));}}
      const ro=va(u,16.45,16.95,sort),to=va(u,16.92,17.05);b=f1<=0?a:f2<=0?p1:f2<1?null:mix(p2,f,ro);if(f1>0&&f1<1){b=null;volee(a,p1,f1,S.h*.17);}if(f2>0&&f2<1)volee(p1,p2,f2,S.h*.24);
      if(b&&u<=18&&to<1)bille(b,6.4*(1-to));
      if(to>=1){const o=va(u,17,17.35);if(o<1)rond(...f,8+46*o,null,`rgba(228,87,46,${1-o})`,2.4);}}
    x.restore();
    /* au départ de la page, la balle quitte le titre et descend le long du trait jusqu'au golf */
    if(u>0&&u<5.9&&b){const k=va(u,0,.95,entre1),o=[30.5,Y0],c=[30.5,mix(Y0,b[1],.9)];bille(k<1?mix(mix(o,c,k),mix(c,b,k),k):b,mix(4.5,6.4,va(u,5.2,5.9)));}
    if(top<H){x.fillStyle=IK;x.fillRect(0,Math.round(top),W,1);if(W<pk.clientWidth){x.fillRect(0,top,1,H);x.fillRect(W-1,top,1,H);}} // sur un écran large, la page est une colonne : la feuille a ses deux bords
    /* le bas de l'écran : ce que l'app montre vraiment à ce moment. Un panneau monte quand l'autre finit de descendre : jamais une moitié d'écran vide, où que la page s'arrête */
    x.save();x.beginPath();x.rect(0,top,W,H);x.clip();
    bas(va(u,1.85,2.2)*(1-va(u,3.05,3.35)),153,()=>{boite(0,0,317,160,PP);filet(0,0,317);PRES.forEach((g,i)=>{const Y=1+i*51,ap=i?0:va(u,2.7,2.9),li=(fd,a,c)=>{boite(0,Y,317,51,fd);rond(24,Y+25,3.8,g===PHARE?AC:IK,fd===IK?PP:null,.8);mot(40,Y+31,g.n,{s:17,w:600,col:a});mot(299,Y+30,`${TeeL.dec(TeeU.k(g.d).toFixed(1))} ${TeeU.uk}`,{s:12,r:1,col:c});};li(PP,IK,MU);if(i<2)filet(18,Y+50,281,1,LN);if(ap>0)cadre(0,Y,317*ap,51,()=>li(IK,PP,PP));});});
    bas(va(u,3.15,3.5)*(1-va(u,5.32,5.6)),163,()=>{boite(0,0,317,170,PP);filet(0,0,317);capsule(18,12,281,36,NB,0);capsule(18,55,281,44,REP,ressort(u,4.55,.3),(X,i,[c,n])=>{rond(X,70,5.6,c,IK,.9);mot(X,92,n,{s:n.length>8?9.5:10.5,f:'sf',m:1});},16);bouton(18,107,281,44,ttc('lancer','Départ'),{appui:va(u,5.1,5.15)*(1-va(u,5.25,5.3))});
      doigt(u,[{t:4.5,h:.08,x:18+281*.375,y:77},{t:5.1,h:.1,x:158,y:129}]);});
    if(tr>0){x.save();x.translate(0,top);x.scale(e,e);etiquette(12,12,DE,va(u,5.8,6.15,sort));x.restore();}
    const jeu=va(u,5.42,5.8)*(1-va(u,17.85,18.1));
    if(jeu>0){const w1=va(u,8.75,9.7,entre1),w2=va(u,14.75,15.45,entre1),n0=rd(N),n1=rd(dist(B1,PIN)),n2=rd(dist(B2,PIN)),val=w2>0?mix(n1,n2,w2):mix(n0,n1,w1),g1=va(u,10,10.7,droit)*(1-va(u,11.3,11.5)),pr=va(u,15.05,15.4),g2=va(u,15.6,16.1,droit)*(1-va(u,16.2,16.4)),g3=va(u,17.1,17.7,droit),an=u<14?va(u,10.7,10.85)*(1-va(u,11.25,11.35)):0;
      bas(jeu,150,()=>{panneau(0,150,u>16.45?mix(n2,0,va(u,16.45,16.95)):val,TeeU.u,{gl:pr>.5?g2-g3:g1,pres:pr,annule:an,reste:1-va(u,10.8,11.3,droit),tab:TB(u>16.1?2:u>10.7?1:0),T:TX});
        if(!tenu)doigt(u,[{t:9.98,h:.76,par:[[10,[43,101]],[10.7,[274,101]]],e:droit},{t:15.58,h:.56,par:[[15.6,[158,101]],[16.1,[274,101]]],e:droit},{t:17.08,h:.66,par:[[17.1,[158,101]],[17.7,[43,101]]],e:droit}]);});}
    bas(va(u,18.05,18.4),150,()=>{x.save();x.shadowColor='rgba(43,42,38,.2)';x.shadowBlur=14*e;arrondi(0,0,317,200,PP,null,24,0);x.restore();compteur(18,58,va(u,18.45,18.6)+va(u,18.65,18.8)+va(u,18.85,19),48,IK,600,'sf');cadre(150,34,150,34,()=>mot(299,57+(1-va(u,18.95,19.2,sort))*34,tt('Birdie'),{s:16,w:600,r:1}));bouton(18,76,281,50,tt('Trou {0}',16),{fleche:1});});
    x.restore();}

  /* les mots montent avec la page, et sortent par le haut */
  function textes(){const hm=mots.clientHeight;[...mots.children].forEach((m,i)=>{const [a,b]=QUAND[i],y=(1-va(u,a-.18,a+.18,entre1))*hm-va(u,b-.18,b+.18,entre1)*hm;m.style.transform=`translateY(${y}px)`;m.style.visibility=Math.abs(y)<hm?'visible':'hidden';});}

  const enCours=()=>GLISSE.find(([i,f])=>u>i-.55&&u<f-.02);
  // ce que le doigt peut prendre, posé sur le dessin. pouce.js laisse ces deux-là tranquilles : le bouton part du bord gauche, comme le geste du retour
  function prises(){const g=enCours()||pris&&pris.g,o=u>12&&u<13.4,s=pBtn.style,r=pPt.style;s.display=g?'block':'none';r.display=o?'block':'none';
    if(g){s.left=18*e+'px';s.top=H-80*e+'px';s.width=W-36*e+'px';s.height=62*e+'px';}if(o){const [a,b]=ec(S.arc,pointe());r.left=a+'px';r.top=b+'px';}}

  function tour(n){if(!vif)return;im=requestAnimationFrame(tour);const dt=Math.min(.05,Math.max(0,(n-prec)/1000));prec=n;const st=pk.scrollTop;vise=Math.max(0,Math.min(FIN,st/haut()));
    if(libre!=null)u=vise=libre;else{u+=(vise-u)*(1-Math.exp(-dt*(calme?99:9)));if(Math.abs(vise-u)<.002)u=vise;}
    if(point&&(u<11.9||u>13.45))point=null;
    // en haut de la page, la balle est le point du titre, et elle sautille ; dès qu'on défile elle le quitte, et il reste un rond vide
    d.classList.toggle('loin',u>0);pt.style.translate=u>0||calme||arr<1?'':`0 ${Math.max(0,Math.sin(n/1000*2.6))*9}px`;
    // après le trou, la balle ressort et rejoint le trait : elle roule devant les sujets, et s'arrête devant celui qu'on ouvre
    const re=st-bout(),k=re>0&&u>=FIN-.03?va(re/H,.02,.62,entre1):0;bi.style.visibility=k>0?'visible':'hidden';som.classList.toggle('la',st>tS+44&&re<H*.4);
    if(k>0){const l=ligne(),y=l!=null&&l>tS+54&&l<H-20?l:H*.5;by=by==null||calme?y:by+(y-by)*(1-Math.exp(-dt*9));const a=ec(S.trou,PIN),z=[30.5,by],o=[a[0],a[1]-re],c=[z[0]+40,z[1]+60],m=mix(mix(o,c,k),mix(c,z,k),k);bi.style.left=m[0]+'px';bi.style.top=m[1]+'px';}else by=null;
    if(re>H||calme&&u===der)return;der=u;dessin(calme?0:n/1000);textes();prises();}

  /* ---------- au doigt ---------- */
  const aller=p=>pk.scrollTo({top:p*haut(),behavior:calme?'auto':'smooth'}),ou=ev=>{const r=cv.getBoundingClientRect();return [ev.clientX-r.left,ev.clientY-r.top];};
  scene.addEventListener('pointerdown',ev=>{if(!ev.isPrimary||ev.button)return;const [a,b]=ou(ev);
    if(ev.target===pBtn&&enCours())pris={g:enCours(),x0:a,y0:b}; // le bouton n'est pris que si le doigt part de côté : vers le haut ou le bas, la page défile
    else if(ev.target===pPt){pris={pt:1};tenu=2;der=-1;}
    if(pris&&!pris.tap)scene.setPointerCapture(ev.pointerId);else pris={tap:[a,b]};});
  scene.addEventListener('touchmove',ev=>{if(tenu)ev.preventDefault();},{passive:false}); // tant qu'on tient le bouton ou le point, la page ne défile pas
  scene.addEventListener('pointermove',ev=>{if(!pris||pris.tap)return;const [a,b]=ou(ev);
    if(pris.pt){const v=S.arc;point=[Math.max((26-v.cx)/v.z+v.p[0],Math.min((W-26-v.cx)/v.z+v.p[0],(a-v.cx)/v.z+v.p[0])),Math.min(N-4,Math.max(B1[1]+4,(b-v.cy)/v.z+v.p[1]))];der=-1;return;}
    if(!tenu){if(Math.abs(a-pris.x0)<5||Math.abs(a-pris.x0)<Math.abs(b-pris.y0))return;tenu=1;pris.u0=Math.max(pris.g[0],u);pris.x0=a;}
    const [i,f,s]=pris.g,l=(i<11?231:115)*e;libre=Math.min(f+.02,Math.max(i,pris.u0+(a-pris.x0)*s/l*(f-i)));pk.scrollTop=libre*haut();});
  const lacher=ev=>{const p=pris,g=tenu;pris=null;tenu=0;der=-1;if(!p||p.pt||p.g&&!g)return;
    if(p.g){const [i,f]=p.g,k=libre;libre=null;if(k==null)return;const oui=(k-i)/(f-i)>.55;if(oui&&window.teeTic)teeTic();aller(oui?f+.12:i);return;}
    if(ev.type!=='pointerup')return;const [a,b]=ou(ev);if(Math.hypot(a-p.tap[0],b-p.tap[1])>8)return;
    const z=TOUCHE.find(([i,f,h,k,,t])=>{const y=(b-(H-t*e))/e;return u>i&&u<f&&y>h&&y<k;});if(z)aller(z[4]);};
  scene.addEventListener('pointerup',lacher);scene.addEventListener('pointercancel',lacher);
  const liste=()=>{u=vise=FIN;pk.scrollTop=q('.dCh').getBoundingClientRect().top+pk.scrollTop-tS-61;q('.dU').focus({preventScroll:true});};
  som.onclick=q('.dTous').onclick=liste;

  const taille=()=>{if(!vif||!d.clientWidth||d.clientWidth===Lp&&pk.clientHeight===H)return;const p=vise,av=bout()+H,st=pk.scrollTop;mesurer();der=-1;if(st>0)pk.scrollTop=p<FIN?p*haut():st+bout()+H-av;};
  mesurer();addEventListener('resize',taille);if(arr===1)dessin(0);textes();im=requestAnimationFrame(n=>{prec=n;tour(n);});
  return {
    monter(apres,ms=760){const t0=performance.now()+apres,pas=n=>{if(!vif||arr>=1)return;arr=va(n,t0,t0+ms);der=-1;if(arr<1)requestAnimationFrame(pas);};requestAnimationFrame(pas);},
    // reste : on arrête le mouvement, la dernière image demeure le temps que la page se referme ; sinon la toile est rendue au téléphone
    arreter(reste){vif=false;cancelAnimationFrame(im);removeEventListener('resize',taille);pt.style.translate='';if(!reste)cv.width=cv.height=0;},
    etat:()=>({u,point,tenu,FIN,PAS,H}),ou:p=>ec(S.arc,p||pointe())};}
