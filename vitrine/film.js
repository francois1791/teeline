// La vitrine de Tee Line : une seule prise, en trois temps, le long du trait. Repérer, Jouer, Analyser.
// Rien n'est filmé : tout est dessiné à chaque image d'après l'heure t. La vue ne coupe jamais, rien ne disparaît en fondu ;
// toucher un mot fait défiler le film jusqu'à lui.
import {IK,PP,AC,MU,GRIS,LN,borne,doux,sort,entre1,droit,va,ressort,mix,dist,des,m15,DROIT,vue,vues,ecran,sur,cadre,rond,trait,filet,double,mot,cap,large,roule,compteur,drapeau,joueur,vol,balle,marque} from './toile.js';
import {SOL,ARBRES,RELIEF,TROUS} from './carte.js';

const M=()=>window.vitrine.mots; // les mots dessinés sur la carte, dans la langue de la page (textes.js)
const $=q=>document.querySelector(q),film=$('.film'),cv=film.firstElementChild,x=cv.getContext('2d');sur(x);
const calme=matchMedia('(prefers-reduced-motion: reduce)');
const P=[0,10.6,22.4],T=34,FIXE=[8.6,14.2,29.8]; // le début de chaque temps, la durée de la boucle, l'image montrée sans animation

/* ---------- la carte ---------- */
const memo={},P2=d=>memo[d]||(memo[d]=new Path2D(d));
const TEINTE={water:'#cfd8d3',fairway:'#dcdcc0',tee:'#d3d6b4',bunker:'#f8f2e3',green:'#bccb9d'},ORDRE=Object.entries(TEINTE),BOIS='#cbd0b4';
// k : de 0 à 1, la carte se dessine : les courbes de niveau, puis les contours, puis la couleur qui gagne
function carte(v,k=1){const e=1/v.z,re=va(k,0,.62,entre1),en=va(k,.12,.8,entre1),co=va(k,.42,1,entre1),fin=borne((v.z-.45)*1.7),W0=S.mw;
  x.save();x.translate(v.cx,v.cy);x.rotate(v.r);x.scale(v.z,v.z);x.translate(-v.p[0],-v.p[1]);x.lineJoin=x.lineCap='round';
  const plume=(d,col,l,L,q)=>{if(q<=0)return;x.strokeStyle=col;x.lineWidth=l*e;if(q<1)x.setLineDash([L*q,L*1.02]);x.stroke(P2(d));if(q<1)x.setLineDash([]);};
  if(co>0){x.save();if(co<1){x.beginPath();x.arc(-40,60,co*760,0,7);x.clip();}x.fillStyle=BOIS;x.fill(P2(ARBRES));for(const [n,f] of ORDRE){x.fillStyle=f;x.fill(P2(SOL[n]));}x.restore();}
  plume(RELIEF.minor,`rgba(43,42,38,${.13+.07*fin})`,.75,420,re);plume(RELIEF.major,`rgba(43,42,38,${.26+.08*fin})`,1,520,re);
  if(v.z>2)plume(RELIEF.green,`rgba(43,42,38,${.34*borne((v.z-2)/1.6)})`,.7,60,1);
  plume(ARBRES,'rgba(43,42,38,.3)',.7,260,en);for(const [n] of ORDRE)plume(SOL[n],n==='green'?'rgba(43,42,38,.85)':'rgba(43,42,38,.62)',n==='green'?1:.9,n==='fairway'?900:120,en);
  x.restore();}

/* ---------- le trou qui se joue : le 15, dans son repère (0,0 = départ, 0,386 = drapeau) ---------- */
const O=[0,0],PIN=[0,386],B1=[-24,226],B2=[2.4,379.6],ROUTE=TROUS[14][2],LONG=TROUS[14][1],N0=Math.round(dist(O,PIN)),N1=Math.round(dist(B1,PIN)),N2=Math.round(dist(B2,PIN));
// les départs de toutes les parties : à droite de l'axe, le long de l'axe, sur le fairway ou non (exemple)
const DEP=[[-17,205,1],[-29,243,1],[-23,203,1],[-8,234,0],[-39,205,1],[-16,238,1],[-9,252,1],[-26,224,1],[-26,270,1],[-37,213,1],[-20,228,1],[-23,220,1],[-13,231,1],[-19,245,1],[-13,196,0],[-24,202,1]],
  tD=DEP.map((_,i)=>24+3.4*(i/DEP.length)**.85),DV=1.05,RANG=DEP.map((q,i)=>DEP.slice(0,i).filter(o=>o[2]===q[2]).length),NB=[1,0].map(b=>DEP.filter(q=>q[2]===b).length);

/* ---------- la mise en page ---------- */
let S={};
function mesurer(){const w=film.clientWidth,h=film.clientHeight,d=Math.min(2,devicePixelRatio||1),tel=innerWidth<=820;if(!w||!h)return;
  cv.width=Math.round(w*d);cv.height=Math.round(h*d);const ch=tel?104:150,mh=h-ch,g=tel?22:w*.13,dr=tel?20:Math.max(30,Math.min(64,innerWidth*.042)),X=(q)=>w*q;
  S={w,h,d,tel,ch,mh,mw:w,g,l:w-g-dr,s:tel?.8:1,grand:tel?62:96};
  const cx=tel?w*.5:w*.55,zt=(mh-(tel?70:120))/392,zp=Math.min((w*(tel?.93:.84))/1100,(mh-(tel?24:110))/800);
  S.plan=vue([-8,4],zp,tel?w*.5:w*.54,mh*.5+(tel?6:34),0);
  S.trou=vue(m15(-4,193),zt,cx,mh*.53,DROIT);
  S.tee=vue(m15(-7,44),zt*2.3,cx,mh*.6,DROIT);
  S.loin=vue(m15(-20,252),zt*2.3,cx,mh*.5,DROIT);
  S.green=vue(m15(0,384),zt*(tel?7.4:5.6),cx,mh*.56,DROIT);
  S.pluie=vue(m15(-16,140),(mh-(tel?46:90))/306,cx,mh*.5,DROIT);
  S.amas=vue(m15(-22,228),mh/(tel?118:128),cx,mh*.5,DROIT);
  for(const v of ['plan','trou','tee','loin','green','pluie','amas'])S[v].z=Math.max(.05,S[v].z);}

/* ---------- le film ---------- */
const camera=t=>vues(t,[[5,S.plan],[8,S.trou],[10.6,S.trou],[12,S.tee],[12.5,S.tee],[15.1,S.loin],[17.5,S.loin],[19.7,S.green],[22.4,S.green],[24.4,S.pluie],[27.6,S.pluie],[29.6,S.amas],[31.4,S.amas],[33.8,S.plan]]);

function dessin(t,k){const v=camera(t),e=q=>ecran(v,m15(q[0],q[1])),{mw,mh,w,h,s,tel}=S,g=tel?1:1.35,a=e(O),b=e(B1),d2=e(B2),f=e(PIN);
  cadre(0,0,mw,mh,()=>{carte(v,k);
    /* 1 · Repérer : les dix-huit trous se tracent l'un après l'autre */
    const re=1-va(t,5,6.3);
    if(re>0&&t<7)for(let i=0;i<18;i++){const Q=TROUS[i][2].map(p=>ecran(v,p)),t0=.5+i*.19,q=va(t,t0,t0+.6,entre1)*(i===14?1-va(t,7,7.01):re),on=i===14?va(t,4.5,4.8):0;if(q<=0)continue;
      const L=Q.slice(1).map((p,j)=>dist(Q[j],p)),tot=L.reduce((m,n)=>m+n,0);let r=q*tot;for(let j=0;j<L.length&&r>0;j++){trait(Q[j],Q[j+1],Math.min(1,r/L[j]),{e:1.2+on*.8,col:on>.5?AC:IK});r-=L[j];}
      const n=ressort(t,t0+.5,.45)*(i===14?1-va(t,6,6.6):re),z=Q.at(-1),R=(tel?7:10.5)*n*(1+on*.25);if(n>0){rond(...z,R,on>.5?AC:PP,on>.5?AC:IK,1.1);if(n>.7)mot(z[0],z[1]+(tel?2.9:4),i+1,{s:tel?8:11,w:600,m:1,col:on>.5?PP:IK});}}
    // sur le trou choisi, un trait part du départ et compte les mètres jusqu'au drapeau
    const li=va(t,6.4,9.2,entre1),lo=va(t,10.6,11.7);if(li>0&&lo<1&&t<12){const Q=ROUTE.map(p=>ecran(v,p)),l=dist(Q[0],Q[1]),m=dist(Q[1],Q[2]),A=lo*(l+m),r=li*(l+m),pt=n=>n<l?mix(Q[0],Q[1],n/l):mix(Q[1],Q[2],(n-l)/m);
      if(A<l)trait(pt(A),pt(Math.min(r,l)),1,{e:1.6*g});if(r>l)trait(pt(Math.max(A,l)),pt(r),1,{e:1.6*g});rond(...Q[0],4.2*g*ressort(t,6.3,.5)*(1-va(t,10.5,10.8)),IK,PP);if(r<l+m-1)rond(...pt(r),5*g,AC,PP,1.6);}
    /* 3 · Analyser : le trait de chaque départ, sous les balles */
    const O3=a,parti=i=>va(t,tD[i]+DV+.2,tD[i]+DV+1.1);
    if(t>24)DEP.forEach((q,i)=>{const p=e(q),n=va(t,tD[i],tD[i]+DV,z=>1-(1-z)**1.5),r=va(t,30.6+i*.02,31.4+i*.02);if(n>0&&r<1)trait(mix(O3,p,r),mix(O3,p,n),1,{e:1,col:q[2]?'rgba(43,42,38,.42)':'rgba(228,87,46,.6)'});});
    drapeau(f,t,ressort(t,5.9,.7)*(1-va(t,31.8,32.4)),{s:g*1.1});
    /* 2 · Jouer */
    if(t>10.4&&t<24){const mk=va(t,15.2,17,entre1),m2=va(t,19.3,20.7,entre1),jo=t<19?mix([0,-3],B1,mk):mix(B1,[7,373],m2),sr=1-va(t,22.3,22.8);
      const l1=va(t,17,17.7)*(1-va(t,22.5,23.4)),l2=va(t,20.6,21.2)*(1-va(t,22.4,23.2));if(l1>0)trait(b,a,l1,{e:1.5*g});if(l2>0)trait(d2,b,l2,{e:1.5*g});
      const lg=va(t,10.9,11.9)*(1-va(t,20.4,21));if(lg>0)trait(f,mix(f,e(jo),lg),1,{e:1.2*g,tirets:[2.5*g,4.5*g]});
      joueur(e(jo),t,ressort(t,10.8,.6)*sr*1.0);
      if(t>11.2&&t<12.6)balle(a,g*ressort(t,11.2,.4));vol(a,b,va(t,12.6,15,z=>1-(1-z)**1.5),{h:mh*.24,s:1.3*g,dev:-34*g});if(t>=15&&t<17.6)balle(b,g);
      marque(b,1,t,17,{s:g});if(t>22.4)rond(...b,0);
      vol(b,d2,va(t,17.6,19.6,z=>1-(1-z)**1.35),{h:mh*.36,s:1.5*g,dev:46*g});
      const ro=va(t,21.1,21.9,sort);if(t>=19.6&&t<22)balle(mix(d2,f,ro),1.35*g*(1-va(t,21.86,21.98)));marque(d2,2,t,20.6,{s:g});}
    if(t>21.88&&t<23){const o=va(t,21.88,22.8,sort);rond(...f,6+40*o,null,`rgba(228,87,46,${1-o})`,2);}
    /* 3 · les départs de toutes les parties tombent un à un */
    if(t>23){if(t<30)balle(a,g*.9*ressort(t,23.6,.4)*(1-va(t,27.6,27.9)));
      DEP.forEach((q,i)=>{const p=e(q);vol(a,p,va(t,tD[i],tD[i]+DV,z=>1-(1-z)**1.5),{h:mh*(.13+.09*des(i)),s:g,dev:(des(i+40)-.5)*70*g});
        const t1=tD[i]+DV,n=ressort(t,t1,.5)*(1-va(t,31+i*.03,31.4+i*.03));if(n<=0)return;const o=va(t,t1,t1+.7,sort),c=q[2]?IK:AC;if(o<1)rond(...p,5+24*o,null,q[2]?`rgba(43,42,38,${.5*(1-o)})`:`rgba(228,87,46,${1-o})`,1.5);rond(...p,(5.4-1.6*parti(i))*g*n,c,PP,1.6);});}
    // à gauche, la carte sort du papier
    if(!tel){const G=x.createLinearGradient(0,0,w*.24,0);G.addColorStop(0,PP);G.addColorStop(.2,'rgba(236,228,210,.92)');G.addColorStop(1,'rgba(236,228,210,0)');x.fillStyle=G;x.fillRect(0,0,w*.24,mh);}
  });
  cartouche(t,k);
  // les points quittent la carte et se rangent dans le cartouche
  if(t>24&&t<33.5)DEP.forEach((q,i)=>{const u=va(t,tD[i]+DV+.2,tD[i]+DV+1.2);if(u<=0)return;const A=e(q),B=place(i),r=va(t,31.8,32.8),p=mix(A,B,u);if(r>=1)return;const y=p[1]-Math.sin(Math.PI*u)*(tel?16:34);
    cadre(0,0,w,h,()=>rond(p[0],y+r*S.ch,mix(3.8*g,tel?4.2:6,u),q[2]?IK:AC,PP,1.4));});}

/* ---------- le cartouche, comme au bas d'une carte ---------- */
const place=i=>{const {g,l,mh,ch,tel}=S,r=DEP[i][2]?0:1,x0=g+(tel?78:128),pas=tel?Math.min(13.5,(l-112)/(NB[0]-1)):21;return [x0+RANG[i]*pas,mh+ch*(tel?.4:.38)+r*ch*(tel?.3:.29)-(tel?3:4)];};
function cartouche(t,k){const {g,l,mh,ch,w,h,tel,grand}=S,o=tel?10:11,q=va(k,.1,.7);x.fillStyle=PP;x.fillRect(0,mh,w,ch+1);double(g,mh,l,q);if(q<1)return;
  const pg=va(t,5.4,6.4)+va(t,22.7,23.7)+va(t,31.8,32.8),Y=i=>mh+4+(i-pg)*ch,vu=i=>Math.abs(i-pg)<1,ub=ch*(tel?.78:.74),D=x0=>x0+l;
  cadre(0,mh+4,w,ch-4,()=>{
    const un=(y,n,u,col=IK)=>{const L=compteur(g-1,y+ub,n,grand,col,600,1);mot(g+L+(tel?7:10),y+ub,u,{s:tel?20:27,f:1,col:MU});return L;};
    for(const i of [0,3])if(vu(i)){const n=i?0:18*va(t,.7,4.5,droit);un(Y(i),n,M().trous);cap(D(g),Y(i)+ub-1,M().parcours,{s:o,r:1});}
    if(vu(1)){const y=Y(1),jeu=t>10.4,ma=va(t,15.2,17,entre1),mb=va(t,19.3,20.7,entre1),v=t<10.6?LONG*va(t,6.4,9.2,entre1):t<15?mix(LONG,N0,va(t,10.7,11.5)):t<19?mix(N0,N1,ma):t<21.05?mix(N1,N2,mb):mix(N2,0,va(t,21.1,21.9,sort));
      un(y,v,'m');roule(t,[[0,M().longueur],[10.7,M().drapeau]],D(g),y+ub-1,{s:o,r:1,ecrire:cap});
      cap(D(g),y+ub-(tel?21:26),M().trou,{s:o,r:1,col:IK});
      if(jeu&&!tel)roule(t,[[0,' '],[17.05,M().coups[0]],[20.65,M().coups[1]],[21.9,M().coups[2]]],D(g),y+ub-51,{s:o,r:1,ecrire:cap,col:AC});}
    if(vu(2)){const y=Y(2)-Y(2)+mh+4+(2-pg)*ch,n=b=>DEP.reduce((m,z,i)=>m+(z[2]===b?va(t,tD[i]+DV+1.05,tD[i]+DV+1.2):0),0);
      [[M().fairway,1],[M().acote,0]].forEach(([m,b],i)=>{const Y0=y-4+ch*(tel?.4:.38)+i*ch*(tel?.3:.29);cap(g,Y0,m,{s:o,col:IK});const N=n(b),L=String(Math.max(0,Math.round(N))).length*(tel?11:14.7);compteur(D(g)-L,Y0+(tel?2:3),N,tel?18:24,b?IK:AC,600,1);});}});
}

/* ---------- le trait de la page ---------- */
const av=$('.av'),pt=$('.pt'),B=[...document.querySelectorAll('.ph button')],page=$('.p');let phase=-1;
function fil(t){let i=t>=P[2]?2:t>=P[1]?1:0;if(i!==phase){phase=i;B.forEach((b,n)=>{b.classList.toggle('on',n===i);b.setAttribute('aria-pressed',n===i);});}
  const o=page.getBoundingClientRect().top,Y=n=>{const r=B[n].firstChild.getBoundingClientRect();return r.top-o+r.height/2+1;},bas=n=>n<2?Y(n+1):B[2].getBoundingClientRect().bottom-o+14;
  const fin=i<2?P[i+1]:T,k=va(t,P[i]+.2,fin-.9,droit),y0=Y(i),re=va(t,fin-.9,fin),y=mix(y0,i<2?Y(i+1):Y(0),re),y1=y0+(bas(i)-y0)*k;
  pt.style.transform=`translateY(${y}px)`;const h=i<2?Math.max(0,y1-y):Math.max(0,(y1-y0)*(1-re));av.style.transform=`translateY(${i<2?y:y0}px) scaleY(${h})`;}

/* ---------- la projection ---------- */
let t=0,k=0,avant=0,id=0,saut=null,vu=true;
const image=()=>{if(!S.w)return;x.setTransform(S.d,0,0,S.d,0,0);x.fillStyle=PP;x.fillRect(0,0,S.w,S.h);x.save();dessin(t,k);x.restore();fil(t);};
function tour(n){id=requestAnimationFrame(tour);const dt=Math.min(.05,Math.max(0,(n-avant)/1000));avant=n;if(!vu)return;
  if(k<1)k=Math.min(1,k+dt/2.4);
  if(saut){saut.k=Math.min(1,saut.k+dt/saut.d);t=((saut.a+(saut.b-saut.a)*entre1(saut.k))%T+T)%T;if(saut.k>=1)saut=null;}else if(k>.72)t=(t+dt)%T;
  image();}
B.forEach((b,i)=>b.addEventListener('click',()=>{const c=P[i]+(i?.05:.3);if(calme.matches){t=FIXE[i];image();return;}saut={a:t,b:c,k:0,d:Math.min(1.7,.7+Math.abs(c-t)*.06)};}));
function partir(){cancelAnimationFrame(id);if(calme.matches){k=1;t=FIXE[0];image();}else{avant=performance.now();id=requestAnimationFrame(tour);}}
mesurer();new ResizeObserver(()=>{mesurer();image();}).observe(film);
new IntersectionObserver(E=>{vu=E[0].isIntersecting;}).observe(film);
calme.addEventListener('change',partir);addEventListener('vitrine:langue',()=>{if(k)image();});
Promise.all(['600 64px Newsreader','500 13px "IBM Plex Sans Condensed"','600 13px "IBM Plex Sans Condensed"'].map(f=>document.fonts.load(f))).then(partir,partir);
window.film={aller(a,b=1){cancelAnimationFrame(id);t=a;k=b;image();},P,T};
