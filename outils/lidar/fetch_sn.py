"""Relief de la Saxe (Landesamt für Geobasisinformation Sachsen, GeoSN, données ouvertes dl-de/by-2-0) sur l'emprise d'un data-*.json.

  - DGM1 : sol nu, maille 1 m, dalles de 2 km en UTM 33 (EPSG:25833), rééchantillonné à 0,5 m ;
  - DOM1 : modèle de surface, maille 1 m ; hauteur des arbres = DOM1 - DGM1, ramenée à 0,5 m.

Sortie au même format que fetch_lidar.py (<id>_mnt.f32, <id>_mnh.f32, <id>.json avec crs 25833).
Les dalles restent dans l'atelier ($TEE_ATELIER/de/sn). Crédit obligatoire : GeoSN, dl-de/by-2-0."""
import json, sys, os, math, subprocess, zipfile, time, numpy as np, cv2, tifffile
from pyproj import Transformer
from fetch_nrw import boucher
BASE = 'https://geocloud.landesvermessung.sachsen.de/public.php/dav/files/'   # dossiers publics du GeoSN (DGM1, DOM1)
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/de/sn'
T = Transformer.from_crs(4326, 25833, always_xy=True)
PROD = dict(dgm=('JCcXyifaNdLDnxZ/dgm1_33{e}_{n}_2_sn_tiff.zip', 2000), dom=('S6wwnFwX7882sZm/dom1_33{e}_{n}_2_sn_tiff.zip', 2000))
PAS = 2000   # côté d'une dalle, en mètres ; coin bas gauche sur des kilomètres pairs


def dalle(prod, e, n):
    """Une dalle de 2 km (coin bas gauche e, n en km pairs) ; None si elle n'existe pas (hors de la Saxe)."""
    os.makedirs(CACHE, exist_ok=True); chemin, cote = PROD[prod]; f = f'{CACHE}/{prod}_{e}_{n}.tif'; z = f + '.zip'
    if os.path.exists(f):
        try:
            a = tifffile.imread(f); assert a.shape == (cote, cote), a.shape; return a
        except Exception: os.remove(f)
    for k in range(40):   # le serveur coupe souvent les gros fichiers : on reprend où on en était
        r = subprocess.run(['curl', '-s', '-C', '-', '--max-time', '240', '--connect-timeout', '20', '--speed-limit', '2000', '--speed-time', '15', '-o', z, '-w', '%{http_code}', BASE + chemin.format(e=e, n=n)], capture_output=True, text=True)
        if r.stdout.strip() == '404':
            if os.path.exists(z): os.remove(z)
            return None
        try:
            with zipfile.ZipFile(z) as Z:
                nom = [x for x in Z.namelist() if x.endswith('.tif')][0]
                with open(f, 'wb') as g: g.write(Z.read(nom))
            os.remove(z); a = tifffile.imread(f); assert a.shape == (cote, cote), a.shape; return a
        except (zipfile.BadZipFile, FileNotFoundError): time.sleep(3)
    raise SystemExit(f'échec {prod} {e} {n}')


def mosaique(prod, e0, n0, e1, n1, pas):
    """Tableau (nord en haut) couvrant [e0, e1] x [n0, n1] en mètres UTM, ramené à `pas` mètres par pixel ; hors relevé = NaN."""
    k = int(round(1 / pas)); W = (e1 - e0) * k; H = (n1 - n0) * k; cote = PAS * k; A = np.full((H, W), np.nan, np.float32)
    for E in range(e0 // PAS * PAS, e1, PAS):
        for N in range(n0 // PAS * PAS, n1, PAS):
            a = dalle(prod, E // 1000, N // 1000)
            if a is None: continue
            a = a.astype(np.float32); a[a < -1000] = np.nan
            if a.shape[0] != cote: a = cv2.resize(a, (cote, cote), interpolation=cv2.INTER_AREA)
            xs = max(E, e0); xe = min(E + PAS, e1); ys = max(N, n0); ye = min(N + PAS, n1)
            A[(n1 - ye) * k:(n1 - ys) * k, (xs - e0) * k:(xe - e0) * k] = a[(N + PAS - ye) * k:(N + PAS - ys) * k, (xs - E) * k:(xe - E) * k]
    return A


def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    sol, bad = boucher(mosaique('dgm', e0, n0, e1, n1, 1.0))
    mnt = cv2.resize(sol, (W, H), interpolation=cv2.INTER_CUBIC).astype('<f4')
    surf = cv2.resize(mosaique('dom', e0, n0, e1, n1, 1.0), (W, H), interpolation=cv2.INTER_LINEAR)
    mnh = np.clip(np.nan_to_num(surf - mnt, nan=0.0), 0, 80); mnh[mnh < 0.5] = 0; mnh = mnh.astype('<f4')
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
