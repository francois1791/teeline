"""Relief de l'Angleterre (Environment Agency, Open Government Licence v3.0) sur l'emprise d'un data-*.json.

  - LIDAR Composite DTM 1m : sol nu, maille 1 m, rééchantillonné à 0,5 m ;
  - LIDAR Composite DSM 1m, premier retour : modèle de surface ; hauteur des arbres = DSM - DTM.

Les deux viennent du service WCS officiel (environment.data.gov.uk), en grille nationale britannique (EPSG:27700). Le passage vers le
WGS84 demande la grille OSTN15, que pyproj n'embarque pas (5 m d'écart sans elle) : convertbng la contient (pip install convertbng).
Tout ce qui sort d'ici est donc déjà ramené en UTM (EPSG:25830 à l'ouest de Greenwich, 25831 à l'est), comme les autres pays.
Le service limite le débit (réponse 403 ou 429) : une seule demande par parcours et par modèle, une pause entre deux, et on s'arrête s'il refuse.

Pas de photo aérienne libre partout en Angleterre : photo() rend un relief ombré, où l'on voit greens, départs et bunkers.
Sortie au même format que fetch_lidar.py. Crédit obligatoire : « © Environment Agency copyright and/or database right 2022 », OGL v3.0."""
import json, sys, os, math, subprocess, time, numpy as np, cv2, tifffile
from pyproj import Transformer
from fetch_nrw import boucher
BASE = 'https://environment.data.gov.uk/spatialdata/'
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/gb/ea'
PROD = dict(dtm=('lidar-composite-digital-terrain-model-dtm-1m', '13787b9a-26a4-4775-8523-806d13af58fc__Lidar_Composite_Elevation_DTM_1m'),
            dsm=('lidar-composite-digital-surface-model-first-return-dsm-1m', 'df4e3ec3-315e-48aa-aaaf-b5ae74d7b2bb__Lidar_Composite_Elevation_FZ_DSM_1m'))
MARGE = 150   # mètres ajoutés autour de chaque demande, pour ne pas redemander à la moindre retouche de l'emprise
PAUSE = 20    # secondes entre deux demandes
_LU = {}


def osgb(lon, lat):
    """Longitudes et latitudes WGS84 -> est et nord de la grille britannique (OSTN15), même forme en sortie."""
    from convertbng.cutil import convert_bng
    lon = np.asarray(lon, np.float64); lat = np.asarray(lat, np.float64)
    E, N = convert_bng(lon.ravel().copy(), lat.ravel().copy()); return E.reshape(lon.shape), N.reshape(lon.shape)


def morceau(prod, e0, n0, e1, n1):
    """(tableau, est, nord haut) couvrant l'emprise : un fichier de l'atelier s'il la contient, sinon une seule demande au service."""
    os.makedirs(CACHE, exist_ok=True)
    for f in sorted(os.listdir(CACHE)):
        m = f[:-4].split('_')
        if m[0] != prod or not f.endswith('.tif'): continue
        a0, b0, a1, b1 = map(int, m[1:])
        if a0 <= e0 and b0 <= n0 and a1 >= e1 and b1 >= n1: return _ouvrir(f), a0, b1
    e0 = (e0 - MARGE) // 100 * 100; n0 = (n0 - MARGE) // 100 * 100; e1 = -(-(e1 + MARGE) // 100) * 100; n1 = -(-(n1 + MARGE) // 100) * 100
    f = f'{prod}_{e0}_{n0}_{e1}_{n1}.tif'; p = f'{CACHE}/{f}.part'; s, c = PROD[prod]
    u = f'{BASE}{s}/wcs?service=WCS&version=2.0.1&request=GetCoverage&CoverageId={c}&format=image/tiff&subset=E({e0},{e1})&subset=N({n0},{n1})'
    time.sleep(PAUSE); r = subprocess.run(['curl', '-sS', '-m', '180', '-o', p, '-w', '%{http_code}', u], capture_output=True, text=True); code = r.stdout.strip()
    if code in ('403', '429'): raise SystemExit(f'le service anglais demande de ralentir ({code}) : attendre au moins dix minutes sans rien demander')
    try: ok = tifffile.imread(p).shape == (n1 - n0, e1 - e0)
    except Exception: ok = False
    if not ok: raise SystemExit(f'échec {f} : {code} {r.stderr[:200]}')
    os.replace(p, f'{CACHE}/{f}'); return _ouvrir(f), e0, n1


def _ouvrir(f):
    if f not in _LU:
        a = tifffile.imread(f'{CACHE}/{f}').astype(np.float32); a[(a < -100) | (a > 2000) | (a == 0)] = np.nan; _LU[f] = a   # 0 tout rond : hors relevé
    return _LU[f]


def lire(prod, E, N):
    """La valeur du modèle aux points E, N (tableaux) ; NaN hors relevé."""
    M, e0, n1 = morceau(prod, math.floor(E.min()) - 2, math.floor(N.min()) - 2, math.ceil(E.max()) + 2, math.ceil(N.max()) + 2)
    return cv2.remap(M, (E - e0 - .5).astype(np.float32), (n1 - N - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']; crs = 25830 if P['lon0'] < 0 else 25831
    T = Transformer.from_crs(4326, crs, always_xy=True); R = Transformer.from_crs(crs, 4326, always_xy=True)
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    X, Y = np.meshgrid(e0 + (np.arange(W) + .5) / 2, n1 - (np.arange(H) + .5) / 2); E, N = osgb(*R.transform(X, Y))
    sol, bad = boucher(lire('dtm', E, N)); mnt = sol.astype('<f4')
    mnh = np.clip(np.nan_to_num(lire('dsm', E, N) - mnt, nan=0.0), 0, 80); mnh[mnh < 0.5] = 0; mnh = mnh.astype('<f4')   # sous 50 cm : herbe haute et bruit
    mnt.tofile(f'{out}/{cid}_mnt.f32'); mnh.tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': crs}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, 'hors relevé %.1f %%' % (100 * bad.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max()), '| arbres max %.1f' % mnh.max())


def _coord(S0, W0, N0, E0, DW, DH):
    return osgb(*np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0)))


def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (relief provisoire de prep_course.py)."""
    return boucher(lire('dtm', *_coord(S0, W0, N0, E0, DW, DH)))[0].astype('<f4')


def photo(s, w, n, e, W, H):
    """À la place de la photo : relief ombré (BGR) sur une grille lon/lat, arbres en vert sombre."""
    E, N = _coord(s, w, n, e, W, H); z, _ = boucher(lire('dtm', E, N)); h = np.nan_to_num(lire('dsm', E, N) - z, nan=0.0)
    pas = max(.2, (N[0, 0] - N[-1, 0]) / max(1, H - 1)); z = cv2.GaussianBlur(z, (0, 0), max(.6, .6 / pas))
    gy, gx = np.gradient(z, pas); loc = z - cv2.GaussianBlur(z, (0, 0), 8 / pas)   # creux et bosses à l'échelle d'un bunker
    v = np.clip(150 + 260 * (gx + gy) + 90 * loc, 20, 245).astype(np.uint8); im = cv2.merge([v, v, v])
    a = np.clip((h - 1) / 6, 0, .75)[..., None]; return (im * (1 - a) + np.array([40, 80, 45]) * a).astype(np.uint8)


if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
