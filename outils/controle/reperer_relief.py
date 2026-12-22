"""reperer_relief.py <id> [creux_min] [--garder 0,2,5] : repère les bunkers sur le relief seul (cuvettes nettes de 12 à 450 m² près des greens et des fairways).

Sert aux pays sans photo aérienne libre (Suède, Angleterre). Une cuvette = l'endroit où le terrain passe sous sa « fermeture » (le trou
rebouché) de plus de creux_min mètres. Sortie au même format que reperer_bunkers.py : $TEE_CONTROLE/bk/<id>.json + <id>-raw.png, à trier à
l'œil avec planche_bunkers.py <id> ; puis --garder range les numéros choisis dans outils/parcours/retouches/<id>.json, au contour resserré.
Prend aussi des mares, des fossés et des creux naturels : le tri à l'œil est obligatoire."""
import sys, json, os
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ICI, ICI + '/../lidar']
import numpy as np, cv2, photo, fetch_mapterhorn as M
from shapely.geometry import Polygon
from shapely.ops import unary_union
BK = photo.SOR + 'bk/'; os.makedirs(BK, exist_ok=True)
a = sys.argv[1:]; garder = [int(v) for v in a[a.index('--garder') + 1].split(',')] if '--garder' in a else None
cid = a[0]; MINI = float(a[1]) if len(a) > 1 and a[1][0] != '-' else .3
RES = .4; D = photo.load(cid); x0, z0, x1, z1 = photo.bbox(D, 30)
W, H = int((x1 - x0) / RES), int((z1 - z0) / RES); PR = D['proj']
lo = lambda x: PR['lon0'] + x / PR['mx']; la = lambda z: PR['lat0'] - z / PR['my']
h = M.grille(la(z0 + H * RES), lo(x0), la(z0), lo(x0 + W * RES), W, H).astype(np.float32)
q = lambda k: [Polygon(a['p']).buffer(0) for a in D['areas'] if a['k'] == k and len(a['p']) > 2]
G, F, B, E, T = (unary_union(q(k)) for k in ('green', 'fairway', 'bunker', 'water', 'tee'))
zone = unary_union([G.buffer(30), F.buffer(15)]).difference(E.buffer(6)).difference(T.buffer(2)).difference(G.buffer(-2))
r = int(round(9 / RES)); el = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
creux = cv2.morphologyEx(h, cv2.MORPH_CLOSE, el) - h          # profondeur sous le trou rebouché
m = (creux > MINI * .6).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
L = []
for c in cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
    if len(c) < 8: continue
    p = Polygon([(x0 + u[0][0] * RES, z0 + u[0][1] * RES) for u in c]).buffer(0)
    if p.is_empty or p.geom_type != 'Polygon' or not 12 <= p.area <= 450 or not zone.contains(p.centroid) or p.intersects(B): continue
    k = np.zeros_like(m); cv2.drawContours(k, [c], -1, 1, -1); x, y, w, hh = cv2.boundingRect(c)
    s = slice(y, y + hh), slice(x, x + w); prof = float(creux[s][k[s] > 0].max())
    if prof < MINI or p.area / p.convex_hull.area < .72: continue
    s = p.buffer(.6).simplify(.35); L.append(dict(c=[round(p.centroid.x, 1), round(p.centroid.y, 1)], a=round(s.area), prof=round(prof, 2), p=[[round(a, 1), round(b, 1)] for a, b in list(s.exterior.coords)[:-1]]))
if garder is not None:
    f = f'{ICI}/../parcours/retouches/{cid}.json'; J = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    J['areas'] = [u for u in J.get('areas', []) if not u['id'].startswith('rr-')]
    for n in garder:   # contour resserré : la partie la plus creuse, sans la pente autour ; une cuvette double donne deux bunkers
        k = np.zeros_like(m); cv2.fillPoly(k, [np.array([[(x - x0) / RES, (z - z0) / RES] for x, z in L[n]['p']], np.int32)], 1)
        k &= (creux > max(.15, .35 * L[n]['prof'])).astype(np.uint8)
        for c in cv2.findContours(k, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
            if len(c) < 8: continue
            p = Polygon([(x0 + u[0][0] * RES, z0 + u[0][1] * RES) for u in c]).buffer(0)
            if p.geom_type != 'Polygon' or p.area < 10: continue
            p = p.buffer(1.2).buffer(-.8).simplify(.3); J['areas'].append(dict(id=f'rr-{round(p.centroid.x)}-{round(p.centroid.y)}', k='bunker', p=[[round(x, 1), round(z, 1)] for x, z in list(p.exterior.coords)[:-1]]))
    json.dump(J, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(cid, sum(u['id'].startswith('rr-') for u in J['areas']), 'bunkers gardés'); sys.exit()
json.dump(L, open(f'{BK}{cid}.json', 'w'))
gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=1 / (8 * RES)); gz = cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=1 / (8 * RES))
omb = np.clip(128 + 260 * (gx + gz), 0, 255).astype(np.uint8); cv2.imwrite(f'{BK}{cid}-raw.png', cv2.cvtColor(omb, cv2.COLOR_GRAY2BGR))
cr = [float(creux[int((b.centroid.y - z0) / RES), int((b.centroid.x - x0) / RES)]) for b in q('bunker')]
print(cid, len(L), 'cuvettes ;', len(cr), 'bunkers connus, dont', sum(v > MINI for v in cr), 'repérables ainsi')
