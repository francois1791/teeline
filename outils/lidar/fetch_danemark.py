"""Danemark : relief Danmarks Højdemodel (fetch_mapterhorn) et photos aériennes GeoDanmark de printemps (CC BY 4.0, 2026, 12,5 cm ou mieux).

Les dalles (2000 px à 0,15 m, EPSG:25832, `i_j.jpg` : i vers l'est, j vers le nord, origine dans grille.json) sont prises au service
GeoDanmarkOrto/orto_foraar de wms.datafordeler.dk, avec une clé gratuite lue dans DATAFORDELER_CLE, jamais écrite ici, et gardées dans l'atelier."""
import os, json, glob, numpy as np, cv2
from pyproj import Transformer
from fetch_mapterhorn import fetch, grille, lire, ombrer
DOS = os.environ.get('TEE_ATELIER', '/home/user/w') + '/danemark'; T = Transformer.from_crs(4326, 25832, always_xy=True); _D = {}


def _dalle(f):
    if f not in _D:
        if len(_D) > 40: _D.clear()
        _D[f] = cv2.imread(f)
    return _D[f]


def photo(s, w, n, e, W, H):
    """Photo (BGR) sur une grille lon/lat, lue dans les dalles du golf qui contient le centre du cadre ; gris hors des dalles."""
    E, N = T.transform(*np.meshgrid(w + (np.arange(W) + .5) / W * (e - w), n - (np.arange(H) + .5) / H * (n - s)))
    out = np.full((H, W, 3), 128, np.uint8); ce, cn = E.mean(), N.mean(); best = None
    for g in sorted(glob.glob(DOS + '/*/grille.json')):
        q = json.load(open(g)); t = q['pixels'] * q['metres']; d = abs(q['x0'] + q['nx'] * t / 2 - ce) + abs(q['y0'] + q['ny'] * t / 2 - cn)
        if best is None or d < best[0]: best = d, os.path.dirname(g), q, t
    if best is None: raise SystemExit(f'aucune photo danoise dans {DOS}')
    _, rep, q, t = best; P, m = q['pixels'], q['metres']
    x0, x1 = int((E.min() - q['x0']) // t), int((E.max() - q['x0']) // t); y0, y1 = int((N.min() - q['y0']) // t), int((N.max() - q['y0']) // t)
    pas = max(1, (E.max() - E.min()) / W / m) # réduction avant lecture : pas de moirage sur les vues larges
    k = max(1, int(round(pas))); I, J = ((E - q['x0']) // t).astype(int), ((N - q['y0']) // t).astype(int)
    for i in range(max(0, x0), min(q['nx'] - 1, x1) + 1):
        for j in range(max(0, y0), min(q['ny'] - 1, y1) + 1):
            f = f'{rep}/{i}_{j}.jpg'; a = (I == i) & (J == j)
            if not a.any() or not os.path.exists(f): continue
            im = _dalle(f)
            if k > 1: im = cv2.resize(im, (P // k, P // k), interpolation=cv2.INTER_AREA)
            r = im.shape[0] / P; X = ((E - q['x0'] - i * t) / m * r - .5).astype(np.float32); Y = ((q['y0'] + (j + 1) * t - N) / m * r - .5).astype(np.float32)
            v = cv2.remap(im, X, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); out[a] = v[a]
    return out


if __name__ == '__main__': import sys; fetch(sys.argv[1], sys.argv[2])
