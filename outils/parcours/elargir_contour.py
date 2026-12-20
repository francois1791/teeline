"""Élargit le contour d'un parcours pour que tous les trous soient dans la carte.

Usage : python3 outils/parcours/elargir_contour.py data-<id>.json [--eau fichier.osm:way,way...] [--marge 45]

Le contour d'OpenStreetMap est parfois trop serré : des départs, des bouts de trou ou un lac
au milieu du parcours tombent dehors. Or la carte n'est dessinée que dans le contour, et l'app
dit « Vous êtes hors du golf » en dehors. On ajoute donc au contour :
  - un couloir de <marge> mètres autour de chaque ligne de jeu,
  - 12 m autour des greens, départs, fairways et bunkers, 25 m autour des repères de départ,
  - avec --eau, les plans d'eau donnés (ajoutés aussi comme surfaces d'eau).
Le tout reste dans l'emprise (ext) du fichier. Après ça, refaire la carte : outils/lidar/prep_carte.py.
"""
import sys, json, xml.etree.ElementTree as ET
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union


def poly(p):
    g = Polygon(p)
    return g if g.is_valid else g.buffer(0)


def main():
    a = sys.argv[1:]
    path = a[0]; marge = 45.0; eau = None
    if '--marge' in a: marge = float(a[a.index('--marge') + 1])
    if '--eau' in a: eau = a[a.index('--eau') + 1]
    D = json.load(open(path)); P = D['proj']; x0, z0, x1, z1 = D['ext']
    anciens = [x for x in D['areas'] if x['k'] == 'course']
    C = unary_union([poly(x['p']) for x in anciens])
    plus = [LineString(h['p']).buffer(marge) for h in D['holes']]
    plus += [poly(x['p']).buffer(12) for x in D['areas'] if x['k'] in ('green', 'tee', 'fairway', 'bunker') and len(x['p']) >= 3]
    plus += [Point(t['p']).buffer(25) for t in D.get('tees', [])]
    if eau:
        f, ids = eau.split(':'); r = ET.parse(f).getroot()
        nd = {n.get('id'): ((float(n.get('lon')) - P['lon0']) * P['mx'], -(float(n.get('lat')) - P['lat0']) * P['my']) for n in r.findall('node')}
        deja = {str(x.get('id')) for x in D['areas']}
        for w in r.findall('way'):
            if w.get('id') not in ids.split(','): continue
            pts = [nd[x.get('ref')] for x in w.findall('nd') if x.get('ref') in nd]
            if len(pts) < 4: continue
            g = poly(pts).intersection(box(x0 + 1, z0 + 1, x1 - 1, z1 - 1))
            for q in (g.geoms if hasattr(g, 'geoms') else [g]):
                if q.is_empty or q.area < 50: continue
                if w.get('id') not in deja:
                    D['areas'].append(dict(k='water', p=[[round(x, 1), round(z, 1)] for x, z in list(q.exterior.coords)[:-1]], id=w.get('id')))
                plus.append(q.buffer(4))
    N = unary_union([C] + plus).buffer(10).buffer(-10).intersection(box(x0 + 1, z0 + 1, x1 - 1, z1 - 1)).simplify(0.8)
    parts = [g for g in (N.geoms if hasattr(N, 'geoms') else [N]) if g.area > 400]
    parts.sort(key=lambda g: -g.area)
    neufs = [dict(k='course', p=[[round(x, 1), round(z, 1)] for x, z in list(g.exterior.coords)[:-1]], id=(anciens[0].get('id') if anciens else None)) for g in parts]
    D['areas'] = neufs + [x for x in D['areas'] if x['k'] != 'course']
    json.dump(D, open(path, 'w'), separators=(',', ':'))
    dehors = sum(LineString(h['p']).difference(unary_union(parts)).length for h in D['holes'])
    print(f"{path} : contour {C.area / 1e4:.1f} ha -> {sum(g.area for g in parts) / 1e4:.1f} ha, {len(anciens)} -> {len(parts)} morceau(x), ligne de jeu hors contour : {dehors:.0f} m")


if __name__ == '__main__':
    main()
