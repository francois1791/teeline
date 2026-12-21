"""Relief de la Rhénanie-du-Nord-Westphalie (Geobasis NRW, données ouvertes dl-de/zero-2-0) sur l'emprise d'un data-*.json.

  - DGM1   : sol nu, maille 1 m, dalles de 1 km en UTM 32 (EPSG:25832), rééchantillonné à 0,5 m ;
  - nDOM50 : hauteur au-dessus du sol (arbres, bâtiments), maille 0,5 m.

Sortie au même format que fetch_lidar.py (<id>_mnt.f32, <id>_mnh.f32, <id>.json avec crs 25832).
Les dalles et les index restent dans l'atelier ($TEE_ATELIER/de/nrw)."""
import json, sys, os, math, subprocess, numpy as np, cv2, tifffile
from pyproj import Transformer
BASE = 'https://www.opengeodata.nrw.de/produkte/geobasis/hm/'
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/de/nrw'
T = Transformer.from_crs(4326, 25832, always_xy=True)
_idx = {}


def index(prod):
    """Nom de la dalle par (est km, nord km) : l'année du relevé fait partie du nom."""
    if prod not in _idx:
        os.makedirs(CACHE, exist_ok=True); f = f'{CACHE}/{prod}.json'
        if not os.path.exists(f): subprocess.run(['curl', '-s', '--max-time', '180', '-o', f, f'{BASE}{prod}/{prod}/index.json'], check=True)
        d = {}
        for x in json.load(open(f))['datasets'][0]['files']:
            p = x['name'].replace('_32_', '_32').split('_'); d[(int(p[1][2:]), int(p[2]))] = x['name']
        _idx[prod] = d
    return _idx[prod]


def dalle(prod, e, n):
    nom = index(prod).get((e, n))
    if not nom: return None
    f = f'{CACHE}/{nom}'
    for k in range(4):
        if os.path.exists(f):
            try: return tifffile.imread(f).astype(np.float32)
            except Exception: os.remove(f)
        subprocess.run(['curl', '-s', '--max-time', '300', '-o', f, f'{BASE}{prod}/{prod}/{nom}'])
    raise SystemExit('échec ' + nom)


def mosaique(prod, e0, n0, e1, n1, pas):
    """Tableau (nord en haut) couvrant [e0, e1] x [n0, n1] en mètres UTM, à `pas` mètres par pixel ; hors relevé = NaN."""
    k = int(round(1 / pas)); W = (e1 - e0) * k; H = (n1 - n0) * k; A = np.full((H, W), np.nan, np.float32)
    for te in range(e0 // 1000, (e1 - 1) // 1000 + 1):
        for tn in range(n0 // 1000, (n1 - 1) // 1000 + 1):
            a = dalle(prod, te, tn)
            if a is None: continue
            assert a.shape == (1000 * k, 1000 * k), (prod, te, tn, a.shape)
            a[a < -1000] = np.nan
            xs = max(te * 1000, e0); xe = min(te * 1000 + 1000, e1); ys = max(tn * 1000, n0); ye = min(tn * 1000 + 1000, n1)
            A[(n1 - ye) * k:(n1 - ys) * k, (xs - e0) * k:(xe - e0) * k] = a[(tn * 1000 + 1000 - ye) * k:(tn * 1000 + 1000 - ys) * k, (xs - te * 1000) * k:(xe - te * 1000) * k]
    return A


def boucher(A):
    """Les trous du relevé (eau, bord du Land) prennent la valeur du voisin le plus proche."""
    bad = ~np.isfinite(A)
    if bad.any() and not bad.all():
        _, lab = cv2.distanceTransformWithLabels(bad.astype(np.uint8), cv2.DIST_L2, 3, labelType=cv2.DIST_LABEL_PIXEL)
        ok = ~bad; vals = np.zeros(lab.max() + 1, np.float32); vals[lab[ok]] = A[ok]; A = np.where(bad, vals[lab], A)
    return np.nan_to_num(A, nan=0.0).astype(np.float32), bad


def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    sol, bad = boucher(mosaique('dgm1_tiff', e0, n0, e1, n1, 1.0))
    mnt = cv2.resize(sol, (W, H), interpolation=cv2.INTER_CUBIC).astype('<f4')
    mnh = np.clip(np.nan_to_num(mosaique('ndom50_tiff', e0, n0, e1, n1, 0.5), nan=0.0), 0, 80).astype('<f4')
    mnt.tofile(f'{out}/{cid}_mnt.f32'); mnh.tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': 25832}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, 'hors relevé %.1f %%' % (100 * bad.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max()), '| arbres max %.1f' % mnh.max())


def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (relief provisoire de prep_course.py)."""
    lon, lat = np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0)); E, N = T.transform(lon, lat)
    e0 = math.floor(E.min()) - 3; n0 = math.floor(N.min()) - 3; e1 = math.ceil(E.max()) + 3; n1 = math.ceil(N.max()) + 3
    A, _ = boucher(mosaique('dgm1_tiff', e0, n0, e1, n1, 1.0))
    return cv2.remap(A, (E - e0 - .5).astype(np.float32), (n1 - N - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype('<f4')


if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
