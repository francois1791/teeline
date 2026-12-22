"""Relief du Canada : mosaïque HRDEM (série CanElevation, Ressources naturelles Canada), maille 1 m, Licence du gouvernement ouvert - Canada.

Deux grands GeoTIFF par dalle (dtm : sol nu ; dsm : surface), lus à distance sur l'emprise seulement (rasterio, /vsicurl) ;
l'emprise lue est gardée dans l'atelier ($TEE_ATELIER/ca). Hauteur des arbres = surface - sol. pip install rasterio."""
import sys, os, json, subprocess, hashlib, numpy as np, cv2
import relief_grille as rg
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/ca'
STAC = 'https://datacube.services.geo.ca/stac/api/search?collections=hrdem-mosaic-1m&limit=20&bbox={},{},{},{}'
REMP = {}


def dalles(lon, lat):
    b = [round(float(v), 5) for v in (lon.min() - .0005, lat.min() - .0005, lon.max() + .0005, lat.max() + .0005)]
    r = subprocess.run(['curl', '-sS', '-m', '60', STAC.format(*b)], capture_output=True, text=True, check=True)
    return [{k: f['assets'][k]['href'] for k in ('dtm', 'dsm')} for f in json.loads(r.stdout)['features']]


def lire(couche, lon, lat):
    import rasterio
    from rasterio.warp import transform
    os.makedirs(CACHE, exist_ok=True); b = (lon.min(), lat.min(), lon.max(), lat.max(), lon.shape)
    f = f'{CACHE}/{couche}_{hashlib.md5(repr(b).encode()).hexdigest()[:12]}.npy'
    if os.path.exists(f): return np.load(f)
    out = np.full(lon.shape, np.nan, np.float32); env = dict(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2')
    if os.environ.get('CURL_CA_BUNDLE'): env['GDAL_CURL_CA_BUNDLE'] = os.environ['CURL_CA_BUNDLE']   # rasterio apporte ses propres certificats et ignore sinon ceux de la machine
    with rasterio.Env(**env):
        for d in dalles(lon, lat):
            with rasterio.open(d[couche]) as R:
                X, Y = (np.reshape(v, lon.shape) for v in transform('EPSG:4326', R.crs, lon.ravel(), lat.ravel()))
                c, l = ~R.transform * (X, Y); c0, l0 = int(np.floor(c.min())) - 2, int(np.floor(l.min())) - 2; c1, l1 = int(np.ceil(c.max())) + 2, int(np.ceil(l.max())) + 2
                w0, h0, w1, h1 = max(c0, 0), max(l0, 0), min(c1, R.width), min(l1, R.height)
                if w1 - w0 < 2 or h1 - h0 < 2: continue
                a = R.read(1, window=((h0, h1), (w0, w1))).astype(np.float32); a[(a == R.nodata) | (np.abs(a) > 9000)] = np.nan
                v = cv2.remap(a, (c - w0 - .5).astype(np.float32), (l - h0 - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=float('nan'))
                out = np.where(np.isfinite(out), out, v)
    np.save(f, out); return out


sol = lambda lon, lat: lire('dtm', lon, lat)
surface = lambda lon, lat: lire('dsm', lon, lat)
fetch = lambda data, cid, out='raw': rg.fetch(sol, surface, data, cid, out)
grille = lambda *a: rg.grille(sol, *a)
photo = lambda *a: rg.photo(sol, *a)
if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
