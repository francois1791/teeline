"""Relief de l'Espagne (PNOA-LiDAR, Sistema Cartográfico Nacional, CC BY 4.0) sur l'emprise d'un data-*.json.

Source : le service WCS de l'IGN espagnol (servicios.idee.es/wcs-inspire/mdt), modèle de terrain à la maille 5 m, la plus fine
ouverte aux programmes. Les modèles plus fins (2 m, 0,5 m) et la hauteur de la végétation ne se téléchargent qu'à la main sur
le Centro de Descargas du CNIG : ce module ne les lit pas. Il n'y a donc pas de hauteur d'arbres (mnh à zéro).

  - péninsule et Baléares : ETRS89 / UTM 30 (EPSG:25830) ; Canaries : REGCAN95 / UTM 28 (EPSG:4083).

Sortie au même format que fetch_lidar.py (<id>_mnt.f32, <id>_mnh.f32, <id>.json avec crs).
Les morceaux restent dans l'atelier ($TEE_ATELIER/es). Crédit obligatoire : PNOA-LiDAR CC-BY 4.0 scne.es."""
import json, sys, os, math, subprocess, time, numpy as np, cv2
from pyproj import Transformer
from fetch_nrw import boucher
WCS = 'https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&COVERAGEID=Elevacion{crs}_5&FORMAT=application/asc&SUBSET=x({e0},{e1})&SUBSET=y({n0},{n1})'
CACHE = os.environ.get('TEE_ATELIER', '/home/user/w') + '/es'
PAS = 5      # maille du service, en mètres
BLOC = 1000  # côté d'un morceau demandé, en mètres


DEPOTS = [CACHE + '/depot', '/mnt/project-files/parcours-iberie/relief/', '/mnt/project-files/uploads/hearth/']   # où chercher les fichiers fins téléchargés à la main
_FINS = None


def fins():
    """Les modèles fins (MDT 0,5 m ou 2 m du Centro de Descargas, GeoTIFF) déposés à la main : liste de (chemin, crs, e0, n0, e1, n1, pas)."""
    global _FINS
    if _FINS is None:
        import tifffile; _FINS = []
        for d in DEPOTS:
            if not os.path.isdir(d): continue
            for f in sorted(os.listdir(d)):
                try:
                    with tifffile.TiffFile(f'{d}/{f}') as t:
                        p = t.pages[0]; g = p.tags; sc = g['ModelPixelScaleTag'].value; tp = g['ModelTiepointTag'].value
                        geo = p.geotiff_tags if hasattr(p, 'geotiff_tags') else {}; crs = int(geo.get('ProjectedCSTypeGeoKey', 0) or 0)
                        if crs in (25830, 25831, 25829, 4083, 32628) and sc[0] <= 2.5:
                            _FINS.append((f'{d}/{f}', 4083 if crs == 32628 else crs, tp[3], tp[4] - sc[1] * p.shape[0], tp[3] + sc[0] * p.shape[1], tp[4], sc[0]))
                except Exception: pass
    return _FINS


def fin(crs, e0, n0, e1, n1):
    """Le relief fin sur [e0, e1] x [n0, n1] (mètres du système crs), ramené à 0,5 m, nord en haut ; None si les fichiers déposés ne couvrent pas tout.
    Le fichier le plus fin gagne là où plusieurs se recouvrent."""
    import tifffile
    W, H = int(round((e1 - e0) * 2)), int(round((n1 - n0) * 2)); A = np.full((H, W), np.nan, np.float32); vu = np.zeros((H, W), bool); pas_max = 0
    for f, c, a0, b0, a1, b1, pas in sorted(fins(), key=lambda x: -x[6]):
        if c != crs or a1 <= e0 or a0 >= e1 or b1 <= n0 or b0 >= n1: continue
        x0 = max(e0, a0); x1 = min(e1, a1); y0 = max(n0, b0); y1 = min(n1, b1)
        c0 = int((x0 - a0) / pas); c1 = int(math.ceil((x1 - a0) / pas)); r0 = int((b1 - y1) / pas); r1 = int(math.ceil((b1 - y0) / pas))
        m = np.array(tifffile.imread(f)[r0:r1, c0:c1], np.float32)   # la dalle entière passe en mémoire (quelques centaines de Mo)
        m[(m < -500) | (m > 9000)] = np.nan
        # coin haut gauche du morceau lu, puis rééchantillonnage vers la grille à 0,5 m
        E = a0 + c0 * pas; N = b1 - r0 * pas
        u = ((e0 + (np.arange(W) + .5) * .5) - E) / pas - .5; v = (N - (n1 - (np.arange(H) + .5) * .5)) / pas - .5
        ok = (u >= -.5) & (u <= m.shape[1] - .5); okv = (v >= -.5) & (v <= m.shape[0] - .5)
        if not ok.any() or not okv.any(): continue
        mx, my = np.meshgrid(u[ok].astype(np.float32), v[okv].astype(np.float32))
        B = cv2.remap(m, mx, my, cv2.INTER_LINEAR if pas <= .5 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        S = A[np.ix_(okv, ok)]; S[~np.isnan(B)] = B[~np.isnan(B)]; A[np.ix_(okv, ok)] = S; vu[np.ix_(okv, ok)] = True; pas_max = max(pas_max, pas)
    if (~vu).mean() > 0.02: return None
    # un grand trou dans une dalle déposée est la mer (le relevé s'arrête au rivage) : niveau zéro
    trou = (np.isnan(A) & vu).astype(np.uint8); nb, lab, st, _ = cv2.connectedComponentsWithStats(trou, connectivity=8)
    bas = np.nanpercentile(A, 5) if np.isfinite(A).any() else 0
    for k in range(1, nb):
        if st[k, cv2.CC_STAT_AREA] * .25 > 5000 and bas < 15: A[lab == k] = 0
    if np.isnan(A).mean() > 0.02: return None
    return A, pas_max


def crs_de(lon):
    """Le système du relevé d'après la longitude : Canaries à l'ouest de 12° O, sinon péninsule et Baléares."""
    return 4083 if lon < -12 else 25830


def bloc(crs, e, n):
    """Un morceau de 1 km (coin bas gauche e, n en mètres, multiples de 1000), tableau 200 x 200, nord en haut ; NaN hors relevé."""
    os.makedirs(CACHE, exist_ok=True); f = f'{CACHE}/mdt5_{crs}_{e}_{n}.npy'; k = BLOC // PAS
    if os.path.exists(f): return np.load(f)
    for essai in range(6):
        r = subprocess.run(['curl', '-s', '--max-time', '120', WCS.format(crs=crs, e0=e, e1=e + BLOC, n0=n, n1=n + BLOC)], capture_output=True)
        t = r.stdout.decode('latin-1'); i = t.find('ncols')
        if i >= 0:
            L = t[i:].split('\n'); tete = {}; j = 0
            while j < len(L) and L[j][:1].isalpha():
                c = L[j].split(); tete[c[0].lower()] = float(c[1]); j += 1
            fin = next((q for q in range(j, len(L)) if L[q].startswith('--')), len(L))   # la réponse est en plusieurs parties
            v = np.array(' '.join(L[j:fin]).split(), np.float32)
            if int(tete['ncols']) == k and v.size == k * k:
                a = v.reshape(k, k); a[(a < -500) | (a == tete.get('nodata_value', -9999))] = np.nan; np.save(f, a); return a
        time.sleep(4)
    raise SystemExit(f'échec relief Espagne {crs} {e} {n}')


def mosaique(crs, e0, n0, e1, n1):
    """Tableau à 5 m (nord en haut) couvrant [e0, e1] x [n0, n1], bornes multiples de 1000."""
    k = BLOC // PAS; A = np.full(((n1 - n0) // PAS, (e1 - e0) // PAS), np.nan, np.float32)
    for E in range(e0, e1, BLOC):
        for N in range(n0, n1, BLOC):
            A[(n1 - N - BLOC) // PAS:(n1 - N) // PAS, (E - e0) // PAS:(E - e0) // PAS + k] = bloc(crs, E, N)
    return A


def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']; crs = crs_de(P['lon0']); T = Transformer.from_crs(4326, crs, always_xy=True)
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    E0 = e0 // BLOC * BLOC; N0 = n0 // BLOC * BLOC; E1 = -(-e1 // BLOC) * BLOC; N1 = -(-n1 // BLOC) * BLOC
    F = None
    for c in ((crs,) if crs == 4083 else (25830, 25831)):   # les fichiers fins des Baléares et de la Catalogne sont en UTM 31
        Tc = Transformer.from_crs(4326, c, always_xy=True); ENc = [Tc.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
        b = [math.floor(min(e for e, n in ENc) - 15), math.floor(min(n for e, n in ENc) - 15), math.ceil(max(e for e, n in ENc) + 15), math.ceil(max(n for e, n in ENc) + 15)]
        F = fin(c, *b)
        if F is not None:
            A, pas = F; sol, bad = boucher(A); mnt = sol.astype('<f4'); H, W = mnt.shape; mnh = np.zeros((H, W), '<f4')
            mnt.tofile(f'{out}/{cid}_mnt.f32'); mnh.tofile(f'{out}/{cid}_mnh.f32')
            json.dump({'bb': b, 'W': W, 'H': H, 'crs': c, 'pas_source': pas}, open(f'{out}/{cid}.json', 'w'))
            print(cid, 'mnt', W, H, 'relief fin déposé, maille %.1f m' % pas, 'hors relevé %.1f %%' % (100 * bad.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max())); return
    print(cid, ': pas de fichier fin déposé pour ce parcours, relief du service à 5 m')
    sol, bad = boucher(mosaique(crs, E0, N0, E1, N1))
    # passage à 0,5 m : le centre du pixel (i, j) à 5 m est à E0 + 5 j + 2,5 ; celui du pixel à 0,5 m à e0 + 0,5 u + 0,25
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    u = ((e0 - E0) + (np.arange(W) + .5) * .5) / PAS - .5; v = ((N1 - n1) + (np.arange(H) + .5) * .5) / PAS - .5
    mx, my = np.meshgrid(u.astype(np.float32), v.astype(np.float32))
    mnt = cv2.remap(sol, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype('<f4')
    mnh = np.zeros((H, W), '<f4')
    mnt.tofile(f'{out}/{cid}_mnt.f32'); mnh.tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': crs}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, 'hors relevé %.1f %%' % (100 * bad.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max()), '| pas de hauteur des arbres (maille 5 m)')


def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (relief provisoire de prep_course.py)."""
    crs = crs_de(W0); T = Transformer.from_crs(4326, crs, always_xy=True)
    lon, lat = np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0)); E, N = T.transform(lon, lat)
    e0 = int(E.min() - 10) // BLOC * BLOC; n0 = int(N.min() - 10) // BLOC * BLOC; e1 = -(-int(E.max() + 10) // BLOC) * BLOC; n1 = -(-int(N.max() + 10) // BLOC) * BLOC
    A, _ = boucher(mosaique(crs, e0, n0, e1, n1))
    return cv2.remap(A, ((E - e0) / PAS - .5).astype(np.float32), ((n1 - N) / PAS - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype('<f4')


if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
