#!/usr/bin/env python3
"""Écrit les quatre pages d'information de Tee Line : Crédits, Mentions légales, Confidentialité, Conditions.

    python3 outils/pages/pages_info.py              (depuis la racine du dépôt)
    python3 outils/pages/pages_info.py --controle   (n'écrit rien : dit si les pages ou leur anglais sont à refaire)

Les pages sortent à la racine et dans beta/. Chacune suit l'app posée à côté d'elle : le chemin des polices, les langues,
les marges des côtés et l'écriture (celle des boutons là où l'app l'a prise partout, voir boutons() plus bas).
Ne pas les corriger à la main : changer le texte ici, relancer, puis monter la version du cache (sw.js et beta/sw.js).
Les textes de licence sont lus dans LICENSE (le nom du titulaire), LICENCES-TIERS.md (MIT) et fonts/OFL.txt.

Les langues. Le français s'écrit ici, dans T('…') : c'est la référence. L'anglais est dans pages_en.py, rangé par
texte français, comme beta/langues/en.js pour l'app. Une page porte toutes ses langues et montre celle de l'app :
elle charge langue.js, donc suit la langue choisie dans les Réglages, sinon le téléphone. Un texte changé ici sans son anglais
reste en français dans la page anglaise, et ce script le dit à la fin : il n'y a jamais d'anglais périmé en ligne.
Là où l'app n'a pas langue.js (la racine, tant que la bêta n'y est pas basculée), la page sort en français seul."""
import html, importlib, json, os, re, sys
sys.dont_write_bytecode=True      # pas de dossier __pycache__ dans le dépôt
ICI=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.join(ICI,'..','..','')
sys.path.insert(0,ICI)
# date affichée en bas de chaque page : changer celle de la page dont le texte français change
MAJ={'credits.html':'24 décembre 2026','mentions-legales.html':'29 décembre 2026',
     'confidentialite.html':'1 janvier 2027','conditions.html':'24 décembre 2026'}
MAIL='contact@teeline.eu'

# L'éditeur. Tant que SOCIETE vaut None, les pages disent « éditée par FLS, à titre non professionnel »
# (permis tant que l'app est gratuite, sans publicité, et publiée par un particulier).
# Le jour où une société publie l'app : remplir SOCIETE, relancer ce script, et mettre le même nom dans LICENSE.
EDITEUR='FLS'
SOCIETE=dict(nom='FLS', forme='société par actions simplifiée à associé unique', capital='1',
             siege='22 boulevard de Notary, 64200 Biarritz', rcs='Bayonne', siren='905 348 611',
             tva='FR61905348611', tel='06 33 19 19 39', directeur='François Flous')
# SOCIETE=dict(nom='…', forme='SAS', capital='1 000', siege='adresse du siège', rcs='Bayonne', siren='000 000 000',
#              tva='FR00000000000', tel='+33 …', directeur='Prénom Nom')
QUI=SOCIETE['nom'] if SOCIETE else EDITEUR

# ------------------------------------------------------------------ Les langues
# Les langues des pages, en plus du français : un fichier pages_<code>.py chacune (TEXTES, MOIS, DATE, NOTES, VOIR, RETOUR).
LANGUES=['en','de','es','it']
MODS={c:importlib.import_module('pages_'+c) for c in LANGUES}
LG='fr'          # la langue en cours d'écriture
VUS=[]           # les textes français rencontrés, dans l'ordre des pages
MANQUES={}       # langue → textes sans traduction
def T(fr,*v):
    """Un texte de page : le français tel quel, ou sa traduction dans la langue en cours (à défaut, le français).
    {0}, {1}… marquent ce qui ne se traduit pas : un lien, une adresse, un nom.
    Un nom qu'une langue doit accorder dans la phrase passe lui-même par T : l'allemand écrit « der Hessischen Verwaltung »."""
    if fr not in VUS: VUS.append(fr)
    s=fr
    if LG!='fr':
        s=MODS[LG].TEXTES.get(fr)
        if s is None:
            if fr not in MANQUES.setdefault(LG,[]): MANQUES[LG].append(fr)
            s=fr
    return s.format(*v) if v else s
def date(fichier):
    """« 21 décembre 2026 », écrit dans la langue en cours."""
    if LG=='fr': return MAJ[fichier]
    j,m,a=MAJ[fichier].split(' ')
    return MODS[LG].DATE.format(j=re.sub(r'\D','',j),m=MODS[LG].MOIS[m],a=a)      # « 1er » → « 1 »
def tel(n):
    """Le numéro tel quel en français ; avec l'indicatif de la France pour un lecteur d'un autre pays."""
    return '+33 '+n[1:] if LG!='fr' and re.fullmatch(r'0\d( \d\d){4}',n) else n

def couler(t):
    """Recolle les lignes d'un texte de licence coupé à 80 colonnes : un paragraphe par ligne, pour qu'il
    se lise sur un écran étroit. Les mots ne changent pas."""
    out=[]
    for bloc in re.split(r'\n\s*\n',t.strip()):
        lignes=[l.strip() for l in bloc.split('\n') if l.strip() and not re.fullmatch(r'-{5,}',l.strip())]
        if not lignes: continue
        if len(lignes)>1 and lignes[0].isupper() and len(lignes[0])<=30: out.append(lignes[0]+'\n'+' '.join(lignes[1:]))
        else: out.append(' '.join(lignes))
    return '\n\n'.join(out)
lic=open(ROOT+'LICENSE',encoding='utf-8').read().strip()
DROITS=re.search(r'Copyright \(c\) (\d{4} .+)',lic).group(1)          # « 2026 FLS »
tiers=open(ROOT+'LICENCES-TIERS.md',encoding='utf-8').read()          # la licence MIT des logiciels tiers, plus celle de Tee Line
MIT=couler(re.search(r'## Licence MIT\n.*?```\n(.+?)\n```',tiers,re.S).group(1))
OFL=couler(open(ROOT+'fonts/OFL.txt',encoding='utf-8').read())
APACHE=couler(re.search(r'## Licence Apache 2\.0.*?```\n(.+?)\n```',tiers,re.S).group(1))
BSD=couler('''Copyright (c) Microsoft Corporation.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.''')
esc=html.escape

# Les côtés de la page, comme ceux de l'app (--gS et --dS dans index.html) : l'iPhone pliant garde l'heure et l'appareil photo à droite.
# Sur un écran large, la colonne du milieu est loin des bords : 24 points suffisent.
COTES=('24px','max(24px,calc(24px + env(safe-area-inset-right,0px) - max(0px,50vw - 280px)))','max(24px,calc(24px + env(safe-area-inset-left,0px) - max(0px,50vw - 280px)))')
def cotes(txt):
    bas='calc(40px + env(safe-area-inset-bottom))'; avant=f' {COTES[0]} {bas};'
    assert txt.count(avant)==1
    return txt.replace(avant,f' {COTES[1]} {bas} {COTES[2]};')
# L'écriture. Depuis le lot 158 la bêta s'écrit toute dans celle des boutons, var(--sf) : ses pages d'information aussi
# (francois, 26 décembre 2026 : « faut tout remettre »). Une page prend l'écriture de l'app posée à côté d'elle : celle des
# boutons si cette app la donne à ses dessins (window.TEE_SF), avec la même liste de polices qu'elle ; sinon IBM Plex,
# comme avant. La racine change donc avec la bascule, pas avant. Les capitales sont plus larges qu'en Plex Mono : l'écart
# entre les lettres diminue (.1em pour le titre : « Conditions d'utilisation » tient alors sur une ligne à 320 points de large,
# ce qu'il ne faisait pas avant ; .08em pour les liens du bas, qui gardent leurs rangs). Les gras passent de 700 à 600,
# le poids des boutons. Les tailles ne changent pas. Le lien vers fonts.css reste : bascule.py le cherche, et Crédits cite ces polices tant que fonts/ est servi.
def boutons(txt,app):
    m=re.search(r':root\{--sf:([^;}]+)[;}]',app)
    assert m, "l'app n'a plus de variable --sf dans :root"
    regles=[(':root{--pp:',':root{--sf:'+m.group(1)+';--pp:'),
            ('font:500 16px/1.55 "IBM Plex Sans Condensed",system-ui,sans-serif}','font:500 16px/1.55 var(--sf)}b{font-weight:600}'),
            ('h1{font:500 13px/1 "IBM Plex Mono",monospace;letter-spacing:.22em;','h1{font:500 13px/1 var(--sf);letter-spacing:.1em;'),
            ('min-height:50px;font-weight:700;font-size:16.5px;','min-height:50px;font-weight:600;font-size:16.5px;'),
            ('font:500 11.5px/1.5 "IBM Plex Mono",monospace;','font:500 11.5px/1.5 var(--sf);'),
            ('font:500 10.5px/1 "IBM Plex Mono",monospace;letter-spacing:.14em;','font:500 10.5px/1 var(--sf);letter-spacing:.08em;')]
    for avant,apres in regles:
        assert txt.count(avant)==1, avant
        txt=txt.replace(avant,apres)
    style=txt[txt.index('<style>'):txt.index('</style>')]
    assert 'IBM Plex' not in style and 'font-weight:700' not in style, 'une autre écriture reste dans le style de la page'
    return txt
CSS='''<style>
:root{--pp:#ece4d2;--ik:#2b2a26;--ac:#e4572e;--mu:#6b665a;--ln:rgba(43,42,38,.22)}
html{background:var(--pp);color:var(--ik)}
body{margin:0 auto;max-width:560px;padding:max(16px,env(safe-area-inset-top)) 24px calc(40px + env(safe-area-inset-bottom));font:500 16px/1.55 "IBM Plex Sans Condensed",system-ui,sans-serif}
.sub{color:var(--mu);margin:14px 0 18px}
ul{padding-left:20px}li{margin:4px 0}
a{color:inherit}
/* le même en-tête que dans l'app : le carré ‹ de 44 px et le titre en capitales */
.top{display:flex;align-items:center;gap:14px;height:44px;margin:0 0 8px}
.back{width:44px;height:44px;box-sizing:border-box;flex:none;display:grid;place-items:center;border:1px solid var(--ik);color:var(--mu);text-decoration:none}
.back:active{background:rgba(43,42,38,.08)}
h1{font:500 13px/1 "IBM Plex Mono",monospace;letter-spacing:.22em;text-transform:uppercase;color:var(--mu);margin:0}
.ess{border:1.5px solid var(--ik);margin:18px 0 22px}
.ess div{display:flex;gap:14px;padding:14px}.ess div+div{border-top:1px solid var(--ln)}
.ess i{width:40px;height:40px;flex:none;background:var(--ik);color:var(--pp);display:grid;place-items:center}
.ess b{display:block;font-size:17px;line-height:1.25}.ess p{margin:3px 0 0;color:var(--mu);font-size:14.5px;line-height:1.4}
details{border-bottom:1px solid var(--ln)}
summary{list-style:none;display:flex;align-items:center;min-height:50px;font-weight:700;font-size:16.5px;cursor:pointer}
summary::-webkit-details-marker{display:none}
summary::after{content:"";width:9px;height:9px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);margin:0 4px 4px auto;transition:transform .15s}
details[open] summary::after{transform:rotate(-135deg);margin-bottom:-4px}
details>div{padding:0 0 12px;font-size:15.5px}details>div p:first-child{margin-top:0}
pre{margin:8px 0 0;padding:12px;border:1px solid var(--ln);font:500 11.5px/1.5 "IBM Plex Mono",monospace;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--mu)}
.contact{margin-top:18px;color:var(--mu);font-size:14px}
/* les autres pages d'information, en bas de chacune */
.autres{display:flex;flex-wrap:wrap;gap:4px 20px;margin:26px 0 0;padding-top:14px;border-top:1.5px solid var(--ik);font:500 10.5px/1 "IBM Plex Mono",monospace;letter-spacing:.14em;text-transform:uppercase}
.autres a{color:var(--mu);text-decoration:none;padding:10px 0}.autres a[aria-current]{color:var(--ik)}
@media(prefers-reduced-motion:reduce){summary::after{transition:none}}
</style>'''

BACK='''<script>
// ‹ : revient d'où l'on vient ; ouverte dans un nouvel onglet, la page se ferme (sinon, retour à l'app)
document.querySelector('.back').addEventListener('click',e=>{e.preventDefault();if(history.length>1){history.back();return;}window.close();setTimeout(()=>{location.href='./';},250);});
</script>'''
# la même chose pour une page à plusieurs langues : un ‹ par langue, et le lien qui montre l'autre version
BACK_LANGUES='''<script>
// ‹ : revient d'où l'on vient ; ouverte dans un nouvel onglet, la page se ferme (sinon, retour à l'app)
document.querySelectorAll('.back').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();if(history.length>1){history.back();return;}window.close();setTimeout(()=>{location.href='./';},250);}));
// « lire la version française » d'une page traduite, et son retour : change la langue montrée, pas le choix fait dans l'app
document.querySelectorAll('[data-voir]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();pageLangue(a.getAttribute('data-voir'));scrollTo(0,0);}));
</script>'''
CHEV='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>'
PAGES=[('credits.html','Crédits'),('mentions-legales.html','Mentions légales'),('confidentialite.html','Confidentialité'),('conditions.html','Conditions')]

def d(titre,corps,ouvert=False): return f'<details{" open" if ouvert else ""}><summary>{titre}</summary><div>{corps}</div></details>'
def P(*textes): return ''.join(f'<p>{t}</p>' for t in textes)
def UL(*textes): return '<ul>'+''.join(f'<li>{t}</li>' for t in textes)+'</ul>'
def corps(fichier,h1,contenu,traduite=None,langues=()):
    """Ce qui se lit dans une langue : l'en-tête, le contenu, les autres pages, le contact.
    traduite : 'information' (mentions, données) ou 'contrat' (conditions). La version traduite dit en tête qu'elle
    est une traduction et mène au français ; seul le contrat dit que le français l'emporte en cas d'écart (une
    information doit être comprise de qui la lit : on ne lui dit pas que seule une autre langue compte).
    Le français offre alors le retour, montré seulement si l'app est dans cette langue."""
    nav=''.join(f'<a href="{f}"'+(' aria-current="page"' if f==fichier else '')+f'>{T(t)}</a>' for f,t in PAGES)
    note=''
    if traduite and LG!='fr':
        note=f'<p class="sub">{MODS[LG].NOTES[traduite]} <a href="#" data-voir="fr">{MODS[LG].VOIR}</a></p>\n'
    elif traduite:
        note=''.join(f'<p class="sub" data-pour="{c}" lang="{c}"><a href="#" data-voir="{c}">{MODS[c].RETOUR}</a></p>\n' for c in langues)
    return (f'<header class="top"><a class="back" href="./" aria-label="{T("Retour")}">{CHEV}</a><h1>{h1}</h1></header>\n'
            f'{note}{contenu}\n'
            f'<nav class="autres" aria-label="{T("Autres informations")}">{nav}</nav>\n'
            '<p class="contact">'+T('Contact : {0} · mise à jour le {1}',LIEN_MAIL,date(fichier))+'</p>')
def document(titres,par_langue):
    """La page entière. Une seule langue : la page d'avant, en français. Plusieurs : chacune dans son bloc, et
    un script dans l'en-tête montre celle de l'app avant le premier affichage. Sans script, c'est le français."""
    if len(par_langue)==1:
        return f'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{titres["fr"]} · Tee Line</title>
<link rel="stylesheet" href="fonts/fonts.css">
{CSS}
</head>
<body>
{par_langue["fr"]}
{BACK}
</body>
</html>
'''
    codes=list(par_langue)
    cachees=','.join('html[data-page=%s] [data-lg]:not([data-lg=%s])'%(c,c) for c in codes)
    retours=''.join('html[data-app=%s] [data-pour=%s]{display:block}'%(c,c) for c in codes if c!='fr')
    blocs='\n'.join(f'<div data-lg="{c}" lang="{c}">\n{par_langue[c]}\n</div>' for c in codes)
    return f'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{titres["fr"]} · Tee Line</title>
<script src="langue.js"></script>
<script>
// La page porte plusieurs langues et montre celle de l'app (langue.js : le choix du globe, sinon le téléphone).
(function(){{var L={json.dumps(codes)},T={json.dumps(titres,ensure_ascii=False)},h=document.documentElement,l='fr';
try{{l=(window.TeeL&&TeeL.langue)||'fr';}}catch(e){{}}
if(L.indexOf(l)<0)l=L.indexOf('en')<0?'fr':'en';
h.setAttribute('data-app',l);
window.pageLangue=function(c){{h.setAttribute('data-page',c);h.lang=c;document.title=T[c]+' · Tee Line';}};
pageLangue(l);}})();
</script>
<link rel="stylesheet" href="fonts/fonts.css">
{CSS}
<style>
/* une seule langue à l'écran ; sans script, le français */
html:not([data-page]) [data-lg]:not([data-lg=fr]),{cachees}{{display:none}}
/* le retour vers une traduction ne se montre que si l'app est dans cette langue */
[data-pour]{{display:none}}{retours}
</style>
</head>
<body>
{blocs}
{BACK_LANGUES}
</body>
</html>
'''
def ess(*lignes): # (icône svg, titre, texte)
    return '<div class="ess">'+''.join(f'<div><i>{i}</i><span><b>{b}</b><p>{p}</p></span></div>' for i,b,p in lignes)+'</div>'
def ic(p): return f'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{p}</svg>'
I_TEL=ic('<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>')
I_NON=ic('<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>')
I_SUP=ic('<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>')
ext=lambda u,t: f'<a href="{u}" target="_blank" rel="noopener">{t}</a>'
LIEN_MAIL=f'<a href="mailto:{MAIL}">{MAIL}</a>'
def ccby(): return ext(T('https://creativecommons.org/licenses/by/4.0/deed.fr'),'CC BY 4.0')    # la licence, lue dans la langue de la page

# Chaque page est une fonction, appelée une fois par langue : elle rend le titre de l'onglet et ce qui se lit.
# ------------------------------------------------------------------ Crédits
def credits(langues=()):
    return T('Crédits'),corps('credits.html',T('Crédits'),
     '<p class="sub">'+T('Tee Line s\'appuie sur des données et des logiciels ouverts. Voici à qui on les doit.')+'</p>'
     +d(T('Cartes des parcours'),
       P(T('Les contours des golfs, les greens, les fairways, les bunkers, les plans d\'eau et les lignes de jeu viennent d\'{0}. © les contributeurs d\'OpenStreetMap. Ces données sont disponibles sous la licence Open Database License (ODbL).',ext("https://www.openstreetmap.org/copyright","OpenStreetMap")),
         T('Là où OpenStreetMap était incomplet, le tracé est complété à la main d\'après les photos aériennes de l\'IGN en France, de Geobasis NRW, de la Bayerische Vermessungsverwaltung, de GeoBasis-DE / LGB, du LGL, de GeoBasis-DE/M-V, du LVermGeo SH, du LGLN, du GeoSN, du LVermGeoRP et du LVGL Saarland en Allemagne, du PNOA en Espagne, de la Direção-Geral do Território au Portugal, de Digitaal Vlaanderen et du Service public de Wallonie en Belgique, du DAERA et de Bluesky en Irlande du Nord (Contains public sector information licensed under the Open Government Licence v3.0), de l\'Administration du cadastre et de la topographie au Luxembourg (CC0), et d\'après la photo satellite Esri World Imagery à l\'île Maurice.'),
         T('Chaque parcours détaille ses sources : dans l\'app, touchez la ligne « © OpenStreetMap · IGN » sous la carte.')),True)
     +d(T('Relief'),
       P(T('<b>France.</b> Le relief, les courbes de niveau, les arbres et les talus sont calculés à partir du LiDAR HD et du RGE ALTI de l\'{0}, publiés sous {1}. Source : IGN, données téléchargées en décembre 2026.',ext("https://geoservices.ign.fr/lidarhd","IGN"),ext("https://www.etalab.gouv.fr/licence-ouverte-open-licence/","Licence Ouverte 2.0")),
         T('<b>Île Maurice.</b> Le relief de Heritage, Mont Choisy et Anahita vient du relevé d\'altitude 2021 de la Land Drainage Authority de Maurice.'),
         T("<b>Arbres.</b> Là où aucun relevé laser ne donne la hauteur des arbres, ils viennent de {0}, sous licence {1}. Meta and World Resources Institute (WRI) - 2026. Version 2 High Resolution Canopy Height Maps (CHMv2). Source imagery for CHM © 2016 Vantor. Données modifiées : Tee Line garde la végétation de 3 m et plus, dans le contour du golf.",ext("https://registry.opendata.aws/dataforgood-fb-forestsv2/",T("la carte mondiale CHMv2")),ccby()),
         T('<b>Espagne.</b> Le relief et la photo aérienne qui sert à contrôler les tracés viennent du PNOA, le plan national d\'orthophotographie aérienne du Sistema Cartográfico Nacional (scne.es), sous licence {0}. Œuvre dérivée de PNOA-LiDAR et de PNOA CC-BY 4.0 scne.es : Tee Line en tire les courbes de niveau et les talus. Une partie du relief est redistribuée par {1}.',ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Portugal.</b> Le relief et la photo aérienne qui sert à contrôler les tracés viennent de la {0}, sous licence {1} ; le relief est redistribué par {2}. Fonte: Direção-Geral do Território (DGT). Données transformées : Tee Line en tire les courbes de niveau et les talus.',ext("https://www.dgterritorio.gov.pt/","Direção-Geral do Território"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Angleterre.</b> Le relief vient des relevés laser de l\'{0}, sous {1}, redistribués par {2}. © Environment Agency copyright and/or database right 2022. Contains public sector information licensed under the Open Government Licence v3.0. Tee Line en tire les courbes de niveau et les talus.',ext("https://environment.data.gov.uk/dataset/13787b9a-26a4-4775-8523-806d13af58fc","Environment Agency"),ext("https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/","Open Government Licence v3.0"),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Écosse.</b> Le relief vient des relevés laser {0} et de ceux du {1} de 2025 et 2026, sous {2}. Crown copyright Scottish Government, SEPA and Scottish Water (2012). Crown copyright Scottish Government © Crown copyright and database right (2025). Les premiers sont redistribués par {3}. Tee Line en tire les courbes de niveau et les talus.',ext("https://remotesensingdata.gov.scot/","LiDAR for Scotland"),ext("https://remotesensingdata.gov.scot/",T("gouvernement écossais")),ext("https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/","Open Government Licence v3.0"),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Pays de Galles.</b> Le relief vient des relevés laser du gouvernement gallois et de {0}, sous {1}, redistribués par {2}. Contains Natural Resources Wales information © Natural Resources Wales and Database Right. Tee Line en tire les courbes de niveau et les talus.',ext("https://datamap.gov.wales/","Natural Resources Wales"),ext("https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/","Open Government Licence v3.0"),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T("<b>Irlande du Nord.</b> Sur la côte, le relief et les arbres viennent du relevé laser NI 3D Coastal Survey de 2021 ({0} et Bluesky), sous {1}. Contains public sector information licensed under the Open Government Licence v3.0. Données modifiées : Tee Line en tire les courbes de niveau, les talus et la place des arbres.",ext("https://www.daera-ni.gov.uk/","DAERA"),ext("https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/","Open Government Licence v3.0")),
         T('<b>Suède.</b> Le relief vient des relevés laser de {0}, sous licence {1}, redistribués par {2}. ©Lantmäteriet, Markhöjdmodell. Données modifiées : Tee Line en tire les courbes de niveau et les talus.',ext("https://www.lantmateriet.se/","Lantmäteriet"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Pays-Bas.</b> Le relief et la hauteur des arbres viennent de l\'{0} (Actueel Hoogtebestand Nederland), domaine public {1}. La photo aérienne qui sert à contrôler les tracés vient de {2}, sous licence {3}.',ext("https://www.ahn.nl/","AHN"),ext("https://creativecommons.org/publicdomain/zero/1.0/deed.fr","CC0"),ext("https://www.beeldmateriaal.nl/","Beeldmateriaal Nederland"),ccby()),
         T('<b>Belgique.</b> En Flandre et à Bruxelles, le relief vient du Digitaal Hoogtemodel Vlaanderen II de l\'{0}, sous sa licence de réutilisation gratuite. En Wallonie, il vient des relevés laser du {1}, sous licence {2}. Les deux sont redistribués par {3}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Les photos aériennes qui servent à compléter les tracés viennent des mêmes services, sous les mêmes licences (Flandre : bevat overheidsinformatie, verkregen onder de modellicentie voor gratis hergebruik Vlaanderen v1.0).',ext("https://www.vlaanderen.be/digitaal-vlaanderen","agentschap Digitaal Vlaanderen"),ext("https://geoportail.wallonie.be/","Service public de Wallonie"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Canada.</b> Le relief et la hauteur des arbres viennent du {0} de Ressources naturelles Canada. Contient de l\'information visée par la {1}.',ext("https://ouvert.canada.ca/data/fr/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b",T("modèle numérique d'élévation à haute résolution")),ext("https://ouvert.canada.ca/fr/licence-du-gouvernement-ouvert-canada",T('Licence du gouvernement ouvert - Canada'))),
         T('<b>Irlande.</b> À Portmarnock, Royal Dublin, Baltray et Druids Glen, le relief et la hauteur des arbres viennent du {0} et de l\'Office of Public Works : Contains Irish Public Sector Data (Geological Survey Ireland &amp; the Office of Public Works) licensed under a Creative Commons Attribution 4.0 International ({1}) licence. Les données sont modifiées : maille réduite à 1 m.',ext("https://www.gsi.ie/","Geological Survey Ireland"),ccby()),
         T("<b>Martinique et Guadeloupe.</b> Le relief vient du RGE ALTI de l'IGN, sous {0}, redistribué par {1}. Photo aérienne regardée pour contrôler et compléter les tracés : IGN.",ext("https://www.etalab.gouv.fr/licence-ouverte-open-licence/","Licence Ouverte 2.0"),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T("<b>Sardaigne.</b> Le relief vient du relevé laser côtier de 2008 de la {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau.",ext("https://www.sardegnageoportale.it/","Regione Autonoma della Sardegna"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T("<b>Islande.</b> Le relief vient d'ÍslandsDEM de {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau. Les tracés viennent d'OpenStreetMap seul.",ext("https://www.natt.is/","Náttúrufræðistofnun"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T("<b>Hong Kong.</b> Le relief vient du relevé laser de 2020 du Civil Engineering and Development Department, et la photo aérienne qui sert à contrôler et compléter les tracés vient du Lands Department. Source : Government of the Hong Kong Special Administrative Region, {0} et {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.",ext("https://portal.csdi.gov.hk/","CSDI Portal"),ext("https://data.gov.hk/","DATA.GOV.HK")),
         T("<b>Maroc.</b> À Samanah, les greens, les départs, les fairways et les bunkers sont tracés d'après le carnet de parcours de Patrick F. Lacroix (Odobook), posé sur OpenStreetMap. Pas de relief."),
         T('<b>Danemark.</b> Le relief vient du Danmarks Højdemodel de {0}, sous licence {1}, redistribué par {2}. Indeholder data fra Klimadatastyrelsen, Danmarks Højdemodel, 2025. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : GeoDanmark (orthophoto de printemps 2026), CC BY 4.0.',ext("https://datafordeler.dk/","Klimadatastyrelsen"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Suisse.</b> Le relief vient de swissALTI3D, redistribué par {0}. Source : {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : SWISSIMAGE, © swisstopo.',ext("https://mapterhorn.com/attribution/","Mapterhorn"),ext("https://www.swisstopo.admin.ch/",T('Office fédéral de topographie swisstopo'))),
         T('<b>Autriche.</b> Le relief vient des relevés laser du {0} et du Land Salzburg, sous licence {1}, redistribués par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus. Photo aérienne regardée pour contrôler et compléter les tracés : basemap.at, CC BY 4.0.',ext("https://www.bev.gv.at/","Bundesamt für Eich- und Vermessungswesen (BEV)"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Norvège.</b> Le relief vient du modèle de terrain de {0}, sous licence {1}, redistribué par {2}. ©Kartverket. Données modifiées : Tee Line en tire les courbes de niveau et les talus.',ext("https://www.kartverket.no/","Kartverket"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Finlande.</b> Le relief vient du modèle altimétrique à 2 m du {0}, sous licence {1}, redistribué par {2}. Contains data from the National Land Survey of Finland, Elevation model 2 m, 2025. Données modifiées : Tee Line en tire les courbes de niveau et les talus.',ext("https://www.maanmittauslaitos.fi/en","National Land Survey of Finland"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Tchéquie.</b> Le relief vient du modèle de terrain DMR 4G du {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.',ext("https://geoportal.cuzk.cz/","ČÚZK"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Pologne.</b> Le relief vient du modèle numérique de terrain du {0}, données publiques de la ressource nationale PZGiK, redistribué par {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.',ext("https://www.geoportal.gov.pl/","GUGiK"),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Slovaquie.</b> Le relief vient du modèle de terrain DMR 5.0 de l\'{0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.',ext("https://geoportal.gov.sk/","ÚGKK SR"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Slovénie.</b> Le relief vient des relevés laser (modèle numérique du relief, 2011 à 2015) de l\'{0}, sous licence {1}, redistribués par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.',ext("https://www.arso.gov.si/","Agencija Republike Slovenije za okolje"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T("<b>Polynésie française.</b> Le relief vient des {0} (Moorea 2015, Tahiti 2013), sous licence CC BY. Les tracés de Tahiti sont faits d'après la {1} de 2020, sous Licence Ouverte Etalab 2.0. Données modifiées : Tee Line en tire les tracés et les courbes de niveau.",ext("https://www.data.gouv.fr/datasets/modeles-numerique-de-terrain-mnt-des-iles-de-la-polyensie-francaise/",T('modèles de terrain de la Direction des affaires foncières')),ext("https://www.arcgis.com/home/item.html?id=e7871ea0dbba4545b799c85a15517b82",T("photo aérienne de la Direction de l'équipement"))),
         T('<b>Italie.</b> Les tracés sont complétés et contrôlés d\'après les photos aériennes de l\'{0} (2022 à 2024), sous licence {1}. Dans le Haut-Adige, le relief vient du modèle de terrain de l\'Autonome Provinz Bozen - Südtirol (CC0), redistribué par {2}. Données modifiées : Tee Line en tire les tracés et les courbes de niveau.',ext("https://geoportale.agea.gov.it/","AGEA - Agenzia per le Erogazioni in Agricoltura"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T("<b>Italie, relief.</b> Il vient des modèles de terrain de la {0} (DTM 5X5, 2015), de la {1} (DTM 5, ICE 2009-2011) et de la {2} (2012-2013), et ailleurs de {3}, le modèle national de l'Istituto Nazionale di Geofisica e Vulcanologia. Ils sont tous sous licence {4} et redistribués par {5}. Données modifiées : Tee Line en tire les courbes de niveau.",ext("https://www.geoportale.regione.lombardia.it/","Regione Lombardia"),ext("https://www.geoportale.piemonte.it/","Regione Piemonte"),ext("https://www.sitr.regione.sicilia.it/","Regione Siciliana"),ext("https://tinitaly.pi.ingv.it/","TINITALY"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Luxembourg.</b> Le relief vient du LiDAR 2019 de l\'{0}, domaine public CC0, redistribué par {1}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.',ext("https://data.public.lu/fr/datasets/lidar-2019-modele-numerique-de-terrain-mnt/","Administration du cadastre et de la topographie"),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Estonie.</b> Le relief vient des données altimétriques 2021-2024 du {0}, sous {1}, redistribuées par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.',ext("https://geoportaal.maaruum.ee/","Republic of Estonia Land and Spatial Development Board"),ext("https://geoportaal.maaruum.ee/opendata-licence",T("licence de données ouvertes 2025")),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Chypre.</b> Le relief vient du modèle de terrain 2019 du {0}, sous licence {1}, redistribué par {2}. Données modifiées : Tee Line en tire les courbes de niveau et les talus.',ext("https://www.data.gov.cy/el/dataset/ypsometria-inspire","Department of Lands and Surveys"),ccby(),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Hesse, Berlin et Hambourg.</b> Le relief vient des relevés laser de la {0} et de la {1}, données ouvertes publiées sous la licence {2}, et, à Hambourg, de {3} (Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung), sous licence {4}. Ces relevés sont redistribués par {5}. Tee Line en tire les courbes de niveau et les talus. La photo aérienne qui sert à contrôler les tracés à Berlin vient de GeoBasis-DE / LGB.',ext("https://opendata.hessen.de/",T("Hessische Verwaltung für Bodenmanagement und Geoinformation")),ext("https://gdi.berlin.de/","Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen Berlin"),ext("https://www.govdata.de/dl-de/zero-2-0","dl-de/zero-2-0"),ext("https://gdk.gdi-de.org/","LGV"),ext("https://www.govdata.de/dl-de/by-2-0","dl-de/by-2-0"),ext("https://mapterhorn.com/attribution/","Mapterhorn")),
         T('<b>Allemagne.</b> En Rhénanie-du-Nord-Westphalie, le relief, les arbres et la photo aérienne qui sert à contrôler les tracés viennent de {0}, données ouvertes publiées sous la licence {1}. En Bavière, ils viennent de la {2} (www.geodaten.bayern.de), sous licence {3} ; Tee Line en tire les courbes de niveau, les talus et la hauteur des arbres. Dans le Brandebourg, ils viennent de {4} (Landesvermessung und Geobasisinformation Brandenburg), sous licence {5}. Dans le Bade-Wurtemberg, ils viennent du {6} (Landesamt für Geoinformation und Landentwicklung, www.lgl-bw.de), sous la même licence. Dans le Mecklembourg-Poméranie-Occidentale, ils viennent de {7} (© GeoBasis-DE/M-V 2026), sous licence {8}. Dans le Schleswig-Holstein, ils viennent du {9} (© GeoBasis-DE/LVermGeo SH/CC BY 4.0), sous la même licence. En Basse-Saxe, ils viennent du {10} (LGLN (2026), CC BY 4.0), sous la même licence. En Saxe, ils viennent du {11} (GeoSN), sous licence {12}. En Rhénanie-Palatinat, ils viennent du {13} (©GeoBasis-DE / LVermGeoRP 2026, dl-de/by-2-0, www.lvermgeo.rlp.de, données transformées), sous la même licence. Dans la Sarre, la photo aérienne vient du {14} (GeoBasis DE/LVGL-SL (2026)), sous la même licence. Ils sont transformés de la même façon.',ext("https://www.opengeodata.nrw.de/produkte/geobasis/","Geobasis NRW"),ext("https://www.govdata.de/dl-de/zero-2-0","Datenlizenz Deutschland Zero 2.0"),ext("https://www.geodaten.bayern.de",T("Bayerische Vermessungsverwaltung")),ccby(),ext("https://data.geobasis-bb.de/geobasis/daten/","GeoBasis-DE / LGB"),ext("https://www.govdata.de/dl-de/by-2-0","Datenlizenz Deutschland Namensnennung 2.0"),ext("https://www.lgl-bw.de","LGL"),ext("https://www.geoportal-mv.de","GeoBasis-DE/M-V"),ccby(),ext("https://geodaten.schleswig-holstein.de/gaialight-sh/_apps/dladownload/","Landesamt für Vermessung und Geoinformation Schleswig-Holstein"),ext("https://opendata.lgln.niedersachsen.de","Landesamt für Geoinformation und Landesvermessung Niedersachsen"),ext("https://www.geodaten.sachsen.de","Landesamt für Geobasisinformation Sachsen"),ext("https://www.govdata.de/dl-de/by-2-0","Datenlizenz Deutschland Namensnennung 2.0"),ext("https://www.lvermgeo.rlp.de","Landesamt für Vermessung und Geobasisinformation Rheinland-Pfalz"),ext("https://geoportal.saarland.de/","Landesamt für Vermessung, Geoinformation und Landentwicklung"))))
     +d(T('Cartes de score'),
       P(T('Le par, les handicaps et les longueurs des trous viennent des cartes de score. En cas de différence, la carte du club fait foi.'),
         T('Une erreur sur un parcours ? Écrivez à {0}, ou utilisez « Signaler un problème » dans l\'app.',LIEN_MAIL)))
     +d(T('Vent'),
       P(T('Prévisions de {0}, l\'Institut météorologique norvégien, sous licence {1}. Tee Line convertit la vitesse en km/h ou en mph et rapporte la direction à l\'axe du trou.',ext("https://api.met.no/","MET Norway"),ccby())))
     +d(T('Clubs de golf'),
       P(T('Tee Line est une application indépendante. Elle n\'est liée à aucun des clubs affichés, et aucun ne la parraine. Les noms des clubs et des parcours servent seulement à désigner les lieux.')))
     +d(T('Licence de Tee Line'),
       P(T('<b>Le code</b> de Tee Line est protégé par le droit d\'auteur. © {0}, tous droits réservés. Il ne peut pas être copié, modifié ou redistribué sans accord écrit.',DROITS))
       +'<p>'+T('<b>Les fichiers de parcours</b> de Tee Line sont partagés sous la licence {0}, celle d\'OpenStreetMap : vous pouvez les réutiliser en citant les sources et en partageant vos propres améliorations sous la même licence. Ils sont en accès libre sur teeline.eu, un fichier par parcours. Pour en recevoir la liste, écrivez-nous. Le relief de l\'île Maurice n\'est pas compris dans ce partage.',ext("https://opendatacommons.org/licenses/odbl/1-0/","Open Database License 1.0 (ODbL)"))+'</p>')
     +d(T('Logiciels libres utilisés'),
       UL(T('<b>three.js</b> (affichage de la carte en 3D), avec ses modules OrbitControls et BufferGeometryUtils. © 2010-2024 three.js authors. Licence MIT.'),
          T('<b>supabase-js</b> (lien avec le serveur des comptes). © 2020 Supabase. Licence MIT. Il contient <b>tslib</b>, © Microsoft Corporation, licence 0BSD.'),
          T('<b>Capacitor</b> (app iPhone). © 2017-present Drifty Co. Licence MIT.'),
          T('<b>ion-ios-geolocation</b> (position dans l\'app iPhone). © 2025 Ionic. Licence MIT.'),
          T('<b>Apache Cordova</b> (une partie, reprise par Capacitor dans l\'app iPhone). © The Apache Software Foundation. Licence Apache 2.0.'))
       +P(T('Licence MIT :'))
       +f'<pre>{esc(MIT)}</pre>'
       +'<p style="margin-top:12px">'+T('Licence 0BSD :')+'</p>'
       +f'<pre>{esc(BSD)}</pre>'
       +'<p style="margin-top:12px">'+T('Licence Apache 2.0 :')+'</p>'
       +f'<pre>{esc(APACHE)}</pre>')
     +d(T('Polices'),
       P(T('IBM Plex Mono et IBM Plex Sans Condensed. © 2017 IBM Corp., nom de police réservé « Plex ». Newsreader. © 2020 The Newsreader Project Authors. Licence {0}.',ext("https://openfontlicense.org/","SIL Open Font License 1.1")))
       +f'<pre>{esc(OFL)}</pre>'))

# ------------------------------------------------------------------ Mentions légales
def editeur():
    if not SOCIETE:
        return P(T('Tee Line est éditée par {0}, à titre non professionnel : l\'app est gratuite et sans publicité.',EDITEUR),
                 T('Contact : {0}.',LIEN_MAIL),
                 T('Comme la loi le permet pour un service édité à titre non professionnel, l\'identité complète de l\'éditeur est tenue à la disposition de l\'hébergeur (article 1-1 de la loi du 21 juin 2004 pour la confiance dans l\'économie numérique).'))
    S=SOCIETE
    euros='euro' if S['capital'].replace(' ','').split(',')[0] in ('0','1') else 'euros'      # « 1 euro », « 1 000 euros »
    lignes=[T('Siège social : {0}.',esc(S['siege'])),
            T('Registre du commerce et des sociétés de {0}, numéro {1}.',esc(S['rcs']),esc(S['siren']))]
    if S.get('tva'): lignes.append(T('TVA : {0}.',esc(S['tva'])))
    lignes+=[T('Téléphone : {0}.',esc(tel(S['tel']))),T('Email : {0}.',LIEN_MAIL)]
    return P(T('Tee Line est éditée par <b>{0}</b>, {1} au capital de {2} {3}.',esc(S['nom']),esc(T(S['forme'])),esc(S['capital']),T(euros)),
             '<br>'.join(lignes),
             T('Directeur de la publication : {0}.',esc(S['directeur'])))
def responsable():
    if not SOCIETE: return P(T('Le responsable de vos données est {0}, l\'éditeur de Tee Line. Pour toute question ou demande : {1}.',EDITEUR,LIEN_MAIL))
    S=SOCIETE
    return P(T('Le responsable de vos données est {0}, {1}, {2}, l\'éditeur de Tee Line. Pour toute question ou demande : {3}.',esc(S['nom']),esc(T(S['forme'])),esc(S['siege']),LIEN_MAIL))
def mentions(langues=()):
    return T('Mentions légales'),corps('mentions-legales.html',T('Mentions légales'),
     d(T('Éditeur'),
       editeur(),True)
     +d(T('Hébergement'),
       P(T('<b>Le site et l\'app</b> (teeline.eu) sont hébergés par OVHcloud : OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. Téléphone : 1007 en France, ou +33 9 72 10 10 07 depuis l\'étranger. {0}.',ext("https://www.ovhcloud.com","ovhcloud.com")),
         T('<b>Les comptes et les parties</b> sont hébergés par Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513, sur des serveurs situés à Paris. {0}.',ext("https://supabase.com","supabase.com"))),True)
     +d(T('Propriété intellectuelle'),
       P(T('Le code de Tee Line est protégé par le droit d\'auteur, tous droits réservés. Les fichiers de parcours, eux, sont partagés sous licence ODbL. Le détail des sources et des licences est dans les <a href="credits.html">Crédits</a>.'),
         T('Le nom « Tee Line » et son logo désignent cette application : merci de ne pas les reprendre pour une autre app sans accord.')))
     +d(T('Exactitude des cartes'),
       P(T('Les cartes, les distances et le relief sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS du téléphone. Sur le parcours, les repères du club et vos yeux priment.')))
     +d(T('Vos données'),
       P(T('Tout est expliqué dans la page <a href="confidentialite.html">Confidentialité</a>. Les règles d\'usage de l\'app sont dans les <a href="conditions.html">Conditions</a>.'))),
     traduite='information',langues=langues)

# ------------------------------------------------------------------ Confidentialité
def conf(langues=()):
    return T('Confidentialité'),corps('confidentialite.html',T('Vos données'),
     ess((I_TEL,T('Sans compte, vos parties restent dans le téléphone'),T('Votre position aussi. L\'app télécharge seulement les cartes et le vent du parcours.')),
         (I_NON,T('Ni pub, ni suivi, ni revente'),T('Aucun outil de mesure d\'audience, aucun cookie de suivi.')),
         (I_SUP,T('Tout effacer en un geste'),T('Supprimer le compte efface vos données du serveur, tout de suite et définitivement.')))
     +d(T('Qui est responsable'),
       responsable())
     +d(T('Ce que le compte enregistre'),UL(
       T('<b>Votre adresse email</b>, uniquement pour vous connecter à votre compte et répondre à vos messages « Signaler un problème ». Elle n\'est ni affichée aux autres joueurs, ni utilisée pour de la publicité.'),
       T('<b>Un identifiant technique donné par Apple</b>, si vous choisissez « Continuer avec Apple » dans l\'app iPhone. Il sert seulement à vous reconnaître. Apple nous le transmet avec votre adresse email, ou avec une adresse de relais si vous masquez la vôtre. Nous ne demandons pas votre nom, et nous ne recevons jamais votre mot de passe Apple.'),
       T('<b>Votre pseudo</b> : au départ, le début de votre adresse email, ou « Joueur » si Apple masque votre adresse. Vous pouvez le changer quand vous voulez.'),
       T('<b>Le type de compte</b> (membre ou contributeur).'),
       T('<b>Une clé d\'accès Face ID / Touch ID</b>, si vous l\'activez dans la version web. Votre visage ou votre empreinte ne quittent jamais votre téléphone : le serveur ne garde qu\'une clé publique, inutilisable seule.'),
       T('<b>Vos parties</b> : le parcours, la couleur de départ, les heures de début et de fin, le score et le par de chaque trou, la version de l\'app et celle de la carte et, pour chaque coup, l\'heure, le club, la distance, l\'endroit où la balle s\'est arrêtée, la précision du GPS à cet endroit, le motif d\'une pénalité et si vous étiez sur le golf ; pour le premier coup d\'un trou, aussi l\'endroit d\'où vous l\'avez joué.'),
       T('<b>Vos messages « Signaler un problème »</b>, avec le parcours ouvert, la version de l\'app et celle du système du téléphone. Ils sont lus seulement par l\'éditeur de l\'app.'),
       T('<b>Votre demande pour devenir contributeur</b>, si vous en faites une.'),
       T('<b>Vos relevés de départs et de drapeaux</b>, si vous êtes contributeur : la position GPS de chaque relevé, sa précision et votre note.')))
     +d(T('Pourquoi, et de quel droit'),UL(
       T('<b>Faire marcher votre compte</b> (connexion, parties, statistiques) : c\'est le service que vous demandez en créant un compte. La base est le contrat, c\'est-à-dire les <a href="conditions.html">Conditions</a> de l\'app.'),
       T('<b>Corriger les cartes</b> avec vos signalements et vos relevés : c\'est l\'intérêt légitime de l\'éditeur et des joueurs d\'avoir des cartes justes.'),
       T('<b>Protéger le service</b> : les hébergeurs gardent des journaux techniques (adresse IP, date, page demandée) pour la sécurité. C\'est aussi un intérêt légitime.'))
       +P(T('Vos données ne servent à rien d\'autre : pas de publicité, pas de profilage, pas de décision automatique.')))
     +d(T('Ce que Tee Line n\'enregistre pas'),UL(
       T('Pas de suivi de votre position en continu : la position sert à l\'écran pour trouver les golfs proches et calculer les distances. Elle reste dans le téléphone, sauf pour les coups que vous enregistrez avec un compte et, si vous êtes contributeur, pour vos relevés.'),
       T('Pas de mot de passe.'),
       T('Pas de publicité, pas d\'outil de mesure d\'audience, pas de revente de données.'),
       T('Pas de cookies de suivi. L\'app utilise seulement le stockage du téléphone pour fonctionner (partie en cours, réglages, dernière position, session de connexion) : aucun bandeau de consentement n\'est donc nécessaire.')))
     +d(T('Qui reçoit les données'),UL(
       T('<b>Supabase</b> (Supabase Pte. Ltd.) héberge les comptes et les parties sur des serveurs situés à <b>Paris</b>.'),
       T('<b>OVHcloud</b> (OVH SAS, 2 rue Kellermann, 59100 Roubaix, France) héberge le site et l\'app, achemine les emails de connexion et vos messages « Signaler un problème », et héberge la boîte de contact. Il voit votre adresse email, le contenu de ces messages et, comme tout hébergeur, l\'adresse IP de l\'appareil qui charge l\'app.'),
       T('<b>GitHub</b> (GitHub, Inc.) garde, pendant 30 jours, une copie de sauvegarde chiffrée de la base.'),
       T('<b>Les autres joueurs</b> ne voient rien de vous.'))
       +P(T('Le vent est demandé par le serveur de Tee Line à MET Norway pour la position du golf : votre téléphone n\'appelle pas ce service et aucune donnée sur vous ne lui est envoyée.'),
          T('Si vous choisissez « Continuer avec Apple », Apple sait que vous utilisez Tee Line. Si vous masquez votre adresse, Apple fait aussi suivre les emails que nous vous envoyons. Apple applique alors sa propre politique de confidentialité. Vos parties et votre position ne lui sont pas envoyées.'),
          T('Vos données ne sont ni vendues, ni louées, ni transmises à d\'autres sociétés que ces trois prestataires et, dans le cas ci-dessus, Apple.'),
         T("Ces trois prestataires protègent vos données au moins aussi bien que le dit cette page : Supabase et OVHcloud s'y engagent par contrat, et la copie gardée par GitHub est chiffrée.")))
     +d(T('Hors de l\'Union européenne'),
       P(T('Les comptes sont stockés à Paris. Supabase (Singapour, États-Unis) et GitHub (États-Unis) peuvent toutefois traiter des données hors de l\'Union européenne, par exemple pour l\'assistance technique ou les sauvegardes. Ces transferts sont encadrés : clauses contractuelles types de la Commission européenne pour Supabase, cadre de protection des données UE-États-Unis (Data Privacy Framework) et clauses contractuelles types pour GitHub.')))
     +d(T('Combien de temps'),UL(
       T('<b>Compte, parties, messages, relevés</b> : tant que le compte existe. <b>Supprimer le compte</b>, dans l\'app, les efface immédiatement et définitivement. Si vous vous connectiez avec Apple, retirez aussi Tee Line dans les réglages de votre iPhone : votre nom, puis « Se connecter avec Apple ».'),
       T("<b>Messages « Signaler un problème »</b> : une copie arrive par email dans la boîte de contact, avec votre pseudo et votre adresse pour pouvoir vous répondre. Elle y reste un an au plus, même si le compte est supprimé. Pour l'effacer plus tôt, écrivez à {0}.",LIEN_MAIL),
       T('<b>Copies de sauvegarde</b> : 30 jours au plus, puis elles s\'effacent.'),
       T('<b>Partie jouée sans compte</b> : elle reste dans le téléphone et n\'est pas envoyée.'))
       +P(T('Les emplacements de départs et de drapeaux déjà validés restent dans les cartes après la suppression du compte, sans lien avec vous.')))
     +d(T('Vos droits'),
       P(T('Vous pouvez à tout moment consulter, corriger, récupérer ou effacer vos données, en limiter l\'usage ou vous y opposer, en écrivant à {0}. La réponse arrive sous un mois. Si elle ne vous satisfait pas, vous pouvez saisir la <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">CNIL</a>, ou l\'autorité de protection des données du pays où vous vivez.',LIEN_MAIL),
         T("<b>Pour couper la position</b>, ouvrez les réglages de votre iPhone : « Confidentialité et sécurité », « Service de localisation », « Tee Line », puis « Jamais ». Dans la version web, passez par les réglages de votre navigateur. L'app marche aussi sans la position : vous placez alors la balle en touchant la carte."))),
     traduite='information',langues=langues)

# ------------------------------------------------------------------ Conditions
def cond(langues=()):
    return T('Conditions'),corps('conditions.html',T('Conditions d\'utilisation'),
     '<p class="sub">'+T('Les règles du jeu de Tee Line, en clair. Utiliser l\'app, c\'est les accepter.')+'</p>'
     +d(T('Le service'),
       P(T('Tee Line affiche la carte de parcours de golf, la distance au drapeau avec le GPS du téléphone, et garde vos parties. L\'app est éditée par {0}. Elle est gratuite et s\'utilise sans compte.',esc(QUI))),True)
     +d(T('Le compte'),
       P(T('Le compte est facultatif. Il sert à garder vos parties et vos statistiques d\'un appareil à l\'autre. Il se crée avec une adresse email qui est la vôtre ou, dans l\'app iPhone, avec « Continuer avec Apple ». Un compte est personnel.'),
         T('Si vous avez moins de 16 ans, demandez l\'accord d\'un parent avant de créer un compte.'),
         T('Vous pouvez supprimer votre compte à tout moment, dans l\'app. L\'éditeur peut fermer un compte utilisé pour nuire au service ou aux autres joueurs.')))
     +d(T('Sur le parcours'),
       P(T('Les cartes, les distances, le relief et le vent sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS (souvent 3 à 10 mètres). Les repères du club, ses règles locales et les consignes de sécurité priment toujours.'),
         T('Regardez autour de vous avant de jouer : l\'app ne voit ni les autres joueurs, ni les travaux, ni l\'orage.'),
         T('En compétition, vérifiez que l\'usage d\'un appareil de mesure est autorisé par le règlement.')))
     +d(T('Vos contributions'),
       P(T('Quand vous signalez une erreur ou envoyez un relevé de départ ou de drapeau, vous acceptez qu\'il serve à corriger les cartes et qu\'il soit publié avec elles sous la licence ouverte ODbL (voir les <a href="credits.html">Crédits</a>). Envoyez seulement des relevés que vous avez faits vous-même.')))
     +d(T('Ce qui n\'est pas permis'),
       P(T('Chercher à accéder aux données d\'autres joueurs, perturber le service, ou envoyer de faux relevés.'),
         T('Copier ou redistribuer le code de l\'app sans accord écrit. Les fichiers de parcours, eux, sont libres : leur licence est dans les <a href="credits.html">Crédits</a>.')))
     +d(T('Disponibilité et responsabilité'),
       P(T('Tee Line est fournie telle quelle. L\'éditeur fait de son mieux pour qu\'elle soit juste et disponible, sans pouvoir le garantir : une carte peut contenir une erreur, le service peut s\'interrompre, changer ou s\'arrêter.'),
         T('L\'éditeur ne peut pas être tenu responsable d\'un score, d\'une balle perdue ou d\'un dommage lié à une distance ou une carte inexacte. Cette limite ne joue pas en cas de faute lourde ou intentionnelle de l\'éditeur, ni pour un dommage corporel dû à sa faute, ni dans les cas où la loi interdit de limiter la responsabilité. Rien dans ces conditions ne retire les droits que la loi vous donne.')))
     +d(T('Changements'),
       P(T('Ces conditions peuvent évoluer avec l\'app. La date de mise à jour est en bas de page. Si un changement est important, il est annoncé dans l\'app.')))
     +d(T('Droit applicable'),
       P(T('Ces conditions suivent le droit français. En cas de désaccord, écrivez d\'abord au contact ci-dessous : la plupart des problèmes se règlent ainsi. À défaut, les tribunaux français sont compétents. Si vous êtes un consommateur et vivez dans un autre pays, vous gardez la protection des règles impératives de ce pays et vous pouvez aussi saisir les tribunaux du lieu où vous vivez.'))),
     traduite='contrat',langues=langues)

# ------------------------------------------------------------------ Contrôle des traductions
# Les règles d'écriture de chaque langue, les mêmes que pour l'app (outils/langues/controler.mjs).
POINT=r'\d\.\d+ ?(m|km|yd|mi|%)(?![\w-])'      # un nombre à point suivi d'une unité ; « CC BY 4.0 » et « v3.0 » n'en sont pas
ESPACE=(r'[ \u00a0\u202f][:;?!]','espace avant : ; ? ou !')
REGLES={'en':[(r'[\'"]','apostrophe ou guillemet droit, écrire ’ “ ”'),(r'[«»]','guillemets français « », écrire “ ”'),
              (r'[ \u00a0\u202f][:;?!%]','espace avant : ; ? ! ou %'),(r'\d,\d(?!\d{2}\b)','virgule décimale, écrire un point')],
        'de':[(r'[\'"]','apostrophe ou guillemet droit, écrire ’ „ “'),(r'[«»”]','guillemets d\'une autre langue, écrire „ “'),
              ESPACE,(POINT,'point décimal, écrire une virgule')],
        'es':[(r'[\'"]','apostrophe ou guillemet droit, écrire ’ « »'),(r'[“”„]','guillemets d\'une autre langue, écrire « »'),
              (r'« | »','espace à l\'intérieur des guillemets, écrire «mot»'),ESPACE,
              (r'^(?![\s\S]*¿)[\s\S]*\?','question sans ¿ au début'),(r'^(?![\s\S]*¡)[\s\S]*!','exclamation sans ¡ au début'),
              (POINT,'point décimal, écrire une virgule')],
        'it':[(r'[\'"]','apostrophe ou guillemet droit, écrire ’ « »'),(r'[“”„]','guillemets d\'une autre langue, écrire « »'),
              (r'« | »','espace à l\'intérieur des guillemets, écrire «parola»'),ESPACE,(POINT,'point décimal, écrire une virgule')]}
def fautes_de(c,fr,t):
    """Ce qui cloche dans la traduction t du texte fr : cases {n} ou balises différentes, écriture de la langue."""
    f=[]
    cases=lambda s: sorted(set(re.findall(r'\{\d+\}',s)))
    balises=lambda s: sorted(re.findall(r'<[^>]*>',s))
    if cases(fr)!=cases(t): f.append('les cases {0}, {1}… ne sont pas celles du français')
    if balises(fr)!=balises(t): f.append('les balises ne sont pas celles du français')
    nu=re.sub(r'<[^>]*>','',t)
    if not re.match(r'https?://',t): f+=[m for r,m in REGLES.get(c,[]) if re.search(r,nu)]
    return f

# ------------------------------------------------------------------ Écriture
FABRIQUES=[('credits.html',credits),('mentions-legales.html',mentions),('confidentialite.html',conf),('conditions.html',cond)]
def fabriquer(fabrique,langues):
    """La page en français et dans les langues données, avec le chemin des polices de la racine."""
    global LG
    titres={}; par_langue={}
    for LG in ['fr']+list(langues): titres[LG],par_langue[LG]=fabrique(langues)
    LG='fr'
    txt=document(titres,par_langue)
    assert txt.count('href="fonts/fonts.css"')==1
    return txt
def main():
    controle='--controle' in sys.argv
    a_refaire=[]
    for dossier,polices in (('','fonts/fonts.css'),('beta/','../fonts/fonts.css')):
        # la page parle les langues de l'app posée à côté d'elle : sans langue.js, le français seul
        langues=LANGUES if os.path.exists(ROOT+dossier+'langue.js') else []
        # et prend ses marges : la racine reçoit celles des côtés avec la bascule
        app=open(ROOT+dossier+('index.html' if dossier else 'app.html'),encoding='utf-8').read()
        large='--dS:' in app
        # et son écriture : celle des boutons là où l'app l'a prise partout
        sf='window.TEE_SF=' in app
        for nom,fabrique in FABRIQUES:
            txt=fabriquer(fabrique,langues).replace('href="fonts/fonts.css"',f'href="{polices}"')
            if large: txt=cotes(txt)
            if sf: txt=boutons(txt,app)
            chemin=ROOT+dossier+nom
            if controle:
                if not os.path.exists(chemin) or open(chemin,encoding='utf-8').read()!=txt: a_refaire.append(dossier+nom)
            else:
                open(chemin,'w',encoding='utf-8').write(txt)
                print(dossier+nom,len(txt),'octets,',' + '.join(['français']+list(langues)))
    # ce qui manque à une langue, ce qu'elle garde pour rien, et ce qui y est mal écrit
    ok=True
    for c in LANGUES:
        manques=MANQUES.get(c,[]); perdus=[k for k in MODS[c].TEXTES if k not in VUS]
        fautes=[f'{m} : {t!r}' for k,t in MODS[c].TEXTES.items() if k in VUS for m in fautes_de(c,k,t)]
        if fautes:
            ok=False
            print(f'\n{c} : {len(fautes)} traduction(s) à corriger dans outils/pages/pages_{c}.py :')
            for f in fautes: print('   '+f)
        if manques:
            ok=False
            print(f'\n{c} : {len(manques)} texte(s) sans traduction dans outils/pages/pages_{c}.py. En attendant, la page les montre en français :')
            for k in manques: print('   '+repr(k))
        if perdus:
            ok=False
            print(f'\n{c} : {len(perdus)} traduction(s) de outils/pages/pages_{c}.py ne servent plus (leur texte français a changé ou disparu) :')
            for k in perdus: print('   '+repr(k))
    if a_refaire:
        ok=False
        print('\nPages à refaire (python3 outils/pages/pages_info.py) : '+', '.join(a_refaire))
    if ok and controle: print('Pages d\'information : à jour, tout est traduit ('+', '.join(LANGUES)+').')
    sys.exit(1 if controle and not ok else 0)
if __name__=='__main__': main()
