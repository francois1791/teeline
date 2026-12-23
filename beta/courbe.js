// Tee Line : une partie revue au fil des heures (« Statistiques », une partie ouverte sur le fil, membre.js).
// En haut la carte du trou, dessous la courbe de précision, dessous l'heure : on garde le doigt dessus et la partie avance ou recule.
// L'app sait où la balle s'est arrêtée, pas où le joueur visait. L'écart se mesure donc à la ligne du trou, ou au drapeau quand le coup y allait,
// et il est comparé à la longueur du coup. Le petit jeu et les putts ne comptent pas : le GPS n'est pas assez fin.
import {dist,repere,lie,geoLue} from './statistiques.js';
import {calme} from './fil.js';

const INK='#2b2a26',MUT='#6d6757',VER='#e4572e',PAP='#ece4d2',PALE='#b3a98f',SF='-apple-system,"SF Pro Text",system-ui,sans-serif';
const PMAX=28,MN=6e4; // l'écart (en % du coup) tout en bas de la courbe ; une minute
const f1=v=>v.toFixed(1),milieu=(p,q,u)=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u];
const FH=new Intl.DateTimeFormat(TeeL.loc,{hour:'numeric',minute:'2-digit'}),FR=/^fr/.test(TeeL.loc);
const heure=t=>{const d=new Date(t);return FR?`${d.getHours()} h ${String(d.getMinutes()).padStart(2,'0')}`:FH.format(d);};

/* la partie en points datés : k = d (au départ), c (un coup mesuré), x (petit jeu, putt, drop, pénalité), t (dans le trou).
   Rend null s'il n'y a pas de quoi tracer une courbe : carte absente, coups sans heure (vieilles parties), ou moins de quatre coups mesurés. */
export function preparer(p){
  const g=geoLue(p.cid);if(!g||!p.coups.length)return null;
  const deb=+new Date(p.date),fin=+new Date(p.ligne.fin)||Infinity,E=[],H={},parT={};for(const c of p.coups)(parT[c.trou]=parT[c.trou]||[]).push(c);
  let t=deb;const heureDe=c=>{const v=+new Date(c.joue_le);return t=v>t&&v<=fin+MN?v:t;}; // un coup corrigé plus tard garde l'ordre de la partie
  for(const {n} of p.finis){const h=g.holes[n],C=parT[n];if(!h||!C)continue;C.sort((a,b)=>a.numero-b.numero);if(!C.some(c=>c.joue_le))return null;
    const L=[h.tees[p.ligne.depart]||h.p[0],...h.p.slice(1)],pin=h.pin,av=t,D={t:0,p:L[0],n,k:'d'};let pos=L[0],k=0;H[n]=L;E.push(D);
    for(const c of C){const T=heureDe(c),q=c.genre==='trou'||c.lat==null?pin:g.local(c.lat,c.lon);if(!k++)D.t=E.length>1?(av+T)/2:Math.max(deb,T-4*MN);
      if(c.genre==='perdu')continue;const e={t:T,p:q,n,k:c.genre==='trou'?'t':'x'},ds=dist(pos,pin),m=dist(pos,q);
      if(c.genre==='coup'&&ds>40&&m>=20&&lie(g,pos)!=='green'){let a,o;
        if(dist(q,pin)<ds*.35){const u=[(pin[0]-pos[0])/ds,(pin[1]-pos[1])/ds],v=[q[0]-pos[0],q[1]-pos[1]],s=u[0]*v[0]+u[1]*v[1];o=u[0]*v[1]-u[1]*v[0];a=[pos[0]+u[0]*s,pos[1]+u[1]*s];}
        else{const r=repere(L,q);o=r.o;a=r.q;}
        Object.assign(e,{k:'c',a,o,pc:Math.abs(o)/m*100});}
      E.push(e);pos=q;}}
  const C=E.filter(e=>e.k==='c');if(C.length<4)return null;const T0=E[0].t,T1=E.at(-1).t;
  if(T1-T0<C.length*MN)return null; // des coups tous à la même heure : elle vient du serveur, pas du joueur
  return {id:p.id,g,E,C,H,T0,T1};
}
const TRACES=new WeakMap(); // les contours d'un golf, dessinés une fois
const COUL={wood:'#c6cab6',fairway:'#d9dcc2',water:'#bccac8',tee:'#cfd4b5',bunker:'#f4eedd',green:'#b9c79f'};
function traces(g){let T=TRACES.get(g);if(!T){T=[];for(const k in COUL)for(const a of k==='wood'?g.bois:g.poly[k]||[]){const q=new Path2D();a.p.forEach((p,i)=>i?q.lineTo(...p):q.moveTo(...p));q.closePath();T.push([k,q,a.b]);}TRACES.set(g,T);}return T;}
const OU={}; // l'heure où chaque partie a été laissée : la page redessinée la retrouve

export const html=()=>`<div class="mbHe"><canvas aria-hidden="true"></canvas><b class="tr"></b><svg class="gr" aria-hidden="true"></svg><div class="pi" role="slider" tabindex="0" aria-label="${tt('Heure de la partie')}"><b></b></div></div>`;
/* pose la courbe dans e (le bloc rendu par html) ; larg : la largeur utile ; joue : la partie défile une fois, jusqu'au coup le plus écarté de la fin */
export function poser(e,D,larg,joue){
  const {g,E,C,H,T0,T1}=D,q=s=>e.querySelector(s),cv=q('canvas'),nom=q('.tr'),G=q('.gr'),pi=q('.pi'),bt=pi.firstElementChild,W=larg+45,MH=Math.round(Math.max(280,Math.min(400,innerHeight*.43))),GH=112;
  const bl=FR?84:98,x0=bl/2,xx=t=>x0+(t-T0)/(T1-T0)*(larg-bl),yP=p=>8+Math.min(1,p/PMAX)*(GH-8);bt.style.width=bl+'px';bt.style.marginLeft=-bl/2+'px';
  // le trait : la moyenne des coups voisins dans le temps
  const S=Math.max(9*MN,(T1-T0)/17),lis=m=>{let a=0,b=0;for(const c of C){const w=Math.exp(-(((c.t-m)/S)**2)/2)+1e-9;a+=w*Math.min(c.pc,PMAX*1.2);b+=w;}return a/b;};
  let d='';for(let i=0;i<=130;i++){const m=T0+(T1-T0)*i/130;d+=(i?'L':'M')+f1(xx(m))+' '+f1(yP(lis(m)));}
  let der=-99;const nums=E.filter(x=>x.k==='d').map(x=>{const X=xx(x.t);if(X-der<30)return '';der=X;return `<text x="${f1(X)}" y="${GH+20}" text-anchor="middle">${x.n}</text>`;}).join(''),id='mbHe'+D.id.replace(/\W/g,'');
  G.setAttribute('viewBox',`0 0 ${larg} ${GH+24}`);G.setAttribute('width',larg);G.setAttribute('height',GH+24);
  G.innerHTML=`<path d="M0 8H${larg}" stroke="${INK}"/><path d="M0 ${GH}H${larg}" stroke="#b8ae97"/><text x="0" y="0">${tt('Sur la ligne')}</text><text x="0" y="${GH-6}">${tt('À côté')}</text>`
    +C.map(c=>`<circle class="c" cx="${f1(xx(c.t))}" cy="${f1(yP(c.pc))}" r="2.6" fill="${PALE}"/>`).join('')
    +`<path d="${d}" fill="none" stroke="#a79d85" stroke-width="2"/><clipPath id="${id}"><rect x="-10" y="-20" width="0" height="190"/></clipPath><path d="${d}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" clip-path="url(#${id})"/>${nums}<path class="cu" stroke="${INK}"/><circle class="ro" r="6" fill="${VER}" stroke="${PAP}" stroke-width="2.5"/>`;
  const ronds=[...G.querySelectorAll('.c')],cu=G.querySelector('.cu'),ro=G.querySelector('.ro'),cl=G.querySelector('clipPath rect');
  /* la vue d'un trou : le départ en bas, le drapeau en haut */
  const VU={};const vue=n=>VU[n]=VU[n]||(()=>{const L=H[n],a=L[0],b=L.at(-1),r=-Math.PI/2-Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(r),s=Math.sin(r),P=[...L,...E.filter(x=>x.n===n).map(x=>x.p)].map(([x,y])=>[x*c-y*s,x*s+y*c]);
    const X=P.map(p=>p[0]),Y=P.map(p=>p[1]),lx=Math.min(...X),hx=Math.max(...X),ly=Math.min(...Y),hy=Math.max(...Y),k=Math.min((MH-96)/(hy-ly+14),(W-120)/(hx-lx+30),2.4),mx=(lx+hx)/2,my=(ly+hy)/2;return {x:mx*c+my*s,y:my*c-mx*s,k,r};})();
  const entre=(a,b,u)=>{u=u*u*(3-2*u);let z=b.r-a.r;while(z>Math.PI)z-=2*Math.PI;while(z<-Math.PI)z+=2*Math.PI;return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,k:a.k*(b.k/a.k)**u,r:a.r+z*u};};
  const R=Math.min(3,devicePixelRatio||1),z=cv.getContext('2d'),T=traces(g);cv.width=W*R;cv.height=MH*R;cv.style.width=W+'px';cv.style.height=MH+'px';
  let t=T0,cible=null,im=0,der0=0,dem=0,tient=false,dx=0,vu=-1,n0=0;
  const rang=m=>{let i=0;while(i<E.length-1&&E[i+1].t<=m)i++;return i;};
  function carte(i){const a=E[i],b=E[i+1]||a,u=b.t>a.t?(t-a.t)/(b.t-a.t):1,moi=milieu(a.p,b.p,u),c=b.n===a.n?vue(a.n):entre(vue(a.n),vue(b.n),u),px=1/c.k,loin=Math.hypot(W,MH)/2*px;
    z.setTransform(1,0,0,1,0,0);z.clearRect(0,0,cv.width,cv.height);z.setTransform(R,0,0,R,0,0);z.translate(W/2,MH/2+14);z.scale(c.k,c.k);z.rotate(c.r);z.translate(-c.x,-c.y);z.lineWidth=.7*px;z.strokeStyle='rgba(43,42,38,.28)';
    for(const [k,p,o] of T){if(o[0]>c.x+loin||o[2]<c.x-loin||o[1]>c.y+loin||o[3]<c.y-loin)continue;z.fillStyle=COUL[k];z.fill(p);if(k!=='wood')z.stroke(p);}
    const li=(L,l,s,ti=[])=>{z.beginPath();L.forEach((p,j)=>j?z.lineTo(...p):z.moveTo(...p));z.lineWidth=l*px;z.strokeStyle=s;z.setLineDash(ti.map(v=>v*px));z.lineJoin='round';z.stroke();z.setLineDash([]);};
    const rd=(p,r,s)=>{z.beginPath();z.arc(p[0],p[1],r*px,0,7);z.fillStyle=s;z.fill();z.lineWidth=2*px;z.strokeStyle=PAP;z.stroke();},droit=(p,f)=>{z.save();z.translate(...p);z.rotate(-c.r);z.scale(px,px);f();z.restore();};
    for(const n of new Set([a.n,b.n])){z.globalAlpha=n===a.n?a.n===b.n?1:1-u:u;li(H[n],1.2,'rgba(43,42,38,.55)',[3,5]);const P=E.filter((x,j)=>x.n===n&&j<=i);if(P.length>1)li(P.map(x=>x.p),1.8,INK);
      droit(H[n].at(-1),()=>{z.beginPath();z.moveTo(0,0);z.lineTo(0,-34);z.lineWidth=1.6;z.strokeStyle=INK;z.stroke();z.beginPath();z.moveTo(0,-34);z.lineTo(19,-29);z.lineTo(0,-22);z.closePath();z.fillStyle=VER;z.fill();});
      for(const x of P)if(x.k!=='d')rd(x.p,4,INK);}
    z.globalAlpha=1;
    if(a.k==='c'){li([a.a,a.p],3,VER);rd(a.p,5.5,VER);const s=TeeU.f(Math.abs(a.o)),w=c.r,cx=Math.cos(w)*(a.p[0]-a.a[0])-Math.sin(w)*(a.p[1]-a.a[1])<0?-1:1;
      if(Math.abs(a.o)>=1)droit(a.p,()=>{z.font=`600 15px ${SF}`;z.textBaseline='middle';z.textAlign=cx>0?'left':'right';z.lineWidth=4;z.lineJoin='round';z.strokeStyle=PAP;z.strokeText(s,cx*14,0);z.fillStyle=INK;z.fillText(s,cx*14,0);});}
    rd(moi,6.5,'#2f63ad');
    z.setTransform(R,0,0,R,0,0);z.globalCompositeOperation='destination-in';for(const [x1,y1,K] of [[0,MH,[[0,0],[.12,1],[.88,1],[1,0]]],[W,0,[[0,1],[.9,1],[1,0]]]]){const f=z.createLinearGradient(0,0,x1,y1);for(const [o,v] of K)f.addColorStop(o,`rgba(0,0,0,${v})`);z.fillStyle=f;z.fillRect(0,0,W,MH);}z.globalCompositeOperation='source-over';}
  function lire(){const i=rang(t),a=E[i],X=xx(t),y=yP(lis(t));OU[D.id]=t;if(n0!==a.n){n0=a.n;nom.textContent=tt('Trou {0}',a.n);}
    cu.setAttribute('d',`M${f1(X)} ${f1(y)}V${GH}`);ro.setAttribute('cx',f1(X));ro.setAttribute('cy',f1(y));cl.setAttribute('width',f1(X+10));bt.style.left=X+'px';bt.textContent=heure(t);
    if(i!==vu){ronds.forEach((r,j)=>{const on=C[j]===a;r.setAttribute('fill',on?VER:C[j].t<=t?MUT:PALE);r.setAttribute('r',on?4:2.6);});if(vu>=0&&tient&&a.k!=='d')window.teeTic?.();vu=i;
      pi.setAttribute('aria-valuemin',0);pi.setAttribute('aria-valuemax',E.length-1);pi.setAttribute('aria-valuenow',i);}
    pi.setAttribute('aria-valuetext',`${heure(t)}, ${tt('Trou {0}',a.n)}${a.k==='c'?', '+TeeU.f(Math.abs(a.o)):''}`);carte(i);}
  function image(m){im=0;if(!e.isConnected)return;const dt=Math.min(50,m-der0);der0=m;if(cible!=null){const v=cible-t;t=calme()||Math.abs(v)<400?cible:t+v*(1-Math.exp(-dt/70));if(t===cible)cible=null;}lire();if(cible!=null)va();}
  const va=()=>{if(!im){der0=performance.now();im=requestAnimationFrame(image);}},aller=m=>{cible=Math.max(T0,Math.min(T1,m));va();},stop=()=>{cancelAnimationFrame(dem);dem=0;};
  const lieu=v=>(v.clientX-pi.getBoundingClientRect().left)*(larg/pi.getBoundingClientRect().width),temps=x=>T0+(x-x0)/(larg-bl)*(T1-T0);
  pi.onpointerdown=v=>{if(v.button>0)return;stop();tient=true;pi.classList.add('on');try{pi.setPointerCapture(v.pointerId);}catch(_){}const x=lieu(v);dx=Math.abs(x-xx(t))<bl/2+6?x-xx(t):0;aller(temps(x-dx));};
  pi.onpointermove=v=>{if(tient)aller(temps(lieu(v)-dx));};pi.onpointerup=pi.onpointercancel=()=>{tient=false;pi.classList.remove('on');};
  pi.onkeydown=v=>{const s={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[v.key];if(!s)return;v.preventDefault();stop();aller(E[Math.max(0,Math.min(E.length-1,rang((cible??t)+1)+s))].t);};
  const but=C.slice(C.length>>1).reduce((a,c)=>c.pc>a.pc?c:a).t; // dans la deuxième moitié : on voit la partie défiler
  if(OU[D.id]!=null&&!joue)t=OU[D.id];else if(calme()||!joue)t=but;
  else{const a=performance.now()+320;dem=requestAnimationFrame(function pas(m){if(!dem||!e.isConnected)return;const u=Math.max(0,Math.min(1,(m-a)/2800));t=T0+(but-T0)*(u<.5?2*u*u:1-(2-2*u)**2/2);lire();if(u<1)dem=requestAnimationFrame(pas);});}
  lire();
}
