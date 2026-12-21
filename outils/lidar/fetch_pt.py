"""Relief du Portugal continental (levé LiDAR national de la Direção-Geral do Território, CC BY 4.0) sur l'emprise d'un data-*.json.

Le modèle de terrain à 0,5 m (MDT-50cm, dalles de 1 km, EPSG:3763) se télécharge sur https://cdd.dgterritorio.gov.pt avec un compte
gratuit : les GeoTIFF sont déposés à la main dans l'atelier ($TEE_ATELIER/pt/depot) ou à la racine des fichiers du projet.
La recherche des dalles, elle, est ouverte (dalles() ci-dessous donne les noms attendus). Le modèle de surface n'est pas demandé :
pas de hauteur d'arbres (mnh à zéro).

Sortie au même format que fetch_lidar.py. Crédit obligatoire : « Fonte: Direção-Geral do Território (DGT) », CC BY 4.0, données modifiées."""
import json, sys, os, math, re, subprocess, numpy as np, cv2
from pyproj import Transformer
from fetch_nrw import boucher
RECHERCHE = 'https://cdd.dgterritorio.gov.pt/dgt-be/v1/search'
CRS = 3763
DEPOTS = [os.environ.get('TEE_ATELIER', '/home/user/w') + '/pt/depot', '/mnt/project-files']
T = Transformer.from_crs(4326, CRS, always_xy=True)
_DALLES = None


def depot():
    """Les dalles déposées : liste de (chemin, e0, n0, e1, n1, pas). La même dalle déposée deux fois ne compte qu'une fois."""
    global _DALLES
    if _DALLES is None:
        import tifffile; vus = {}
        for d in DEPOTS:
            if not os.path.isdir(d): continue
            for f in sorted(os.listdir(d)):
                m = re.match(r'(MDT-50cm-\d{6})\b.*\.tiff?$', f)
                if not m or m.group(1) in vus: continue
                try:
                    with tifffile.TiffFile(f'{d}/{f}') as t:
                        p = t.pages[0]; pas = p.tags['ModelPixelScaleTag'].value[0]; tp = p.tags['ModelTiepointTag'].value
                        e, n = tp[3] - tp[0] * pas, tp[4] + tp[1] * pas
                        vus[m.group(1)] = (f'{d}/{f}', e, n - pas * p.shape[0], e + pas * p.shape[1], n, pas)
                except Exception as x: print('dalle illisible, à télécharger de nouveau :', f, x)
        _DALLES = list(vus.values())
    return _DALLES


def dalles(s, w, n, e):
    """Les noms des dalles publiées sur une emprise en degrés (recherche ouverte, sans compte)."""
    q = json.dumps({'collections': ['MDT-50cm'], 'bbox': [w, s, e, n], 'limit': 200})
    r = subprocess.run(['curl', '-sS', '-m', '60', '-X', 'POST', '-H', 'content-type: application/json', '-d', q, RECHERCHE], capture_output=True, text=True).stdout
    return sorted(x['id'] for x in json.loads(r)['features'])


def mosaique(e0, n0, e1, n1):
    """Le relief sur [e0, e1] x [n0, n1], maille 0,5 m, nord en haut ; NaN là où aucune dalle n'est déposée. Rend aussi le masque des dalles lues."""
    import tifffile
    W, H = int(round((e1 - e0) * 2)), int(round((n1 - n0) * 2)); A = np.full((H, W), np.nan, np.float32); vu = np.zeros((H, W), bool)
    for f, a0, b0, a1, b1, pas in depot():
        if a1 <= e0 or a0 >= e1 or b1 <= n0 or b0 >= n1: continue
        m = np.array(tifffile.imread(f), np.float32); m[(m < -500) | (m > 9000)] = np.nan
        u = ((e0 + (np.arange(W) + .5) * .5) - a0) / pas - .5; v = (b1 - (n1 - (np.arange(H) + .5) * .5)) / pas - .5
        ok = (u >= -.5) & (u <= m.shape[1] - .5); okv = (v >= -.5) & (v <= m.shape[0] - .5)
        if not ok.any() or not okv.any(): continue
        mx, my = np.meshgrid(u[ok].astype(np.float32), v[okv].astype(np.float32)); B = cv2.remap(m, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        S = A[np.ix_(okv, ok)]; S[~np.isnan(B)] = B[~np.isnan(B)]; A[np.ix_(okv, ok)] = S; vu[np.ix_(okv, ok)] = True
    # un grand trou au bord d'une dalle basse est la mer : niveau zéro
    nb, lab, st, _ = cv2.connectedComponentsWithStats((np.isnan(A) & vu).astype(np.uint8), connectivity=8)
    bas = np.nanpercentile(A, 5) if np.isfinite(A).any() else 0
    for k in range(1, nb):
        if st[k, cv2.CC_STAT_AREA] * .25 > 5000 and bas < 15: A[lab == k] = 0
    return A, vu


def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']
    LL = [(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]; EN = [T.transform(*q) for q in LL]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    A, vu = mosaique(e0, n0, e1, n1); manque = (~vu).mean()
    if manque > .002:   # le rivage n'a pas de dalle au large : la mer ; ailleurs il manque un fichier
        noms = {re.match(r'MDT-50cm-\d{6}', os.path.basename(f[0])).group(0) for f in depot()}
        lon = [q[0] for q in LL]; lat = [q[1] for q in LL]; reste = [d for d in dalles(min(lat), min(lon), max(lat), max(lon)) if re.match(r'MDT-50cm-\d{6}', d).group(0) not in noms]
        if reste: raise SystemExit(f'{cid} : dalles à déposer : ' + ', '.join(reste))
        A[~vu] = 0
    sol, bad = boucher(A); mnt = sol.astype('<f4'); H, W = mnt.shape; mnt.tofile(f'{out}/{cid}_mnt.f32'); np.zeros((H, W), '<f4').tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': CRS}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, 'relief fin déposé, maille 0,5 m', 'hors relevé %.1f %%' % (100 * bad.mean()), 'min %.1f max %.1f' % (sol.min(), sol.max()))


def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (relief provisoire de prep_course.py) ; à zéro tant que les dalles ne sont pas déposées."""
    lon, lat = np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0)); E, N = T.transform(lon, lat)
    e0 = math.floor(E.min() - 5); n0 = math.floor(N.min() - 5); e1 = math.ceil(E.max() + 5); n1 = math.ceil(N.max() + 5)
    A, _ = mosaique(e0, n0, e1, n1)
    if not np.isfinite(A).any(): return np.zeros((DH, DW), '<f4')
    A, _ = boucher(A)
    return cv2.remap(A, ((E - e0) * 2 - .5).astype(np.float32), ((n1 - N) * 2 - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype('<f4')


if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
