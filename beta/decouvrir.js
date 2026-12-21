// Tee Line : « Découvrir » (lot du 21/12, piste 4 « La page qui défile »).
// Une page de l'accueil pour voir ce que fait l'app avant de jouer : rien à remplir, rien à accepter.
// Elle s'ouvre comme la liste des parcours : le mot touché remonte le long du trait et devient le titre,
// les blocs sortent du trait l'un après l'autre. Toucher le titre : le mot redescend à sa place.
// Le contenu est la table BLOCS ci-dessous : une image par langue (beta/img/decouvrir/<nom>-<langue>.jpg,
// 786 × 982, de vraies captures de l'app), un mot, une ligne. Ajouter ou retirer un bloc = une entrée.
const BLOCS=()=>[
  {img:'trou',mot:tt('Le trou'),ligne:tt('Le relief, et la distance au drapeau.'),alt:tt('La carte d’un trou en relief, avec la distance au drapeau')},
  {img:'coups',mot:tt('Tes coups'),ligne:tt('Un toucher par coup. Le trait suit ta balle.'),alt:tt('Un trou joué : le trait relie les coups jusqu’au drapeau')},
  {img:'membre',mot:tt('Membre'),ligne:tt('Tes parties sont gardées.'),alt:tt('L’historique des parties d’un membre')}];

const $=id=>document.getElementById(id);
const DOUX='cubic-bezier(.45,0,.25,1)';
const calme=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||!document.body.animate;
const langue=()=>(window.TeeL&&TeeL.langue==='en')?'en':'fr'; // une image par langue traduite, sinon la française
const motAccueil=()=>document.querySelector('#pickList [data-act="decouvrir"] .hT');

function style(){
  if($('decCss'))return;const s=document.createElement('style');s.id='decCss';
  s.textContent=`.hDec .dB{margin:0 0 44px}
.hDec .dB img{display:block;width:100%;height:auto;aspect-ratio:786/982;background:var(--soft);border:1px solid var(--ln);box-sizing:border-box}
.hDec .dB h2{position:relative;margin:20px 0 0;font:600 28px/1 "IBM Plex Sans Condensed",sans-serif;color:var(--ik);letter-spacing:0}
.hDec .dB p{margin:10px 0 0;font:500 13px/1.5 "IBM Plex Mono",monospace;color:var(--mu)}
.home .hDec .dFin{display:flex;align-items:center;justify-content:center;width:100%;height:52px;min-height:0!important;margin:0 0 12px!important;padding:0!important;border:0!important;border-radius:0!important;background:var(--ik)!important;box-shadow:none!important;color:var(--pp)!important;font:500 12px/1 "IBM Plex Mono",monospace!important;letter-spacing:.2em!important;text-transform:uppercase;-webkit-tap-highlight-color:transparent}
.home .hDec .dFin:active{opacity:.85}
.home .hDec .dRet{display:block;width:100%;height:48px;min-height:0!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;color:var(--mu)!important;font:500 11px/1 "IBM Plex Mono",monospace!important;letter-spacing:.18em!important;text-transform:uppercase;text-align:center;-webkit-tap-highlight-color:transparent}`;
  document.head.appendChild(s);}

function page(){
  let d=$('pickDec');if(d)return d;
  d=document.createElement('div');d.id='pickDec';d.className='hAll hDec';d.hidden=true;
  $('pickAll').after(d);return d;} // juste après la liste : les liens du bas de l'accueil se cachent tout seuls

export function ouvrir(){
  const pk=$('pick');if(!pk||pk.hidden||pk.classList.contains('all')||pk.classList.contains('busy'))return;
  style();const d=page(),el=$('pickList'),m=motAccueil(),de=m&&!calme()?m.getBoundingClientRect():null,lg=langue();
  const poser=()=>{pk.classList.add('all');d.hidden=false;pk.scrollTop=0;
    d.innerHTML=`<button type="button" class="hAllX hTi" aria-label="${tt('Découvrir')} · ${tt('Retour')}"><i class="hPt on"></i><span>${tt('Découvrir')}</span></button>`
      +BLOCS().map((b,k)=>`<section class="dB"><img src="img/decouvrir/${b.img}-${lg}.jpg" width="786" height="982" alt="${b.alt}"${k?' loading="lazy"':''} decoding="async"><h2><i class="hPt"></i>${b.mot}</h2><p>${b.ligne}</p></section>`).join('')
      +`<button type="button" class="dFin">${tt('Les parcours')}</button><button type="button" class="dRet">${tt('Retour')}</button>`;
    d.querySelector('.hAllX').onclick=fermer;
    d.querySelector('.dRet').onclick=fermer;
    d.querySelector('.dFin').onclick=()=>{fermer(true);document.querySelector('#pickList [data-act="all"]')?.click();};
    if(!de)return;const ti=d.querySelector('.hTi'),dy=de.top-ti.querySelector('span').getBoundingClientRect().top;
    ti.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:720,easing:DOUX,fill:'backwards'});
    [...d.children].slice(1,4).forEach((e,k)=>e.animate([{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:420,delay:300+k*90,easing:'ease-out',fill:'backwards'}));};
  if(!de){poser();return;}
  pk.classList.add('busy');const autres=[...el.children].filter(e=>!e.contains(m)),hl=pk.querySelector('.hLeg');if(hl)autres.push(hl);
  autres.forEach(e=>e.animate([{opacity:1},{opacity:0}],{duration:170,easing:'ease-in',fill:'forwards'}));
  setTimeout(()=>{autres.forEach(e=>e.getAnimations().forEach(a=>a.cancel()));pk.classList.remove('busy');poser();},170);}

export function fermer(net){
  const pk=$('pick'),d=$('pickDec');if(!pk||!d||d.hidden)return;
  const el=$('pickList'),ti=d.querySelector('.hTi span'),de=net!==true&&ti&&!calme()&&pk.scrollTop<40?ti.getBoundingClientRect():null; // page descendue : le titre n'est plus à l'écran, on revient sans le faire redescendre
  const poser=()=>{pk.classList.remove('all');d.hidden=true;d.innerHTML='';pk.scrollTop=0;
    if(!de)return;const m=motAccueil();if(!m)return;const b=m.closest('.hL'),dy=de.top-m.getBoundingClientRect().top;
    b.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:640,easing:DOUX,fill:'backwards'});
    const autres=[...el.children].filter(e=>e!==b),hl=pk.querySelector('.hLeg');if(hl)autres.push(hl);
    autres.forEach(e=>e.animate([{opacity:0},{opacity:1}],{duration:380,delay:320,easing:'ease-out',fill:'backwards'}));};
  if(!de){poser();return;}
  const reste=[...d.children].filter(e=>!e.classList.contains('hTi'));reste.forEach(e=>e.animate([{opacity:1},{opacity:0}],{duration:150,easing:'ease-in',fill:'forwards'}));
  setTimeout(poser,150);}
