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
const LANGUES={en:'en-GB'};   // langues traduites → région, pour les dates et les nombres
let D=null,N=null,lg='fr',regle=null,SEP=',';

/* Choix de la langue. Pour l'instant l'app ne suit PAS la langue du téléphone : une autre langue ne se voit qu'à la demande,
   avec ?langue=en dans l'adresse (gardé le temps de l'onglet, car l'app change de page ; ?langue=fr revient au français). */
let voulue='fr';
try{const q=new URLSearchParams(location.search).get('langue');
  if(q!=null){if(LANGUES[q])sessionStorage.setItem('tee.langue',q);else sessionStorage.removeItem('tee.langue');}
  voulue=sessionStorage.getItem('tee.langue')||'fr';}catch(e){}
if(!LANGUES[voulue])voulue='fr';

const manques=new Set();   // textes demandés que la langue n'a pas (pour les outils et la console : TeeL.manques)
const maj=s=>s.charAt(0).toUpperCase()+s.slice(1);
// {0}, {1}… reçoivent les valeurs. Dans une traduction, {0^} met une majuscule à la valeur (« {0^} tee » → « White tee »).
const val=(s,v)=>v.length?s.replace(/\{(\d+)(\^?)\}/g,(m,i,M)=>+i<v.length?(M?maj(String(v[i])):String(v[i])):m):s;
// la traduction du texte rangé sous la clé k, sinon « sinon »
const mot=(k,sinon)=>{if(!D)return sinon;const t=D[k];if(typeof t==='string')return t;manques.add(k);return sinon;};
// accord avec un nombre. En français : pluriel à partir de 2. Ailleurs la langue donne ses formes, [une, plusieurs] ou {one,few,many,other}
const accord=(k,n,un,pl,v)=>{let s=n>1?pl:un;
  if(D){const t=D[k],f=!t?null:Array.isArray(t)?t[regle.select(n)==='one'?0:t.length-1]:t[regle.select(n)]||t.other;
    if(typeof f==='string')s=f;else manques.add(k);}
  return val(s.split('{n}').join(String(n)),v);};

window.tt=(s,...v)=>val(mot(s,s),v);
window.ttc=(c,s,...v)=>val(mot(s+'|'+c,s),v);
window.ttn=(n,un,pl,...v)=>accord(un+'|'+pl,n,un,pl,v);
window.ttcn=(c,n,un,pl,...v)=>accord(un+'|'+pl+'|'+c,n,un,pl,v);

/* ---------- les notes des parcours (« Sources ») : écrites en français dans la table des parcours, traduites à l'affichage ---------- */
const LETTRES=/[A-Za-zÀ-ÖØ-öø-ÿŒœ]{2}/;
const echap=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const phrases=s=>{const p=s.split(/\. (?=[A-ZÀ-Ý])/);return p.map((x,i)=>i<p.length-1?x+'.':x);};
// un morceau pris par un motif : une liste (« blanc, jaune et rouge »), une date (« 20 décembre 2026 »), ou un nom laissé tel quel
const morceau=s=>{const m=N.mots||{},
  vu=x=>typeof m[x]==='string'?m[x]:x&&x[0]!==x[0].toLowerCase()&&typeof m[x[0].toLowerCase()+x.slice(1)]==='string'?maj(m[x[0].toLowerCase()+x.slice(1)]):null,
  un=x=>vu(x)??x.split(' ').map(y=>vu(y)??y).join(' ');
  return s.split(/(, | et )/).map(x=>x===', '?x:x===' et '?(typeof m.et==='string'?' '+m.et+' ':x):un(x)).join('');};
const phrase=s=>{const t=D[s];if(typeof t==='string')return t;
  for(const g of N?N.re:[]){const m=g.re.exec(s);if(m)return g.t.replace(/\{(\d+)\}/g,(x,i)=>morceau(m[+i+1]||'')).replace(/'/g,'’');}
  manques.add(s);return s;};
const note=s=>{if(!D)return s;const t=D[s];return typeof t==='string'?t:phrases(s).map(phrase).join(' ');};

/* ---------- les textes écrits en dur dans la page (balises fixes de index.html, texte posé par le CSS) ---------- */
const ATTRIBUTS=['aria-label','title','placeholder','alt'];
const propre=s=>s.replace(/\s+/g,' ').trim();
const css=()=>{const voir=L=>{for(const r of L||[]){if(r.cssRules)voir(r.cssRules);
    const c=r.style&&r.style.content,m=c&&/^"((?:[^"\\]|\\.)*)"$/.exec(c),k=m&&m[1].replace(/\\(.)/g,'$1');
    if(k&&LETTRES.test(k)){const t=mot(k,null);if(t!=null)r.style.content=JSON.stringify(t);}}};
  for(const f of document.styleSheets){try{voir(f.cssRules);}catch(e){}}};

window.TeeL={
  get langue(){return lg;},                                  // 'fr', ou la langue chargée
  get loc(){return lg==='fr'?'fr-FR':LANGUES[lg];},          // pour toLocaleDateString, toLocaleString…
  dec:x=>String(x).replace('.',SEP),                         // « 3.5 » → « 3,5 » en français
  manques,
  // appelé par le fichier de langue : textes = { 'français': 'traduction' }, notes = { motifs:[[français, traduction]], mots:{} }
  dico(code,textes,notes){if(code!==voulue||D||!LANGUES[code])return;
    D=textes;lg=code;regle=new Intl.PluralRules(LANGUES[code]);SEP=(1.5).toLocaleString(LANGUES[code]).charAt(1);
    N=notes||{};N.re=(N.motifs||[]).map(([fr,t])=>({re:new RegExp('^'+fr.split(/\{\d+\}/).map(echap).join('(.+?)')+'$'),t}));
    document.documentElement.lang=code;},
  // traduit, une fois, les textes fixes de la page : chaque texte entre deux balises et les attributs lus par le joueur.
  // data-tc="sens" sur une balise donne le sens d'un mot qui en a plusieurs ; translate="no" met une balise à l'abri.
  page(racine){if(!D)return;
    const w=document.createTreeWalker(racine||document.body,5,{acceptNode:n=>n.nodeType===1&&(/^(script|style)$/i.test(n.nodeName)||n.getAttribute('translate')==='no')?2:1});
    for(let n=w.nextNode();n;n=w.nextNode()){
      if(n.nodeType===3){const s=n.nodeValue,k=propre(s);if(!LETTRES.test(k))continue;
        const c=n.parentNode.getAttribute&&n.parentNode.getAttribute('data-tc'),t=mot(c?k+'|'+c:k,null);
        if(t!=null)n.nodeValue=/^\s*/.exec(s)[0]+t+/\s*$/.exec(s)[0];}
      else{const c=n.getAttribute('data-tc');
        for(const a of ATTRIBUTS){const v=n.getAttribute(a),k=v&&propre(v);if(!k||!LETTRES.test(k))continue;
          const t=mot(c?k+'|'+c:k,null);if(t!=null)n.setAttribute(a,t);}}}
    css();},
  // traduit sur place la table des parcours : région, sous-titre (« 18 trous »), notes. Les noms ne changent pas.
  parcours(C){if(!D)return C;
    for(const id in C){const c=C[id];
      if(typeof D[c.zone]==='string')c.zone=D[c.zone];
      if(c.sub)c.sub=c.sub.split(' · ').map(x=>{const m=/^(\d+) trous$/.exec(x);return m?tt('{0} trous',m[1]):typeof D[x]==='string'?D[x]:x;}).join(' · ');
      if(c.notes)c.notes=c.notes.map(note);}
    return C;},
  note,
};

// le fichier de la langue, chargé tout de suite pour que les autres scripts trouvent leurs textes prêts. S'il manque, l'app reste en français.
if(voulue!=='fr'&&document.readyState==='loading')document.write('<script src="langues/'+voulue+'.js"><\/script>');
})();
