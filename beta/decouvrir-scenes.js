// Tee Line : les scènes animées de « Découvrir ». Une scène = un petit écran de 317 points de large et ce qui s'y passe.
// Rien n'est filmé : tout est dessiné à chaque image par decouvrir-toile.js, à partir de nos cartes (decouvrir-carte.js).
// Une seule scène sert donc à toutes les langues et aux deux unités.
// Deux cadres seulement, à la proportion de la page (1,35, voir decouvrir.js) : HAUT = 317 × 428, PETIT = 317 × 317. Une scène prend l'un des deux.
import {W,HAUT,PETIT,IK,PP,AC,MU,GRIS,VERT,LN,borne,sort,entre1,droit,va,la,ressort,mix,suite,dist,des,DROIT,m15,vue,vues,ecran,cadre,boite,rond,trait,filet,double,mot,cap,large,roule,compteur,
  CSS,carte,cotes,TROU,drapeau,joueur,vol,balle,marque,piquet,doigt,etiquette,plus,BT,ombre,panneau,bouton,arrondi,capsule,toile,projeter} from './decouvrir-toile.js';
import {TROUS,DEPARTS1,LONG1,COS,ICI} from './decouvrir-carte.js';
import {LIEUX,DESSINS,dessin} from './regles.js';
const u=()=>TeeU.u,IMG='img/decouvrir/';
export {CSS};
export const SCENES={};
/* ---------- les scènes dessinées image par image (moteur : decouvrir-toile.js) ---------- */
// Une scène montre UNE idée : un geste et ce qu'il produit. Le reste se lit dans le texte du sujet.
// Écrire une scène : SCENES.nom = () => ({h: HAUT ou PETIT, T: durée de la boucle, fixe: instant montré si les animations sont coupées,
// alt: ce qu'on voit, dessin(t)}). dessin(t) dessine tout, pour l'heure t. La fin ramène au début : rien ne disparaît en fondu.
const m2=v=>TeeU.yd?v/0.9144:v,rd=v=>Math.round(m2(v)),PT=()=>({dans:tt('dans le trou'),encore:tt('encore un coup'),glisser:tt('Glisser pour marquer'),annuler:tt('Glisser pour annuler')}),
  // le tableau de score du panneau : k coups déjà joués au trou (par 4 dans les scènes), une partie à +3 ; dessous, ce que vaut le coup à jouer
  TB=(k,par=4)=>({k,par,sc:'+3',mot:k?[tt("pour l'eagle"),tt('pour le birdie'),tt('pour le par')][k-1]:tt('Départ')}),TI=(i,p,g)=>[{t:tt('Trou {0}',i)},{t:tt('Par {0}',p)},...(g?[g]:[])],GP={t:'GPS',rond:'#4f8a3c'};
// le trou 15 : le drapeau, l'arrivée du premier coup, et les coups suivants
const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]),PIN=[0,386],D1=[-24,226],D2=[7,369],D3=[2.6,381];

/* 1 · Jouer */
// les golfs les plus proches d'abord : tous les parcours de l'app sur la carte, la vue descend jusqu'à vous, puis sur le golf touché
SCENES.parcours=()=>{const ici=[2.1,.9],km=q=>[(q[1]-ICI[1])*111.32*COS,-(q[0]-ICI[0])*111.32],G=Object.entries(window.TEE_COURSES||{}).map(([id,g])=>({id,p:km(g.ll),n:g.short})).map(g=>({...g,d:dist(g.p,ici)})).sort((a,b)=>a.d-b.d),
    // un seul point par endroit ; les trois plus proches ont leur ligne
    pr=G.filter((g,i)=>!G.slice(0,i).some(o=>dist(o.p,g.p)<1)).slice(0,3),H=153,h=HAUT-H,L=H/3,CY=h/2,NB=G.length,T=16,
    loin=vue([330,-520],.108,W/2,CY,0),pres=vue([.4,1.4],15,W/2,CY+4,0),plan=vue([0,.006],244,W/2,CY,0);
  return {h:HAUT,T,fixe:7.6,alt:tt('Tous les parcours de l’app apparaissent sur la carte d’Europe, puis la vue descend jusqu’à toi : les trois plus proches viennent en tête de liste.'),
  dessin(t){const v=vues(t,[[3,loin],[5.6,pres],[8.9,pres],[10.9,plan],[12.6,plan],[15.6,loin]]),me=ecran(v,ici),out=va(t,12.6,14.2),g0=toile();
    cadre(0,0,W,h,()=>{cotes(v,'rgba(43,42,38,.55)',1);
      if(t>8.9&&v.z>16)carte({...v,p:[v.p[0]*1000,v.p[1]*1000],z:v.z/1000},{autour:1,relief:0});
      // les parcours sortent de proche en proche, comme une onde partie de vous
      const R=va(t,.4,2.7,droit)*3000;if(t>.4&&t<2.9)rond(...me,R*v.z,null,`rgba(43,100,176,${.4*(1-va(t,.5,2.8))})`,1.4);
      for(const g of G){const k=ressort(t,.4+Math.min(2.3,g.d/3000*2.3),.45)*(1-va(t,15.2+Math.min(.3,g.d/9000),15.7));if(k<=0)continue;const [x,y]=ecran(v,g.p);if(x<-9||x>W+9||y<-9||y>h+9)continue;const i=pr.indexOf(g),q=i<0?0:va(t,5.4+i*.3,6+i*.3)*(1-va(t,8.9,9.6));
        if(q>0)trait(me,[x,y],q,{e:1.2,tirets:[2,4]});const gros=(2.2+q*2.6+va(t,3,5.5)*(1-out)*1.2)*k*(g.id==='phare'?1-va(v.z,30,90,droit):1);rond(x,y,gros,q>.5||i===0&&t>8.9&&t<12.8?AC:IK,PP,.8);}
      joueur(me,t,ressort(t,.05,.6)*(1-va(t,15.6,15.95)));});
    filet(0,h,W);
    // en bas : le compte des parcours, puis les trois plus proches montent en tête
    const mo=va(t,5,5.8)*(1-va(t,13,13.9));cadre(0,h+1,W,H,()=>{const y=h-mo*H,n=NB*va(t,.4,2.7,droit)*(1-va(t,14.8,15.7)),de=(String(NB).length-String(Math.floor(n+.5)).length)*33.2;compteur(18+de,y+92,n,58,IK);mot(18+String(NB).length*33.2+11,y+92,tt('parcours'),{s:19,f:1});
      pr.forEach((g,i)=>{const Y=h+1+i*L+(1-va(t,5.1+i*.14,5.9+i*.14,sort)*(1-va(t,12.9+(2-i)*.08,13.5+(2-i)*.08)))*170,ap=i?0:va(t,8.5,8.85)*(1-va(t,12.7,13)),kv=TeeU.k(g.d),li=(fd,a,b)=>{boite(0,Y,W,L,fd);rond(24,Y+L/2,3.8,AC);mot(40,Y+L/2+6,g.n,{s:19,f:1,col:a});mot(W-18,Y+L/2+5,`${TeeL.dec(kv.toFixed(1))} ${TeeU.uk}`,{s:13,r:1,col:b});};
        li(PP,IK,MU);if(i<2)filet(18,Y+L-1,W-36,1,LN);if(ap>0)cadre(0,Y,W*ap,L,()=>li(IK,PP,PP));});});
    doigt(t,[{t:8.5,x:150,y:h+27}]);}};};

// le plan du parcours répond à chaque choix : 9 trous, puis les repères jaunes
SCENES.preparer=()=>{const h=226,C=[['white','#fff',tt('Blancs')],['yellow','#f2c230',tt('Jaunes')],['blue','#2b6fd6',tt('Bleus')],['red','#d6362b',tt('Rouges')]],q=(W-40)/4,y0=h+12,plan=vue([0,6],.252,W/2,h/2,0),P1=TROU(1).p,pied=vue([97,48],3.1,W/2,h/2+10,0),lo=[LONG1.white,LONG1.yellow].map(rd);
  return {h:HAUT,T:12.4,fixe:8.4,alt:tt('On choisit neuf trous, puis les repères jaunes, et « Départ » lance la partie.'),
  dessin(t){const v=vues(t,[[4.6,plan],[6,pied],[9.9,pied],[11.4,plan]]),neuf=va(t,2.7,3.5)*(1-va(t,11.3,12)),pre=va(t,.2,2.2,droit),pr=1-va(t,4.6,5.4)*(1-va(t,10.8,11.4));
    cadre(0,0,W,h,()=>{carte(v,{autour:1,relief:0});
      if(pr>0)for(let i=18;i>=1;i--){const T=TROU(i).p.map(p=>ecran(v,p)),k=ressort(pre*2.2,(i-1)*.1,.35)*(i>9?1-neuf:1)*pr;if(k<=0)continue;let r=Math.min(1,k);const L=T.slice(1).map((p,j)=>dist(p,T[j])),S=L.reduce((a,b)=>a+b,0);let l=S*r;for(let j=0;j<L.length&&l>0;j++){trait(T[j],T[j+1],Math.min(1,l/L[j]),{e:1.3});l-=L[j];}
        const f=T.at(-1);rond(f[0],f[1],7.2*k,PP,IK,1);if(k>.6)mot(f[0],f[1]+3.2,i,{s:8.8,w:600,m:1});}
      // les repères du départ : celui qui est choisi se dresse
      const pk=1-pr;if(pk>0)C.slice(0,3).forEach(([k,col],i)=>{const p=ecran(v,DEPARTS1[k]),s=i===0?1-va(t,7.2,7.6)*(1-va(t,11,11.4)):i===1?va(t,7.2,7.6)*(1-va(t,11,11.4)):0;rond(p[0],p[1]+1.5,(7+s*3)*pk,'rgba(43,42,38,.25)');rond(p[0],p[1]-s*5,(6.5+s*2.5)*pk,col,IK,1.2);});
      if(pk>0){const a=ecran(v,mix(DEPARTS1.white,DEPARTS1.yellow,va(t,7.2,7.9))),g=ecran(v,P1[1]);trait([a[0],a[1]-4],g,pk,{e:1.3,tirets:[3,5]});}});
    // la longueur du trou 1 suit la couleur
    const et=va(t,5.7,6.2,sort)*(1-va(t,9.7,10.1));etiquette(12,12,[{t:tt('Trou {0}',1)},{l:78,dessin:(x,y)=>{const V=mix(lo[0],lo[1],va(t,7.2,8.2)),l=compteur(x,y+1,V,13,IK);mot(x+l+4,y+1,TeeU.u,{s:10,col:MU});}}],et);
    filet(0,h,W);const z=1-va(t,11.3,11.9),c1=ressort(t,2.7,.7)*z,c2=ressort(t,7.1,.7)*z;
    // trois capsules : la pastille claire glisse d'un choix à l'autre
    capsule(18,y0,W-36,36,['18','9'].map(n=>tt('{0} trous',n)),c1);capsule(18,y0+43,W-36,36,[1,10].map(n=>tt('Trou {0}',n)),0);
    capsule(18,y0+86,W-36,44,C,c2,(x,i,[,col,n])=>{rond(x,y0+101,5.6,col,IK,.9);mot(x,y0+123,n,{s:n.length>8?9.5:10.5,f:'sf',m:1});},16);
    bouton(18,y0+138,W-36,44,ttc('lancer','Départ'),{appui:va(t,9.2,9.3)*(1-va(t,9.4,9.6))});
    doigt(t,[{t:2.6,x:W-88,y:y0+20},{t:7,x:20+q*1.5,y:y0+110}]);doigt(t,[{t:9.2,x:158,y:y0+160}],1);}};};

// l'écran se compose pièce par pièce, puis il vit : le joueur marche et la distance descend
SCENES.ecran=()=>{const h=HAUT-144,Z=[-13,300],f=m15(...PIN),V0=vue(m15(-4,312),1.02,W/2,h/2+28),V1=vue(m15(-4,340),1.3,W/2,h/2+28),T=16;
  return {h:HAUT,T,fixe:7.6,alt:tt('L’écran de jeu se compose : la carte, le trou et son par, le drapeau, toi et ton premier coup, la distance et le tableau de score. Puis tu marches et la distance descend.'),
  dessin(t){const v=vues(t,[[8,V0],[11.6,V1],[13.3,V1],[15.2,V0]]),ma=va(t,8,11.6)*(1-va(t,14.1,15.2)),a=ecran(v,m15(...mix(D1,Z,ma))),b=ecran(v,f),en=.12+.88*va(t,.1,2.1,entre1)*(1-va(t,14.4,15.9)),co=va(t,1.3,2.7)*(1-va(t,13.7,14.9)),val=mix(rd(dist(D1,PIN)),rd(dist(Z,PIN)),ma);
    cadre(0,0,W,h,()=>{ // le trait d'abord, puis la couleur gagne depuis le départ
      carte(v,{arbres:0,relief:0,plein:0,encre:en});if(co>0){const g=toile();g.save();g.beginPath();const o=ecran(v,m15(-10,120));g.arc(...o,co*520,0,7);g.clip();boite(0,0,W,h,PP);carte(v,{encre:en});g.restore();}
      const l1=la(t,3.1,7.6),l2=la(t,4.1,7.6);
      if(l1>0){trait([b[0]-10,b[1]],[96,b[1]],l1,{e:1});cadre(18,b[1]-14,78*l1,24,()=>mot(18,b[1]+5,tt('Drapeau'),{s:15,f:1}));}
      if(l2>0){trait([a[0]+16,a[1]],[W-70,a[1]],l2,{e:1});cadre(W-64,a[1]-14,64*l2,24,()=>mot(W-62,a[1]+5,tt('Toi'),{s:15,f:1}));}
      drapeau(b,t,ressort(t,2.7,.6)*(1-va(t,13.9,14.2)));const jk=ressort(t,3.7,.6)*(1-va(t,13.9,14.3)),c1=ecran(v,m15(...D1));
      if(jk>0){trait(c1,ecran(v,m15(0,0)),borne(jk),{e:1.6});rond(...c1,4.6*jk,IK,PP,1.2);mot(c1[0]-11,c1[1]+4.3,1,{s:12,w:600,r:1,col:`rgba(43,42,38,${borne(jk)})`});} // lot 154 : le premier coup, déjà noté là où tu es. C'est lui que compte le tableau du panneau : la case 2 est noire
      joueur(a,t,jk);});
    etiquette(12,10,TI(15,4,GP),va(t,5.2,6)*(1-va(t,13.1,13.7)));plus(10,va(t,6,6.6,sort)*(1-va(t,13.1,13.6)));
    panneau(h,144,val,u(),{monte:va(t,4.3,5.1,sort)*(1-va(t,13.4,14)),tab:TB(1),T:PT()});}};};

// les positions tombent une à une ; elles se resserrent, le cercle avec elles, et la distance se pose
SCENES.gps=()=>{const h=PETIT-74,V=vue(m15(-14,262),2.05,W/2,h/2),N=64,FX=Array.from({length:N},(_,i)=>{const t=1.1+i*.13,k=Math.min(1,i/48),s=mix(17,1.6,sort(k)),a=des(i)*6.283,r=Math.sqrt(-2*Math.log(1-des(i+99)*.92))*s*.62;return {t,p:[D1[0]+4+r*Math.cos(a),D1[1]+26+r*Math.sin(a)]};}),
    vrai=[D1[0]+4,D1[1]+26],pre=t=>suite(t,[[1.1,24],[2.6,18],[4.2,9.6],[5.6,7],[7,4.4],[8.4,3]],entre1),pos=t=>{let X=0,Y=0,S=0;for(const f of FX){if(f.t>t)break;const w=Math.exp((f.t-t)*1.4)*borne((t-f.t)*5);X+=f.p[0]*w;Y+=f.p[1]*w;S+=w;}return S>.02?[X/S,Y/S]:vrai;};
  return {h:PETIT,T:11.6,fixe:9.4,alt:tt('Le rond du GPS passe du gris au cercle orange, au rond orange, puis au vert, pendant que la position se resserre sur la carte.'),
  dessin(t){const p=pre(t),fin=va(t,10,11.1),on=va(t,1.1,1.7,sort),q=t<1.1?vrai:pos(Math.min(t,10)),e=ecran(V,m15(...q)),col=t<1.2||t>10.9?'vide':p>10?'creux':p>5?'#d99a2b':'#4f8a3c',d=dist(q,PIN);
    cadre(0,0,W,h,()=>{carte(V);drapeau(ecran(V,m15(...PIN)),t);
      const cy=ecran(V,m15(...vrai));if(t<1.6||t>10.6){const b=t<1.6?t:t-T_GPS;for(const j of [0,.5]){const k=((b+4+j*1.2)%1.2)/1.2;rond(...cy,70*k,null,`rgba(43,42,38,${.3*(1-k)*(t<1.6?1-va(t,1.1,1.6):va(t,10.6,11))})`,1);}}
      if(on>0&&fin<1){const r=p*V.z*on*(1+fin*7);rond(...e,r,`rgba(43,100,176,${.13*(1-fin)})`,`rgba(43,100,176,${.6*(1-fin)})`,1.2);}
      for(const f of FX){const k=ressort(t,f.t,.35),v=1-va(t,f.t+1.6,f.t+2.6);if(k<=0||v<=0||fin>0&&v*(1-fin)<=0)continue;const s=ecran(V,m15(...f.p));rond(s[0],s[1]-(1-Math.min(1,k))*22,2.3*k*v*(1-fin),IK,PP,.7);}
      joueur(e,t,ressort(t,1.3,.6)*(1-va(t,10,10.4)));});
    etiquette(12,12,TI(15,4,{l:72,rond:col,dessin:(x,y)=>{if(col==='vide'||p<=5)mot(x,y+.6,'GPS',{s:12,w:400,f:'sf',col:'#57524a'});else{mot(x,y,'±',{s:10.5,col:MU});const l=compteur(x+7,y,m2(p),10.5,MU);mot(x+8+l+1,y,u(),{s:10.5,col:MU});}}}),1);
    filet(0,h,W);const c2=col==='vide'||col==='creux'?null:col;rond(26,h+37,col==='creux'?7.4:8,c2,c2||(col==='creux'?'#d99a2b':'#8f897b'),col==='creux'?3:1.6);
    roule(t,[[0,tt('Pas de position')],[1.2,tt('Plus de 10 m')],[4.1,tt('Entre 5 et 10 m')],[6.65,tt('5 m ou mieux')],[10.9,tt('Pas de position')]],48,h+43,{s:18,f:1});
    if(on>0){const g=va(t,1.3,1.8,sort)*(1-va(t,10.4,10.9));cadre(W-108,h+1,108,73,()=>{const l=large('000',{s:24}),y=h+45+(1-g)*50;compteur(W-18-l-14,y,rd(d),24,IK);mot(W-18,y,u(),{s:11,col:MU,r:1});});}}};};
const T_GPS=11.6;

// on suit le joueur : la balle part devant, il marche jusqu'à elle, il glisse le bouton, et son coup est noté
SCENES.coup=()=>{const h=278,A=vue(m15(-3,44),1.75,W/2,150),B=vue(m15(D1[0]+3,D1[1]+30),1.75,W/2,150),C=vue(m15(-12,113),.83,W/2,170),O=[0,0],T=15.4;
  return {h:HAUT,T,fixe:9.6,alt:tt('Le joueur marche jusqu’à sa balle, glisse le bouton vers la droite, et le coup est noté.'),
  dessin(t){const v=vues(t,[[1.3,A],[5,B],[6.5,B],[7.9,C],[12.9,C],[14.7,A]]),mk=va(t,1.5,5,entre1),re=va(t,12.9,14.5),jo=t<12.9?mix(O,D1,mk):mix(D1,O,re),a=ecran(v,m15(0,0)),b=ecran(v,m15(...D1)),lig=va(t,6.7,7.9)*(1-re),val=mix(rd(386),rd(dist(D1,PIN)),t<12.9?mk:1-re),pl=va(t,5.6,6.3)*(1-va(t,11.7,12.15,sort)),no=va(t,6.5,6.85)*(1-va(t,11.6,11.85));
    cadre(0,0,W,h,()=>{carte(v);drapeau(ecran(v,m15(...PIN)),t);
      const L=rd(dist(O,D1));if(lig>0){const e=mix(b,a,lig);trait(b,a,lig,{e:1.6});if(lig>.15){const g=mix(b,e,.5),q=borne((lig-.15)*4);toile().save();toile().translate(g[0]+12,g[1]);boite(0,-12,58*q,24,PP);cadre(0,-12,58*q,24,()=>{const l=compteur(8,4.6,L*lig,12.5,IK,600);mot(10+l,4.6,u(),{s:10,col:MU});});boite(0,-12,58*q,24,null,IK);toile().restore();}rond(...e,3.6,IK,PP,1);}
      joueur(ecran(v,m15(...jo)),t);vol(a,b,va(t,.55,2.6,k=>1-(1-k)**1.5),{h:120,s:1.15,dev:-26});if(t<.55||t>14.6)balle(a);if(t>=2.6&&t<6.36)balle(b);if(t<13.6)marque(b,1,t,6.36,{gauche:1});else if(t<14)rond(...b,4.6*(1-va(t,13.6,14)),IK,PP);});
    etiquette(12,12,TI(15,4,GP));
    panneau(h,150,val,u(),{gl:pl,annule:no,reste:1-va(t,6.6,11.6,droit),tab:TB(t>6.36&&t<13.4?1:0),T:PT()});
    doigt(t,[{t:5.5,h:.84,par:[[5.6,[43,h+101]],[6.3,[W-43,h+101]]]}]);}};};

// le dernier putt tombe, le bouton part vers le drapeau, puis le trou entier se relit coup par coup
SCENES.finir=()=>{const H=150,h=HAUT-H,V=vue(m15(1,383),9.4,W/2,h/2+14),E=vue(m15(-14,193),.44,W/2,174),S=TROU(16).p,X=vue(mix(S[0],S.at(-1),.5),.38,W/2,174,DROIT+angle(m15(0,0),m15(0,386))-angle(S[0],S.at(-1))),st=[[0,0],D1,D2,D3,PIN],T=16.4,long=rd(TROU(16).p.slice(1).reduce((a,p,i)=>a+dist(p,TROU(16).p[i]),0));
  return {h:HAUT,T,fixe:9.6,alt:tt('La balle rentre. Le bouton glisse vers la gauche, jusqu’au drapeau vert, et le résultat du trou s’affiche.'),
  dessin(t){const v=vues(t,[[5.4,V],[7,E],[10.6,E],[12.2,X],[14.2,X],[16.1,V]]),pu=va(t,.7,2.1,k=>1-(1-k)**2.2),P=ecran(v,m15(...PIN)),b=ecran(v,m15(...mix(D3,PIN,pu))),to=va(t,2.1,2.35),gl=va(t,3.5,4.3),rs=va(t,4.6,5.2,sort),pas=va(t,10.6,11.3),jo=suite(t,[[1.9,D3.map((q,i)=>q+[1.4,-1.2][i])],[2.9,[1.2,384.6]]]),val=mix(rd(dist(D3,PIN)),0,pu);
    cadre(0,0,W,h,()=>{carte(v,{autour:va(t,10.6,11.6)*(1-va(t,14.4,15.4))});drapeau(P,t,1-va(t,10.6,11.1)+ressort(t,15,.6));
      // le trou, coup par coup
      const re=1-va(t,10.5,11.1);if(t>6.6&&re>0)st.slice(1).forEach((q,i)=>{const k=va(t,6.7+i*.55,7.2+i*.55)*re,a=ecran(v,m15(...st[i])),z=ecran(v,m15(...q));if(k>0){trait(a,z,k,{e:1.6});if(i<3)marque(z,i?'':i+1,t,7.15+i*.55,{gauche:1,s:re});}});
      const k3=t<5.6?1-va(t,5.2,5.6):t>15.7?ressort(t,15.7,.5):0;if(k3>0){const m=ecran(v,m15(...D3));trait(m,ecran(v,m15(...D2)),borne(k3),{e:1.6});rond(...m,4.6*k3,IK,PP,1.2);mot(m[0]-11,m[1]+4.3,3,{s:12,w:600,r:1,col:`rgba(43,42,38,${borne(k3)})`});} // lot 154 : le troisième coup, noté là où la balle attend. C'est lui que compte le tableau : la case 4 est noire
      if(t<5.6||t>15.2){if(t<5.6&&to<1){trait(ecran(v,m15(...D3)),b,1,{e:1.2,tirets:[2,4]});}
        if(to<1||t>15.7)balle(t>15.7?ecran(v,m15(...D3)):[b[0],b[1]+to*2],t>15.7?ressort(t,15.7,.5):1-to);}
      if(t<6.4)joueur(ecran(v,m15(...jo)),t,1-va(t,5.9,6.4));else if(t>11.6)joueur(t<14.2?ecran(v,S[0]):ecran(v,m15(...jo)),t,t<14.2?ressort(t,11.9,.5)*(1-va(t,13.8,14.2)):ressort(t,15.5,.5));
      if(t>11&&t<15){const k=va(t,11.9,12.9)*(1-va(t,14,14.4)),Q=S.map(q=>ecran(v,q));let l=Q.slice(1).reduce((a,q,i)=>a+dist(q,Q[i]),0)*k;for(let i=1;i<Q.length&&l>0;i++){const d=dist(Q[i-1],Q[i]);trait(Q[i-1],Q[i],Math.min(1,l/d),{e:1.3,tirets:[2,4]});l-=d;}drapeau(Q.at(-1),t);}});
    etiquette(12,12,t>10.9&&t<15?TI(16,TROU(16).par,GP):TI(15,4,GP));
    // près du drapeau, le bouton attend au milieu : à gauche, la balle est dans le trou
    if(t<10.6)panneau(h,H,val,u(),{gl:-gl,pres:1,tab:TB(3),T:PT()});cadre(0,h-14,W,H+14,()=>{
      if(rs>0&&t<11.4){const y=h+(1-rs)*H,dx=-pas*W,g=toile();g.save();g.translate(dx,0);arrondi(0,y,W,H+40,PP,null,24,0);const nc=[0,1,2,3].reduce((a,i)=>a+va(t,7+i*.55,7.25+i*.55),0);compteur(18,y+58,nc,48,IK,600,'sf');cadre(W-138,y+36,120,30,()=>mot(W-18,y+57+(1-va(t,8.9,9.3,sort))*30,tt('Par'),{s:16,w:600,f:'sf',r:1}));bouton(18,y+76,W-36,50,tt('Trou {0}',16),{fleche:1,appui:va(t,10.3,10.4)*(1-va(t,10.5,10.7))});g.restore();}
      if(t>10.6){const re=va(t,14.4,16);panneau(h,H,mix(long*va(t,11.2,12.4),rd(dist(D3,PIN)),re),u(),{dx:(1-pas)*W,pres:va(t,14.6,15.6),tab:re>.55?TB(3):TB(0,TROU(16).par),T:PT()});}});
    doigt(t,[{t:3.4,h:.94,par:[[3.5,[W/2,h+101]],[4.3,[43,h+101]]]}]);if(t>9)doigt(t,[{t:10.3,x:170,y:h+101}],1);}};};

// le cas le plus fréquent, en entier : la balle est injouable, on avance jusqu'au point de drop
SCENES.penalites=()=>{const H=150,h=HAUT-H,O=[0,0],A=[-9,206],Z=[7,250],D=[-8,238],V=vue(m15(-7,238),2.55,W/2,h/2+8),w2=(W-32)/2,T=14.6;
  return {h:HAUT,T,fixe:11.4,alt:tt('La balle est injouable : le bouton « Zone à pénalité » est touché, le joueur avance jusqu’au point de drop et glisse le bouton.'),
  dessin(t){const f0=ecran(V,m15(...O)),z=ecran(V,m15(...Z)),d=ecran(V,m15(...D)),re=va(t,12.9,14.1),mk=va(t,2,3.4,entre1),mk2=va(t,6.6,8,entre1),jo=re>0?mix(D,A,re):mix(mix(A,Z.map((q,i)=>q+[-3,-3.4][i]),mk),D,mk2),men=va(t,4,4.6,sort)*(1-va(t,5.9,6.5)),val=re>0?mix(rd(dist(D,PIN)),rd(dist(A,PIN)),re):mix(mix(rd(dist(A,PIN)),rd(dist(Z,PIN)),mk),rd(dist(D,PIN)),mk2),ap=1-re;
    cadre(0,0,W,h,()=>{carte(V);const g=toile();
      const l=va(t,1.7,2.2)*(1-va(t,12.9,13.4));trait(f0,z,l,{e:1.5});drapeau(ecran(V,m15(...PIN)),t);
      const l2=va(t,9.4,10)*(1-va(t,12.7,13.2));trait(z,d,l2,{e:1.5,tirets:[3,4]});piquet([z[0]+2,z[1]+2],ressort(t,6,.55)*(1-va(t,13,13.4)),AC);
      vol(f0,z,va(t,-.5,1.6,k=>1-(1-k)**1.5),{h:120,dev:14});if(t>=1.6&&t<9.3){const s=t<6?1:1-va(t,6,6.3);if(s>0)balle(z,s);}
      if(t>6.5&&t<9.4){const k=va(t,6.5,6.9);g.setLineDash([3,4]);rond(...d,13*k,null,AC,1.5);g.setLineDash([]);}
      if(t<12.6)marque(d,tt('Drop'),t,9.36);else if(t<13)rond(...d,4.6*(1-va(t,12.6,13)),IK,PP);
      joueur(ecran(V,m15(...jo)),t,1);});
    etiquette(12,12,TI(15,4,GP));plus();
    panneau(h,H,val,u(),{gl:va(t,8.6,9.3)*(1-va(t,12.45,12.9,sort)),annule:va(t,9.5,9.85)*(1-va(t,12.35,12.6)),reste:1-va(t,9.6,12.35,droit),tab:TB(t>5.5&&t<12.9?2:0),T:t>6.2&&t<11?{...PT(),glisser:tt('Glisser pour dropper')}:PT()});
    if(men>0)cadre(0,h,W,H,()=>{const y=h+(1-men)*H;arrondi(0,y,W,H+30,PP,null,22,0);mot(W/2,y+29,tt('Pénalité'),{s:16,w:600,f:'sf',m:1});const s=va(t,5.4,5.5);
      [[12,tt('Hors limites'),tt('Balle perdue'),['#faf7f0']],[W/2+4,tt('Zone à pénalité'),tt('Injouable'),[AC,'#f2c230']]].forEach(([x,a,b,P],i)=>{const on=i&&s;arrondi(x,y+44,w2,94,on?IK:BT,null,18,0);P.forEach((col,j)=>piquet([x+w2/2+(j-(P.length-1)/2)*18,y+88],1,col));mot(x+w2/2,y+108,a,{s:13,w:600,f:'sf',m:1,col:on?PP:IK});mot(x+w2/2,y+124,b,{s:11,f:'sf',m:1,col:on?GRIS:MU});});});
    doigt(t,[{t:3.8,x:W-29,y:27},{t:5.4,x:W/2+4+w2/2,y:h+90}]);doigt(t,[{t:8.5,h:.84,par:[[8.6,[43,h+101]],[9.3,[W-43,h+101]]]}]);}};};

/* 2 · En jeu */
// la carte se remplit trou après trou ; le score, les coups et l'heure suivent
SCENES.carte=()=>{const PA=TROUS.slice(0,9).map(q=>q[0]),EC=[0,0,1,0,-1,0,1,0,0],CO=PA.map((p,i)=>p+EC[i]),cw=(W-86)/9,x0=68,cx=i=>x0+cw*i+cw/2,tq=i=>1+i*.72,T=13.4,V='#3a6e2c',R='#b0281e',sc=[[0,tt('Par')]],fin0=17*60+58;let s=0;EC.forEach((e,i)=>{if(e){s+=e;sc.push([tq(i)+.25,s?(s>0?'+':'−')+Math.abs(s):tt('Par'),{col:s>0?R:s<0?V:IK}]);}});sc.push([11.7,tt('Par')]);
  return {h:PETIT,T,fixe:8.6,alt:tt('La carte de score se remplit trou après trou, et le score, les coups et l’heure de fin se mettent à jour.'),
  dessin(t){const n0=CO.reduce((a,q,i)=>a+q*va(t,tq(i)+.1,tq(i)+.6),0)*(1-va(t,11.7,12.4)),av=va(t,1,7.4,droit)*(1-va(t,11.7,12.6)),ve=Math.sin(t*1.3)*.16+Math.sin(t*2.9)*.07;
    double(18,18,W-36);filet(18,48,W-36,1,LN);double(18,82,W-36);[88,158,228].forEach(x=>filet(x,22,1,1,IK,60));
    cap(18,39,tt('Score'),{s:9,k:.1});cap(98,39,tt('Coups'),{s:9,k:.1});cap(168,39,tt('Temps'),{s:9,k:.1});cap(236,39,tt('Fin vers'),{s:9,k:.1});
    roule(t,sc,18,70,{s:15,w:600});compteur(98,70,n0,15,IK,600);const mi=Math.floor(127*av),hh=q=>`${Math.floor(q/60)}:${String(Math.floor(q%60)).padStart(2,'0')}`;mot(168,70,hh(mi),{s:15});
    roule(t,[[0,hh(fin0)],[tq(2)+.4,hh(fin0+6)],[tq(4)+.4,hh(fin0+2)],[tq(6)+.4,hh(fin0+9)],[11.7,hh(fin0)]],236,70,{s:15});
    filet(18,102,W-36);filet(18,130,W-36,1,LN);filet(18,167,W-36);filet(158,102,1,1,IK,66);cap(18,120,tt('Vent · dans le dos'),{s:9,k:.1});cap(168,120,tt('Nuit dans {0}','2 h 20'),{s:9,k:.1});
    const g=toile();g.save();g.translate(25,149);g.rotate(ve);g.strokeStyle=AC;g.lineWidth=1.8;g.beginPath();g.moveTo(0,8);g.lineTo(0,-8);g.moveTo(-5,-3);g.lineTo(0,-8);g.lineTo(5,-3);g.stroke();g.restore();mot(42,154,`${TeeU.v(19)} ${TeeU.uv}`);mot(168,154,'18:42');
    double(18,190,W-36);filet(18,228,W-36,1,LN);filet(18,264,W-36,1,LN);double(18,302,W-36);[[214,tt('Trou')],[250,tt('Par')],[287,tt('Coups')]].forEach(([y,m])=>{m=String(m).toUpperCase();cap(18,y,m,{s:9,k:Math.max(0,Math.min(.1,(43-large(m,{s:9}))/(9*Math.max(1,[...m].length-1))))});}); // « SCHLÄGE », « STROKES » : les lettres se resserrent pour ne pas toucher le premier trait (lot 158, écriture plus large)
    
    const cu=suite(t,[[0,0],...PA.flatMap((_,i)=>i?[[tq(i)-.42,i-1],[tq(i)-.08,i]]:[]),[8.6,8],[8.9,4],[11.7,4],[12.5,0]]);toile().fillStyle='rgba(43,42,38,.07)';toile().fillRect(x0+cw*cu,194,cw,108);
    PA.forEach((p,i)=>{filet(x0+cw*i,194,1,1,LN,108);mot(cx(i),215,i+1,{m:1,col:MU});mot(cx(i),251,p,{m:1});const k=ressort(t,tq(i),.45),o=va(t,11.7+i*.06,12+i*.06),e=EC[i];if(k<=0){mot(cx(i),287,'·',{m:1,col:GRIS});return;}
      const y=282-(1-Math.min(1,k))*30+o*30;cadre(x0+cw*i,250,cw,51,()=>{mot(cx(i),y+4.8,CO[i],{m:1,w:600,s:13,col:e<0?V:IK});});});
    boite(x0+cw*cu,194,cw+1,108,null,IK,2);doigt(t,[{t:8.6,x:cx(4),y:212}]);}};};

// le doigt promène le point : les deux distances suivent sans cran
SCENES.mesurer=()=>{const h=HAUT-58,V=vue(m15(-8,292),1.62,W/2,h/2+18),me=m15(...D1),f=m15(...PIN),A=[-14,318],T=11,
    ch=t=>suite(t,[[1.2,A],[2.9,[-21,352]],[3.7,[-21,352]],[5.2,[14,330]],[5.9,[14,330]],[7.6,[-1,363]],[8.6,[-1,363]],[10,A]],entre1);
  return {h:HAUT,T,fixe:3.3,alt:tt('Le doigt déplace un point sur la carte. La distance jusqu’au point et la distance du point au drapeau suivent.'),
  dessin(t){const p=m15(...ch(t)),a=ecran(V,me),b=ecran(V,p),z=ecran(V,f),pr=va(t,.9,1.2,sort)*(1-va(t,10,10.4)),lab=(q,g,d)=>{const l=d>=100?64:56,x=Math.min(W-l-8,Math.max(8,g?q[0]-l-12:q[0]+12));boite(x,q[1]-12,l,24,PP,IK);const n0=mot(x+9,q[1]+4.6,Math.round(d),{s:12.5,w:600});mot(x+12+n0,q[1]+4.6,u(),{s:10,col:MU});};
    cadre(0,0,W,h,()=>{carte(V);
      // des arcs tous les 50, comme dans l'app quand on appuie sur le point
      const g=toile(),o=Math.atan2(b[1]-a[1],b[0]-a[0]),un=TeeU.yd?45.72:50;for(let i=1;i<=4;i++){const k=va(t,1+i*.1,1.5+i*.1,sort)*(1-va(t,9.7-i*.08,10.2-i*.08));if(k<=0)continue;g.beginPath();g.arc(...a,un*i*V.z,o-.5*k,o+.5*k);g.strokeStyle='rgba(43,42,38,.5)';g.lineWidth=1;g.setLineDash(i%2?[2,4]:[]);g.stroke();g.setLineDash([]);}
      trait(a,b,1,{e:1.6,tirets:[2.5,4.5]});trait(b,z,1,{e:1.6,tirets:[2.5,4.5]});drapeau(z,t);joueur(a,t);
      rond(...b,10+pr*6,'rgba(236,228,210,.65)',IK,1.5);rond(...b,2.4,IK);lab(mix(a,b,.5),0,m2(dist(me,p)));lab(mix(b,z,.5),b[0]>W/2+10,m2(dist(p,f)));});
    etiquette(12,12,TI(15,4));filet(0,h,W);capsule(18,h+11,W-36,36,[tt('Moi'),tt('Départ'),tt('Libre')],0);
    if(pr>0)rond(...b,19*pr,'rgba(43,42,38,.14)','rgba(43,42,38,.5)',1.4);}};};

// du parcours entier au green, d'une seule vue qui descend
SCENES.reperage=()=>{const h=292,L=TROUS.slice(9),cw=(W-36-44)/9,x0=62,cx=i=>x0+cw*i+cw/2,plan=vue([0,0],.256,W/2,h/2,0),A=vue(m15(-8,70),1.5,W/2,h/2+18),B=vue(m15(-1,372),2.7,W/2,h/2+10),T=14.6,lo=rd(TROU(15).long);
  return {h:HAUT,T,fixe:5.6,alt:tt('Le parcours vu de dessus. Le numéro 15 est touché, et la vue descend sur ce trou.'),
  dessin(t){const v=vues(t,[[1.6,plan],[4.4,A],[5.4,A],[9.4,B],[10.8,B],[13.6,plan]]),lp=1-va(t,1.6,2.5)*(1-va(t,12.7,13.5)),b=va(t,2.2,3,sort)*(1-va(t,12.4,13.1)),su=va(t,4.4,9.2,entre1)*(1-va(t,10.8,12));
    cadre(0,0,W,h,()=>{carte(v,{autour:.12+.88*lp,relief:1-lp});
      if(lp>0)for(let i=1;i<=18;i++){const P=TROU(i).p.map(p=>ecran(v,p)),q=i===15,on=q?va(t,1.35,1.6)*(1-va(t,13.6,14)):0;for(let j=1;j<P.length;j++)trait(P[j-1],P[j],lp,{e:q?1.8:1.1,col:on>.5?AC:IK});const f=P.at(-1);rond(...f,(8+on*3)*lp,on>.5?AC:PP,on>.5?AC:IK,1.1);if(lp>.6)mot(f[0],f[1]+3.6,i,{s:9.5,w:600,m:1,col:on>.5?PP:IK});}
      if(lp<1){const k=1-lp,P=[m15(-12,3),...TROU(15).p.slice(1)];const e=q=>ecran(v,q);drapeau(e(P.at(-1)),t,k);
        // un trait suit la vue, du départ au drapeau, avec la distance déjà parcourue
        const o=e(P[0]),r=dist(P[0],P[1]),s=dist(P[1],P[2]),d=su*(r+s),a=d<r?mix(P[0],P[1],d/r):mix(P[1],P[2],(d-r)/s);trait(o,e(d<r?a:P[1]),1,{e:1.4});if(d>r)trait(e(P[1]),e(a),1,{e:1.4});rond(...o,4.4*k,IK,PP);if(su>0&&su<1)balle(e(a),1.1);}});
    filet(0,h,W);cadre(0,h+1,W,HAUT-h-1,()=>{const y=h+1-b*135;double(18,y+12,W-36);double(18,y+116,W-36);[[tt('Trou'),L.map((_,i)=>i+10),IK],[tt('Par'),L.map(q=>q[0]),MU],[u(),L.map(q=>rd(q[1])),MU]].forEach(([n0,V0,col],r)=>{cap(18,y+36+r*33,n0,{s:9,k:.1});V0.forEach((k,i)=>mot(cx(i),y+37+r*33,k,{m:1,col,s:r===2?10.5:12,w:r?500:600}));if(r<2)filet(18,y+46+r*33,W-36,1,LN);});
      const k=va(t,1.3,1.5)*(1-va(t,13.7,14.1));if(k>0)boite(cx(5)-cw/2,y+14+(1-k)*52,cw+1,104*k,null,IK,2);
      const Y=y+135,l=compteur(18,Y+66,lo*va(t,2.4,3.6),58,IK);mot(18+l+9,Y+66,u(),{s:18,col:MU});cap(19,Y+96,tt('Longueur'));cap(W-18,Y+40,tt('Trou {0}',15),{r:1,col:IK});cap(W-18,Y+60,tt('Par {0}',4),{r:1});});
    doigt(t,[{t:1.3,x:cx(5),y:h+33}]);}};};

// la feuille « Règles » : huit lieux, les situations du bunker, la fiche. Les mots et les dessins sont ceux de l'app (regles.js)
SCENES.regles=()=>{const L=LIEUX(),B=L[3],F=B.s[0],V=vue(m15(-8,292),1.62,W/2,120),T=12.4,w2=(W-42)/2,IM=L.map(q=>{const i=new Image();i.src='data:image/svg+xml,'+encodeURIComponent(dessin(DESSINS[q.id]));return i;});
  // un texte sur plusieurs lignes, coupé aux espaces ; rend le nombre de lignes
  const para=(x,y,w,txt,o)=>{const R=[''];for(const m of txt.split(' ')){const e=(R.at(-1)+' '+m).trim();if(large(e,o)>w&&R.at(-1))R.push(m);else R[R.length-1]=e;}R.forEach((r,i)=>mot(x,y+i*16,r,o));return R.length;};
  const tuiles=(H,s)=>L.forEach((q,i)=>{const x=16+(i%2)*(w2+10),y=H+52+(i>>1)*56,on=i===3&&s;arrondi(x,y,w2,48,on?'rgba(43,42,38,.14)':BT,null,17,0);if(IM[i].naturalWidth)toile().drawImage(IM[i],x+7,y+8,32,32);
    const o={s:12,w:600,f:'sf'},M=q.mot.split(' ');let a=q.mot,b='';if(large(a,o)>w2-50&&M.length>1){b=M.pop();a=M.join(' ');}mot(x+44,y+(b?22:28),a,o);if(b)mot(x+44,y+36,b,o);});
  const liste=(H,s)=>B.s.forEach((q,i)=>{const y=H+48+i*42;if(!i&&s)boite(16,y,W-32,42,'rgba(43,42,38,.1)');filet(16,y,W-32,1,i?LN:IK);mot(16,y+26,q.mot,{s:14.5,w:600,f:'sf'});});
  const fiche=H=>{let y=H+50;filet(16,y,W-32);for(const [c,x] of F.l){const p=c!=='0';boite(16,y+11,34,23,p?IK:null,IK);mot(33,y+27,c,{s:12.5,w:600,f:'sf',m:1,col:p?PP:IK});y+=Math.max(46,para(62,y+26,W-80,x,{s:12,f:'sf'})*16+18);filet(16,y,W-32,1,LN);}};
  return {h:HAUT,T,fixe:9.5,alt:tt('La feuille « Règles » s’ouvre : la tuile « Bunker » est touchée, puis « Toucher le sable », et la fiche s’affiche.'),
  dessin(t){const o=va(t,1.5,2.1,sort)*(1-va(t,11.4,12)),k=va(t,4.4,4.8),k2=va(t,7.1,7.5),H=mix(mix(HAUT-290,HAUT-232,k),HAUT-236,k2)+(1-o)*300,g=toile();
    cadre(0,0,W,HAUT,()=>{carte(V);drapeau(ecran(V,m15(...PIN)),t);});etiquette(12,12,TI(15,4,GP));plus();
    if(o>0)cadre(0,0,W,HAUT,()=>{g.globalAlpha=.3*o;boite(0,0,W,HAUT,IK);g.globalAlpha=1;arrondi(0,H,W,320,PP,null,22,0);
      const n=k2>.5?2:k>.5?1:0,al=n===2?k2*2-1:n?(k*2-1)*(1-k2*2):1-k*2;
      const x=n?52:16;if(n){rond(30,H+27,15,BT);trait([32.5,H+21.5],[27.5,H+27],1);trait([27.5,H+27],[32.5,H+32.5],1);}
      g.globalAlpha=borne(al);mot(x,H+32,[tt('Règles'),B.mot,F.mot][n],{s:15,w:600,f:'sf'});[tuiles,liste,fiche][n](H,n?t>6.7:t>4);g.globalAlpha=1;});
    doigt(t,[{t:1.1,x:W-29,y:27},{t:4,x:16+w2+10+w2/2,y:HAUT-290+52+56+24},{t:6.7,x:110,y:HAUT-232+69}]);}};};
// le même endroit dessiné des quatre façons : un trait passe, et le dessin change derrière lui
SCENES.style=()=>{const S=[['sauge',tt('Sauge complet')],['carnet',tt('Carnet de parcours')],['lisere',tt('Liseré aquarelle')],['talus',tt('Talus et lèvres')]],h=PETIT-58,P=2.7,T=P*4,I=S.map(([k])=>{const i=new Image();i.src=`${IMG}style-${k}.jpg`;return i;});
  return {h:PETIT,T,fixe:P+1.2,alt:tt('Le même trou dessiné dans les quatre styles, l’un après l’autre.'),
  dessin(t){const i=Math.floor(t/P)%4,k=va(t%P,.0,1.5),z=1.07+.05*Math.sin(t/T*2*Math.PI),g=toile(),im=j=>{if(!I[j].naturalWidth)return;const w=W*z,q=287*z;g.drawImage(I[j],(W-w)/2,(h-q)/2,w,q);};
    const sens=i%2,x=W*(sens?1-k:k),p=(i+3)%4;cadre(0,0,W,h,()=>im(p));cadre(sens?x:0,0,sens?W-x:x,h,()=>im(i));if(k<1)filet(x-.75,0,1.5,1,IK,h);
    filet(0,h,W);roule(t+P,[[0,S[3][1]],...S.map((q,j)=>[P*(j+1)+.55,q[1]])],18,h+35,{s:18,f:1});S.forEach((_,j)=>{const a=j===i?k:j===p?1-k:0;boite(W-18-(4-j)*22,h+26,14,3+a*3,`rgba(43,42,38,${.25+.75*a})`);});}};};

/* 3 · Compte */
SCENES.devenir=()=>{const M='nora@exemple.fr',C='481926',T=13;
  return {h:PETIT,T,fixe:10.4,alt:tt('Une adresse e-mail, un code à six chiffres, et « Statistiques » arrive sur l’accueil.'),
  dessin(t){const x=suite(t,[[3.5,0],[4.2,1],[6.9,1],[7.6,2],[11.6,2],[12.6,0]]),g=toile(),vu=(i,f)=>{if(Math.abs(x-i)>=1)return;g.save();g.translate((i-x)*W,0);f();g.restore();},bat=t%1<.55;
    vu(0,()=>{const n0=t>11.6?0:Math.max(0,Math.min(M.length,Math.floor((t-.8)/.1))),s=M.slice(0,n0);titre(74,tt('Ton e-mail'));arrondi(18,112,W-36,52,BT,AC,18,1.5);const l=mot(32,143,s,{s:14});if(bat&&t<3.4)filet(33+l,128,1.4,1,AC,20);valider(18,176,W-36,50,tt('Recevoir le code'),va(t,3.1,3.2)*(1-va(t,3.35,3.5)));});
    vu(1,()=>{titre(74,tt('Code envoyé'));[...C].forEach((q,i)=>{const X=18+i*48,k=ressort(t,4.6+i*.26,.4),ici=t>4.5&&t<4.6+i*.26&&(i===0||t>=4.6+(i-1)*.26);arrondi(X,112,40,52,BT,ici?AC:null,12,ici?1.5:0);if(k>0&&t<11.6)cadre(X,113,40,50,()=>mot(X+20,145+(1-k)*26,q,{s:19,w:600,m:1}));});});
    // l'accueil : les boutons sur le fil, « Jouer » à l'encre, les autres clairs ; « Statistiques » sort du trait entre « Parcours » et « Découvrir »
    vu(2,()=>{const k=va(t,8,9.1),Y=[68,128,188,248],w=ressort(t,8.9,.6),X=52,L=W-X-18,H=44,
        bouton=(y,n0,un)=>{if(un)arrondi(X,y-H/2,L,H,IK,null,H/2,0);else ombre(()=>arrondi(X,y-H/2,L,H,BT,null,H/2,0));mot(X+L/2,y+5.5,n0,{s:16,w:600,f:'sf',col:un?'#fffdf6':IK,m:1});};
      filet(30,0,1,1,IK,PETIT);[[Y[0],ttc('accueil','Jouer'),1],[Y[1],tt('Parcours'),0],[mix(Y[2],Y[3],k),tt('Découvrir'),0]].forEach(([y,n0,un])=>{rond(30.5,y,un?4.6:3.6,un?AC:PP,un?null:IK,1.1);bouton(y,n0,un);});
      if(w>0&&t<12.6){rond(30.5,Y[2],3.6*w,PP,IK,1.1);cadre(X-10,Y[2]-H/2-10,(L+20)*Math.min(1,w),H+20,()=>bouton(Y[2],tt('Statistiques'),0));}});
    doigt(t,[{t:3.1,x:158,y:201}]);}};};
// le champ et le bouton des pages du compte, comme dans l'app : coins ronds, lettres des titres. Le champ et les cases du code sont crème, celui où l'on écrit cerclé de vermillon (lot 162) : à côté du titre cerclé d'encre, un champ au trait d'encre passait pour un second titre
// le titre d'une page (lot 162) : la forme du bouton entier, couleur de la page, cerclée d'un trait d'encre, sans ombre ; y : son milieu
const titre=(y,s,x=18,w=W-36,h=44)=>{arrondi(x,y-h/2,w,h,PP,IK,h/2,1);mot(x+w/2,y+5.5,s,{s:16,w:600,f:'sf',col:IK,m:1});};
const valider=(x,y,w,h,s,appui=0)=>{const e=appui*1.6;arrondi(x+e,y+e,w-2*e,h-2*e,IK,null,h/2,0);mot(x+w/2,y+h/2+5.5,s,{s:16,w:600,f:'sf',col:PP,m:1});};

const CL='#f7f2e4'; // le blanc cassé des blocs de Réglages
// exactement la page de l'app : le sujet touché reste seul, le message s'écrit dessous, puis part
// deux messages l'un après l'autre : un bug, puis un parcours demandé ; le même geste de D secondes
SCENES.message=()=>{const D=10.6,S=[[tt('Demander l’ajout d’un parcours'),tt('Le nom du golf et sa ville')],[tt('Signaler un bug'),tt('Ce qui s’est passé, et où')],[tt('Autre')]],MS=[[1,tt('Trou 4 : ce bunker n’existe plus.')],[0,tt('Pouvez-vous ajouter le golf de Lacanau ?')]],T=2*D,L=46,y0=66;
  return {h:PETIT,T,fixe:6,alt:tt('Un bunker disparu est signalé, puis un parcours est demandé : le sujet d’abord, puis quelques mots, envoyés.'),
  dessin(t0){const t=t0%D,[q,M]=MS[Math.floor(t0/D)%2],o=va(t,1.45,1.85,sort)*(1-va(t,9.6,10.1,sort)),n0=Math.max(0,Math.min(M.length,Math.floor((t-2.5)/.075))),pa=va(t,6.9,7.7,k=>k*k*k),H=mix(3*L,L,o),b=[18,y0+L+12,W-36,104],yB=b[1]+b[3]+12,op=(v,f)=>{const g=toile();g.save();g.globalAlpha*=v;f();g.restore();};
    titre(32,tt('Signaler un problème'));arrondi(18,y0,W-36,H,CL,null,22,0);
    cadre(18,y0,W-36,H,()=>S.forEach(([l],i)=>{const y=y0+mix(i,i===q?0:i,o)*L;op(i===q?1:1-o,()=>{if(i===q&&t>1.1&&t<1.5)filet(18,y,W-36,1,'rgba(43,42,38,.07)',L);if(i)op(1-o,()=>filet(32,y,W-64,1,LN));mot(32,y+28.5,l,{s:15,f:'sf'});
      const x=W-37,c=y+L/2;op(1-o,()=>{trait([x-3,c-4],[x+1,c],1,{e:1.5,col:MU});trait([x+1,c],[x-3,c+4],1,{e:1.5,col:MU});});if(i===q)op(o,()=>[-1,1].forEach(k=>{trait([x-5,c+k*2.6],[x-1,c+k*6.4],1,{e:1.6,col:MU});trait([x-1,c+k*6.4],[x+3,c+k*2.6],1,{e:1.6,col:MU});}));});}));
    // le message part vers le haut à droite
    if(o>0)op(o,()=>{const g=toile(),vide=()=>mot(b[0]+16,b[1]+28,S[q][1],{s:14,f:'sf',col:MU});arrondi(...b,CL,null,18,0);
      if(t<7.75){g.save();if(pa>0){g.translate(b[0]+b[2]/2+pa*210,b[1]+b[3]/2-pa*260);g.rotate(pa*.35);g.scale(1-pa*.55,1-pa*.55);g.translate(-b[0]-b[2]/2,-b[1]-b[3]/2);arrondi(...b,CL,LN,18,1);}
        if(n0){const mots=M.slice(0,n0).split(' ');let X=b[0]+16,Y=b[1]+28,l=large(' ',{s:14,f:'sf'}),L=M.split(' ');mots.forEach((m,i)=>{const w=large(L[i],{s:14,f:'sf'});if(X+w>b[0]+b[2]-12){X=b[0]+16;Y+=21;}mot(X,Y,m,{s:14,f:'sf'});X+=(i===mots.length-1?large(m,{s:14,f:'sf'}):w)+(i===mots.length-1?0:l);});if(t%1<.55&&t<6.6)filet(X+1,Y-13,1.4,1,AC,17);}
        else vide();g.restore();}else vide();
      valider(18,yB,W-36,44,tt('Envoyer'),va(t,6.6,6.7)*(1-va(t,6.85,7)));});
    const m=va(t,7.7,8.2,sort)*(1-va(t,9.4,9.7,sort));if(m>0)cadre(0,yB+48,W,28,()=>{rond(24,yB+62+(1-m)*28,3.4,'#3a6e2c');mot(36,yB+66+(1-m)*28,tt('Merci, c’est envoyé.'),{s:12.5});});
    doigt(t,[{t:1.15,x:150,y:y0+(q+.5)*L},{t:6.6,x:158,y:yB+22}]);}};};

SCENES.drapeau=()=>{const h=PETIT-58,V=vue(m15(-2,386),8,W/2,h/2+12),N=[-6.6,392],T=13.4,FX=Array.from({length:26},(_,i)=>({t:3+i*.14,p:[N[0]+(des(i)-.5)*4.4,N[1]+(des(i+50)-.5)*4.4]}));
  return {h:PETIT,T,fixe:9.6,alt:tt('Le contributeur va au drapeau du jour. Le téléphone relève sa place en vingt secondes, puis le drapeau se déplace sur la carte.'),
  dessin(t){const n0=ecran(V,m15(...N)),mk=va(t,.6,2.7,entre1),re=va(t,11.4,12.8),dr=va(t,7.5,8.7),p=mix(PIN,N,dr*(1-re)),e=ecran(V,m15(...p)),sa=Math.sin(Math.PI*(re>0?re:dr)),to=va(t,3,6.7,droit)*(1-va(t,7,7.5));
    cadre(0,0,W,h,()=>{carte(V);const g=toile();
      for(const f of FX){const k=ressort(t,f.t,.35)*(1-va(t,7,7.5));if(k<=0)continue;const s=ecran(V,m15(...f.p));rond(s[0],s[1]-(1-Math.min(1,k))*24,2.1*k,IK,PP,.7);}
      if(to>0&&t>3){g.beginPath();g.arc(...n0,27,-Math.PI/2,-Math.PI/2+to*2*Math.PI);g.strokeStyle=AC;g.lineWidth=2.6;g.stroke();}
      joueur(ecran(V,m15(...mix(mix([9,374],N,mk),[9,374],re))),t);
      const k=la(t,3,6.9);if(k>0)cadre(n0[0]+36,n0[1]-13,56*k,26,()=>{boite(n0[0]+36,n0[1]-13,56,26,PP,IK);const v=20*(1-va(t,3,6.7,droit)),l=compteur(n0[0]+45,n0[1]+4.5,v,12.5,IK,600);mot(n0[0]+48+l,n0[1]+4.5,'s',{s:11,col:MU});});
      rond(e[0]+2,e[1]+1,3+3*sa,'rgba(43,42,38,.2)');drapeau([e[0],e[1]-sa*34],t);});
    filet(0,h,W);roule(t,[[0,tt('Au drapeau du jour')],[2.9,tt('Le téléphone relève sa place')],[7.4,tt('Le drapeau bouge pour tous')],[11.6,tt('Au drapeau du jour')]],18,h+35,{s:18,f:1});}};};

/* les statistiques : les impacts, puis les clubs */
// les coups de toutes les parties sur le trou 15, inventés : x, y en mètres, et 1 si le coup est au bon endroit (fairway ou green)
const DEP15=[[-17,205,1],[-29,243,1],[-23,203,1],[-8,234,0],[-39,205,1],[-16,238,1],[-9,252,1],[-26,224,1],[-26,270,1],[-37,213,1],[-20,228,1],[-23,220,1],[-13,231,1],[-19,245,1],[-13,196,0],[-24,202,1]],
  APP15=[[-12,371.1,0],[3.7,360.2,0],[-3.2,360.6,0],[7.4,383.9,1],[9.5,377.2,0],[1.4,379.3,1],[-8.3,383.4,1],[-12.7,378.6,0],[3.9,382.5,1],[-5.5,402.8,0],[-1.5,376.4,1],[-0.6,377,1],[-5.3,378.7,1],[15.2,382.2,0],[-0.5,388.4,1],[15.1,379.9,0]];
// quand le coup i se pose, pour N coups qui tombent en d secondes, de plus en plus serrés
const pluie=(a,d,N,e)=>Array.from({length:N},(_,i)=>a+d*(i/N)**e);

// chaque balle part, vole et laisse sa marque ; la vue suit le fairway jusqu'au green, où tombent les approches
SCENES.impacts=()=>{const h=HAUT-44,A=vue(m15(0,0),.86,182,h-14),B=vue(m15(-2,384),4.8,W/2,196),T=15.6,L=[[0,0],[-23.7,242.4],PIN],
    dD=1,dA=.95,tD=pluie(.4,3.6,DEP15.length,.82),tA=pluie(6.6,2.9,APP15.length,.85),n=(P,t0,d,t,bon)=>P.reduce((a,q,i)=>a+(q[2]===bon?va(t,t0[i]+d,t0[i]+d+.22):0),0);
  return {h:HAUT,T,fixe:11.4,alt:tt('Tous tes départs tombent un à un sur le trou, puis la vue descend sur le green où tombent tes approches.'),
  dessin(t){const v=vues(t,[[5.3,A],[7.3,B],[11.9,B],[13.9,A]]),e=q=>ecran(v,m15(q[0],q[1])),O=e(L[0]);
    // la marque : elle s'écrase, un cercle s'en va ; à la fin elle se retire, la première arrivée d'abord
    const marques=(P,t0,d,fin,pas,carre)=>P.forEach((q,i)=>{const a=t0[i]+d,s=ressort(t,a,.5)*(1-va(t,fin+i*pas,fin+i*pas+.34));if(s<=0)return;const [x,y]=e(q),c=q[2]?IK:AC,o=va(t,a,a+.6,sort);
      if(o<1)rond(x,y,4+17*o,null,q[2]?`rgba(43,42,38,${.5*(1-o)})`:`rgba(228,87,46,${1-o})`,1.4);if(carre){const z=5*s;boite(x-z,y-z,2*z,2*z,c,PP);}else rond(x,y,6*s,c,PP,1.6);});
    cadre(0,0,W,h,()=>{carte(v);for(let i=1;i<3;i++)trait(e(L[i-1]),e(L[i]),1,{e:1,tirets:[2,5]});
      marques(DEP15,tD,dD,13.9,.045);marques(APP15,tA,dA,11.5,.03,1);drapeau(e(PIN),t);
      DEP15.forEach((q,i)=>vol(O,e(q),va(t,tD[i],tD[i]+dD,k=>1-(1-k)**1.5),{h:62+26*des(i),s:.85,dev:(des(i+40)-.5)*46}));
      // l'approche vient de là où son départ s'est arrêté, sous le bord de l'image
      APP15.forEach((q,i)=>vol(e(DEP15[i]),e(q),va(t,tA[i],tA[i]+dA,k=>1-(1-k)**1.3),{h:150,s:1.15,dev:(des(i+70)-.5)*90}));});
    etiquette(12,12,TI(15,4));filet(0,h,W);
    // dessous, le compte : les départs, puis les approches prennent leur place
    const b=va(t,5.9,6.7)*(1-va(t,12.4,13.2)),reD=1-va(t,13.9,14.9),reA=1-va(t,11.5,12.3);
    const ligne=(y,carre,noms,N)=>noms.forEach((m,i)=>{const x=i?168:24,c=i?AC:IK;if(carre)boite(x-5,y-9,10,10,c,PP);else rond(x,y-4,6,c,PP,1.6);const l=cap(x+12,y,m,{s:9.5,k:.1});compteur(x+22+l,y+.6,N[i],14,IK,600);});
    cadre(0,h+1,W,43,()=>{if(b<1)ligne(h+27-b*44,0,[tt('Fairway'),tt('à côté')],[n(DEP15,tD,dD,t,1)*reD,n(DEP15,tD,dD,t,0)*reD]);if(b>0)ligne(h+27+(1-b)*44,1,[tt('Green'),tt('à côté')],[n(APP15,tA,dA,t,1)*reA,n(APP15,tA,dA,t,0)*reA]);});}};};

// une partie revue au fil des heures : le doigt tient l'heure, la carte suit de trou en trou, et la courbe dit quand les coups s'écartent de la ligne
SCENES.heures=()=>{const h=226,y0=h+48,GH=78,yP=HAUT-54,T=13,x0=60,x1=W-60,X=q=>x0+q/18*(x1-x0),
    au=(P,s)=>{const L=P.slice(1).map((p,j)=>dist(p,P[j]));let r=s*L.reduce((a,b)=>a+b,0);for(let j=0;j<L.length;j++){if(r<=L[j]||j===L.length-1){const k=Math.min(1,r/L[j]),n=[-(P[j+1][1]-P[j][1])/L[j],(P[j+1][0]-P[j][0])/L[j]];return {p:mix(P[j],P[j+1],k),n};}r-=L[j];}},
    // chaque trou : ses coups mesurés (part du trou, écart en mètres), inventés ; l'écart grandit vers la fin
    H=Array.from({length:18},(_,i)=>{const {par,long,p}=TROU(i+1),S=par===3?[.95]:par===4?[.58,.95]:[.45,.76,.96],fa=1+Math.max(0,i-10)*.5;return {p,coups:S.map((s,j)=>{const o=(des(i*7+j)-.5)*24*fa*(j?.62:1),a=au(p,s);return {q:(i+.12+.66*s),a:a.p,p:[a.p[0]+a.n[0]*o,a.p[1]+a.n[1]*o],o,e:Math.min(1,Math.abs(o)/(long*(S[j]-(S[j-1]||0)))/.2)};}),v:vue(mix(p[0],p.at(-1),.5),Math.min(1.05,(h-84)/dist(p[0],p.at(-1))),W/2,h/2+14,-Math.PI/2-angle(p[0],p.at(-1)))};}),
    C=H.flatMap(x=>x.coups),lis=q=>{let a=0,b=0;for(const c of C){const w=Math.exp(-(((c.q-q)/1.35)**2)/2);a+=w*c.e;b+=w;}return a/b;},Y=e=>y0+6+e*(GH-10),
    ou=t=>suite(t,[[1.5,11.3],[6.2,15.86],[7.6,15.86],[11.4,11.3]]);
  return {h:HAUT,T,fixe:6.9,alt:tt('Le doigt tient l’heure : la partie avance et recule sur la carte, et la courbe montre quand les coups s’écartent de la ligne.'),
  dessin(t){const q=ou(t),i=Math.floor(q),f=q-i,G=H[i],N=H[i+1],k=entre1(borne((f-.8)/.2));let z=G.v;
    if(k>0){let r=N.v.r;while(r-z.r>Math.PI)r-=2*Math.PI;while(r-z.r<-Math.PI)r+=2*Math.PI;z=vues(k,[[0,z],[1,{...N.v,r}]]);}
    // là où marche le joueur : de balle en balle, puis du drapeau au départ suivant
    const pas=[[i+.12,G.p[0]],...G.coups.map(c=>[c.q,c.p]),[i+.8,G.p.at(-1)],[i+1.1,N?N.p[0]:G.p.at(-1)]],moi=q<i+.12?mix(H[i-1].p.at(-1),G.p[0],borne((q-i+.2)/.32)):suite(q,pas,droit),e=p=>ecran(z,p),der=G.coups.filter(c=>c.q<=q);
    cadre(0,0,W,h,()=>{carte(z,{autour:1,relief:0});for(let j=1;j<G.p.length;j++)trait(e(G.p[j-1]),e(G.p[j]),1,{e:1,tirets:[2,5]});
      let a=G.p[0];for(const c of der){trait(e(a),e(c.p),1,{e:1.8});a=c.p;}
      const c=der.at(-1);if(c)trait(e(c.a),e(c.p),1,{e:3,col:AC});for(const d of der)rond(...e(d.p),d===c?5.2:4,d===c?AC:IK,PP,1.6);
      drapeau(e(G.p.at(-1)),t);if(c&&Math.abs(c.o)>=1&&f<.8){const p=e(c.p),b=e(c.a),g=p[0]<b[0],m=`${rd(Math.abs(c.o))} ${u()}`,l=large(m,{s:13,w:600,f:'sf'})+12,x=g?p[0]-12-l:p[0]+12;arrondi(x,p[1]-11,l,22,PP,null,11,0);mot(x+6,p[1]+4.5,m,{s:13,w:600,f:'sf'});}
      joueur(e(moi),t);});
    filet(0,h,W);roule(q,H.map((_,j)=>[j,tt('Trou {0}',j+1)]).slice(1),18,h+27,{s:17,f:1},.12);
    filet(18,y0,W-36);filet(18,y0+GH,W-36,1,LN);cap(18,y0-5,tt('Sur la ligne'),{s:8.5,k:.1});cap(18,y0+GH-5,tt('À côté'),{s:8.5,k:.1});
    for(const c of C)rond(X(c.q),Y(c.e),c===der.at(-1)?3.6:2.2,c===der.at(-1)?AC:c.q<=q?MU:'#b3a98f');
    const g=toile(),ligne=(a,b,col,l)=>{g.beginPath();for(let v=a;v<=b;v+=.12)v===a?g.moveTo(X(v),Y(lis(v))):g.lineTo(X(v),Y(lis(v)));g.strokeStyle=col;g.lineWidth=l;g.lineJoin='round';g.stroke();};ligne(.1,17.9,'#a79d85',1.8);ligne(.1,q,IK,2.4);
    const x=X(q),y=Y(lis(q));filet(x,y,1,1,IK,y0+GH-y);rond(x,y,5.4,AC,PP,2.2);
    // l'heure : la touche grossit un peu sous le doigt
    const ap=va(t,1.1,1.4)*(1-va(t,11.6,11.9)),m=Math.round(552+q/18*262),hh=TeeL.loc.startsWith('fr')?`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`:new Intl.DateTimeFormat(TeeL.loc,{hour:'numeric',minute:'2-digit'}).format(new Date(2026,0,1,Math.floor(m/60),m%60)),w=78*(1+.08*ap),hb=36*(1+.08*ap);
    arrondi(18,yP,W-36,42,'rgba(43,42,38,.09)',null,21,0);arrondi(x-w/2,yP+21-hb/2,w,hb,IK,null,hb/2,0);mot(x,yP+26.5,hh,{s:14,w:600,f:'sf',col:PP,m:1});
    doigt(t,[{t:1.3,h:10.3,par:[[1.5,[X(11.3)+8,yP+30]],[6.2,[X(15.86)+8,yP+30]],[7.6,[X(15.86)+8,yP+30]],[11.4,[X(11.3)+8,yP+30]]]}],1);}};};

// les clubs : chaque coup file sur la ligne de son club, puis la barre l'absorbe ; la moyenne et le plus long coup suivent
SCENES.clubs=()=>{const C=[['Driver',223,262],[tt('Bois 3'),195,221],[tt('Hybride 4'),165,186],[tt('Fer 5'),155,171],[tt('Fer 7'),139,152],[tt('Fer 9'),119,130],['Pitching wedge',98,109],['Sand wedge',62,78]],N=C.length,R=30.5,y0=56,x0=122,k=.46,T=12.4,
    // la moyenne après chaque coup, en part de la moyenne finale ; et le coup lui-même (le quatrième est le plus long)
    MO=[.72,.8,.86,.92,.96,1],CO=[.72,.88,.98,1.1,1.04,1],V=.5,quand=(r,i)=>.6+i*1.08+((r*5)%8)*.125,fin=r=>10+r*.07,
    D=C.map(([,mo,mx],r)=>{let plus=0;return MO.map((q,i)=>{const d=i===3?mx:Math.min(mx,mo*CO[i]),L=[plus,plus=Math.max(plus,d)];return {t:quand(r,i),d,q:mo*q,avant:i?mo*MO[i-1]:0,L};});}),
    mots=n=>ttcn('club',n,'{n} coup','{n} coups').replace(String(n),'').trim();
  return {h:PETIT,T,fixe:8.8,alt:tt('Les coups arrivent un à un sur la ligne de leur club. Les barres grandissent et les distances se précisent.'),
  dessin(t){mot(18,36,tt('Clubs'),{s:20,f:1});
    const nb=D.flat().reduce((a,q)=>a+va(t,q.t+V-.04,q.t+V+.1),0)*(1-va(t,10,11.2)),n0=Math.round(nb),l=mot(W-18,35,mots(n0),{s:12,r:1,col:MU});compteur(W-18-l-7-6.876*String(n0).length,35,nb,12,MU);
    double(18,y0-8,W-36);
    C.forEach(([nom],r)=>{const y=y0+r*R,m=y+15,re=1-va(t,fin(r),fin(r)+.85),Q=D[r];if(r<N-1)filet(18,y+R-1,W-36,1,LN);mot(18,y+19.5,nom,{s:nom.length>12?11:12.5});
      let mo=0,mx=0,v=0;for(const q of Q){const a=q.t+V;if(t<=a)break;mo=mix(q.avant,q.q,ressort(t,a,.62));mx=mix(q.L[0],q.L[1],va(t,a-.02,a+.34,sort));v=mix(rd(q.avant||q.q),rd(q.q),va(t,a,a+.42));}
      mo*=re;mx=Math.max(mx*re,mo);boite(x0,m-6,mo*k,12,IK);if(mx*k>1){filet(x0,m,mx*k);filet(x0+mx*k,m-4,1,1,IK,9);}
      for(const q of Q){const a=q.t+V;if(t<q.t||t>a+.5)continue;const f=va(t,q.t,a,sort),g=va(t,a+.12,a+.5),x=x0+k*mix(q.d*f,q.q,g),s=4.4*Math.min(1,(t-q.t)/.08)*(1-g),tr=(1-f)*46;if(tr>1)filet(Math.max(x0,x-tr),m-1,x-Math.max(x0,x-tr),1,'rgba(228,87,46,.55)',2);boite(x-s,m-s,2*s,2*s,AC,PP);}
      // la distance prend la place du tiret, et la lui rend
      const p=va(t,Q[0].t+V-.05,Q[0].t+V+.35)*(1-va(t,fin(r),fin(r)+.5));cadre(W-80,y+3,64,24,()=>{const Y=y+19.5,o=7.1625;if(p<1)mot(W-18,Y-24*p,'–',{s:12.5,w:600,r:1});if(p>0){const w=mot(W-18,Y+24*(1-p),u(),{s:12.5,w:600,r:1});compteur(W-18-w-o-o*String(Math.round(v)).length,Y+24*(1-p),v,12.5,IK,600);}});});
    filet(x0,y0,1,1,IK,N*R-1);double(18,y0+N*R,W-36);}};};

/* l'ouverture de la page, sans cadre, à droite des mots : un trou se joue deux fois, puis les coups de toutes les parties s'y posent. h = la place qu'il y a */
SCENES.ouverture=(h=600)=>{const k=Math.min(1.45,(h-52)/400),o=[W-3-21.2*k,h-12-15*k],V=vue(m15(0,0),k,...o),P=ecran(V,m15(0,386)),N=DEP15.length,e=q=>ecran(V,m15(q[0],q[1])),J=[[.9,1.5],[5.6,1.2]],T=17,
    // quand chaque coup se pose : ceux des deux parties jouées d'abord, puis les autres
    td=DEP15.map((_,i)=>{const j=J.findIndex((q,n)=>n*3===i);return j<0?9.8+3.6*(i/N)**.75:J[j][0]+J[j][1];}),ta=APP15.map((_,i)=>{const j=J.findIndex((q,n)=>3+n*2===i);return j<0?9.95+3.6*(i/N)**.75:J[j][0]+J[j][1]*1.8+.55;});
  return {h,T,fixe:14.6,alt:tt('Un trou se joue, puis les coups de toutes tes parties s’y posent.'),
  dessin(t){carte(V,{arbres:0,relief:0});const O=ecran(V,m15(0,0));
    J.forEach(([a,d],i)=>{const D=e(DEP15[i*3]),A=e(APP15[3+i*2]),t2=a+d+.55,t3=t2+d*.8,fin=1-va(t,t3+1,t3+1.7);trait(O,D,va(t,a+d,a+d+.5)*fin,{e:1.3});trait(D,A,va(t,t3,t3+.4)*fin,{e:1.3});});
    const pt=(q,i,t0,carre)=>{const s=ressort(t,t0,.5)*(1-va(t,T-1.3+i*.035,T-.95+i*.035));if(s<=0)return;const [x,y]=e(q),Y=y-(1-Math.min(1,s))*24,c=q[2]?IK:AC;if(carre){const r=3.6*s;boite(x-r,Y-r,2*r,2*r,c,PP,.9);}else rond(x,Y,5.6*s,c,PP,1.5);};
    DEP15.forEach((q,i)=>pt(q,i,td[i]));APP15.forEach((q,i)=>pt(q,i,ta[i],1));drapeau(P,t);
    J.forEach(([a,d],i)=>{const D=e(DEP15[i*3]),A=e(APP15[3+i*2]),t2=a+d+.55,t3=t2+d*.8,h1=60*k;if(t>=a-.4&&t<=a)balle(O,ressort(t,a-.4,.35));vol(O,D,va(t,a,a+d,q=>1-(1-q)**1.5),{h:h1,dev:14*k});if(t>=a+d&&t<=t2)balle(D);vol(D,A,va(t,t2,t3,q=>1-(1-q)**1.4),{h:h1*.8,dev:-9*k});
      if(t>=t3&&t<t3+1){const r=va(t,t3+.25,t3+.85),b=mix(A,P,r);balle(b,1-va(t,t3+.82,t3+1));}});}};};

// pose une scène dans « ou » (val : ce que la scène attend, la hauteur pour l'ouverture) ; rend de quoi la lancer, l'arrêter et l'enlever
export function poser(ou,nom,calme,val){const s=SCENES[nom]&&SCENES[nom](val);return s?projeter(ou,s,calme):null;}
