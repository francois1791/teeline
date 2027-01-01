// Tee Line · la langue de l'app.
// Le français est écrit dans le code et reste la référence. Une autre langue est un fichier langues/<code>.js : chaque ligne
// donne un texte français et sa traduction. Sans ce fichier, ou pour un texte qu'il n'a pas, l'app affiche le français.
// Ce script est chargé avant tous les autres (dans <head>, sans defer ni type="module").
//   tt('Trou fini')                               un texte
//   tt('Coup enregistré avec : {0}.', club)       un texte et ses valeurs : {0}, {1}…
//   ttn(n, '{n} coup', '{n} coups')               un texte qui s'accorde avec un nombre ({n} = le nombre)
//   ttc('lancer', 'Départ')                       un mot français, plusieurs sens : le premier argument dit lequel
//   ttcn('club', n, '{n} coup', '{n} coups')      les deux à la fois
// Le premier texte est toujours écrit en clair entre guillemets (jamais une variable) : c'est ce que lisent les outils.
// Règles, outils et marche à suivre pour une nouvelle langue : outils/langues/LISEZMOI.md.
(()=>{
const LANGUES={en:'en-GB',de:'de-DE',es:'es-ES',it:'it-IT'};   // langues traduites → région, pour les dates et les nombres
let D=null,N=null,lg='fr',regle=null,SEP=',';

const NOMS={fr:'Français',en:'English',de:'Deutsch',es:'Español',it:'Italiano'};   // le nom de chaque langue, écrit dans cette langue

/* Choix de la langue.
   1. Le joueur a choisi dans Réglages, ligne « Langue » (compte.js) : son choix est gardé dans le téléphone et passe avant tout.
   2. Sinon l'app suit le téléphone : la première de ses langues qui est le français ou une langue traduite ; aucune : l'anglais.
   L'app iPhone et l'app Android font de même : leur navigateur reçoit les langues du téléphone (sur iPhone, celles des réglages,
   ou la langue choisie pour Tee Line dans Réglages › Tee Line). Un iPhone ne donne souvent que sa première langue.
   outils/ios-reglages.mjs déclare ces langues à iOS, pour que ses propres fenêtres suivent dans l'app.
   Dans l'adresse, ?langue=en ou ?langue=fr fait le même choix que cette ligne ; ?langue=auto l'oublie (retour au téléphone). */
const CLE='tee.langue';
const connue=c=>c==='fr'||!!LANGUES[c];
const duTelephone=()=>{let L=[];try{L=navigator.languages&&navigator.languages.length?[...navigator.languages]:[navigator.language];}catch(e){}
  L=L.filter(Boolean).map(l=>String(l).toLowerCase().split(/[-_]/)[0]);
  return L.length?L.find(connue)||'en':'fr';};   // un téléphone qui ne dit rien : le français, la langue de référence
let voulue='',choisie=false;
try{const q=new URLSearchParams(location.search).get('langue');
  if(q!=null){if(connue(q))localStorage.setItem(CLE,q);else localStorage.removeItem(CLE);}
  const g=localStorage.getItem(CLE);if(g&&connue(g)){voulue=g;choisie=true;}}catch(e){}
if(!choisie)voulue=duTelephone();

/* La région du téléphone (« GB », « FR »…) : celle de ses réglages de région quand le navigateur la donne, sinon celle de sa
   langue. Elle sert aux unités : au Royaume-Uni, en Irlande et aux États-Unis, le golf se joue en yards (voir TeeU, index.html). */
const region=(()=>{const L=[];
  try{L.push(Intl.DateTimeFormat().resolvedOptions().locale);}catch(e){}
  try{L.push(...(navigator.languages||[]),navigator.language);}catch(e){}
  for(const l of L){if(!l)continue;let r='';
    try{r=new Intl.Locale(l).region||'';}catch(e){const m=/[-_]([A-Za-z]{2})(?:[-_]|$)/.exec(String(l));r=m?m[1]:'';}
    if(r)return r.toUpperCase();}
  return '';})();

const manques=new Set();   // textes demandés que la langue n'a pas (pour les outils et la console : TeeL.manques)
const maj=s=>s.charAt(0).toUpperCase()+s.slice(1);
// {0}, {1}… reçoivent les valeurs. Dans une traduction, {0^} met une majuscule à la valeur (« {0^} tee » → « White tee »).
const val=(s,v)=>v.length?s.replace(/\{(\d+)(\^?)\}/g,(m,i,M)=>+i<v.length?(M?maj(String(v[i])):String(v[i])):m):s;
// l'apostrophe du joueur est courbe. Le code français et les clés des langues gardent la droite, plus simple à taper : elle change à l'affichage
const apos=s=>s.replace(/(\p{L})'(?=[\p{L}\d{<«]| \p{Lu})/gu,'$1’'); // « l'eau », et « de' Medici »
// en français, « : ; ? ! » et les guillemets restent collés à leur mot : ils ne passent jamais seuls à la ligne
const colle=s=>apos(s).replace(/ (?=[:;?!»])/g,'\u00a0').replace(/« /g,'«\u00a0');
// la traduction du texte rangé sous la clé k, sinon « sinon »
const mot=(k,sinon)=>{if(!D)return colle(sinon);const t=D[k];if(typeof t==='string')return t;manques.add(k);return sinon;};
// accord avec un nombre. En français : pluriel à partir de 2. Ailleurs la langue donne ses formes, [une, plusieurs] ou {one,few,many,other}
const accord=(k,n,un,pl,v)=>{let s=n>1?pl:un;
  if(D){const t=D[k],f=!t?null:Array.isArray(t)?t[regle.select(n)==='one'?0:t.length-1]:t[regle.select(n)]||t.other;
    if(typeof f==='string')s=f;else manques.add(k);}else s=colle(s);
  return val(s.split('{n}').join(String(n)),v);};

window.tt=(s,...v)=>val(mot(s,s),v);
window.ttc=(c,s,...v)=>val(mot(s+'|'+c,s),v);
window.ttn=(n,un,pl,...v)=>accord(un+'|'+pl,n,un,pl,v);
window.ttcn=(c,n,un,pl,...v)=>accord(un+'|'+pl+'|'+c,n,un,pl,v);

/* ---------- les notes des parcours (« Sources ») : écrites en français dans la table des parcours, traduites à l'affichage ---------- */
const LETTRES=/[A-Za-zÀ-ÖØ-öø-ÿŒœ]{2}/;
const echap=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const phrases=s=>{const p=s.split(/\. (?=[A-ZÀ-Ý])/);return p.map((x,i)=>i<p.length-1?x+'.':x);};
// un morceau pris par un motif : une liste (« blanc, jaune et rouge »), une date (« 20 décembre 2026 »), ou un nom laissé tel quel.
// Une date se traduit mot à mot (« 20 December 2026 »), sauf si la langue donne sa forme : date:'{j}. {m} {a}' → « 20. Dezember 2026 ».
const morceau=s=>{const m=N.mots||{},
  vu=x=>typeof m[x]==='string'?m[x]:x&&x[0]!==x[0].toLowerCase()&&typeof m[x[0].toLowerCase()+x.slice(1)]==='string'?maj(m[x[0].toLowerCase()+x.slice(1)]):null,
  jour=x=>{const d=N.date&&/^(\d{1,2}|1er) (\S+) (\d{4})$/.exec(x);
    return d&&typeof m[d[2]]==='string'?N.date.replace('{j}',vu(d[1])??d[1]).replace('{m}',m[d[2]]).replace('{a}',d[3]):null;},
  un=x=>vu(x)??jour(x)??x.split(' ').map(y=>vu(y)??y).join(' ');
  return s.split(/(, | et )/).map(x=>x===', '?x:x===' et '?(typeof m.et==='string'?' '+m.et+' ':x):un(x)).join('');};
const phrase=s=>{const t=D[s];if(typeof t==='string')return t;
  for(const g of N?N.re:[]){const m=g.re.exec(s);if(m)return g.t.replace(/\{(\d+)\}/g,(x,i)=>morceau(m[+i+1]||'')).replace(/'/g,'’');}
  manques.add(s);return s;};
const note=s=>{if(!D)return apos(s);const t=D[s];return typeof t==='string'?t:phrases(s).map(phrase).join(' ');};

/* ---------- les textes écrits en dur dans la page (balises fixes de index.html, texte posé par le CSS) ---------- */
const ATTRIBUTS=['aria-label','title','placeholder','alt'];
const propre=s=>s.replace(/\s+/g,' ').trim();
const css=()=>{const voir=L=>{for(const r of L||[]){if(r.cssRules)voir(r.cssRules);
    const c=r.style&&r.style.content,m=c&&/^"((?:[^"\\]|\\.)*)"$/.exec(c),k=m&&m[1].replace(/\\(.)/g,'$1');
    if(k&&LETTRES.test(k)){const t=mot(k,null);if(t!=null)r.style.content=JSON.stringify(t);}}};
  for(const f of document.styleSheets){try{voir(f.cssRules);}catch(e){}}};

const lisMotifs=L=>L.map(([fr,t])=>({re:new RegExp('^'+fr.split(/\{\d+\}/).map(echap).join('(.+?)')+'$'),t}));

window.TeeL={
  get langue(){return lg;},                                  // 'fr', ou la langue chargée
  choisie,                                                   // vrai : la langue vient d'un choix du joueur ; faux : elle suit le téléphone
  region,                                                    // la région du téléphone : 'FR', 'GB'… ('' si le navigateur ne la donne pas)
  yards:['GB','IE','US'].includes(region),                   // les distances partent en yards (le joueur garde la main dans Réglages)
  get loc(){return lg==='fr'?'fr-FR':LANGUES[lg];},          // pour toLocaleDateString, toLocaleString…
  dec:x=>String(x).replace('.',SEP),                         // « 3.5 » → « 3,5 » en français
  bas:x=>N&&N.majuscules?String(x):String(x).toLowerCase(),  // un texte glissé au milieu d'une phrase perd ses majuscules, sauf en allemand (les noms les gardent)
  manques,
  // appelé par le fichier de langue : textes = { 'français': 'traduction' }, notes = { motifs:[[français, traduction]], mots:{}, lieux:{}, date:'', majuscules:true }
  dico(code,textes,notes){if(code!==voulue||D||!LANGUES[code])return;
    D=textes;lg=code;regle=new Intl.PluralRules(LANGUES[code]);SEP=(1.5).toLocaleString(LANGUES[code]).charAt(1);
    N=notes||{};N.re=lisMotifs(N.motifs||[]);
    document.documentElement.lang=code;},
  // traduit, une fois, les textes fixes de la page : chaque texte entre deux balises et les attributs lus par le joueur.
  // data-tc="sens" sur une balise donne le sens d'un mot qui en a plusieurs ; translate="no" met une balise à l'abri.
  // En français, seules les apostrophes changent.
  page(racine){
    const w=document.createTreeWalker(racine||document.body,5,{acceptNode:n=>n.nodeType===1&&(/^(script|style)$/i.test(n.nodeName)||n.getAttribute('translate')==='no')?2:1});
    if(!D){for(let n=w.nextNode();n;n=w.nextNode()){
        if(n.nodeType===3){if(n.nodeValue.includes("'"))n.nodeValue=apos(n.nodeValue);}
        else for(const a of ATTRIBUTS){const v=n.getAttribute(a);if(v&&v.includes("'"))n.setAttribute(a,apos(v));}}
      return;}
    for(let n=w.nextNode();n;n=w.nextNode()){
      if(n.nodeType===3){const s=n.nodeValue,k=propre(s);if(!LETTRES.test(k))continue;
        const c=n.parentNode.getAttribute&&n.parentNode.getAttribute('data-tc'),t=mot(c?k+'|'+c:k,null);
        if(t!=null)n.nodeValue=/^\s*/.exec(s)[0]+t+/\s*$/.exec(s)[0];}
      else{const c=n.getAttribute('data-tc');
        for(const a of ATTRIBUTS){const v=n.getAttribute(a),k=v&&propre(v);if(!k||!LETTRES.test(k))continue;
          const t=mot(c?k+'|'+c:k,null);if(t!=null)n.setAttribute(a,t);}}}
    css();},
  // La table des parcours reste en français : c'est avec elle que le code range, compare et cherche (pays, région, golf).
  // Seules ses notes « Sources », qui ne servent qu'à être lues, sont traduites sur place, et les noms prennent l'apostrophe courbe.
  // Le reste se traduit là où il s'affiche.
  parcours(C){
    for(const id in C){const c=C[id];if(c.notes)c.notes=c.notes.map(note);for(const k of ['name','short','full','sub'])if(c[k])c[k]=apos(c[k]);}
    return C;},
  // les notes et les lieux traduits que la liste des golfs apporte avec elle (catalogue.json) : un golf ajouté après la sortie de cette version de l'app
  // est traduit aussi. x = { textes:{}, motifs:[], mots:{}, lieux:{}, date:'' }
  completer(x){if(!D||!x)return;Object.assign(D,x.textes);N.mots={...N.mots,...x.mots};N.lieux={...N.lieux,...x.lieux};if(x.date)N.date=x.date;
    if(x.motifs)N.re=[...lisMotifs(x.motifs),...N.re];},
  // un nom de lieu de la table (pays, région, département) dans la langue du joueur : « Île Maurice » → « Mauritius ».
  // La plupart ne changent pas : seuls ceux de la liste « lieux » du fichier de langue sont traduits. Les noms de golfs et de villes restent.
  nom:s=>{const t=N&&N.lieux?N.lieux[s]:null;return apos(typeof t==='string'?t:s);},
  apos,
  // pour la recherche : les mêmes noms dans la langue du joueur, à ajouter au texte où l'on cherche (rien en français)
  noms:(...a)=>D?' '+a.map(s=>TeeL.nom(s)).join(' '):'',
  // le sous-titre d'un parcours, « Anglet · 18 trous · par 70 » : seul le nombre de trous se traduit (et « Par » prend sa majuscule en allemand)
  sous:s=>!D||!s?s:String(s).split(' · ').map(x=>{const m=/^(\d+) trous$/.exec(x);return m?tt('{0} trous',m[1]):N.majuscules?x.replace(/^par /,'Par '):x;}).join(' · '),
  note,
  langues:['fr',...Object.keys(LANGUES)],                    // les langues offertes au joueur, dans l'ordre du menu
  // le joueur choisit sa langue : elle est gardée dans le téléphone, puis la page se recharge (les textes sont écrits au chargement)
  choisir(code){if(!connue(code))return;
    try{localStorage.setItem(CLE,code);}catch(e){}             // le français se garde aussi : c'est un choix, il passe avant le téléphone
    if(code===lg&&code===voulue)return;
    const u=new URL(location.href);u.searchParams.delete('langue');
    if(window.teeSuite)teeSuite();                             // c'est l'app qui se recharge (ouverture.js)
    if(u.href!==location.href)location.replace(u.href);else location.reload();},
  // Réglages, page « Langue » (compte.js) : le nom de chaque langue, et leurs fichiers mis en mémoire dès que la page s'ouvre (elles marcheront aussi sans réseau)
  nomLangue:c=>NOMS[c]||c,
  preparer(){for(const c in LANGUES)if(c!==lg)fetch('langues/'+c+'.js').catch(()=>{});},
};

// le fichier de la langue, chargé tout de suite pour que les autres scripts trouvent leurs textes prêts. S'il manque, l'app reste en français.
if(voulue!=='fr'&&document.readyState==='loading')document.write('<script src="langues/'+voulue+'.js"><\/script>');
})();
