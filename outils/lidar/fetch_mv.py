"""Relief du Mecklembourg-Poméranie-Occidentale (GeoBasis-DE/M-V, données ouvertes CC BY 4.0) sur l'emprise d'un data-*.json.

  - DGM1 : sol nu, maille 1 m, dalles de 2 km en UTM 33 (EPSG:25833), rééchantillonné à 0,5 m ;
  - DOM1 : modèle de surface, maille 1 m ; hauteur des arbres = DOM1 - DGM1, ramenée à 0,5 m.

Sortie au même format que fetch_lidar.py (<id>_mnt.f32, <id>_mnh.f32, <id>.json avec crs 25833).
Les dalles restent dans l'atelier ($TEE_ATELIER/de/mv). Crédit obligatoire : © GeoBasis-DE/M-V (année de la dernière livraison), CC BY 4.0."""
import json, sys, os, math, subprocess, time, numpy as np, cv2, tifffile
from pyproj import Transformer
from fetch_nrw import boucher
BASE = 'https://www.geodaten-mv.de/dienste/'
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/de/mv'
T = Transformer.from_crs(4326, 25833, always_xy=True)
PROD = dict(dgm='dgm_download?index=4&dataset=ca268792-s2q1-4a39-b34c-9ec5bf9a4469&file=dgm1_33_{e}_{n}_2_gtiff.tif',
            dom='dom_download?index=4&dataset=us214578-a1n5-4v12-v31c-5tg2az3a2164&file=dom1_33_{e}_{n}_2_gtiff.tif')
COTE = 2   # dalles de 2 km, coin bas gauche sur des kilomètres pairs


def dalle(prod, e, n):
    """Une dalle de 2 km (coin bas gauche e, n en km, pairs) ; None si elle n'existe pas (hors du Land)."""
    os.makedirs(CACHE, exist_ok=True); f = f'{CACHE}/{prod}_{e}_{n}.tif'; vide = f + '.absent'
    if os.path.exists(vide): return None
    for k in range(8):
        if not os.path.exists(f):
            r = subprocess.run(['curl', '-s', '--max-time', '300', '--connect-timeout', '20', '-o', f + '.part', '-w', '%{http_code}', BASE + PROD[prod].format(e=e, n=n)], capture_output=True, text=True)
            if r.stdout.strip() in ('400', '404'):
                if os.path.exists(f + '.part'): os.remove(f + '.part')
                open(vide, 'w').close(); return None
            if os.path.exists(f + '.part'): os.replace(f + '.part', f)
        try:
            a = tifffile.imread(f); assert a.shape == (2000, 2000), a.shape; return a
        except Exception:
            if os.path.exists(f): os.remove(f)
            time.sleep(3)
    raise SystemExit(f'échec {prod} {e} {n}')


def mosaique(prod, e0, n0, e1, n1, pas):
    """Tableau (nord en haut) couvrant [e0, e1] x [n0, n1] en mètres UTM, ramené à `pas` mètres par pixel ; hors relevé = NaN."""
    k = int(round(1 / pas)); W = (e1 - e0) * k; H = (n1 - n0) * k; cote = 2000 * k; A = np.full((H, W), np.nan, np.float32)
    for te in range(e0 // 2000 * 2, (e1 - 1) // 1000 + 1, 2):
        for tn in range(n0 // 2000 * 2, (n1 - 1) // 1000 + 1, 2):
            a = dalle(prod, te, tn)
            if a is None: continue
            a = a.astype(np.float32); a[a < -1000] = np.nan
            if a.shape[0] != cote: a = cv2.resize(a, (cote, cote), interpolation=cv2.INTER_AREA)
            xs = max(te * 1000, e0); xe = min(te * 1000 + 2000, e1); ys = max(tn * 1000, n0); ye = min(tn * 1000 + 2000, n1)
            A[(n1 - ye) * k:(n1 - ys) * k, (xs - e0) * k:(xe - e0) * k] = a[(tn * 1000 + 2000 - ye) * k:(tn * 1000 + 2000 - ys) * k, (xs - te * 1000) * k:(xe - te * 1000) * k]
    return A


def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    sol, bad = boucher(mosaique('dgm', e0, n0, e1, n1, 1.0))
    mnt = cv2.resize(sol, (W, H), interpolation=cv2.INTER_CUBIC).astype('<f4')
    surf = mosaique('dom', e0, n0, e1, n1, 0.5)
    mnh = np.clip(np.nan_to_num(surf - mnt, nan=0.0), 0, 80); mnh[mnh < 0.5] = 0; mnh = mnh.astype('<f4')   # sous 50 cm : herbe haute et bruit
    mnt.tofile(f'{out}/{cid}_mnt.f32'); mnh.tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': 25833}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, 'hors relevé %.1f %%' % (100 * bad.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max()), '| arbres max %.1f' % mnh.max())


def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (relief provisoire de prep_course.py)."""
    lon, lat = np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0)); E, N = T.transform(lon, lat)
    e0 = math.floor(E.min()) - 3; n0 = math.floor(N.min()) - 3; e1 = math.ceil(E.max()) + 3; n1 = math.ceil(N.max()) + 3
    A, _ = boucher(mosaique('dgm', e0, n0, e1, n1, 1.0))
    return cv2.remap(A, (E - e0 - .5).astype(np.float32), (n1 - N - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype('<f4')


if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
