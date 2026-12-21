"""Relief du Schleswig-Holstein (LVermGeo SH, données ouvertes CC BY 4.0) sur l'emprise d'un data-*.json.

  - DGM1 : sol nu, maille 1 m, dalles de 1 km en UTM 32 (EPSG:25832), en texte xyz, rééchantillonné à 0,5 m ;
  - bDOM : modèle de surface tiré des photos, maille 0,2 m ; hauteur des arbres = bDOM - DGM1, ramenée à 0,5 m.

Le nom de chaque dalle (il porte l'année du relevé) vient des deux index publiés par le portail, gardés dans l'atelier.
Sortie au même format que fetch_lidar.py (<id>_mnt.f32, <id>_mnh.f32, <id>.json avec crs 25832).
Les dalles restent dans l'atelier ($TEE_ATELIER/de/sh). Crédit obligatoire : © GeoBasis-DE/LVermGeo SH/CC BY 4.0."""
import json, sys, os, math, subprocess, time, re, numpy as np, cv2, tifffile
from pyproj import Transformer
from fetch_nrw import boucher
BASE = 'https://geodaten.schleswig-holstein.de/gaialight-sh/_apps/dladownload/'
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/de/sh'
T = Transformer.from_crs(4326, 25832, always_xy=True)
INDEX = dict(dgm='single.php?file=DGM1_SH__Massendownload.geojson&id=4', bdom='single.php?file=bDOM_SH_Massendownload.geojson&id=4')
COTE = dict(dgm=1000, bdom=5000)
_idx = {}


def index(prod):
    """Dalle « 32EEENNNN » -> adresse de téléchargement, d'après l'index du portail."""
    if prod not in _idx:
        os.makedirs(CACHE, exist_ok=True); f = f'{CACHE}/{prod}.geojson'
        if not os.path.exists(f) or os.path.getsize(f) < 1000:
            subprocess.run(['curl', '-s', '--max-time', '600', '-o', f, BASE + INDEX[prod]], check=True)
        _idx[prod] = dict(re.findall(r'"kachel": "?(\d+)"?.*?"link_data": "([^"]+)"', open(f, encoding='utf-8').read()))
    return _idx[prod]


def dalle(prod, e, n):
    """Une dalle de 1 km (coin bas gauche e, n en km) ; None si elle n'existe pas (hors du Land, en mer)."""
    u = index(prod).get(f'32{e}{n}'); f = f'{CACHE}/{prod}_{e}_{n}.npy'; cote = COTE[prod]
    if u is None: return None
    if os.path.exists(f):
        try:
            a = np.load(f); assert a.shape == (cote, cote); return a
        except Exception: os.remove(f)
    brut = f'{CACHE}/{prod}_{e}_{n}.brut'
    for k in range(8):
        subprocess.run(['curl', '-s', '--max-time', '600', '--connect-timeout', '20', '-o', brut, u])
        try:
            if prod == 'dgm':
                v = np.loadtxt(brut, dtype=np.float64); a = np.full((cote, cote), np.nan, np.float32)
                a[(n * 1000 + 1000 - v[:, 1]).astype(int), (v[:, 0] - e * 1000).astype(int)] = v[:, 2]
            else:
                a = tifffile.imread(brut).astype(np.float32); assert a.shape == (cote, cote), a.shape
            np.save(f, a); os.remove(brut); return a
        except Exception as x:
            print('  reprise', prod, e, n, type(x).__name__, flush=True); time.sleep(3)
    raise SystemExit(f'échec {prod} {e} {n}')


def mosaique(prod, e0, n0, e1, n1, pas):
    """Tableau (nord en haut) couvrant [e0, e1] x [n0, n1] en mètres UTM, ramené à `pas` mètres par pixel ; hors relevé = NaN."""
    k = int(round(1 / pas)); W = (e1 - e0) * k; H = (n1 - n0) * k; cote = 1000 * k; A = np.full((H, W), np.nan, np.float32)
    for te in range(e0 // 1000, (e1 - 1) // 1000 + 1):
        for tn in range(n0 // 1000, (n1 - 1) // 1000 + 1):
            a = dalle(prod, te, tn)
            if a is None: continue
            a = a.astype(np.float32); a[a < -1000] = np.nan
            if a.shape[0] != cote: a = cv2.resize(a, (cote, cote), interpolation=cv2.INTER_AREA)
            xs = max(te * 1000, e0); xe = min(te * 1000 + 1000, e1); ys = max(tn * 1000, n0); ye = min(tn * 1000 + 1000, n1)
            A[(n1 - ye) * k:(n1 - ys) * k, (xs - e0) * k:(xe - e0) * k] = a[(tn * 1000 + 1000 - ye) * k:(tn * 1000 + 1000 - ys) * k, (xs - te * 1000) * k:(xe - te * 1000) * k]
    return A


def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    sol, bad = boucher(mosaique('dgm', e0, n0, e1, n1, 1.0))
    mnt = cv2.resize(sol, (W, H), interpolation=cv2.INTER_CUBIC).astype('<f4')
    surf = mosaique('bdom', e0, n0, e1, n1, 0.5)
    mnh = np.clip(np.nan_to_num(surf - mnt, nan=0.0), 0, 80); mnh[mnh < 0.5] = 0; mnh = mnh.astype('<f4')   # sous 50 cm : bruit de la corrélation d'images
    mnt.tofile(f'{out}/{cid}_mnt.f32'); mnh.tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': 25832}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, 'hors relevé %.1f %%' % (100 * bad.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max()), '| arbres max %.1f' % mnh.max())


def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (relief provisoire de prep_course.py)."""
    lon, lat = np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0)); E, N = T.transform(lon, lat)
    e0 = math.floor(E.min()) - 3; n0 = math.floor(N.min()) - 3; e1 = math.ceil(E.max()) + 3; n1 = math.ceil(N.max()) + 3
    A, _ = boucher(mosaique('dgm', e0, n0, e1, n1, 1.0))
    return cv2.remap(A, (E - e0 - .5).astype(np.float32), (n1 - N - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype('<f4')


if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
