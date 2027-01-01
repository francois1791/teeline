"""Photos du satellite Satellogic (EarthView, fin 2022, 1 m, CC BY 4.0), là où ni photo aérienne ni relief ouverts n'existent (Maroc).

satellogic.json donne, par golf, les couches à lire, une par date, de la moins bonne à la meilleure, avec le noir et le blanc de chaque date
(les valeurs brutes sont reprises pour que toutes les vignettes aient la même teinte). Terrain à plat : aucun relevé ouvert."""
import os, json, subprocess, numpy as np, cv2
from pyproj import Transformer
from fetch_plat import fetch, grille
ICI = os.path.dirname(os.path.abspath(__file__)); DOS = os.environ.get('TEE_ATELIER', '/home/user/w') + '/satellogic'; _M = {}


def mosaique(k, G):
    """Mosaïque BGR (float32) et coin haut gauche, en UTM, d'un golf."""
    if k in _M: return _M[k]
    import tifffile; L = []
    os.makedirs(DOS, exist_ok=True)
    for h, lo, hi in ((h, c['bas'], c['haut']) for c in G['couches'] for h in c['vignettes']):
        p = f"{DOS}/{h.split('/')[-1]}"
        if not os.path.exists(p): subprocess.run(['curl', '-sS', '--fail', '-o', p + '.part', h], check=True); os.replace(p + '.part', p)
        with tifffile.TiffFile(p) as t: a = t.pages[0].asarray().astype(np.float32); tie = t.pages[0].tags['ModelTiepointTag'].value
        v = a[..., 0] > 0; a = (a[..., [2, 1, 0]] - np.array(lo, np.float32)) / (np.array(hi, np.float32) - np.array(lo, np.float32)); L.append((a, v, int(round(tie[3])), int(round(tie[4]))))
    e0, n1 = min(l[2] for l in L), max(l[3] for l in L); W = max(l[2] + l[0].shape[1] for l in L) - e0; H = n1 - min(l[3] - l[0].shape[0] for l in L)
    M = np.zeros((H, W, 3), np.float32)
    for a, v, e, n in L:
        y, x = n1 - n, e - e0; M[y:y + a.shape[0], x:x + a.shape[1]][v] = a[v]
    _M[k] = M, e0, n1; return _M[k]


def photo(s, w, n, e, W, H):
    k, G = min(json.load(open(ICI + '/satellogic.json')).items(), key=lambda i: abs(i[1]['centre'][0] - (w + e) / 2) + abs(i[1]['centre'][1] - (s + n) / 2))
    M, e0, n1 = mosaique(k, G)
    E, N = Transformer.from_crs(4326, G['crs'], always_xy=True).transform(*np.meshgrid(w + (np.arange(W) + .5) / W * (e - w), n - (np.arange(H) + .5) / H * (n - s)))
    im = cv2.remap(M, (E - e0 - .5).astype(np.float32), (n1 - N - .5).astype(np.float32), cv2.INTER_CUBIC)
    return (255 * np.clip(im, 0, 1) ** .7).astype(np.uint8)
