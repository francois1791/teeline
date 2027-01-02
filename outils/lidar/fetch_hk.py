"""Hong Kong : relevé laser de 2020 (CEDD, modèle de terrain à la maille 0,5 m, EPSG:2326), données ouvertes du portail CSDI, usage commercial permis avec citation.

Une dalle couvre 750 x 600 m. Les adresses sont prises dans l'atelier (hk/dalles.json), les zips aussi (hk/<dalle>.zip, un GeoTIFF chacun)."""
import os, json, zipfile, numpy as np, cv2
from pyproj import Transformer
import relief_grille as rg
DOS = os.environ.get('TEE_ATELIER', '/home/user/w') + '/hk'; T = Transformer.from_crs(4326, 2326, always_xy=True); _D = {}


def _dalle(n):
    """(tableau, xmin, ymax, pas) d'une dalle, ou None si elle n'est pas dans l'atelier."""
    if n not in _D:
        import rasterio; f = f'{DOS}/{n}.zip'; _D[n] = None
        if zipfile.is_zipfile(f):
            z = zipfile.ZipFile(f); t = [x for x in z.namelist() if x.lower().endswith('.tif')][0]
            with rasterio.MemoryFile(z.read(t)) as m, m.open() as r:
                a = r.read(1).astype(np.float32); a[(a == r.nodata) | (a < -50) | (a > 1500)] = np.nan; _D[n] = a, r.transform.c, r.transform.f, r.transform.a
    return _D[n]


def sol(lon, lat):
    E, N = T.transform(np.asarray(lon, np.float64), np.asarray(lat, np.float64)); h = np.full(E.shape, np.nan, np.float32)
    for n, d in json.load(open(DOS + '/dalles.json')).items():
        x0, y0, x1, y1 = d['b']
        if x1 < E.min() or x0 > E.max() or y1 < N.min() or y0 > N.max() or (t := _dalle(n)) is None: continue
        a, c, f, p = t; X = ((E - c) / p - .5).astype(np.float32); Y = ((f - N) / p - .5).astype(np.float32)
        m = (X > -1) & (Y > -1) & (X < a.shape[1]) & (Y < a.shape[0]) & np.isnan(h)
        if m.any(): v = cv2.remap(a, X, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); h[m] = v[m]
    # sans mesure : un étang est laissé vide (relief_grille le comble d'après ses rives), une grande tache qui touche le bord du cadre est la mer, à zéro
    k, L, st, _ = cv2.connectedComponentsWithStats(np.isnan(h).astype(np.uint8)); H, W = h.shape
    for i in range(1, k):
        x, y, w, hh, n = st[i]
        if (x == 0 or y == 0 or x + w == W or y + hh == H) and n > .01 * H * W: h[L == i] = 0
    return h.astype(np.float32)


fetch = lambda data, cid, out='raw': rg.fetch(sol, sol, data, cid, out)   # pas de modèle de surface : pas de hauteur d'arbres
grille = lambda *a: rg.grille(sol, *a)
photo = lambda *a: rg.photo(sol, *a)
if __name__ == '__main__': import sys; fetch(sys.argv[1], sys.argv[2])
