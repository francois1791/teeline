"""Relief et photo de la Bavière (Bayerische Vermessungsverwaltung, données ouvertes CC BY 4.0) sur l'emprise d'un data-*.json.

  - DGM1  : sol nu, maille 1 m, dalles de 1 km en UTM 32 (EPSG:25832), rééchantillonné à 0,5 m ;
  - DOM20 : modèle de surface tiré des photos, maille 0,2 m ; hauteur des arbres = DOM20 - DGM1, ramenée à 0,5 m ;
  - DOP40 : photo aérienne, 0,4 m (pas de service WMS autorisé : la photo est lue dans les dalles).

Sortie au même format que fetch_lidar.py (<id>_mnt.f32, <id>_mnh.f32, <id>.json avec crs 25832).
Les dalles restent dans l'atelier ($TEE_ATELIER/de/bayern). Crédit obligatoire : Bayerische Vermessungsverwaltung – www.geodaten.bayern.de."""
import json, sys, os, math, subprocess, numpy as np, cv2, tifffile
from pyproj import Transformer
from fetch_nrw import boucher
BASE = 'https://download1.bayernwolke.de/a/'
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/de/bayern'
T = Transformer.from_crs(4326, 25832, always_xy=True)
PROD = dict(dgm1=('dgm/dgm1/{e}_{n}.tif', 1000), dom20=('dom20/DOM/32{e}_{n}_20_DOM.tif', 5000), dop40=('dop40/data/32{e}_{n}.tif', 2500))


def dalle(prod, e, n):
    """Une dalle de 1 km (coin bas gauche e, n en km) ; None si elle n'existe pas (hors de Bavière)."""
    os.makedirs(CACHE, exist_ok=True); chemin, cote = PROD[prod]; f = f'{CACHE}/{prod}_{e}_{n}.tif'
    for k in range(4):
        if os.path.exists(f) and os.path.getsize(f) > 1000:
            try:
                a = tifffile.imread(f); assert a.shape[0] == cote and a.shape[1] == cote, a.shape; return a
            except Exception: os.remove(f)
        r = subprocess.run(['curl', '-s', '--max-time', '600', '-o', f, '-w', '%{http_code}', BASE + chemin.format(e=e, n=n)], capture_output=True, text=True)
        if r.stdout.strip() == '404':
            if os.path.exists(f): os.remove(f)
            return None
    raise SystemExit(f'échec {prod} {e} {n}')


def mosaique(prod, e0, n0, e1, n1, pas, canaux=0):
    """Tableau (nord en haut) couvrant [e0, e1] x [n0, n1] en mètres UTM, ramené à `pas` mètres par pixel ; hors relevé = NaN (0 pour la photo)."""
    k = 1 / pas; W = int(round((e1 - e0) * k)); H = int(round((n1 - n0) * k)); cote = int(round(1000 * k))
    A = np.zeros((H, W, 3), np.uint8) if canaux else np.full((H, W), np.nan, np.float32)
    for te in range(e0 // 1000, (e1 - 1) // 1000 + 1):
        for tn in range(n0 // 1000, (n1 - 1) // 1000 + 1):
            a = dalle(prod, te, tn)
            if a is None: continue
            if canaux: a = a[:, :, :3][:, :, ::-1]
            else: a = a.astype(np.float32); a[a < -1000] = np.nan
            if a.shape[0] != cote: a = cv2.resize(a, (cote, cote), interpolation=cv2.INTER_AREA)
            xs = max(te * 1000, e0); xe = min(te * 1000 + 1000, e1); ys = max(tn * 1000, n0); ye = min(tn * 1000 + 1000, n1); c = lambda v: int(round(v * k))
            y0, x0 = c(n1 - ye), c(xs - e0); m = a[c(tn * 1000 + 1000 - ye):c(tn * 1000 + 1000 - ys), c(xs - te * 1000):c(xe - te * 1000)]
            h = min(m.shape[0], H - y0); w = min(m.shape[1], W - x0); A[y0:y0 + h, x0:x0 + w] = m[:h, :w]   # à 0,4 m les arrondis peuvent différer d'un pixel
    return A


def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    sol, bad = boucher(mosaique('dgm1', e0, n0, e1, n1, 1.0))
    mnt = cv2.resize(sol, (W, H), interpolation=cv2.INTER_CUBIC).astype('<f4')
    surf = mosaique('dom20', e0, n0, e1, n1, 0.5)
    mnh = np.clip(np.nan_to_num(surf - mnt, nan=0.0), 0, 80); mnh[mnh < 0.5] = 0; mnh = mnh.astype('<f4')   # sous 50 cm : bruit de la corrélation d'images
    mnt.tofile(f'{out}/{cid}_mnt.f32'); mnh.tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': 25832}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, 'hors relevé %.1f %%' % (100 * bad.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max()), '| arbres max %.1f' % mnh.max())


def _sur_grille(prod, pas, S0, W0, N0, E0, DW, DH, canaux=0):
    lon, lat = np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0)); E, N = T.transform(lon, lat)
    e0 = math.floor(E.min()) - 3; n0 = math.floor(N.min()) - 3; e1 = math.ceil(E.max()) + 3; n1 = math.ceil(N.max()) + 3
    A = mosaique(prod, e0, n0, e1, n1, pas, canaux)
    if not canaux: A, _ = boucher(A)
    return cv2.remap(A, ((E - e0) / pas - .5).astype(np.float32), ((n1 - N) / pas - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (relief provisoire de prep_course.py)."""
    return _sur_grille('dgm1', 1.0, S0, W0, N0, E0, DW, DH).astype('<f4')


def photo(s, w, n, e, W, H):
    """Photo aérienne (BGR) sur une grille lon/lat, comme une réponse WMS."""
    return _sur_grille('dop40', 0.4, s, w, n, e, W, H, canaux=3)


if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
