#!/usr/bin/env python3
"""Arbres réels là où le relevé laser du pays n'en donne pas : carte mondiale de hauteur de la végétation CHMv2
(Meta et World Resources Institute, CC BY 4.0, lue sur registry.opendata.aws/dataforgood-fb-forestsv2 le 2/1/2027).

    python3 outils/lidar/arbres_chm.py <id> [<id> ...] [--essai]

La carte donne une hauteur par point d'un mètre environ, calculée d'après des images satellite (© Vantor). Comparée aux arbres laser de
dix parcours déjà en ligne : 60 à 80 % de surface commune, place juste à quelques mètres près, petits arbres isolés souvent absents.
On garde la végétation de 3 m et plus, dans le contour du golf ; rien n'est ajouté à la main. Jamais d'arbre sur un green, un départ, un
bunker, un fairway ou de l'eau : le tracé est plus précis et plus récent que l'image. Quand la carte met des arbres sur plus de SEUIL des
fairways, l'image date d'avant les travaux ou elle est décalée : le parcours est refusé et reste sans arbres.
Écrit canopy_vec.json, retire les hachures sous le feuillage et met « arbres » dans la fiche. Ensuite : brancher.py."""
import json, math, os, re, sys
import cv2, numpy as np, rasterio
from rasterio.windows import Window
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.normpath(ICI + '/../..'); sys.path.insert(0, ICI)
import feuillages
B = 'https://dataforgood-fb-data.s3.amazonaws.com/forests/v2/global/dinov3_global_chm_v2_ml3/'
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='3')
HAUT, PAS, SEUIL = 3, 1.0, .15


def quadkey(lon, lat, z=10):
    n = 2 ** z; x = int((lon + 180) / 360 * n); y = int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
    return ''.join(str(((x >> i) & 1) + 2 * ((y >> i) & 1)) for i in range(z - 1, -1, -1))


def hauteurs(D):
    """Hauteur de la végétation (m) sur une grille d'un mètre dans le repère du parcours."""
    P = D['proj']; x0, z0, x1, z1 = D['ext']; X, Z = np.meshgrid(np.arange(x0, x1 + PAS, PAS), np.arange(z0, z1 + PAS, PAS))
    lon, lat = P['lon0'] + X / P['mx'], P['lat0'] - Z / P['my']; E, N = np.radians(lon) * 6378137, np.arcsinh(np.tan(np.radians(lat))) * 6378137; h = np.zeros(X.shape, np.float32)
    for k in {quadkey(a, b) for a in (lon.min(), lon.max()) for b in (lat.min(), lat.max())}:
        with rasterio.open(f'/vsicurl/{B}chm/{k}.tif') as d:
            t = d.transform; c, r = (E - t.c) / t.a - .5, (N - t.f) / t.e - .5
            c0, c1, r0, r1 = int(max(0, c.min() - 2)), int(min(d.width, c.max() + 3)), int(max(0, r.min() - 2)), int(min(d.height, r.max() + 3))
            if c1 <= c0 or r1 <= r0: continue
            a = d.read(1, window=Window(c0, r0, c1 - c0, r1 - r0)).astype(np.float32); a[a > 80] = 0
            h = np.maximum(h, cv2.remap(a, (c - c0).astype(np.float32), (r - r0).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0))
    return h


def masque(D, sh, polys, marge=0.):
    m = np.zeros(sh, np.uint8); x0, z0 = D['ext'][:2]
    for p in polys:
        if len(p) > 2: cv2.fillPoly(m, [np.round(np.array([[(x - x0) / PAS * 8, (z - z0) / PAS * 8] for x, z in p])).astype(np.int32)], 1, shift=3)
    n = int(round(marge / PAS)); return (cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * n + 1,) * 2)) if n else m) > 0


def calculer(cid):
    D = json.load(open(f'{RAC}/data-{cid}.json', encoding='utf-8')); h = hauteurs(D); sh = h.shape; A = lambda *k: [a['p'] for a in D['areas'] if a['k'] in k]
    golf = masque(D, sh, A('course'), 2); golf = golf if golf.any() else ~golf; v = (h >= HAUT) & golf
    jeu = masque(D, sh, A('fairway', 'green')); part = float((v & jeu).sum() / max(1, jeu.sum()))
    iles = masque(D, sh, [q for a in D['areas'] if a['k'] == 'water' for q in a.get('h', [])]); eau = masque(D, sh, A('water')) & ~iles
    v &= ~(masque(D, sh, A('green', 'tee', 'bunker'), 2) | jeu | eau | masque(D, sh, [b['p'] for b in D.get('blds', [])], 2))
    v = (cv2.GaussianBlur(cv2.morphologyEx(v.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(np.float32), (0, 0), .8) > .5).astype(np.uint8)
    cvec, c = feuillages.vectoriser(v, D['ext'][0], D['ext'][1], PAS, PAS, mini=12, tol=.7); return D, cvec, c, part, golf


def poser(cid, essai=False):
    D, cvec, c, part, golf = calculer(cid); dit = f'{cid} : {len(cvec)} contours, {c.sum() * PAS ** 2 / 1e4:.1f} ha ({100 * c.sum() / golf.sum():.0f} % du golf), végétation sur {100 * part:.1f} % des fairways'
    if part > SEUIL: print('REFUS', dit); return False
    print(dit)
    if essai: return True
    L = f'{RAC}/lidar/{cid}/'; js = lambda n, o: json.dump(o, open(L + n, 'w'), separators=(',', ':')); js('canopy_vec.json', cvec)
    H = json.load(open(L + 'hachures.json')); x0, z0 = D['ext'][:2]
    js('hachures.json', [q for q in H if not c[min(c.shape[0] - 1, max(0, int((q[1] + q[3]) / 2 - z0 + .5))), min(c.shape[1] - 1, max(0, int((q[0] + q[2]) / 2 - x0 + .5)))]])
    f = f'{RAC}/outils/parcours/fiches/{cid}.json'
    if not os.path.exists(f): return True   # île Maurice : pas de fiche, la note se met à la main dans catalogue.json
    t = open(f, encoding='utf-8').read()
    if cvec and '"arbres"' not in t: open(f, 'w', encoding='utf-8').write(re.sub(r'("relief":\s*"[a-z0-9]+")', r'\1,\n "arbres": "chm"', t, count=1)); assert json.load(open(f, encoding='utf-8'))['arbres'] == 'chm'
    return True


if __name__ == '__main__':
    for c in sys.argv[1:]:
        if not c.startswith('--'): poser(c, '--essai' in sys.argv)
