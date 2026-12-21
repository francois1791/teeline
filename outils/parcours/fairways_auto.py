#!/usr/bin/env python3
"""fairways_auto.py <id> <trou> [<trou> ...] [--ecrire] : propose le fairway des trous que OpenStreetMap n'a pas dessiné.

Dans un couloir autour de la ligne de jeu, garde ce qui est de l'herbe tondue sur la photo IGN (BD ORTHO, 0,5 m) :
pas d'arbre ni de haie (LiDAR HD, hauteur du sursol < 0,4 m), vert franc, grain fin ; puis lisse la forme et garde le morceau
qui porte la ligne. Sans --ecrire, dessine les propositions dans $TEE_CONTROLE/fairways-<id>.jpg pour les regarder.
Avec --ecrire, les ajoute à outils/parcours/retouches/<id>.json (surfaces « fa-<trou> »), à relire ensuite sur les planches.
Avec --clair (ou sans relief dans l'atelier), pas de hauteur d'arbres : l'herbe la plus claire du couloir est le fairway, le rough est
plus sombre (golfs arrosés du Portugal).
Le relief brut doit être dans l'atelier ($TEE_ATELIER/raw, écrit par nouveau.py)."""
import sys, os, json, math, cv2, numpy as np
from shapely.geometry import LineString, Polygon, Point, MultiPolygon
from shapely.ops import unary_union
from pyproj import Transformer
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.normpath(ICI + '/../..'); sys.path.insert(0, RAC + '/outils/controle'); import photo
ATELIER = os.environ.get('TEE_ATELIER', '/home/user/w'); LARG = 24   # demi-largeur du couloir cherché autour de la ligne (m)
a = sys.argv[1:]; cid = a[0]; trous = [int(x) for x in a[1:] if x.isdigit()]; ecrire = '--ecrire' in a
D = photo.load(cid); x0, z0, x1, z1 = photo.bbox(D, 70); res = 0.5; raw = f'{photo.OUT}{cid}-raw05.jpg'
if os.path.exists(raw) and os.path.exists(raw + '.json') and json.load(open(raw + '.json')) == [x0, z0, x1, z1]: im = cv2.imread(raw)
else: im = photo.fetch(D, x0, z0, x1, z1, res, 'ign'); cv2.imwrite(raw, im, [cv2.IMWRITE_JPEG_QUALITY, 90]); json.dump([x0, z0, x1, z1], open(raw + '.json', 'w'))
Hh, Ww = im.shape[:2]
# hauteur du sursol (LiDAR) sur la grille de la photo
clair = '--clair' in a or not os.path.exists(f'{ATELIER}/raw/{cid}_mnh.f32')
M = dict(bb=[0, 0, 1, 1], W=1, H=1) if clair else json.load(open(f'{ATELIER}/raw/{cid}.json')); e0, n0, e1, n1 = M['bb']; mnh = np.zeros((1, 1), '<f4') if clair else np.fromfile(f'{ATELIER}/raw/{cid}_mnh.f32', '<f4').reshape(M['H'], M['W'])
P = D['proj']; T = Transformer.from_crs(4326, M.get('crs', 2154), always_xy=True)   # 2154 en France, UTM du Land en Allemagne
xs = x0 + (np.arange(Ww) + .5) * res; zs = z0 + (np.arange(Hh) + .5) * res
X, Z = np.meshgrid(xs, zs); E, N = T.transform(P['lon0'] + X / P['mx'], P['lat0'] - Z / P['my'])
ci = np.clip(((E - e0) * 2).astype(int), 0, M['W'] - 1); ri = np.clip(((n1 - N) * 2).astype(int), 0, M['H'] - 1)
haut = mnh[ri, ci]; haut[~np.isfinite(haut)] = 9
f = im.astype(np.float32); B, G, R = f[..., 0], f[..., 1], f[..., 2]
exg = 2 * G - R - B
gris = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); m1 = cv2.blur(gris, (7, 7)); grain = np.sqrt(np.maximum(cv2.blur(gris * gris, (7, 7)) - m1 * m1, 0))
herbe = (haut < 0.4) & (exg > 18) & (grain < 9)
if clair:
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB); lum = cv2.GaussianBlur(lab[..., 0], (0, 0), 2.5); vert = cv2.GaussianBlur(lab[..., 1], (0, 0), 2.5); herbe = (vert < 125) & (grain < 8) & (lum > 45)
autres = unary_union([Polygon(x['p']).buffer(0) for x in D['areas'] if x['k'] in ('green', 'bunker', 'water', 'tee') and len(x['p']) >= 3])
loc = lambda p: ((p[0] - x0) / res, (p[1] - z0) / res)
out = {}; vue = im.copy()
for n in trous:
    h = [h for h in D['holes'] if h['n'] == n][0]; L = LineString(h['p'])
    cour = L.buffer(LARG).difference(Point(h['p'][0]).buffer(110 if clair and L.length > 250 else 35)).difference(Point(h['p'][-1]).buffer(18))
    mk = np.zeros((Hh, Ww), np.uint8); cv2.fillPoly(mk, [np.array([loc(p) for p in cour.exterior.coords], np.int32)], 1)
    m = (herbe & (mk > 0)).astype(np.uint8)
    if clair:  # seuil d'Otsu entre rough et fairway, pris sur l'herbe à moins de 24 m de la ligne
        v = lum[m > 0]; s, _ = cv2.threshold(v.reshape(-1, 1), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU); m &= (lum > s - 1).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    polys = [Polygon([(x0 + (q[0][0] + .5) * res, z0 + (q[0][1] + .5) * res) for q in c]) for c in cs if len(c) >= 4]
    polys = [p.buffer(0) for p in polys if p.area > 300 and p.buffer(0).intersection(L).length > 20]
    if not polys: print(n, 'rien trouvé'); continue
    a1, a2 = (9, 16) if clair else (4, 9)
    g = unary_union(polys).buffer(a1, join_style=1).buffer(-a2, join_style=1).buffer(a2 - a1, join_style=1)   # bords lissés, langues fines retirées
    g = g.intersection(L.buffer(LARG)).difference(autres.buffer(1.5)).simplify(0.8)
    g = max(g.geoms, key=lambda q: q.area) if isinstance(g, MultiPolygon) else g
    if g.is_empty: print(n, 'rien trouvé'); continue
    cover = g.intersection(L).length / L.length
    print(f'trou {n} : fairway {round(g.area)} m², sur {round(100 * cover)} % de la ligne, {len(g.exterior.coords)} points')
    out[n] = [[round(x, 1), round(z, 1)] for x, z in list(g.exterior.coords)[:-1]]
    cv2.polylines(vue, [np.array([loc(p) for p in out[n]], np.int32)], True, (60, 255, 60), 2)
    cv2.polylines(vue, [np.array([loc(p) for p in h['p']], np.int32)], False, (0, 140, 255), 2)
if out:
    allp = [p for v in out.values() for p in v]; u0 = int(min(loc(p)[0] for p in allp)) - 80; v0 = int(min(loc(p)[1] for p in allp)) - 80
    u1 = int(max(loc(p)[0] for p in allp)) + 80; v1 = int(max(loc(p)[1] for p in allp)) + 80
    crop = vue[max(0, v0):v1, max(0, u0):u1]; k = min(1.0, 1800 / max(crop.shape[:2])); crop = cv2.resize(crop, None, fx=k, fy=k)
    cv2.imwrite(f'{photo.SOR}fairways-{cid}.jpg', crop, [cv2.IMWRITE_JPEG_QUALITY, 85]); print(f'{photo.SOR}fairways-{cid}.jpg')
if ecrire and out:
    q = f'{ICI}/retouches/{cid}.json'; S = json.load(open(q)) if os.path.exists(q) else {}
    S.setdefault('areas', []); S['areas'] = [x for x in S['areas'] if not (x['id'].startswith('fa-') and int(x['id'][3:]) in out)]
    S['areas'] += [dict(id=f'fa-{n}', k='fairway', p=p) for n, p in out.items()]
    note = "Fairways absents d'OpenStreetMap (trous " + ', '.join(str(n) for n in sorted(out)) + ") : herbe tondue repérée sur la photo IGN (BD ORTHO) et le LiDAR HD, formes relues sur les planches."
    S['note'] = (S.get('note', '') + ' ' + note).strip() if note not in S.get('note', '') else S['note']
    json.dump(S, open(q, 'w'), ensure_ascii=False, indent=1); print('écrit', q)
