"""reperer_sable.py <id> : repère les bunkers par contraste, une tache claire et sans vert, entourée d'herbe, le long des trous.

Complète reperer_bunkers.py, qui manque le sable très blanc (Vale do Lobo) ou beige pâle. Mêmes sorties dans $TEE_CONTROLE/bk/ :
<id>.json, et <id>-vue-<k>.jpg, une vue numérotée par trou pour trier à l'œil. Avec --garder 1,2,5-9 et --graines "x,y x,y"
(points de la vue posés sur un bunker manqué) ou --traces "x,y x,y x,y; …" (contours à la main), range les bunkers dans outils/parcours/retouches/<id>.json et dessine <id>-final.jpg."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2, photo
from shapely.geometry import Polygon, LineString, Point
from shapely.ops import unary_union
RES = .3; BK = photo.SOR + 'bk/'


def suite(t): return {k for m in t.split(',') if m for k in (range(int(m.split('-')[0]), int(m.split('-')[-1]) + 1))}


def graine(im, x, y):
    """Contour du sable autour d'un point (pixels de l'image) : croissance de région, bornée à 30 m."""
    r = int(30 / RES); X0, Y0 = max(0, x - r), max(0, y - r); t = cv2.cvtColor(cv2.GaussianBlur(im[Y0:y + r, X0:x + r], (0, 0), 1), cv2.COLOR_BGR2LAB).astype(int)
    b = cv2.GaussianBlur(t[..., 0] - 4. * abs(t[..., 1] - 130), (0, 0), 2)[y - Y0 - 14:y - Y0 + 15, x - X0 - 14:x - X0 + 15]  # recale sur le sable le plus clair à moins de 4 m
    j, i = np.unravel_index(b.argmax(), b.shape); x, y = x - 14 + i, y - 14 + j
    c = np.median(t[y - Y0 - 2:y - Y0 + 3, x - X0 - 2:x - X0 + 3].reshape(-1, 3), 0); m = ((abs(t[..., 0] - c[0]) < 32) & (abs(t[..., 1] - c[1]) < 7) & (abs(t[..., 2] - c[2]) < 12)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))); n, L = cv2.connectedComponents(m); k = L[y - Y0, x - X0]
    if not k or (L == k).sum() * RES * RES > 1500: return None
    c = max(cv2.findContours((L == k).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); return c[:, 0] + [X0, Y0]


def ranger(cid, D, im, P, U, garde, graines, traces, k=.42):
    L = json.load(open(f'{BK}{cid}.json')); ok = [Polygon(q['p']) for i, q in enumerate(L) if i in garde] + [Polygon([U((x / k, y / k)) for x, y in t]) for t in traces]
    for x, y in graines:
        c = graine(im, int(x / k), int(y / k))
        if c is None or len(c) < 8: print('graine sans sable', x, y); continue
        ok.append(Polygon([U(p) for p in c]))
    F = []
    for q in ok:  # sans les queues, un peu élargi jusqu'au bord du sable, sans doublon
        q = q.buffer(0).buffer(-1.3).buffer(1.6).simplify(.4); q = max(q.geoms, key=lambda g: g.area) if hasattr(q, 'geoms') else q
        if q.is_empty or q.area < 9 or any(q.intersection(o).area > .3 * min(q.area, o.area) for o in F): continue
        F.append(q)
    f = photo.R + f'outils/parcours/retouches/{cid}.json'; J = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    J['areas'] = [a for a in J.get('areas', []) if not str(a['id']).startswith('sable-')] + [{'id': f'sable-{i}', 'k': 'bunker', 'p': [[round(x, 1), round(z, 1)] for x, z in q.exterior.coords[:-1]]} for i, q in enumerate(F, 1)]
    open(f, 'w', encoding='utf-8').write(json.dumps(J, ensure_ascii=False) + '\n')
    v = cv2.resize(im, None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA)
    for q in F: cv2.polylines(v, [np.array([[u * k for u in P(b)] for b in q.exterior.coords], np.int32)], True, (0, 0, 255), 1, cv2.LINE_AA)
    for h in D['holes']: cv2.putText(v, str(h['n']), tuple(int(u * k) for u in P(h['p'][-1])), 0, .8, (255, 255, 0), 2)
    cv2.imwrite(f'{BK}{cid}-final.jpg', v, [cv2.IMWRITE_JPEG_QUALITY, 85]); print(cid, len(F), 'bunkers rangés | aires', sorted(round(q.area) for q in F))


def main():
    cid = sys.argv[1]; D = photo.load(cid); os.makedirs(BK, exist_ok=True); x0, z0, x1, z1 = photo.bbox(D, 30)
    raw = f'{BK}{cid}-sable.png'
    im = cv2.imread(raw) if os.path.exists(raw) else photo.fetch(D, x0, z0, x1, z1, RES, 'ign')
    if not os.path.exists(raw): cv2.imwrite(raw, im)
    P = lambda p: ((p[0] - x0) / RES, (p[1] - z0) / RES); U = lambda q: [round(q[0] * RES + x0, 1), round(q[1] * RES + z0, 1)]
    lire = lambda o: sys.argv[sys.argv.index(o) + 1] if o in sys.argv else ''
    if '--garder' in sys.argv or '--graines' in sys.argv: return ranger(cid, D, im, P, U, suite(lire('--garder')), [tuple(map(int, g.split(','))) for g in lire('--graines').split()], [[tuple(map(float, p.split(','))) for p in t.split()] for t in lire('--traces').split(';') if t.strip()])
    lab = cv2.cvtColor(cv2.GaussianBlur(im, (0, 0), 1.2), cv2.COLOR_BGR2LAB); l, a = lab[..., 0], lab[..., 1]
    surf = lambda *k: unary_union([Polygon(s['p']).buffer(0) for s in D['areas'] if s['k'] in k and len(s['p']) > 2])
    zone = unary_union([LineString(h['p']).buffer(45) for h in D['holes']]); deja = surf('bunker').buffer(2); eau = surf('water'); vert = surf('green').buffer(-1)
    Z = np.zeros(l.shape, np.uint8)
    for g in getattr(zone, 'geoms', [zone]): cv2.fillPoly(Z, [np.array([P(p) for p in g.exterior.coords], np.int32)], 255)
    herbe = (a < 126) | (l < 95); clair = ((a >= 124) & (l > 122) & (Z > 0)).astype(np.uint8)
    clair = cv2.morphologyEx(clair, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    clair = cv2.morphologyEx(clair, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    L = []
    for c in cv2.findContours(clair, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        aire = cv2.contourArea(c) * RES * RES
        if not 18 <= aire <= 2500: continue
        X, Y, w, h = cv2.boundingRect(c); m = int(5 / RES); X0, Y0 = max(0, X - m), max(0, Y - m); t = np.zeros((h + 2 * m, w + 2 * m), np.uint8)
        cv2.drawContours(t, [c - [X0, Y0]], -1, 255, -1); an = cv2.dilate(t, np.ones((2 * int(3.5 / RES) + 1,) * 2, np.uint8)) - cv2.dilate(t, np.ones((2 * int(1.2 / RES) + 1,) * 2, np.uint8))
        H = herbe[Y0:Y0 + t.shape[0], X0:X0 + t.shape[1]]; an = an[:H.shape[0], :H.shape[1]] > 0; part = H[an].mean() if an.any() else 0
        q = Polygon([U(p[0]) for p in c]).buffer(0); q = max(q.geoms, key=lambda g: g.area) if hasattr(q, 'geoms') else q
        if part < .6 or q.is_empty or q.area / q.convex_hull.area < .55 or 4 * math.pi * q.area / q.length ** 2 < .2: continue
        if q.intersection(deja).area > .2 * q.area or q.intersects(eau) or q.intersection(vert).area > .3 * q.area: continue
        q = q.buffer(1).buffer(-1).simplify(.5); q = max(q.geoms, key=lambda g: g.area) if hasattr(q, 'geoms') else q
        L.append(dict(p=[[round(x, 1), round(z, 1)] for x, z in q.exterior.coords[:-1]], a=round(q.area), c=[q.centroid.x, q.centroid.y], h=round(float(part), 2)))
    json.dump(L, open(f'{BK}{cid}.json', 'w'))
    trou = lambda q: min(D['holes'], key=lambda h: LineString(h['p']).distance(Point(q['c'])))['n']; par = {}
    for i, q in enumerate(L): par.setdefault(trou(q), []).append(i)
    # une seule grande vue, réduite : toutes les taches numérotées, bunkers déjà connus en jaune
    v = cv2.resize(im, None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA); k = .42
    dess = lambda p, c, e: cv2.polylines(v, [np.array([[u * k for u in P(b)] for b in p], np.int32)], True, c, e, cv2.LINE_AA)
    for s in D['areas']:
        if s['k'] in ('bunker', 'green'): dess(s['p'], (0, 255, 255) if s['k'] == 'bunker' else (255, 0, 255), 1)
    for h in D['holes']: cv2.polylines(v, [np.array([[u * k for u in P(b)] for b in h['p']], np.int32)], False, (0, 140, 255), 1)
    for i, q in enumerate(L):
        dess(q['p'], (0, 0, 255), 1); c = tuple(int(u * k) + 8 for u in P(q['c']))
        for e, coul in ((3, (0, 0, 0)), (1, (255, 255, 255))): cv2.putText(v, str(i), c, cv2.FONT_HERSHEY_SIMPLEX, .5, coul, e, cv2.LINE_AA)
    cv2.imwrite(f'{BK}{cid}-vue.jpg', v, [cv2.IMWRITE_JPEG_QUALITY, 85]); print(cid, len(L), 'taches, vue', v.shape, '| par trou', {n: len(x) for n, x in sorted(par.items())})


if __name__ == '__main__': main()
