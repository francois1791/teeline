"""Relief de la Polynésie française : modèles de terrain de la Direction des affaires foncières, data.gouv.fr, CC BY.

Moorea : relevé laser de 2015, maille 1 m. Tahiti : modèle de 2013 tiré d'images satellite, maille 5 m (arrondi au mètre, lissé : pentes générales seulement).
Les fichiers (TIFF, RGPF / UTM 6 sud, EPSG:3297) sont gardés dans l'atelier. Même format de sortie que les autres modules."""
import os, subprocess, numpy as np, cv2
from pyproj import Transformer
import relief_grille as rg
DOS = os.environ.get('TEE_ATELIER', '/home/user/w') + '/pf'
URL = 'https://static.data.gouv.fr/resources/modeles-numerique-de-terrain-mnt-des-iles-de-la-polyensie-francaise/'
ILES = [(-149.95, -17.62, -149.74, -17.46, 'moo.tiff', '20200428-004604/mnt-idv-moo-2015-0.tiff', 1.0), (-149.74, -17.95, -149.1, -17.48, 'tht13.tiff', '20200428-000044/mnt-idv-tht-2013-0.tiff', 5.0)]
T = Transformer.from_crs(4326, 3297, always_xy=True)


def sol(lon, lat):
    import tifffile
    x, y = float(np.mean(lon)), float(np.mean(lat))
    f, u, pas = next((i[4:] for i in ILES if i[0] <= x <= i[2] and i[1] <= y <= i[3]), (None, None, None))
    if f is None: raise SystemExit('fetch_pf : hors de Tahiti et Moorea')
    p = f'{DOS}/{f}'
    if not os.path.exists(p): os.makedirs(DOS, exist_ok=True); subprocess.run(['curl', '-sS', '--fail', '-o', p + '.part', URL + u], check=True); os.replace(p + '.part', p)
    with tifffile.TiffFile(p) as t:
        g = t.pages[0]; tie = g.tags['ModelTiepointTag'].value; H, W = g.shape
        e, n = T.transform(np.asarray(lon, float), np.asarray(lat, float)); c = (e - tie[3]) / pas; r = (tie[4] - n) / pas
        c0, c1, r0, r1 = max(0, int(c.min()) - 24), min(W, int(c.max()) + 25), max(0, int(r.min()) - 24), min(H, int(r.max()) + 25)
        tw, th = g.tilewidth, g.tilelength; A = np.full((r1 - r0, c1 - c0), np.nan, np.float32); nt = -(-W // tw)
        for ty in range(r0 // th, (r1 - 1) // th + 1):
            for tx in range(c0 // tw, (c1 - 1) // tw + 1):
                k = ty * nt + tx; t.filehandle.seek(g.dataoffsets[k]); d = g.decode(t.filehandle.read(g.databytecounts[k]), k)[0]
                if d is None: continue
                d = np.squeeze(d).astype(np.float32); d[(d < -0.5) | (d > 3000)] = np.nan; Y, X = ty * th, tx * tw
                a, b, i, j = max(Y, r0), min(Y + d.shape[0], r1), max(X, c0), min(X + d.shape[1], c1); A[a - r0:b - r0, i - c0:j - c0] = d[a - Y:b - Y, i - X:j - X]
    A, bad = rg.boucher(A); A = cv2.GaussianBlur(A, (0, 0), .5 if pas == 1 else 6)   # Tahiti est arrondi au mètre : lissé sur 30 m
    q = ((c - c0 - .5).astype(np.float32), (r - r0 - .5).astype(np.float32)); z = cv2.remap(A, *q, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    z[cv2.remap(bad.astype(np.uint8), *q, cv2.INTER_NEAREST) > 0] = np.nan; return z


fetch = lambda data, cid, out='raw': rg.fetch(sol, sol, data, cid, out)
grille = lambda *a: rg.grille(sol, *a)
photo = lambda *a: rg.photo(sol, *a)
