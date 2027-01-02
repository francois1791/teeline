"""Relief du littoral d'Irlande du Nord : nuage de points laser de 2021 (NI 3D Coastal Survey, DAERA et Bluesky, Open Government Licence v3.0).

Les couches « Elevation » et « DTM » du même service sont arrondies à 20 cm ou mises en couleurs ; le nuage de points, lui, garde le centimètre.
C'est une couche de scène ArcGIS (I3S, nœuds en arbre) : on prend les feuilles qui touchent l'emprise. Sol = points de classe 2, moyennés
à 0,5 m, petits trous bouchés ; surface = plus haut point de végétation (classes 3 à 5). Les points sont compressés en LEPCC :
la bibliothèque d'Esri (Apache 2.0) est prise sur GitHub et compilée une fois dans l'atelier ($TEE_ATELIER/lepcc, g++ nécessaire).
Le levé s'arrête en principe à 200 m du rivage, mais couvre en entier les golfs de dunes essayés."""
import ctypes, gzip, io, json, math, os, subprocess, sys, tarfile, urllib.error, urllib.request
from concurrent.futures import ThreadPoolExecutor
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import relief_grille as rg
S = 'https://tiles-eu1.arcgis.com/kswen6BYexuc1SUk/arcgis/rest/services/3D_Coastal_Survey_Full_NI_LAS/SceneServer/layers/0'
AT = os.environ.get('TEE_ATELIER', '/home/user/w'); CACHE = AT + '/nicote'
PAS, TROU = .5, 12   # maille au sol ; au-delà de TROU mètres sans point, l'endroit est hors relevé
_P, _G, _L = {}, {}, []


def prendre(chemin):
    f = f"{CACHE}/{chemin.replace('/', '_')}"
    if not os.path.exists(f):
        for essai in range(4):
            try: b = urllib.request.urlopen(urllib.request.Request(f'{S}/{chemin}', headers={'Accept-Encoding': 'gzip'}), timeout=60).read(); break
            except urllib.error.HTTPError as e:
                if e.code == 404: b = b''; break
                if essai == 3: raise
            except OSError:
                if essai == 3: raise
        if b[:2] == b'\x1f\x8b': b = gzip.decompress(b)
        t = f'{f}.part{os.getpid()}'; open(t, 'wb').write(b); os.replace(t, f)
    return open(f, 'rb').read()


def lib():
    if not _L:
        d = AT + '/lepcc'; so = d + '/liblepcc.so'
        if not os.path.exists(so):
            os.makedirs(d, exist_ok=True); b = urllib.request.urlopen('https://codeload.github.com/Esri/lepcc/tar.gz/refs/heads/master', timeout=60).read()
            tarfile.open(fileobj=io.BytesIO(b)).extractall(d, filter='data'); s = d + '/lepcc-master/src'
            subprocess.run(['g++', '-O2', '-shared', '-fPIC', '-o', so, *[f'{s}/{x}' for x in os.listdir(s) if x.endswith('.cpp') and 'Test' not in x], '-I', s + '/include'], check=True)
        l = ctypes.CDLL(so); l.lepcc_createContext.restype = ctypes.c_void_p; l.lepcc_deleteContext.argtypes = [ctypes.c_void_p]
        l.lepcc_decodeXYZ.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_int, ctypes.c_void_p, ctypes.c_void_p]; _L.append(l)
    return _L[0]


def points(b, n):
    """x, y (Web Mercator) et altitude des n points d'un nœud."""
    l = lib(); c = ctypes.c_void_p(l.lepcc_createContext()); o = np.empty((n, 3), np.float64); buf = ctypes.create_string_buffer(b, len(b)); p = ctypes.c_void_p(ctypes.addressof(buf)); k = ctypes.c_uint(n)
    r = l.lepcc_decodeXYZ(c, ctypes.byref(p), len(b), ctypes.byref(k), o.ctypes.data); l.lepcc_deleteContext(ctypes.byref(c))
    if r or k.value != n: raise ValueError(f'nœud illisible ({r}, {k.value}/{n})')
    return o


def page(p):
    if p not in _P: _P[p] = json.loads(prendre(f'nodepages/{p}'))['nodes']


def feuilles(x0, y0, x1, y1):
    F = []; niv = [0]
    while niv:
        with ThreadPoolExecutor(8) as ex: list(ex.map(page, {i // 64 for i in niv}))
        suite = []
        for i in niv:
            N = _P[i // 64][i % 64]; c, h, q = N['obb']['center'], N['obb']['halfSize'], N['obb']['quaternion']
            hx, hy = h[:2] if abs(q[3]) > .999 else (math.hypot(*h), ) * 2
            if c[0] + hx < x0 or c[0] - hx > x1 or c[1] + hy < y0 or c[1] - hy > y1: continue
            if N.get('childCount'): suite += range(N['firstChild'], N['firstChild'] + N['childCount'])
            else: F.append(N)
        niv = suite
    return F


def rasters(x0, y0, x1, y1, k):
    """Sol et surface (m) sur l'emprise Web Mercator, et ce qui est hors du relevé ; k = mètres Mercator par mètre au sol."""
    cle = tuple(round(v) for v in (x0, y0, x1, y1))
    if cle in _G: return _G[cle]
    os.makedirs(CACHE, exist_ok=True); r = PAS * k; W, H = int((x1 - x0) / r) + 1, int((y1 - y0) / r) + 1
    som = np.zeros(W * H); nb = np.zeros(W * H); haut = np.full(W * H, -np.inf); lib()
    def lis(N): return points(prendre(f"nodes/{N['resourceId']}/geometries/0"), N['vertexCount']), np.frombuffer(prendre(f"nodes/{N['resourceId']}/attributes/8"), np.uint8)
    with ThreadPoolExecutor(8) as ex:
        for P, c in ex.map(lis, feuilles(x0, y0, x1, y1)):
            i, j = ((P[:, 0] - x0) / r).astype(int), ((y1 - P[:, 1]) / r).astype(int); ok = (P[:, 0] >= x0) & (P[:, 1] <= y1) & (i < W) & (j < H); q = j * W + i
            m = ok & (c == 2); som += np.bincount(q[m], P[m, 2], W * H); nb += np.bincount(q[m], minlength=W * H)
            m = ok & (c >= 3) & (c <= 5); np.maximum.at(haut, q[m], P[m, 2])
    from scipy import ndimage as ndi
    A = np.divide(som, nb, out=np.full(W * H, np.nan), where=nb > 0).reshape(H, W); vide = np.isnan(A)
    if vide.all(): raise SystemExit('aucun point au sol ici')
    dist, (jj, ii) = ndi.distance_transform_edt(vide, return_indices=True); B = A[jj, ii]
    for s in (16, 6, 2):   # trous : du plus lointain au plus fin, moyenne pondérée des points voisins
        p = ndi.gaussian_filter((~vide).astype(np.float64), s); v = ndi.gaussian_filter(np.where(vide, 0, A), s); B = np.where(vide & (p > .02), v / np.maximum(p, 1e-9), B)
    hors = dist * PAS > TROU; haut = haut.reshape(H, W); B = tendre(B, hors)
    _G[cle] = B.astype(np.float32), np.where(np.isfinite(haut), haut, B).astype(np.float32), hors; return _G[cle]


def tendre(B, hors, q=8):
    """Hors du relevé : une surface tendue entre les bords (équation de Laplace, maille de 4 m), sans bosse ni pli ; la carte n'y met ni courbe ni hachure."""
    from scipy import sparse as sp; from scipy.sparse.linalg import spsolve
    H, W = B.shape; h, w = -(-H // q), -(-W // q); pad = lambda a: np.pad(a, ((0, h * q - H), (0, w * q - W)), mode='edge').reshape(h, q, w, q)
    ok = pad(~hors).astype(float); n = ok.sum((1, 3)); c = np.divide((pad(np.where(hors, 0, B)) * ok).sum((1, 3)), n, out=np.zeros((h, w)), where=n > 0); vide = n == 0
    if not vide.any(): return B
    d = lambda k: sp.diags([-np.ones(k - 1), np.r_[1, np.full(k - 2, 2), 1], -np.ones(k - 1)], [-1, 0, 1]); L = (sp.kron(sp.eye(h), d(w)) + sp.kron(d(h), sp.eye(w))).tocsr()
    i, j = np.flatnonzero(vide), np.flatnonzero(~vide); c.ravel()[i] = spsolve(L[i][:, i].tocsc(), -L[i][:, j] @ c.ravel()[j])
    X, Y = np.meshgrid((np.arange(W, dtype=np.float32) + .5) / q - .5, (np.arange(H, dtype=np.float32) + .5) / q - .5)
    return np.where(hors, cv2.remap(c.astype(np.float32), X, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE), B)


def lire(k_, lon, lat):
    R = 6378137.; X = np.radians(lon) * R; Y = np.arcsinh(np.tan(np.radians(lat))) * R; k = 1 / math.cos(math.radians(float(np.mean(lat)))); m = 30 * k
    x0, y1 = float(X.min()) - m, float(Y.max()) + m; a = rasters(x0, float(Y.min()) - m, float(X.max()) + m, y1, k)[k_].astype(np.float32); r = PAS * k
    return cv2.remap(a, ((X - x0) / r - .5).astype(np.float32), ((y1 - Y) / r - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=float('nan'))


sol = lambda lon, lat: lire(0, lon, lat)
surface = lambda lon, lat: lire(1, lon, lat)
hors = lambda lon, lat: lire(2, lon, lat) > .5
fetch = lambda data, cid, out='raw': rg.fetch(sol, surface, data, cid, out, hors)
grille = lambda *a: rg.grille(sol, *a)
photo = lambda *a: rg.photo(sol, *a)
if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
