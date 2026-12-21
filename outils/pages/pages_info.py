#!/usr/bin/env python3
"""Écrit les quatre pages d'information de Tee Line : Crédits, Mentions légales, Confidentialité, Conditions.

    python3 outils/pages/pages_info.py        (depuis la racine du dépôt)

Les pages sortent à la racine et dans beta/ (seul le chemin des polices change). Ne pas les corriger à la main :
changer le texte ici, relancer, puis monter la version du cache (sw.js et beta/sw.js).
Les textes de licence sont lus dans LICENSE et fonts/OFL.txt."""
import html, os, re
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','')
MAJ='21 décembre 2026'            # date affichée en bas des pages : à changer à chaque modification du texte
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
MIT=couler(lic[lic.index('Permission is hereby granted'):])
OFL=couler(open(ROOT+'fonts/OFL.txt',encoding='utf-8').read())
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
CHEV='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>'
PAGES=[('credits.html','Crédits'),('mentions-legales.html','Mentions légales'),('confidentialite.html','Confidentialité'),('conditions.html','Conditions')]

def d(titre,corps,ouvert=False): return f'<details{" open" if ouvert else ""}><summary>{titre}</summary><div>{corps}</div></details>'
def page(fichier,titre_onglet,h1,corps):
    nav=''.join(f'<a href="{f}"{" aria-current=\"page\"" if f==fichier else ""}>{t}</a>' for f,t in PAGES)
    return f'''<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{titre_onglet} · Tee Line</title>
<link rel="stylesheet" href="fonts/fonts.css">
{CSS}
</head>
<body>
<header class="top"><a class="back" href="./" aria-label="Retour">{CHEV}</a><h1>{h1}</h1></header>
{corps}
<nav class="autres" aria-label="Autres informations">{nav}</nav>
<p class="contact">Contact : <a href="mailto:{MAIL}">{MAIL}</a> · mise à jour le {MAJ}</p>
{BACK}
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

# ------------------------------------------------------------------ Crédits
credits=page('credits.html','Crédits','Crédits',
 '<p class="sub">Tee Line s\'appuie sur des données et des logiciels ouverts. Voici à qui on les doit.</p>'
 +d('Cartes des parcours',
   f'<p>Les contours des golfs, les greens, les fairways, les bunkers, les plans d\'eau et les lignes de jeu viennent d\'{ext("https://www.openstreetmap.org/copyright","OpenStreetMap")}. © les contributeurs d\'OpenStreetMap. Ces données sont disponibles sous la licence Open Database License (ODbL).</p>'
   '<p>Là où OpenStreetMap était incomplet, le tracé est complété à la main d\'après les photos aériennes de l\'IGN en France, de Geobasis NRW, de la Bayerische Vermessungsverwaltung, de GeoBasis-DE / LGB et du LGL en Allemagne, et d\'après la photo satellite Esri World Imagery à l\'île Maurice.</p>'
   '<p>Chaque parcours détaille ses sources : dans l\'app, touchez la ligne « © OpenStreetMap · IGN » sous la carte.</p>',True)
 +d('Relief',
   f'<p><b>France.</b> Le relief, les courbes de niveau, les arbres et les talus sont calculés à partir du LiDAR HD et du RGE ALTI de l\'{ext("https://geoservices.ign.fr/lidarhd","IGN")}, publiés sous {ext("https://www.etalab.gouv.fr/licence-ouverte-open-licence/","Licence Ouverte 2.0")}. Source : IGN, données téléchargées en décembre 2026.</p>'
   '<p><b>Île Maurice.</b> Le relief de Heritage, Mont Choisy et Anahita vient du relevé d\'altitude 2021 de la Land Drainage Authority de Maurice.</p>'
   f'<p><b>Allemagne.</b> En Rhénanie-du-Nord-Westphalie, le relief, les arbres et la photo aérienne qui sert à contrôler les tracés viennent de {ext("https://www.opengeodata.nrw.de/produkte/geobasis/","Geobasis NRW")}, données ouvertes publiées sous la licence {ext("https://www.govdata.de/dl-de/zero-2-0","Datenlizenz Deutschland Zero 2.0")}. En Bavière, ils viennent de la {ext("https://www.geodaten.bayern.de","Bayerische Vermessungsverwaltung")} (www.geodaten.bayern.de), sous licence {ext("https://creativecommons.org/licenses/by/4.0/deed.fr","CC BY 4.0")} ; Tee Line en tire les courbes de niveau, les talus et la hauteur des arbres. Dans le Brandebourg, ils viennent de {ext("https://data.geobasis-bb.de/geobasis/daten/","GeoBasis-DE / LGB")} (Landesvermessung und Geobasisinformation Brandenburg), sous licence {ext("https://www.govdata.de/dl-de/by-2-0","Datenlizenz Deutschland Namensnennung 2.0")}. Dans le Bade-Wurtemberg, ils viennent du {ext("https://www.lgl-bw.de","LGL")} (Landesamt für Geoinformation und Landentwicklung, www.lgl-bw.de), sous la même licence. Ils sont transformés de la même façon.</p>')
 +d('Cartes de score',
   '<p>Le par, les handicaps et les longueurs des trous viennent des cartes de score publiées par les clubs. Pour quelques parcours, ils ont été relevés dans des annuaires de golf en attendant la carte du club. La source de chaque carte est indiquée dans les sources du parcours.</p>'
   f'<p>Une erreur sur un parcours ? Écrivez à <a href="mailto:{MAIL}">{MAIL}</a>, ou utilisez « Signaler un problème » dans l\'espace membre.</p>')
 +d('Vent',
   f'<p>Prévisions de {ext("https://api.met.no/","MET Norway")}, l\'Institut météorologique norvégien, sous licence {ext("https://creativecommons.org/licenses/by/4.0/deed.fr","CC BY 4.0")}. Tee Line convertit la vitesse en km/h et rapporte la direction à l\'axe du trou.</p>')
 +d('Clubs de golf',
   '<p>Tee Line est une application indépendante. Elle n\'est liée à aucun des clubs affichés, et aucun ne la parraine. Les noms des clubs et des parcours servent seulement à désigner les lieux.</p>')
 +d('Licence de Tee Line',
   f'<p><b>Le code</b> de Tee Line est libre, sous licence MIT. © {DROITS}.</p>'
   f'<pre>{esc(MIT)}</pre>'
   f'<p style="margin-top:12px"><b>Les fichiers de parcours</b> de Tee Line sont partagés sous la licence {ext("https://opendatacommons.org/licenses/odbl/1-0/","Open Database License 1.0 (ODbL)")}, celle d\'OpenStreetMap : vous pouvez les réutiliser en citant les sources et en partageant vos propres améliorations sous la même licence. Ils sont en accès libre à la même adresse que l\'app, un fichier par parcours. Pour en recevoir la liste, écrivez-nous. Le relief de l\'île Maurice n\'est pas compris dans ce partage.</p>')
 +d('Logiciels libres utilisés',
   '<ul><li><b>three.js</b> (affichage de la carte en 3D), avec ses modules OrbitControls et BufferGeometryUtils. © 2010-2024 three.js authors. Licence MIT.</li>'
   '<li><b>supabase-js</b> (lien avec le serveur des comptes). © 2020 Supabase. Licence MIT. Il contient <b>tslib</b>, © Microsoft Corporation, licence 0BSD.</li>'
   '<li><b>Capacitor</b> (app iPhone). © 2017-present Drifty Co. Licence MIT.</li></ul>'
   '<p>Le texte de la licence MIT est le même que celui affiché dans « Licence de Tee Line ». Licence 0BSD :</p>'
   f'<pre>{esc(BSD)}</pre>')
 +d('Polices',
   f'<p>IBM Plex Mono et IBM Plex Sans Condensed. © 2017 IBM Corp., nom de police réservé « Plex ». Licence {ext("https://openfontlicense.org/","SIL Open Font License 1.1")}.</p>'
   f'<pre>{esc(OFL)}</pre>'))

# ------------------------------------------------------------------ Mentions légales
if SOCIETE:
    S=SOCIETE
    EUROS='euro' if S['capital'].replace(' ','').split(',')[0] in ('0','1') else 'euros'      # « 1 euro », « 1 000 euros »
    EDITEUR_HTML=(f'<p>Tee Line est éditée par <b>{esc(S["nom"])}</b>, {esc(S["forme"])} au capital de {esc(S["capital"])} {EUROS}.</p>'
      f'<p>Siège social : {esc(S["siege"])}.<br>Registre du commerce et des sociétés de {esc(S["rcs"])}, numéro {esc(S["siren"])}.'
      +(f'<br>TVA : {esc(S["tva"])}.' if S.get('tva') else '')
      +f'<br>Téléphone : {esc(S["tel"])}.<br>Email : <a href="mailto:{MAIL}">{MAIL}</a>.</p>'
      f'<p>Directeur de la publication : {esc(S["directeur"])}.</p>')
    RESPONSABLE_HTML=f'<p>Le responsable de vos données est {esc(S["nom"])}, {esc(S["forme"])}, {esc(S["siege"])}, l\'éditeur de Tee Line. Pour toute question ou demande : <a href="mailto:{MAIL}">{MAIL}</a>.</p>'
else:
    EDITEUR_HTML=(f'<p>Tee Line est éditée par {EDITEUR}, à titre non professionnel : l\'app est gratuite et sans publicité.</p><p>Contact : <a href="mailto:{MAIL}">{MAIL}</a>.</p>'
      '<p>Comme la loi le permet pour un service édité à titre non professionnel, l\'identité complète de l\'éditeur est tenue à la disposition de l\'hébergeur (article 1-1 de la loi du 21 juin 2004 pour la confiance dans l\'économie numérique).</p>')
    RESPONSABLE_HTML=f'<p>Le responsable de vos données est {EDITEUR}, l\'éditeur de Tee Line. Pour toute question ou demande : <a href="mailto:{MAIL}">{MAIL}</a>.</p>'
mentions=page('mentions-legales.html','Mentions légales','Mentions légales',
 d('Éditeur',
   EDITEUR_HTML,True)
 +d('Hébergement',
   '<p><b>Le site et l\'app</b> (teeline.eu) sont hébergés par GitHub Pages : GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis. <a href="https://support.github.com" target="_blank" rel="noopener">support.github.com</a>.</p>'
   '<p><b>Les comptes et les parties</b> sont hébergés par Supabase Pte. Ltd., 65 Chulia Street #38-02/03, OCBC Centre, Singapour 049513, sur des serveurs situés à Paris. <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a>.</p>',True)
 +d('Propriété intellectuelle',
   '<p>Le code de Tee Line est libre (licence MIT) et les fichiers de parcours sont partagés sous licence ODbL. Le détail des sources et des licences est dans les <a href="credits.html">Crédits</a>.</p>'
   '<p>Le nom « Tee Line » et son logo désignent cette application : merci de ne pas les reprendre pour une autre app sans accord.</p>')
 +d('Exactitude des cartes',
   '<p>Les cartes, les distances et le relief sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS du téléphone. Sur le parcours, les repères du club et vos yeux priment.</p>')
 +d('Vos données',
   '<p>Tout est expliqué dans la page <a href="confidentialite.html">Confidentialité</a>. Les règles d\'usage de l\'app sont dans les <a href="conditions.html">Conditions</a>.</p>'))

# ------------------------------------------------------------------ Confidentialité
conf=page('confidentialite.html','Confidentialité','Vos données',
 ess((I_TEL,'Sans compte, vos parties restent dans le téléphone','Votre position aussi. L\'app télécharge seulement les cartes et le vent du parcours.'),
     (I_NON,'Ni pub, ni suivi, ni revente','Aucun outil de mesure d\'audience, aucun cookie de suivi.'),
     (I_SUP,'Tout effacer en un geste','« Supprimer mon compte » efface tout, tout de suite et définitivement.'))
 +d('Qui est responsable',
   RESPONSABLE_HTML)
 +d('Ce que le compte enregistre','<ul>'
   '<li><b>Votre adresse email</b>, uniquement pour vous envoyer le code de connexion. Elle n\'est ni affichée aux autres joueurs, ni utilisée pour de la publicité.</li>'
   '<li><b>Votre pseudo</b>, si vous en choisissez un.</li>'
   '<li><b>Le type de compte</b> (gratuit, abonné, VIP).</li>'
   '<li><b>Une clé d\'accès Face ID / Touch ID</b>, si vous l\'activez. Votre visage ou votre empreinte ne quittent jamais votre téléphone : le serveur ne garde qu\'une clé publique, inutilisable seule.</li>'
   '<li><b>Les noms de vos invités</b>, si vous êtes abonné et en ajoutez.</li>'
   '<li><b>Vos parties</b> : le parcours, la couleur de départ, les heures de début et de fin, le score de chaque trou et, pour chaque coup, l\'heure, le club, la distance et l\'endroit où la balle s\'est arrêtée.</li>'
   '<li><b>Vos messages « Signaler un problème »</b>, avec le parcours ouvert, la version de l\'app et celle du système du téléphone. Ils sont lus seulement par l\'éditeur de l\'app.</li>'
   '<li><b>Votre demande pour devenir contributeur</b>, si vous en faites une.</li>'
   '<li><b>Vos relevés de départs et de drapeaux</b>, si vous êtes contributeur VIP : la position GPS de chaque relevé, sa précision et votre note.</li>'
   '</ul>')
 +d('Pourquoi, et de quel droit','<ul>'
   '<li><b>Faire marcher votre compte</b> (connexion, parties, statistiques) : c\'est le service que vous demandez en créant un compte. La base est le contrat, c\'est-à-dire les <a href="conditions.html">Conditions</a> de l\'app.</li>'
   '<li><b>Corriger les cartes</b> avec vos signalements et vos relevés : c\'est l\'intérêt légitime de l\'éditeur et des joueurs d\'avoir des cartes justes.</li>'
   '<li><b>Protéger le service</b> : les hébergeurs gardent des journaux techniques (adresse IP, date, page demandée) pour la sécurité. C\'est aussi un intérêt légitime.</li>'
   '</ul><p>Vos données ne servent à rien d\'autre : pas de publicité, pas de profilage, pas de décision automatique.</p>')
 +d('Ce que Tee Line n\'enregistre pas','<ul>'
   '<li>Pas de suivi de votre position en continu : la position sert à l\'écran pour calculer les distances, et seule la position de chaque coup que vous enregistrez vous-même est gardée.</li>'
   '<li>Pas de mot de passe.</li>'
   '<li>Pas de publicité, pas d\'outil de mesure d\'audience, pas de revente de données.</li>'
   '<li>Pas de cookies de suivi. L\'app utilise seulement le stockage du téléphone pour fonctionner (partie en cours, réglages, session de connexion) : aucun bandeau de consentement n\'est donc nécessaire.</li>'
   '</ul>')
 +d('Qui reçoit les données','<ul>'
   '<li><b>Supabase</b> (Supabase Pte. Ltd.) héberge les comptes et les parties sur des serveurs situés à <b>Paris</b>, et envoie les emails de connexion.</li>'
   '<li><b>GitHub</b> (GitHub, Inc.) héberge le site et l\'app. Comme tout hébergeur, il voit l\'adresse IP de l\'appareil qui charge l\'app. Il garde aussi, pendant 30 jours, une copie de sauvegarde chiffrée de la base.</li>'
   '<li><b>Les autres joueurs</b> ne voient rien de vous.</li>'
   '</ul><p>Le vent est demandé par le serveur de Tee Line à MET Norway pour la position du golf : votre téléphone n\'appelle pas ce service et aucune donnée sur vous ne lui est envoyée.</p><p>Vos données ne sont ni vendues, ni louées, ni transmises à d\'autres sociétés que ces deux hébergeurs.</p>')
 +d('Hors de l\'Union européenne',
   '<p>Les comptes sont stockés à Paris. Supabase (Singapour, États-Unis) et GitHub (États-Unis) peuvent toutefois traiter des données hors de l\'Union européenne, par exemple pour l\'assistance technique ou les sauvegardes. Ces transferts sont encadrés : clauses contractuelles types de la Commission européenne pour Supabase, cadre de protection des données UE-États-Unis (Data Privacy Framework) et clauses contractuelles types pour GitHub.</p>')
 +d('Combien de temps','<ul>'
   '<li><b>Compte, parties, messages, relevés</b> : tant que le compte existe. Le bouton <b>Supprimer mon compte</b> (dans « Mon compte ») les efface immédiatement et définitivement.</li>'
   '<li><b>Copies de sauvegarde</b> : 30 jours au plus, puis elles s\'effacent.</li>'
   '<li><b>Partie jouée sans compte</b> : elle reste dans le téléphone et n\'est pas envoyée.</li>'
   '</ul><p>Les emplacements de départs et de drapeaux déjà validés restent dans les cartes après la suppression du compte, sans lien avec vous.</p>')
 +d('Vos droits',
   f'<p>Vous pouvez à tout moment consulter, corriger, récupérer ou effacer vos données, en limiter l\'usage ou vous y opposer, en écrivant à <a href="mailto:{MAIL}">{MAIL}</a>. La réponse arrive sous un mois. Si elle ne vous satisfait pas, vous pouvez saisir la <a href="https://www.cnil.fr/fr/plaintes" rel="noopener">CNIL</a>.</p>'))

# ------------------------------------------------------------------ Conditions
cond=page('conditions.html','Conditions','Conditions d\'utilisation',
 '<p class="sub">Les règles du jeu de Tee Line, en clair. Utiliser l\'app, c\'est les accepter.</p>'
 +d('Le service',
   '<p>Tee Line affiche la carte de parcours de golf, la distance au drapeau avec le GPS du téléphone, et garde vos parties. L\'app est éditée par '+esc(QUI)+'. Elle est gratuite et s\'utilise sans compte.</p>',True)
 +d('Le compte',
   '<p>Le compte est facultatif. Il sert à garder vos parties et vos statistiques d\'un appareil à l\'autre. Il se crée avec une adresse email qui est la vôtre. Un compte est personnel.</p>'
   '<p>Si vous avez moins de 15 ans, demandez l\'accord d\'un parent avant de créer un compte.</p>'
   '<p>Vous pouvez supprimer votre compte à tout moment, dans « Mon compte ». L\'éditeur peut fermer un compte utilisé pour nuire au service ou aux autres joueurs.</p>')
 +d('Sur le parcours',
   '<p>Les cartes, les distances, le relief et le vent sont donnés à titre indicatif. Ils dépendent des données disponibles et de la précision du GPS (souvent 3 à 10 mètres). Les repères du club, ses règles locales et les consignes de sécurité priment toujours.</p>'
   '<p>Regardez autour de vous avant de jouer : l\'app ne voit ni les autres joueurs, ni les travaux, ni l\'orage.</p>'
   '<p>En compétition, vérifiez que l\'usage d\'un appareil de mesure est autorisé par le règlement.</p>')
 +d('Vos contributions',
   '<p>Quand vous signalez une erreur ou envoyez un relevé de départ ou de drapeau, vous acceptez qu\'il serve à corriger les cartes et qu\'il soit publié avec elles sous la licence ouverte ODbL (voir les <a href="credits.html">Crédits</a>). Envoyez seulement des relevés que vous avez faits vous-même.</p>')
 +d('Ce qui n\'est pas permis',
   '<p>Chercher à accéder aux données d\'autres joueurs, perturber le service, ou envoyer de faux relevés.</p>'
   '<p>Le code et les fichiers de parcours, eux, sont libres : leurs licences sont dans les <a href="credits.html">Crédits</a>.</p>')
 +d('Disponibilité et responsabilité',
   '<p>Tee Line est fournie telle quelle. L\'éditeur fait de son mieux pour qu\'elle soit juste et disponible, sans pouvoir le garantir : une carte peut contenir une erreur, le service peut s\'interrompre, changer ou s\'arrêter.</p>'
   '<p>L\'éditeur ne peut pas être tenu responsable d\'un score, d\'une balle perdue ou d\'un dommage lié à une distance ou une carte inexacte. Rien dans ces conditions ne retire les droits que la loi vous donne.</p>')
 +d('Changements',
   '<p>Ces conditions peuvent évoluer avec l\'app. La date de mise à jour est en bas de page. Si un changement est important, il est annoncé dans l\'app.</p>')
 +d('Droit applicable',
   '<p>Ces conditions suivent le droit français. En cas de désaccord, écrivez d\'abord au contact ci-dessous : la plupart des problèmes se règlent ainsi. À défaut, les tribunaux français sont compétents, dans le respect des règles qui protègent les consommateurs.</p>'))

for nom,txt in (('credits.html',credits),('mentions-legales.html',mentions),('confidentialite.html',conf),('conditions.html',cond)):
    open(ROOT+nom,'w',encoding='utf-8').write(txt)
    assert txt.count('href="fonts/fonts.css"')==1
    open(ROOT+'beta/'+nom,'w',encoding='utf-8').write(txt.replace('href="fonts/fonts.css"','href="../fonts/fonts.css"'))
    print(nom,len(txt),'octets')
