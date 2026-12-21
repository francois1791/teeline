"""Relief et photo du Bade-Wurtemberg (LGL, www.lgl-bw.de, données ouvertes dl-de/by-2-0) sur l'emprise d'un data-*.json.

Les données viennent par paquets de 2 km (coin bas gauche : est impair, nord pair, en km UTM 32) qui contiennent quatre dalles de 1 km :
  - dgm/dgm1_32_{E}_{N}_2_bw.zip       sol nu, maille 1 m, fichiers texte « x y z » ;
  - ndom1/ndom1_32_{E}_{N}_2_bw.zip    hauteur au-dessus du sol (arbres, bâtiments), maille 1 m, GeoTIFF ;
  - dop20/dop20rgb_32_{E}_{N}_2_bw.zip photo aérienne à 0,2 m, GeoTIFF (220 Mo par paquet : la dalle est gardée en JPEG).

Sortie au même format que fetch_lidar.py (<id>_mnt.f32, <id>_mnh.f32, <id>.json avec crs 25832).
Les dalles restent dans l'atelier ($TEE_ATELIER/de/bw). Crédit obligatoire : LGL, www.lgl-bw.de, dl-de/by-2-0."""
import json, sys, os, io, re, math, subprocess, zipfile, time, numpy as np, cv2, tifffile
from pyproj import Transformer
from fetch_nrw import boucher
BASE = 'https://opengeodata.lgl-bw.de/data/'
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/de/bw'
T = Transformer.from_crs(4326, 25832, always_xy=True)
PROD = dict(dgm=('dgm/dgm1_32_{e}_{n}_2_bw.zip', '.xyz', 'npy'), ndom=('ndom1/ndom1_32_{e}_{n}_2_bw.zip', '.tif', 'npy'), dop=('dop20/dop20rgb_32_{e}_{n}_2_bw.zip', '.tif', 'jpg'))


def _paquet(prod, pe, pn):
    """Télécharge un paquet de 2 km et range ses dalles de 1 km dans l'atelier ; False s'il n'existe pas (hors du Land)."""
    chemin, ext, sortie = PROD[prod]; z = f'{CACHE}/{prod}_{pe}_{pn}.zip'; marque = f'{CACHE}/{prod}_{pe}_{pn}.fait'
    if os.path.exists(marque): return open(marque).read() == 'ok'
    for k in range(40):   # gros fichiers : on reprend où on en était si la liaison coupe
        r = subprocess.run(['curl', '-s', '-C', '-', '--max-time', '900', '--connect-timeout', '20', '--speed-limit', '2000', '--speed-time', '20', '-o', z, '-w', '%{http_code}', BASE + chemin.format(e=pe, n=pn)], capture_output=True, text=True)
        if r.stdout.strip() == '404':
            if os.path.exists(z): os.remove(z)
            open(marque, 'w').write('absent'); return False
        try:
            with zipfile.ZipFile(z) as Z:
                for nom in Z.namelist():
                    m = re.search(r'_32_(\d+)_(\d+)_1_bw[^/]*' + re.escape(ext) + '$', nom)
                    if not m: continue
                    f = f'{CACHE}/{prod}_{m.group(1)}_{m.group(2)}.{sortie}'; brut = Z.read(nom)
                    if ext == '.xyz':   # 1 000 000 de lignes « x y z », centres des mailles
                        v = np.array(brut.split(), dtype=np.float64).reshape(-1, 3); a = np.full((1000, 1000), np.nan, np.float32)
                        a[(int(m.group(2)) * 1000 + 1000 - v[:, 1]).astype(int), (v[:, 0] - int(m.group(1)) * 1000).astype(int)] = v[:, 2]; np.save(f, a)
                    elif sortie == 'npy': np.save(f, tifffile.imread(io.BytesIO(brut)).astype(np.float32))
                    else: cv2.imwrite(f, tifffile.imread(io.BytesIO(brut))[:, :, :3][:, :, ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])
            os.remove(z); open(marque, 'w').write('ok'); return True
        except (zipfile.BadZipFile, FileNotFoundError): time.sleep(3)
    raise SystemExit(f'échec {prod} {pe} {pn}')


def dalle(prod, e, n):
    """Une dalle de 1 km (coin bas gauche e, n en km) ; None si elle n'existe pas."""
    os.makedirs(CACHE, exist_ok=True); f = f'{CACHE}/{prod}_{e}_{n}.{PROD[prod][2]}'
    if not os.path.exists(f) and not _paquet(prod, e if e % 2 else e - 1, n if n % 2 == 0 else n - 1): return None
    if not os.path.exists(f): return None
    return cv2.imread(f) if f.endswith('.jpg') else np.load(f)


def mosaique(prod, e0, n0, e1, n1, pas):
    """Tableau (nord en haut) couvrant [e0, e1] x [n0, n1] en mètres UTM, à `pas` mètres par pixel ; hors relevé = NaN (0 pour la photo)."""
    k = int(round(1 / pas)); W = (e1 - e0) * k; H = (n1 - n0) * k; cote = 1000 * k; photo = prod == 'dop'
    A = np.zeros((H, W, 3), np.uint8) if photo else np.full((H, W), np.nan, np.float32)
    for te in range(e0 // 1000, (e1 - 1) // 1000 + 1):
        for tn in range(n0 // 1000, (n1 - 1) // 1000 + 1):
            a = dalle(prod, te, tn)
            if a is None: continue
            if not photo: a = a.astype(np.float32); a[a < -1000] = np.nan
            assert a.shape[0] == cote and a.shape[1] == cote, (prod, te, tn, a.shape)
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
    mnh = cv2.resize(np.nan_to_num(mosaique('ndom', e0, n0, e1, n1, 1.0), nan=0.0), (W, H), interpolation=cv2.INTER_LINEAR)
    mnh = np.clip(mnh, 0, 80); mnh[mnh < 0.5] = 0; mnh = mnh.astype('<f4')
    mnt.tofile(f'{out}/{cid}_mnt.f32'); mnh.tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': 25832}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, 'hors relevé %.1f %%' % (100 * bad.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max()), '| arbres max %.1f' % mnh.max())


def _sur_grille(prod, pas, S0, W0, N0, E0, DW, DH):
    lon, lat = np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0)); E, N = T.transform(lon, lat)
    e0 = math.floor(E.min()) - 3; n0 = math.floor(N.min()) - 3; e1 = math.ceil(E.max()) + 3; n1 = math.ceil(N.max()) + 3
    A = mosaique(prod, e0, n0, e1, n1, pas)
    if prod != 'dop': A, _ = boucher(A)
    return cv2.remap(A, ((E - e0) / pas - .5).astype(np.float32), ((n1 - N) / pas - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (relief provisoire de prep_course.py)."""
    return _sur_grille('dgm', 1.0, S0, W0, N0, E0, DW, DH).astype('<f4')


def photo(s, w, n, e, W, H):
    """Photo aérienne (BGR) sur une grille lon/lat, comme une réponse WMS."""
    return _sur_grille('dop', 0.2, s, w, n, e, W, H)


if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
