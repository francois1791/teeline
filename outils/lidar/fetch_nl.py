"""Relief des Pays-Bas : Actueel Hoogtebestand Nederland (AHN), maille 0,5 m, service WCS de PDOK (domaine public CC0 1.0, lu dans la réponse du service).

  - dtm_05m : sol nu ; les bâtiments et l'eau y sont des trous, bouchés par relief_grille ;
  - dsm_05m : surface ; hauteur des arbres = surface - sol.

Morceaux de 500 m en Amersfoort / RD New (EPSG:28992), gardés dans l'atelier ($TEE_ATELIER/nl)."""
import sys, os, subprocess, time, warnings, logging, numpy as np, cv2, tifffile
from pyproj import Transformer
import relief_grille as rg
logging.getLogger('tifffile').setLevel(logging.CRITICAL)
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/nl'; COTE = 500
URL = 'https://service.pdok.nl/rws/ahn/wcs/v1_0?SERVICE=WCS&version=2.0.1&request=GetCoverage&CoverageId={c}&format=image/tiff&subset=x({x0},{x1})&subset=y({y0},{y1})'
T = Transformer.from_crs(4326, 28992, always_xy=True)


def morceau(couche, x, y):
    os.makedirs(CACHE, exist_ok=True); f = f'{CACHE}/{couche}_{x}_{y}.tif'
    for essai in range(4):
        if os.path.exists(f):
            try:
                a = tifffile.imread(f).astype(np.float32); assert a.shape == (2 * COTE, 2 * COTE), a.shape; a[np.abs(a) > 1000] = np.nan; return a
            except Exception: os.remove(f)
        subprocess.run(['curl', '-sS', '-m', '120', '-o', f, URL.format(c=couche, x0=x, x1=x + COTE, y0=y, y1=y + COTE)]); time.sleep(essai)
    raise SystemExit(f'PDOK ne répond pas pour {couche} {x} {y}')


def lire(couche, lon, lat):
    X, Y = T.transform(lon, lat); x0, x1, y0, y1 = (int(v // COTE) * COTE for v in (X.min() - 2, X.max() + 2, Y.min() - 2, Y.max() + 2))
    A = np.vstack([np.hstack([morceau(couche, x, y) for x in range(x0, x1 + 1, COTE)]) for y in range(y1, y0 - 1, -COTE)])
    return cv2.remap(A, ((X - x0) * 2 - .5).astype(np.float32), ((y1 + COTE - Y) * 2 - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=float('nan'))


sol = lambda lon, lat: lire('dtm_05m', lon, lat)
surface = lambda lon, lat: lire('dsm_05m', lon, lat)
fetch = lambda data, cid, out='raw': rg.fetch(sol, surface, data, cid, out)
grille = lambda *a: rg.grille(sol, *a)
if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
