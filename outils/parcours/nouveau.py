#!/usr/bin/env python3
"""Fabrique un parcours de bout en bout, d'après sa fiche (outils/parcours/fiches/<id>.json) et sa carte de score (cartes/<id>.json).

    python3 outils/parcours/nouveau.py <id> [--provisoire] [--sans-lidar] [--sans-brancher]

Étapes (chacune réécrit ses fichiers, on peut relancer sans risque) :
  1. tracé          prep_course.py : OpenStreetMap + carte de score -> data-<id>.json, traces/<id>.svg
  2. retouches      retouches.py, si outils/parcours/retouches/<id>.json existe (ce qui manque dans OpenStreetMap, tracé d'après la photo IGN)
  3. repères        rattacher_reperes.py, quand OpenStreetMap a des repères de départ par couleur
  4. contour        elargir_contour.py : tous les trous dans la carte
  5. relief         fetch_lidar.py (MNT et MNH LiDAR HD de l'IGN, gardés dans l'atelier) puis prep_carte.py -> lidar/<id>/
  6. branchement    brancher.py : le parcours entre dans la bêta (COURSES, tailles, parcours.js, statistiques.js, vip.js)

--provisoire : pas encore de carte de score. Le par vient d'OpenStreetMap ou de la longueur du trou, les longueurs sont celles
des lignes de jeu. Sert à préparer le tracé et le relief en attendant la carte du club ; rien n'est branché dans l'app.

L'atelier ($TEE_ATELIER, /home/user/w par défaut) garde hors du dépôt les fichiers .osm (osm/), le relief brut (raw/) et les
fichiers de travail (new/)."""
import sys, os, json, math, shutil, subprocess, xml.etree.ElementTree as ET

ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.normpath(ICI + '/../..')
ATELIER = os.environ.get('TEE_ATELIER', '/home/user/w')
sys.path.insert(0, ICI); sys.path.insert(0, RAC + '/outils/lidar')


def lire_fiche(cid):
    return json.load(open(f'{ICI}/fiches/{cid}.json', encoding='utf-8'))


def chemin_osm(F):
    f = F['osm']['fichier']
    return f if os.path.isabs(f) else f'{ATELIER}/osm/{f}'


def carte_provisoire(F):
    """Une carte de travail tirée d'OpenStreetMap : par écrit sur le trou, sinon déduit de la longueur de la ligne."""
    import prep_course
    r = ET.parse(chemin_osm(F)).getroot()
    nd = {n.get('id'): (float(n.get('lon')), float(n.get('lat'))) for n in r.findall('node')}
    def longueur(w):
        p = [nd[x.get('ref')] for x in w.findall('nd') if x.get('ref') in nd]; lat = math.radians(p[0][1])
        return sum(math.hypot((b[0] - a[0]) * 111320 * math.cos(lat), (b[1] - a[1]) * 110574) for a, b in zip(p, p[1:]))
    ways = {w.get('id'): w for w in r.findall('way')}; tg = lambda w: {t.get('k'): t.get('v') for t in w.findall('tag')}
    trous = {}
    if F.get('trous'):
        for n, ws in F['trous'].items():
            ws = ws if isinstance(ws, list) else [ws]; w = ways[str(ws[0]).lstrip('-')]
            trous[int(n)] = (tg(w), sum(longueur(ways[str(x).lstrip('-')]) for x in ws))
    else:
        for w in ways.values():
            t = tg(w)
            if t.get('golf') != 'hole' or not str(t.get('ref', '')).isdigit(): continue
            if F.get('nom_trous') and not (t.get('name') or '').startswith(F['nom_trous']): continue
            if F.get('sauf_nom_trous') and (t.get('name') or '').startswith(F['sauf_nom_trous']): continue
            if F.get('parcours_osm') and (t.get('golf:course:name') or t.get('golf:course') or t.get('course') or '') != F['parcours_osm']: continue
            trous.setdefault(int(t['ref']), (t, longueur(w)))
    card = {}
    for n in sorted(trous):
        t, L = trous[n]; L = int(round(L))
        par = int(t['par']) if str(t.get('par', '')).isdigit() else (3 if L <= 225 else 4 if L <= 430 else 5)
        card[n] = (par, n, L, L, L, L)
    return card


def etape(titre):
    print(f'\n--- {titre}', flush=True)


def main():
    a = sys.argv[1:]; cid = a[0]; prov = '--provisoire' in a
    F = lire_fiche(cid); os.makedirs(f'{ATELIER}/new', exist_ok=True); os.makedirs(f'{ATELIER}/raw', exist_ok=True); os.chdir(ATELIER)
    import prep_course
    data = f'{RAC}/data-{cid}.json'
    etape('1. tracé')
    if prov:
        C = dict(osm=chemin_osm(F), src='provisoire', card=carte_provisoire(F), cols=['white', 'yellow', 'blue', 'red'], departs='aires')
        for k in ('way', 'rel'):
            if F['osm'].get(k): C[k] = str(F['osm'][k])
        for x, y in (('nom_trous', 'name'), ('sauf_nom_trous', 'name_not'), ('trous', 'trous'), ('parcours_osm', 'course_name'), ('hors_contour', 'hors_contour')):
            if F.get(x): C[y] = F[x]
        prep_course.run(cid, C, chemin_osm(F), OUT=f'{ATELIER}/new'); data = f'{ATELIER}/new/data-{cid}.json'
    else:
        C = prep_course.fiche(cid)
        prep_course.run(cid, C, chemin_osm(F), OUT=f'{ATELIER}/new')
        shutil.copy(f'{ATELIER}/new/data-{cid}.json', data); shutil.copy(f'{ATELIER}/new/{cid}.svg', f'{RAC}/traces/{cid}.svg')
        cols = ','.join(C['cols'])
        if os.path.exists(f'{ICI}/retouches/{cid}.json'):
            etape('2. retouches'); subprocess.run([sys.executable, f'{ICI}/retouches.py', cid], check=True)
        r = ET.parse(chemin_osm(F)).getroot()
        colores = sum(1 for n in r.findall('node') if any(t.get('k') == 'golf' and t.get('v') == 'tee' for t in n.findall('tag')) and any(t.get('k') == 'tee' for t in n.findall('tag')))
        if colores >= 9 and not F.get('sans_rattacher'):
            etape(f'3. repères ({colores} repères de couleur dans OpenStreetMap)')
            subprocess.run([sys.executable, f'{ICI}/rattacher_reperes.py', data, cols, '--osm', chemin_osm(F)], check=True)
            if os.path.exists(f'{ICI}/retouches/{cid}.json'):   # les repères retouchés à la main passent après ceux d'OpenStreetMap
                subprocess.run([sys.executable, f'{ICI}/retouches.py', cid], check=True)
        etape('4. contour')
        subprocess.run([sys.executable, f'{ICI}/elargir_contour.py', data, '--marge', str(F.get('marge', 15))] + (['--eau', F['eau']] if F.get('eau') else []), check=True)
    if '--sans-lidar' not in a:
        import sources; S = sources.SOURCES.get(F.get('relief'), sources.IGN)
        etape('5. relief : ' + S['court'])
        __import__(S['module']).fetch(data, cid, out=f'{ATELIER}/raw')
        if not prov:
            import prep_carte
            prep_carte.build(data, cid, f'{RAC}/lidar/{cid}')
    if not prov and '--sans-brancher' not in a:
        etape('6. branchement dans la bêta')
        subprocess.run([sys.executable, f'{ICI}/brancher.py', cid], check=True)


if __name__ == '__main__':
    main()
