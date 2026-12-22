// Tee Line : les deux scènes des statistiques de « Découvrir » (les impacts, les clubs), en HTML animé. Les autres scènes sont dessinées
// image par image : decouvrir-scenes.js. Une scène d'ici = SCENES_STATS.nom = () => ({h, T, fixe, alt, html, film(f)}), temps en secondes :
//   f('.a', [[1,{o:0}],[1.3,{o:1}]])   images clés ; x, y, s, sx, sy = déplacement et échelle, o = opacité, le reste = CSS.
//                                      Ce qui n'est pas répété garde sa valeur.
//   f.pas('.a', [t0,t1,…], hauteur)    une colonne de nombres qui avance d'un cran à chaque temps
import {TRACE15 as T15,W,HAUT,PETIT,IK,PP,AC,MU,LN} from './decouvrir-toile.js';
export const SCENES_STATS={};

/* ---------- briques ---------- */
const B=(x,y,w,h,c='',st='',html='')=>`<div class="${c}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${st}">${html}</div>`;
const X=(x,y,html,{s=13,c=IK,k=0,w=500,r,m,f,cl='',l=1.2,st=''}={})=>`<div class="${cl}" style="${r?`right:${W-x}px`:`left:${x}px`};top:${y}px;font-size:${s}px;line-height:${l};color:${c};font-weight:${w};white-space:nowrap;${k?`letter-spacing:${k}em;`:''}${m?'transform:translateX(-50%);':''}${f?'font-family:\'IBM Plex Sans Condensed\',sans-serif;font-weight:600;':''}${st}">${html}</div>`;
const CAP=(x,y,html,o={})=>X(x,y,`<span style="text-transform:uppercase">${html}</span>`,{s:10,k:.16,c:MU,...o});
const L=(x,y,w,c=LN,h=1)=>B(x,y,w,h,'',`background:${c}`);
const V=(x,y,h,c=LN)=>B(x,y,1,h,'',`background:${c}`);
const DBL=(x,y,w)=>L(x,y,w,IK)+L(x,y+3,w,IK);
const TAG=(x,y,cells,cl='')=>`<div class="dTag ${cl}" style="left:${x}px;top:${y}px">${cells.map(c=>`<span>${c}</span>`).join('')}</div>`;
const DRAP=(x,y,cl='',c=AC)=>`<svg class="${cl}" width="26" height="36" viewBox="0 0 26 36" style="left:${x-4}px;top:${y-32}px"><ellipse cx="4" cy="32" rx="3" ry="1.4" fill="${IK}"/><path d="M4 32V3" stroke="${IK}" stroke-width="1.4"/><path d="M4.6 3c4-2 7 2 13 0v9c-6 2-9-2-13 0z" fill="${c}"/></svg>`;
const P0=(cl,html,x=0,y=0)=>`<div class="${cl}" style="left:${x}px;top:${y}px;width:0;height:0">${html}</div>`;
const FEN=(x,y,w,h,html,cl='',st='')=>B(x,y,w,h,cl,'overflow:hidden;'+st,html);

/* 3 · Compte : les statistiques, en HTML. Les impacts. Les coups sont inventés ; le trou 15 du Phare est le vrai tracé (en mètres : départ en 0,0, drapeau en 0,386) */
// x, y, et 1 si le coup est au bon endroit (fairway ou green)
export const DEP15=[[-17,205,1],[-29,243,1],[-23,203,1],[-8,234,0],[-39,205,1],[-16,238,1],[-9,252,1],[-26,224,1],[-26,270,1],[-37,213,1],[-20,228,1],[-23,220,1],[-13,231,1],[-19,245,1],[-13,196,0],[-24,202,1]],
  APP15=[[-12,371.1,0],[3.7,360.2,0],[-3.2,360.6,0],[7.4,383.9,1],[9.5,377.2,0],[1.4,379.3,1],[-8.3,383.4,1],[-12.7,378.6,0],[3.9,382.5,1],[-5.5,402.8,0],[-1.5,376.4,1],[-0.6,377,1],[-5.3,378.7,1],[15.2,382.2,0],[-0.5,388.4,1],[15.1,379.9,0]];
const PALE={f:'#e0d6bd',t:'#e0d6bd',b:'#f5efdf',g:'#cfc39f'};
const LIGNE='M0 0L-23.7 242.4L0 386';
const ROND=c=>`<div style="left:-6px;top:-6px;width:12px;height:12px;border-radius:50%;background:${c};border:1.6px solid ${PP}"></div>`,CARRE=c=>`<div style="left:-5px;top:-5px;width:10px;height:10px;background:${c};border:1px solid ${PP}"></div>`;
// un coup qui se pose : il tombe de haut, marque le papier, et reste
const pose=(f,sel,t)=>f(sel,[[t,{o:0,y:-26,s:1.6}],[t+.08,{o:1}],[t+.28,{y:0,s:.8}],[t+.4,{s:1}]]);
const LEG=(y,L)=>L.map(([x,s,t])=>P0('',s,x,y+6)+CAP(x+11,y,t,{s:9,k:.1})).join('');
// le tracé du trou 15 : F place un point (en mètres) sur la scène, s = points par mètre
const trace=(F,s,h)=>`<svg width="${W}" height="${h}" style="left:0;top:0;overflow:visible"><g transform="matrix(${s} 0 0 ${-s} ${F(0,0).join(' ')})" stroke="${IK}" stroke-linejoin="round" stroke-width="${1/s}">${T15.map(([z,d])=>`<path d="${d}" fill="${PALE[z]}"/>`).join('')}<path d="${LIGNE}" fill="none" stroke-dasharray="${2/s} ${5/s}"/></g></svg>`;
SCENES_STATS.impacts=()=>{const k=.86,h=HAUT-44,fa=(x,y)=>[182+x*k,h-14-y*k],kz=4.8,fz=(x,y)=>[W/2+(x+2)*kz,196-(y-384)*kz],P=fa(0,386);
  return {h:HAUT,T:10.4,fixe:8.8,alt:tt('Tous vos départs tombent un à un sur le trou, puis la vue descend sur le green où tombent vos approches.'),
  html:FEN(0,0,W,h,B(0,0,W,h,'za',`transform-origin:${P[0]}px ${P[1]}px`,trace(fa,k,h)+DRAP(...P)+DEP15.map(([x,y,b],i)=>P0('',P0('d'+i,ROND(b?IK:AC)),...fa(x,y))).join(''))
      +B(0,0,W,h,'zb',`transform-origin:${fz(0,386).map(v=>v+'px').join(' ')}`,trace(fz,kz,h)+DRAP(...fz(0,386))+APP15.map(([x,y,b],i)=>P0('',P0('a'+i,CARRE(b?IK:AC)),...fz(x,y))).join('')))
   +TAG(12,12,[tt('Trou {0}',15),tt('Par {0}',4)])+L(0,h,W,IK)
   +B(0,h,W,44,'l0','',LEG(17,[[26,ROND(IK),tt('Fairway')],[132,ROND(AC),tt('à côté')]]))+B(0,h,W,44,'l1','opacity:0',LEG(17,[[26,CARRE(IK),tt('Green')],[132,CARRE(AC),tt('à côté')]])),
  film(f){DEP15.forEach((_,i)=>pose(f,'.d'+i,.7+3.4*(i/DEP15.length)**.8));APP15.forEach((_,i)=>pose(f,'.a'+i,6.1+2.3*(i/APP15.length)**.85));
    f('.za',[[4.7,{s:1,o:1}],[5.3,{s:2.6,o:1}],[5.7,{s:4.9,o:0}]]);f('.zb',[[4.7,{s:.2,o:0}],[5.15,{s:.45,o:0}],[5.7,{s:1,o:1}]]);f('.l0',[[4.9,{o:1}],[5.1,{o:0}]]);f('.l1',[[5.4,{o:0}],[5.6,{o:1}]]);}};};

// les clubs : chaque coup file sur la ligne de son club, et la barre, le nombre et le trait du plus long coup suivent
SCENES_STATS.clubs=()=>{const C=[['Driver',223,262],[tt('Bois 3'),195,221],[tt('Hybride 4'),165,186],[tt('Fer 5'),155,171],[tt('Fer 7'),139,152],[tt('Fer 9'),119,130],['Pitching wedge',98,109],['Sand wedge',62,78]],R=30.5,y0=56,x0=122,k=.46,
    // la moyenne après chaque coup, en part de la moyenne finale ; et le coup lui-même
    MO=[.72,.8,.86,.92,.96,1],CO=[.72,.88,.98,1.1,1.04,1],P=1.05,quand=(r,i)=>.7+i*P+((r*5)%8)*.11,N=C.length,T=C.flatMap((_,r)=>MO.map((_,i)=>quand(r,i)+.34)).sort((a,b)=>a-b);
  return {h:PETIT,T:9.6,fixe:8.4,alt:tt('Les coups arrivent un à un sur la ligne de leur club. Les barres grandissent et les distances se précisent.'),
  html:X(18,17,tt('Clubs'),{f:1,s:20})+`<div style="right:18px;top:20px;width:120px;height:18px;overflow:hidden;font-size:12px;line-height:18px;text-align:right;color:${MU}"><div class="nt" style="left:0;right:0;top:0">${[0,...T].map((_,i)=>`<div style="position:static;height:18px">${ttcn('club',i,'{n} coup','{n} coups')}</div>`).join('')}</div></div>`+DBL(18,y0-8,W-36)
   +C.map(([t,mo,mx],r)=>B(0,y0+r*R,W,R,'','',X(18,8,t,{s:t.length>12?11:12.5})+(r<N-1?L(18,R-1,W-36):'')+B(x0,14.5,mx*k,1,'w'+r,`background:${IK};transform-origin:left`)+B(x0+mx*k,11,1,8,'e'+r,`background:${IK}`)+B(x0,9,mo*k,12,'b'+r,`background:${IK};transform-origin:left`)
      +MO.map((_,i)=>P0(`c${r}-${i}`,`<div style="left:-4px;top:-4px;width:8px;height:8px;background:${AC};border:1px solid ${PP}"></div>`,x0,15)).join('')
      +`<div style="right:18px;top:6px;width:52px;height:18px;overflow:hidden;font-size:12.5px;line-height:18px;font-weight:600;text-align:right"><div class="v${r}" style="left:0;right:0;top:0">${['–',...MO.map(q=>TeeU.f(mo*q))].map(q=>`<div style="position:static;height:18px">${q}</div>`).join('')}</div></div>`)).join('')+V(x0,y0,N*R-1,IK)+DBL(18,y0+N*R,W-36),
  film(f){C.forEach(([,mo,mx],r)=>{const K=[[0,{sx:0}]],E=[[0,{x:-mx*k,o:0}]],Wt=[[0,{sx:0}]];let plus=0;
      MO.forEach((q,i)=>{const t=quand(r,i),d=i===3?mx:Math.min(mx,mo*CO[i]);f(`.c${r}-${i}`,[[t,{o:0,x:0}],[t+.02,{o:1}],[t+.34,{x:d*k}],[t+.5,{o:1}],[t+.75,{o:0}]]);
        K.push([t+.2,{}],[t+.55,{sx:q}]);if(d>plus){Wt.push([t+.3,{}],[t+.5,{sx:d/mx}]);E.push([t+.3,{}],[t+.5,{x:(d-mx)*k,o:1}]);plus=d;}});
      f('.b'+r,K);f('.w'+r,Wt);f('.e'+r,E);f.pas('.v'+r,[0,...MO.map((_,i)=>quand(r,i)+.4)],18);});
    f.pas('.nt',[0,...T],18);}};};

/* ---------- le film ---------- */
const CLE=['x','y','s','sx','sy'];
function film(root,T){
  const an=[];
  const f=(sel,K)=>{const e={x:0,y:0,s:1,sx:1,sy:1};let tr=false,op=false;for(const [,p] of K){if(CLE.some(c=>c in p))tr=true;if('o' in p)op=true;}
    // la première image clé donne aussi la valeur de départ de ce qui n'y est pas écrit
    const pre={};for(const [,p] of K)for(const c in p)if(!(c in pre))pre[c]=p[c];Object.assign(e,pre);
    const im=K.map(([t,p])=>{Object.assign(e,p);const k={offset:Math.min(1,Math.max(0,t/T))};if(tr)k.transform=`translate(${e.x}px,${e.y}px) scale(${e.s*e.sx},${e.s*e.sy})`;if(op)k.opacity=e.o;for(const c in e)if(!CLE.includes(c)&&c!=='o')k[c]=e[c];return k;});
    if(im[0].offset>0)im.unshift({...im[0],offset:0});if(im.at(-1).offset<1)im.push({...im.at(-1),offset:1});
    root.querySelectorAll(sel).forEach(el=>{const a=el.animate(im,{duration:T*1000,iterations:Infinity});a.pause();an.push(a);});};
  f.vu=(sel,Z,d=.25)=>{const K=[];for(const [a,b] of Z){if(a<=0)K.push([0,{o:1}]);else K.push([a,{o:0}],[a+d,{o:1}]);K.push([b,{o:1}]);if(b<T)K.push([Math.min(T,b+d),{o:0}]);}f(sel,K);};
  f.pas=(sel,ts,h,rang)=>{const K=[];ts.forEach((t,i)=>{const y=-h*(rang?rang[i]:i);if(i&&t>0)K.push([t,{y:-h*(rang?rang[i-1]:i-1)}]);K.push([t,{y}]);});f(sel,K);};
  f.doigt=(D,sel='.dDo')=>{const K=[];let pe=-9;D.forEach((d,i)=>{const {t,x,y,h=.14}=d,x2=d.x2??x,y2=d.y2??y;
      if(t-pe>1.7)K.push([t-.5,{x,y,s:1.25,o:0}],[t-.22,{o:1,s:1.1}]);else K.push([t-.2,{x,y,s:1.1}]);
      K.push([t,{x,y,s:.82}],[t+h,{x:x2,y:y2,s:.82}]);pe=t+h+.14;K.push([pe,{s:1.1}]);
      const s=D[i+1];if(!s||s.t-pe>1.7)K.push([pe+.3,{o:0,s:1.25}]);});f(sel,K);};
  return {f,an};}

// pose une scène dans « ou » (val : ce que la scène attend, la hauteur pour l'ouverture) ; rend de quoi la lancer, l'arrêter et l'enlever
export function filmer(ou,s,calme){
  ou.innerHTML=`<div class="dS" role="img" aria-label="${s.alt.replace(/"/g,'&quot;')}"><div class="dSi" aria-hidden="true" style="height:${s.h}px">${s.html}<div class="dVo"></div></div></div>`;
  const cadre=ou.firstChild,dedans=cadre.firstChild,taille=()=>{const k=cadre.clientWidth/W;dedans.style.transform=k===1?'':`scale(${k})`;cadre.style.height=s.h*k+2+'px';};
  taille();const ro=window.ResizeObserver?new ResizeObserver(taille):null;if(ro)ro.observe(ou);
  if(!dedans.animate)return {jouer(){},arreter(){},enlever(){ro&&ro.disconnect();ou.innerHTML='';}};
  const {f,an}=film(dedans,s.T);s.film(f);f('.dVo',[[0,{o:1}],[.35,{o:0}],[s.T-.45,{o:0}],[s.T-.05,{o:1}]]);
  const aller=t=>an.forEach(a=>{a.currentTime=t*1000;});aller(calme?s.fixe:0);
  return {duree:s.T,aller,jouer(){if(!calme)an.forEach(a=>a.play());},arreter(){an.forEach(a=>a.pause());},enlever(){an.forEach(a=>a.cancel());ro&&ro.disconnect();ou.innerHTML='';}};}


export const CSS=`.dS{position:relative;overflow:hidden;border:1px solid var(--ik);background:var(--pp);box-sizing:border-box;-webkit-user-select:none;user-select:none}
.dS canvas{display:block}
.dSi{position:absolute;left:0;top:0;width:${W}px;transform-origin:0 0;overflow:hidden;font-family:"IBM Plex Mono",monospace;font-weight:500;color:${IK};line-height:1.2}
.dSi div,.dSi svg,.dSi img{position:absolute;box-sizing:border-box}.dSi img{display:block;max-width:none}
.dSi .dTag{display:flex;height:34px;border:1px solid ${IK};background:${PP}}.dSi .dTag span{display:flex;align-items:center;padding:0 10px;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:${MU};white-space:nowrap}.dSi .dTag span+span{border-left:1px solid ${IK}}
.dSi .dTag b{width:9px;height:9px;margin-right:6px;border-radius:50%;border:1.4px solid}
.dSi .dVo{inset:0;background:${PP};pointer-events:none}
.dSi g,.dSi .d{transform-box:view-box;transform-origin:0 0}`;
