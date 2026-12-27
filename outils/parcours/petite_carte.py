#!/usr/bin/env python3
"""La petite carte d'un golf, celle que l'accueil trace sur la feuille vide (beta/petitecarte.js, lot 171).

    python3 outils/parcours/petite_carte.py <id> [<id> ...]    écrit lidar/<id>/trace.json
    python3 outils/parcours/petite_carte.py --tous             les refait toutes (moins d'une minute)

À lancer pour chaque nouveau parcours, et quand ses fairways, ses greens, son eau ou ses lignes de jeu changent.

Le golf y est réduit à ses fairways, ses greens et son eau, en mètres, contours lissés : environ 15 Ko (5 compressés) au lieu de
500 à 1 500 pour la vraie carte. Une forme par trou, qui commence au bout du départ : le trait y entre par là et en sort au green.
    t : un objet par trou, dans l'ordre du jeu
        l : sa ligne de jeu ; f : ses fairways, {p : contour, m : indice du bout côté green} ; g : son green, pareil, ou null
    w : l'eau, {p : contour, b : [[début, nombre], …] les morceaux de contour qui sont une vraie rive (absent : tout le tour)}

Ce qui est arrangé pour rester lisible sur un téléphone, et qu'on ne trouve donc pas dans la vraie carte :
  - un fairway commun à plusieurs trous est partagé à mi-chemin entre leurs lignes de jeu, avec un petit jour ;
  - les miettes de fairway et les fossés disparaissent ; un fleuve ou la mer s'arrête à environ 85 m du golf ;
  - un golf dont les données donnent des fairways de plus de 65 m de large (Saint-Léon-Rot) les voit ramenés à 40 m ;
  - un golf sans aucun fairway dans ses données (les deux de La Boulie) montre ses lignes de jeu à la place ;
  - un golf en deux morceaux séparés de plus de 600 m (Souraïde) les voit rapprochés à 250 m.
"""
import json, math, os, sys
import numpy as np
from shapely.affinity import translate
from shapely.geometry import LineString, MultiPoint, Point, Polygon
from shapely.ops import nearest_points, unary_union, voronoi_diagram
from shapely.strtree import STRtree

RAC = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
JOUR = 7                  # le jour entre deux trous qui se partagent un fairway (m)
FAIRWAY, GREEN, EAU = 13.0, 3.0, 9.0   # force du lissage de chaque sorte de contour (m)
LARGE, ETROIT = 65, 20    # au-delà de cette largeur moyenne, un fairway est ramené à cette distance de sa ligne de jeu
ECART, RESTE = 600, 250   # deux morceaux de golf plus éloignés que ECART sont ramenés à RESTE


def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]


def poly(a):
    trous = a.get('h') if isinstance(a.get('h'), list) else []
    p = Polygon(a['p'], [r for r in trous if isinstance(r, list) and len(r) > 2])
    return p if p.is_valid else p.buffer(0)


def arrondi(P, dixieme=False):
    return [[round(float(x), 1), round(float(y), 1)] if dixieme else [round(float(x)), round(float(y))] for x, y in P]


def lisser(anneau, sigma, pas):
    """Le contour rééchantillonné puis adouci le long de lui-même, sans rétrécir les grandes formes."""
    L = LineString(anneau); m = max(48, int(L.length / 1.5))
    P = np.array([L.interpolate(i / m, normalized=True).coords[0] for i in range(m)])
    f = np.exp(-2 * (math.pi * np.fft.fftfreq(m) * sigma / (L.length / m)) ** 2); f = f * (2 - f)
    z = np.fft.ifft(np.fft.fft(P[:, 0] + 1j * P[:, 1]) * f); n = max(9, int(round(L.length / pas)))
    L = LineString([(c.real, c.imag) for c in [*z, z[0]]])
    return np.array([L.interpolate(i / n, normalized=True).coords[0] for i in range(n)])


def partager(P, lignes, trous):
    """Un fairway commun à plusieurs trous : chacun garde ce qui est le plus près de sa ligne de jeu, avec un petit jour entre eux."""
    pts, qui = [], []
    for t in trous:
        n = int(lignes[t].length / 8) + 1
        for i in range(n + 1): pts.append(lignes[t].interpolate(i / n, normalized=True)); qui.append(t)
    V = list(voronoi_diagram(MultiPoint(pts), envelope=P.buffer(400)).geoms); A = STRtree(V); part = {t: [] for t in trous}
    for p, t in zip(pts, qui):
        for j in A.query(p):
            if V[j].distance(p) < 1e-6: part[t].append(V[j]); break
    C = {t: unary_union(part[t]) for t in trous}
    return {t: P.intersection(C[t]).difference(unary_union([C[u] for u in trous if u != t]).buffer(JOUR / 2)) for t in trous}


def tourner(P, L, dixieme=False):
    """Le contour commence au bout le plus proche du départ ; m est l'indice du bout côté green."""
    u = np.array([L.project(Point(p)) for p in P]); a, b = (np.array(L.interpolate(x).coords[0]) for x in (u.min(), u.max()))
    if np.hypot(*(b - a)) < 5:  # une forme posée tout au bout de la ligne de jeu : c'est la ligne qui dit d'où l'on vient
        s = L.project(Point(P.mean(0))); a, b = (np.array(L.interpolate(x).coords[0]) for x in (max(0, s - 20), max(20, s)))
    s = (P - P.mean(0)) @ (b - a); i = int(np.argmin(s))
    return {'p': arrondi(np.roll(P, -i, 0), dixieme), 'm': int(np.argmax(np.roll(s, -i)))}


def filet(L, green):
    """Un golf sans aucun fairway : la ligne de jeu elle-même, une forme si mince qu'elle se lit comme un trait."""
    if green is not None and L.intersects(green): L = LineString([L.coords[0], *L.coords[1:-1], nearest_points(green, Point(L.coords[-2]))[0]])
    n = max(4, int(L.length / 25)); g, d = (L.parallel_offset(.4, c) for c in ('left', 'right'))
    G, D = ([q.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)] for q in (g, d))
    if Point(D[0]).distance(Point(L.coords[0])) > 5: D.reverse()
    return {'p': arrondi(G + D[::-1], True), 'm': n}


def rapprocher(lignes, aires):
    """Un golf en morceaux très éloignés : les petits morceaux glissent vers le plus grand, avec tout ce qui les entoure."""
    M = sorted(polys(unary_union([L.buffer(ECART / 2) for L in lignes])), key=lambda g: -g.area)
    for m in M[1:]:
        ici = unary_union([L for L in lignes if m.contains(L)]); la = unary_union([L for L in lignes if not m.contains(L)])
        a, b = nearest_points(la, ici); k = RESTE / a.distance(b) - 1; dx, dy = k * (b.x - a.x), k * (b.y - a.y)
        lignes = [translate(L, dx, dy) if m.contains(L) else L for L in lignes]
        aires = {c: [translate(p, dx, dy) if p.distance(ici) < p.distance(la) else p for p in P] for c, P in aires.items()}
    return lignes, aires


def fairways(lignes, aires):
    """Les fairways de chaque trou, réunis, arrondis, sans leurs miettes, du départ au green."""
    part = [[] for _ in lignes]
    for P in aires['fairway']:
        s = {i: L.intersection(P).length for i, L in enumerate(lignes) if L.intersects(P)}
        t = [i for i in s if s[i] > 60 or s[i] > .25 * lignes[i].length]
        if not t and s and max(s.values()) > 15: t = [max(s, key=s.get)]
        if len(t) == 1: part[t[0]].append(P)
        elif t:
            for i, g in partager(P, lignes, t).items(): part[i].append(g)
    F = []
    for L, bouts in zip(lignes, part):
        fin = Point(L.coords[-1]); f = []
        for p in polys(unary_union(bouts).buffer(6).buffer(-14).buffer(8)) if bouts else []:  # réunit les morceaux, arrondit les pointes
            if p.area < 500 or p.distance(L) > 5: continue
            r = p.minimum_rotated_rectangle.exterior.coords; a, b = Point(r[0]).distance(Point(r[1])), Point(r[1]).distance(Point(r[2]))
            if max(a, b) / max(1, min(a, b)) < 1.6 and p.distance(fin) > 25: continue  # un carré d'herbe au milieu de nulle part n'est pas le fairway du trou
            f.append(p)
        g = max([p.area for p in f], default=0)
        F.append(sorted((p for p in f if p.area > .26 * g or p.distance(fin) < 10), key=lambda p: L.project(p.centroid)))
    toutes = [p for f in F for p in f]; aire = sum(p.area for p in toutes)
    if aire:
        def long(p): r = p.minimum_rotated_rectangle.exterior.coords; return max(Point(r[0]).distance(Point(r[1])), Point(r[1]).distance(Point(r[2])))
        if sum(p.area ** 2 / long(p) for p in toutes) / aire > LARGE:
            F = [[max(polys(p.intersection(L.buffer(ETROIT)).buffer(-8).buffer(8)), key=lambda q: q.area) for p in f] for L, f in zip(lignes, F)]
    return F


def eau(lignes, aires, F):
    """Les fossés disparaissent, les lacs restent entiers, un fleuve ou la mer s'arrête près du golf : là, seule la vraie rive est à l'encre."""
    axe = unary_union(lignes); pres = axe.buffer(60); x0, y0, x1, y1 = unary_union([Polygon(f['p']) for f in F] + [axe]).bounds; W = []
    for p in polys(unary_union(aires['water']).buffer(-4).buffer(4)) if aires['water'] else []:
        if p.area < 500 or not p.intersects(pres): continue
        a, b, c, d = p.bounds
        lac = p.area < 150000 and p.exterior.length < 2600 and b > y0 - 90 and d < y1 + 90 and a > x0 - 270 and c < x1 + 270
        for q in [p] if lac else [q for q in polys(p.intersection(axe.buffer(145).buffer(-60))) if q.area > 2500]:
            B = lisser(q.exterior.coords, EAU, 13); o = {'p': arrondi(B)}; W.append(o)
            if lac: continue
            v = [p.exterior.distance(Point(x)) < 9 for x in B]; n = len(v); o['b'] = []
            if all(v): del o['b']; continue
            d0 = v.index(False); i = 0
            while i < n:
                j = i
                while j < n and v[(d0 + j) % n]: j += 1
                if j - i > 6: o['b'].append([(d0 + i + 2) % n, j - i - 5])  # la rive s'arrête un peu avant le bout, sans crochet
                i = j + 1
    return W


def golf(cid):
    d = json.load(open(os.path.join(RAC, 'data.json' if cid == 'phare' else f'data-{cid}.json'), encoding='utf-8'))
    aires = {k: [poly(a) for a in d['areas'] if a['k'] == k] for k in ('fairway', 'green', 'water')}
    lignes, aires = rapprocher([LineString(h['p']) for h in d['holes']], aires); F = fairways(lignes, aires); sans = not any(F); T = []
    for L, f in zip(lignes, F):
        fin = Point(L.coords[-1]); g = min(aires['green'], key=lambda g: g.distance(fin), default=None)
        if g is not None and g.distance(fin) > 25: g = None
        T.append({'l': arrondi(L.coords), 'f': [filet(L, g)] if sans else [tourner(lisser(p.exterior.coords, FAIRWAY, 11), L) for p in f],
                  'g': None if g is None else tourner(lisser(g.exterior.coords, GREEN, 6), L, True)})
    return {'t': T, 'w': eau(lignes, aires, [f for t in T for f in t['f']])}


def ecrire(cid):
    o = golf(cid); s = json.dumps(o, separators=(',', ':'))
    for t in o['t']:
        for f in t['f'] + [t['g']] * (t['g'] is not None): assert 2 <= f['m'] <= len(f['p']) - 2, f'{cid} : une forme sans deux bouts'
    with open(os.path.join(RAC, 'lidar', cid, 'trace.json'), 'w') as f: f.write(s)
    return f"{cid} : {len(o['t'])} trous, fairways {''.join(str(len(t['f'])) for t in o['t'])}, greens {sum(t['g'] is not None for t in o['t'])}, eau {len(o['w'])}, {len(s) // 1000} Ko"


if __name__ == '__main__':
    ids = sys.argv[1:]
    if ids == ['--tous']:
        ids = ['phare'] + sorted(f[5:-5] for f in os.listdir(RAC) if f.startswith('data-') and f.endswith('.json'))
    if not ids: sys.exit(__doc__)
    from multiprocessing import Pool
    with Pool() as p:
        for ligne in p.imap(ecrire, ids): print(ligne, flush=True)
