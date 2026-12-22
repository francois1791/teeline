"""Relief d'Écosse lu sur le portail public du gouvernement écossais (Scottish Remote Sensing Portal, dépôt ouvert srsp-open-data).

Dalles de 1 km au pas de 50 cm : levé du littoral 2025-2026, puis programme national 2025. Open Government Licence v3.0
(https://registry.opendata.aws/scottish-lidar/), mention « Crown copyright Scottish Government © Crown copyright and database right (2025) ».
Sert quand Mapterhorn n'a que le premier levé (2011-2012), absent ou trop ancien. Le reste vient de fetch_mapterhorn.

La grille OSTN15 n'est pas installée avec pyproj (passage au quadrillage britannique annoncé à 2 m près). Comparées au relief de Mapterhorn
le 22/12/2026 à St Andrews, Kingsbarns, Troon, Prestwick et Turnberry, les dalles tombent juste à 0,5 m près : pas de correction.
Hors des dalles, le relief de Mapterhorn prend la suite.
"""
import json, math, os, subprocess, sys, warnings
import cv2, numpy as np, tifffile
from pyproj import Transformer
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fetch_mapterhorn as M
from fetch_nrw import boucher
warnings.filterwarnings('ignore', module='pyproj')

BASE = 'https://srsp-open-data.s3.eu-west-2.amazonaws.com/lidar/'
JEUX = ('coastal/coastal-2025-2026/dtm/27700/gridded/{}_50CM_DTM_COASTAL20252026.tif', 'national-lidar-programme/dtm/27700/gridded/{}_50cm_DTM_ScotlandNationalLiDAR.tif')
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/srsp'
_T = Transformer.from_crs(4326, 27700, always_xy=True)
_LU = {}


def carre(e, n):
    """Nom du carré de 1 km du quadrillage britannique."""
    L = 'ABCDEFGHJKLMNOPQRSTUVWXYZ'; a, b = int(e // 100000), int(n // 100000)
    return L[(19 - b) - (19 - b) % 5 + (a + 10) // 5] + L[(19 - b) * 5 % 25 + a % 5] + f'{int(e % 100000 // 1000):02d}{int(n % 100000 // 1000):02d}'


def dalle(nom, jeu):
    """Altitudes d'une dalle (2000 x 2000, nord en haut), NaN hors levé ; None si elle n'existe pas."""
    if (nom, jeu) in _LU: return _LU[nom, jeu]
    os.makedirs(CACHE, exist_ok=True); p = f'{CACHE}/{jeu}_{nom}.tif'; a = None
    if not os.path.exists(p) and not os.path.exists(p + '.vide'):
        r = subprocess.run(['curl', '-sS', '-m', '180', '--retry', '3', '-o', p + '.part', '-w', '%{http_code}', BASE + JEUX[jeu].format(nom)], capture_output=True, text=True); code = r.stdout.strip()
        if code == '200': os.replace(p + '.part', p)
        elif code in ('404', '403'): open(p + '.vide', 'w').close()
        else: raise SystemExit(f'Portail écossais : pas de réponse pour {nom} ({code} {r.stderr[:160]})')
    if os.path.exists(p):
        with tifffile.TiffFile(p) as t:
            pg = t.pages[0]; v = pg.asarray().astype(np.float32); pas = pg.tags['ModelPixelScaleTag'].value[0]; tie = pg.tags['ModelTiepointTag'].value
        v[(v < -50) | (v > 1500)] = np.nan; a = np.full((2000, 2000), np.nan, np.float32); assert abs(pas - .5) < 1e-6, (nom, pas)
        e0 = tie[3] - math.floor(tie[3] / 1000 + .001) * 1000; n1 = math.ceil(tie[4] / 1000 - .001) * 1000 - tie[4]; x, y = round(e0 / .5), round(n1 / .5)
        h, w = min(v.shape[0], 2000 - y), min(v.shape[1], 2000 - x); a[y:y + h, x:x + w] = v[:h, :w]
    _LU[nom, jeu] = a; return a


def lire(lon, lat):
    """Altitude aux points lon, lat ; là où le portail n'a rien, relief de Mapterhorn ; le second tableau dit où rien n'est levé."""
    e, n = _T.transform(np.asarray(lon, np.float64), np.asarray(lat, np.float64))
    x0, x1, y0, y1 = int(e.min() // 1000), int(e.max() // 1000), int(n.min() // 1000), int(n.max() // 1000)
    A = np.full(((y1 - y0 + 1) * 2000, (x1 - x0 + 1) * 2000), np.nan, np.float32)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            v = A[(y1 - y) * 2000:(y1 - y + 1) * 2000, (x - x0) * 2000:(x - x0 + 1) * 2000]
            for j in range(len(JEUX)):
                t = dalle(carre(x * 1000 + 500, y * 1000 + 500), j)
                if t is not None: k = np.isnan(v) & ~np.isnan(t); v[k] = t[k]
    A, vide = boucher(A); A = cv2.GaussianBlur(A, (0, 0), .7)
    q = (((e - x0 * 1000) / .5 - .5).astype(np.float32), (((y1 + 1) * 1000 - n) / .5 - .5).astype(np.float32))
    h, trou = cv2.remap(A, *q, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), cv2.remap(vide.astype(np.uint8), *q, cv2.INTER_NEAREST) > 0
    if trou.any():
        m, t, z, _ = M.lire(lon, lat)
        if z >= 15: k = trou & ~t; h[k] = m[k]; trou &= t
    return h, trou


def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']; crs = 25800 + int((P['lon0'] + 180) // 6) + 1
    T = Transformer.from_crs(4326, crs, always_xy=True); R = Transformer.from_crs(crs, 4326, always_xy=True)
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    sol, trou = lire(*R.transform(*np.meshgrid(e0 + (np.arange(W) + .5) / 2, n1 - (np.arange(H) + .5) / 2)))
    sol.astype('<f4').tofile(f'{out}/{cid}_mnt.f32'); np.zeros((H, W), '<f4').tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': crs}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, 'pas 0.50 m', 'hors relevé %.1f %%' % (100 * trou.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max()))


def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (relief provisoire de prep_course.py)."""
    return lire(*M._coord(S0, W0, N0, E0, DW, DH))[0].astype('<f4')


def photo(s, w, n, e, W, H):
    """Relief ombré à la place d'une photo libre absente (voir fetch_mapterhorn.ombrer)."""
    return M.ombrer(lire(*M._coord(s, w, n, e, W, H))[0], max(.2, (n - s) * 111320 / H))


if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
