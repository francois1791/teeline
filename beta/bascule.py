#!/usr/bin/env python3
"""Bascule : la bêta (dossier beta/) devient l'app principale (teeline.eu/app, à la racine du dépôt).

On travaille dans beta/, on essaie avec Tee Line β, puis on lance ce script depuis la racine du dépôt :
    python3 beta/bascule.py
Il copie les fichiers de l'app à la racine en remplaçant les chemins « ../ » de la bêta, donne à l'app
principale son nom (Tee Line, sans β) et monte la version du cache (golf-phare-vNN dans sw.js) pour que
les iPhone où l'app est installée reçoivent la mise à jour. beta/ reste tel quel : c'est le canal d'essai.
L'index.html de la racine et le dossier vitrine/ sont LA VITRINE de teeline.eu, choisie par François le 23 décembre 2026 :
ce script n'y touche jamais. L'index.html de la bêta s'écrit sous le nom app.html.
Rien n'est envoyé sur GitHub : on relit, on essaie, puis on fait le commit.
"""
import os, re, shutil, sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)

# la page de l'app change de nom à la racine : index.html y est la vitrine
NOMS = {'index.html': 'app.html'}


def vers(f):
    return os.path.join(RACINE, NOMS.get(f, f))

# fichiers de l'app copiés tels quels, puis corrigés ci-dessous
# fonds de la carte de partie : f l'image, d ce qui passe devant le score, a le soleil ou le drapeau (cartepartie.js)
CARTES = [f'img/cartes/{q}{n}.webp' for n in range(1, 9) for q in ('fda' if n in (1, 2, 5, 7, 8) else 'fd')]
STYLES = ['sauge', 'carnet', 'lisere', 'talus']  # vignettes des quatre styles de la carte
APP = ['index.html', 'clubs.js', 'compte.js', 'fil.js', 'pouce.js', 'petitecarte.js', 'config.js', 'confidentialite.html', 'credits.html', 'mentions-legales.html',
       'conditions.html', 'membre.js', 'courbe.js', 'mesparties.js', 'cartepartie.js', 'exemple.js', 'nav.js', 'ouverture.js', 'langue.js', 'langues/en.js', 'langues/de.js', 'langues/es.js', 'langues/it.js',
       'annonce.js', 'empreinte.js', 'catalogue.js', 'parcours.js', 'parties.js', 'statistiques.js', 'vip.js', 'carte.js', 'styles.js', 'fichiers.js', 'regles.js', 'decouvrir.js', 'decouvrir-scenes.js', 'decouvrir-toile.js', 'decouvrir-carte.js', 
       'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'] + [f'img/styles/{n}.jpg' for n in STYLES] + \
      [f'img/decouvrir/{n}.jpg' for n in ('style-sauge', 'style-carnet', 'style-lisere', 'style-talus')] + CARTES  # images de la page Découvrir, fonds de la carte de partie

# dans la bêta, les données, les tracés, les polices et les bibliothèques sont un cran plus haut
CHEMINS = {
    'index.html': [('href="../fonts/fonts.css"', 'href="fonts/fonts.css"'), ('"../vendor/', '"./vendor/'),
                   ("// Version beta : les données, les tracés, les polices et les bibliothèques restent à la racine du site (../). À retirer à la bascule.\n",
                    "// Les données, les tracés, les polices et les bibliothèques sont à la racine du site.\n"),
                   ("const RACINE='../';", "const RACINE='./';"),
                   # l'adresse de l'app est discrète : la vitrine seule se trouve dans les moteurs de recherche
                   ('<title>Tee Line β</title>', '<title>Tee Line</title>\n<meta name="robots" content="noindex">'),
                   ('<meta name="apple-mobile-web-app-title" content="Tee Line β">', '<meta name="apple-mobile-web-app-title" content="Tee Line">')],
    'catalogue.js': [("const RACINE='../',", "const RACINE='./',")],
    'compte.js': [("import('../vendor/supabase.js')", "import('./vendor/supabase.js')")],
    'vip.js': [("// Version beta : les données restent à la racine du site. À retirer à la bascule.\n", "// Les données sont à la racine du site.\n"),
               ("const RACINE='../';", "const RACINE='./';")],
    'statistiques.js': [("// Version beta : les données restent à la racine du site. À retirer à la bascule.\n", "// Les données sont à la racine du site.\n"),
                        ("const RACINE='../';", "const RACINE='./';")],
    'confidentialite.html': [('href="../fonts/fonts.css"', 'href="fonts/fonts.css"')],
    'credits.html': [('href="../fonts/fonts.css"', 'href="fonts/fonts.css"')],
    'mentions-legales.html': [('href="../fonts/fonts.css"', 'href="fonts/fonts.css"')],
    'conditions.html': [('href="../fonts/fonts.css"', 'href="fonts/fonts.css"')],
}

# ce que le service worker de l'app principale garde pour jouer sans réseau sur le parcours
POLICES = ['IBMPlexMono-500', 'IBMPlexMono-600', 'IBMPlexSansCondensed-500', 'IBMPlexSansCondensed-600', 'IBMPlexSansCondensed-700', 'Newsreader-500', 'Newsreader-600']
CACHE = ['app.html', 'nav.js', 'ouverture.js', 'langue.js', 'langues/en.js', 'langues/de.js', 'langues/es.js', 'langues/it.js', 'compte.js', 'fil.js', 'pouce.js', 'petitecarte.js', 'clubs.js', 'parties.js', 'membre.js', 'courbe.js', 'mesparties.js', 'cartepartie.js', 'exemple.js', 'statistiques.js', 'vip.js',
         'annonce.js', 'empreinte.js', 'catalogue.js', 'catalogue.json', 'parcours.js', 'vendor/supabase.js', 'config.js', 'confidentialite.html', 'credits.html', 'mentions-legales.html', 'conditions.html',
         'fonts/fonts.css'] + [f'fonts/{p}.woff2' for p in POLICES] + \
        ['data.json', 'data-imperatrice.json', 'data-ilbarritz.json', 'data-chiberta.json',
         'vendor/three.module.min.js', 'vendor/OrbitControls.js', 'vendor/BufferGeometryUtils.js',
         'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png', 'carte.js', 'styles.js', 'fichiers.js', 'regles.js', 'decouvrir.js', 'decouvrir-scenes.js', 'decouvrir-toile.js', 'decouvrir-carte.js'] + \
        [f'img/styles/{n}.jpg' for n in STYLES] + \
        [f'img/decouvrir/{n}.jpg' for n in ('style-sauge', 'style-carnet', 'style-lisere', 'style-talus')] + CARTES + \
        [f'lidar/phare/{f}' for f in ('relief.bin', 'contours.json', 'canopy_vec.json', 'ao.png', 'labels.json', 'bunkers.json', 'hachures.json', 'trace.json')]


def main():
    for f in APP:
        os.makedirs(os.path.dirname(vers(f)), exist_ok=True)
        shutil.copyfile(os.path.join(ICI, f), vers(f))
    for f, regles in CHEMINS.items():
        p = vers(f); s = open(p, encoding='utf-8').read()
        for avant, apres in regles:
            if avant not in s:
                sys.exit(f'Arrêt : « {avant[:60]} » introuvable dans {f}. La bêta a changé : mettre ce script à jour.')
            s = s.replace(avant, apres)
        open(p, 'w', encoding='utf-8').write(s)
    for f in APP:
        # « ../version.txt » reste : compte.js ne le lit que depuis la bêta (dans l'app iPhone d'essai)
        if f.endswith(('.html', '.js')) and '../' in open(vers(f), encoding='utf-8').read().replace("'../version.txt'", ''):
            sys.exit(f'Arrêt : il reste un chemin « ../ » dans {f}.')
    # le manifeste : celui de la bêta, avec le nom de l'app principale
    m = open(os.path.join(ICI, 'manifest.webmanifest'), encoding='utf-8').read().replace('Tee Line β', 'Tee Line')
    # « id » garde l'identité des apps déjà installées, qui s'ouvraient à la racine
    m = m.replace('"start_url":"./"', '"id":"/","start_url":"app.html"')
    if '"start_url":"app.html"' not in m:
        sys.exit('Arrêt : le manifeste de la bêta a changé, l\'app installée ouvrirait la vitrine. Mettre ce script à jour.')
    open(os.path.join(RACINE, 'manifest.webmanifest'), 'w', encoding='utf-8').write(m)
    # le service worker : version du cache + 1, liste des fichiers à garder hors ligne
    manque = [f for f in CACHE if not os.path.exists(os.path.join(RACINE, f))]
    if manque:
        sys.exit('Arrêt : fichiers absents de la racine : ' + ', '.join(manque))
    p = os.path.join(RACINE, 'sw.js'); s = open(p, encoding='utf-8').read()
    v = int(re.search(r"const C='golf-phare-v(\d+)'", s).group(1)) + 1
    debut = s.index("const C='golf-phare-v"); fin = s.index('\n', s.index('const PARC=')) + 1  # tout le reste (la vitrine, l'app) est gardé tel quel
    items = []
    for f in CACHE:
        if f.startswith('fonts/') and f.endswith('.woff2'):
            continue  # les polices passent par FONTS
        items.append(f"'{f}'")
        if f == 'fonts/fonts.css':
            items.append('...FONTS')
    polices = ','.join(f"'{p}'" for p in POLICES)
    tete = (f"const C='golf-phare-v{v}';\n"
            f"const FONTS=[{polices}].map(f=>`fonts/${{f}}.woff2`);\n"
            f"const FILES=[{','.join(items)}];\n"
            # sans cette ligne, l'app principale ne garde plus rien pour le mode avion (oubliée le 22 décembre, lot 124)
            "// les parcours ouverts, gardés à part, sans numéro de version : une mise à jour de l'app ne les efface pas du téléphone\n"
            "const PARC='tee-parcours',parcours=/\\/(data[^/]*\\.json|lidar\\/.+)$/;\n")
    open(p, 'w', encoding='utf-8').write(s[:debut] + tete + s[fin:])
    print(f'Bascule prête : app principale = bêta, cache golf-phare-v{v}. Relire, essayer, puis commit.')


if __name__ == '__main__':
    main()
