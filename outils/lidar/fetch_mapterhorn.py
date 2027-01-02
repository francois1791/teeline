"""Relief lu chez Mapterhorn (https://mapterhorn.com), qui redistribue en tuiles les modèles de terrain officiels publiés en données libres.

Sert aux pays dont le service d'origine demande un compte ou refuse les demandes : Angleterre (Environment Agency, DTM 1 m, OGL v3.0),
Portugal (Direção-Geral do Território, MDT 0,5 m, CC BY 4.0), Suède (Lantmäteriet, Markhöjdmodell 1 m). La licence et le crédit restent
ceux du producteur : la liste officielle est https://download.mapterhorn.com/attribution.json.

Tuiles WebP de 512 px au codage « terrarium » (altitude = R x 256 + V + B / 256 - 32768), en Web Mercator (WGS84 : le changement de système
est déjà fait à la source). Au zoom 16 un pixel vaut 0,75 m à 51° N, au zoom 17 il vaut 0,48 m à 37° N ; pas vertical de 1,6 à 3 cm,
adouci par un flou d'environ un demi-mètre. Pas de modèle de surface : pas de hauteur d'arbres (mnh à zéro).

Sortie au même format que fetch_lidar.py, en UTM du lieu."""
import json, sys, os, math, subprocess, time, numpy as np, cv2
from pyproj import Transformer
from fetch_nrw import boucher
URL = 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/mapterhorn'
ZMAX = 17
GROS = {'cz', 'itbz', 'itlo', 'itlop', 'itpi', 'itpip'}  # pays dont le modèle public est à la maille 5 m : le zoom 14 suffit, sans talus de bunker
DIX = {'isl', 'itt22', 'itt23', 'ittp'}  # maille 10 m (Islande, TINITALY) : le zoom 12 suffit
PART = f'.part{os.getpid()}'  # deux parcours voisins peuvent se faire en même temps
_LU = {}


def tuile(z, x, y):
    """Altitudes d'une tuile (512 x 512), ou None si elle n'est pas publiée à ce zoom. Gardée dans l'atelier."""
    if (z, x, y) in _LU: return _LU[z, x, y]
    os.makedirs(f'{CACHE}/{z}', exist_ok=True); p = f'{CACHE}/{z}/{x}_{y}.webp'; vide = p[:-5] + '.vide'; a = None
    if not os.path.exists(p) and not os.path.exists(vide):
        for essai in range(4):
            r = subprocess.run(['curl', '-sS', '-m', '60', '-o', p + PART, '-w', '%{http_code}', URL.format(z=z, x=x, y=y)], capture_output=True, text=True); code = r.stdout.strip()
            if code == '200': os.replace(p + PART, p); break
            if code == '404': open(vide, 'w').close(); os.path.exists(p + PART) and os.remove(p + PART); break
            time.sleep(3 * (essai + 1))
        else: raise SystemExit(f'Mapterhorn ne répond pas pour {z}/{x}/{y} : {code} {r.stderr[:160]}')
    if os.path.exists(p):
        b = cv2.imread(p, cv2.IMREAD_COLOR).astype(np.float32); a = b[..., 2] * 256 + b[..., 1] + b[..., 0] / 256 - 32768
    _LU[z, x, y] = a; return a


def _pixels(lon, lat, z):
    n = 512 * 2 ** z; return (lon + 180) / 360 * n, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n


def lire(lon, lat):
    """Altitude aux points lon, lat (tableaux de même forme), au zoom le plus fin publié au centre ; NaN là où rien n'est publié à ce zoom."""
    c = (float(np.mean(lon)), float(np.mean(lat)))
    for z in range(ZMAX, 11, -1):
        u, v = _pixels(np.float64(c[0]), np.float64(c[1]), z)
        if tuile(z, int(u // 512), int(v // 512)) is not None: break
    u, v = _pixels(np.asarray(lon, np.float64), np.asarray(lat, np.float64), z); m = 4
    x0, x1, y0, y1 = int((u.min() - m) // 512), int((u.max() + m) // 512), int((v.min() - m) // 512), int((v.max() + m) // 512)
    A = np.full(((y1 - y0 + 1) * 512, (x1 - x0 + 1) * 512), np.nan, np.float32)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            t = tuile(z, x, y)
            if t is not None: A[(y - y0) * 512:(y - y0 + 1) * 512, (x - x0) * 512:(x - x0 + 1) * 512] = t
    A, bad = boucher(A); pas = 40075016.686 / (512 * 2 ** z) * math.cos(math.radians(c[1])); A = cv2.GaussianBlur(A, (0, 0), max(.5, .45 / pas))
    q = ((u - x0 * 512 - .5).astype(np.float32), (v - y0 * 512 - .5).astype(np.float32))
    h = cv2.remap(A, *q, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); trou = cv2.remap(bad.astype(np.uint8), *q, cv2.INTER_NEAREST) > 0
    return h, trou, z, pas


def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']; crs = (25800 if P['lon0'] >= -18 else 32600) + int((P['lon0'] + 180) // 6) + 1   # ETRS89 en Europe, WGS 84 en Islande et aux Antilles
    T = Transformer.from_crs(4326, crs, always_xy=True); R = Transformer.from_crs(crs, 4326, always_xy=True)
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    sol, trou, z, pas = lire(*R.transform(*np.meshgrid(e0 + (np.arange(W) + .5) / 2, n1 - (np.arange(H) + .5) / 2)))
    fiche = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'parcours', 'fiches', cid + '.json')
    pays = json.load(open(fiche)).get('relief') if os.path.exists(fiche) else None
    if z < (12 if pays in DIX else 14 if pays in GROS else 15): raise SystemExit(f'{cid} : Mapterhorn ne publie ici que le zoom {z} ({pas:.1f} m), trop grossier')
    sol.astype('<f4').tofile(f'{out}/{cid}_mnt.f32'); np.zeros((H, W), '<f4').tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': crs}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, f'zoom {z}, pixel {pas:.2f} m', 'hors relevé %.1f %%' % (100 * trou.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max()))


def _coord(S0, W0, N0, E0, DW, DH):
    return np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0))


def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (relief provisoire de prep_course.py)."""
    return lire(*_coord(S0, W0, N0, E0, DW, DH))[0].astype('<f4')


def ombrer(z, pas):
    """Relief ombré (BGR) : greens, départs et bunkers s'y voient."""
    z = cv2.GaussianBlur(z, (0, 0), max(.6, .6 / pas))
    gy, gx = np.gradient(z, pas); loc = z - cv2.GaussianBlur(z, (0, 0), 8 / pas)   # creux et bosses à l'échelle d'un bunker
    v = np.clip(150 + 260 * (gx + gy) + 90 * loc, 20, 245).astype(np.uint8); return cv2.merge([v, v, v])


def photo(s, w, n, e, W, H):
    """À la place d'une photo libre absente : relief ombré sur une grille lon/lat."""
    return ombrer(lire(*_coord(s, w, n, e, W, H))[0], max(.2, (n - s) * 111320 / H))


if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
