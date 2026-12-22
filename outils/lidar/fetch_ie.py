"""Relief de l'Irlande : relevés laser ouverts du Geological Survey Ireland, de l'Office of Public Works et de Transport Infrastructure Ireland (CC BY 4.0).

Les couches de couverture du GSI disent quelle archive .zip couvre quel endroit ; chaque archive contient un sol nu (_DTM.tif) et une surface
(_DSM.tif) en Irish Transverse Mercator (EPSG:2157), maille 1 ou 2 m. Archives gardées dans l'atelier ($TEE_ATELIER/ie).
La maille la plus fine passe devant ; à maille égale, le relevé le plus récent."""
import sys, os, json, re, io, subprocess, zipfile, urllib.parse, numpy as np, cv2, tifffile
from pyproj import Transformer
import relief_grille as rg
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/ie'
BASE = 'https://gsi.geodata.gov.ie/server/rest/services/Lidar/IE_GSI_LiDAR_Coverage_{}_IE26_ITM/MapServer/{}/query?'
COUVERTURES = {'GSI_Phase2': 12, 'GSI_DCHG_DP': 0, 'OPW_NASC': 3, 'OPW': 3, 'TII': 0, 'OPW_Cork': 2}   # nom de la couche : son numéro
T = Transformer.from_crs(4326, 2157, always_xy=True)
_A = {}


def archives(lon, lat):
    """[(maille, -année, adresse, licence)] des archives qui touchent l'emprise, la meilleure d'abord."""
    b = ','.join(f'{v:.5f}' for v in (lon.min(), lat.min(), lon.max(), lat.max()))
    if b in _A: return _A[b]
    L = []
    for c in COUVERTURES:
        q = urllib.parse.urlencode(dict(geometry=b, geometryType='esriGeometryEnvelope', inSR=4326, spatialRel='esriSpatialRelIntersects', outFields='*', returnGeometry='false', f='json'))
        r = json.loads(subprocess.run(['curl', '-sS', '-m', '60', BASE.format(c, COUVERTURES[c]) + q], capture_output=True, text=True, check=True).stdout)
        if 'error' in r: raise SystemExit(f'GSI {c} : {r}')
        for f in r.get('features', []):
            a = f['attributes']; an = re.findall(r'(?:19|20)\d\d', str(a.get('DATECAPTUR') or ''))
            if a.get('DATA_URL'): L.append((float(a.get('RESOLUTION') or 9), -int(an[-1]) if an else 0, a['DATA_URL'], (a.get('LICENCE') or '')))
    _A[b] = sorted(set(L)); return _A[b]


def image(url, quoi):
    """(tableau, est du bord gauche, nord du bord haut, maille) du sol ou de la surface d'une archive ; None si elle ne l'a pas."""
    os.makedirs(CACHE, exist_ok=True); f = f"{CACHE}/{url.rsplit('/', 1)[1]}"
    for essai in range(3):
        if os.path.exists(f) and zipfile.is_zipfile(f): break
        subprocess.run(['curl', '-sS', '-m', '300', '-o', f, url])
    else: raise SystemExit('échec ' + url)
    with zipfile.ZipFile(f) as Z:
        nom = [n for n in Z.namelist() if n.lower().endswith(quoi + '.tif')]
        if not nom: return None
        with tifffile.TiffFile(io.BytesIO(Z.read(nom[0]))) as F:
            p = F.pages[0]; m = p.tags['ModelPixelScaleTag'].value[0]; t = p.tags['ModelTiepointTag'].value; a = p.asarray().astype(np.float32)
    a[np.abs(a) > 2000] = np.nan; a[a == 0] = np.nan if (a == 0).mean() > .02 else 0
    return a, t[3] - t[0] * m, t[4] + t[1] * m, m


def lire(quoi, lon, lat):
    X, Y = T.transform(lon, lat); out = np.full(lon.shape, np.nan, np.float32)
    for groupe in sorted({(m, an) for m, an, _, _ in archives(lon, lat)}):   # d'abord assembler les archives d'un même relevé, pour ne pas laisser de couture
        L = [image(u, quoi) for m, an, u, _ in archives(lon, lat) if (m, an) == groupe]; L = [i for i in L if i]
        if not L: continue
        m = L[0][3]; g = min(i[1] for i in L); h = max(i[2] for i in L); d = max(i[1] + i[0].shape[1] * m for i in L); b = min(i[2] - i[0].shape[0] * m for i in L)
        A = np.full((int(round((h - b) / m)), int(round((d - g) / m))), np.nan, np.float32)
        for a, e, n, _ in L:
            l, c = int(round((h - n) / m)), int(round((e - g) / m)); q = A[l:l + a.shape[0], c:c + a.shape[1]]; np.copyto(q, a[:q.shape[0], :q.shape[1]], where=np.isfinite(a[:q.shape[0], :q.shape[1]]))
        v = cv2.remap(A, ((X - g) / m - .5).astype(np.float32), ((h - Y) / m - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=float('nan'))
        out = np.where(np.isfinite(out), out, v)
        if np.isfinite(out).all(): break
    return out


sol = lambda lon, lat: lire('dtm', lon, lat)
surface = lambda lon, lat: lire('dsm', lon, lat)
fetch = lambda data, cid, out='raw': rg.fetch(sol, surface, data, cid, out)
grille = lambda *a: rg.grille(sol, *a)
photo = lambda *a: rg.photo(sol, *a)
if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
