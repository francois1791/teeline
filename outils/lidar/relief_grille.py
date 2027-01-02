"""Partie commune des modules de relief qui savent répondre « quelle altitude à ces points ? » (Pays-Bas, Irlande, Canada).

Le module donne deux fonctions, sol(lon, lat) et surface(lon, lat) : altitudes en mètres sur des tableaux de même forme, NaN hors du relevé.
Ici on en tire ce que nouveau.py attend : fetch (sol et hauteur des arbres à 0,5 m, en UTM du lieu), grille et photo (relief ombré)."""
import json, math, numpy as np, cv2
from pyproj import Transformer
from fetch_nrw import boucher


def fetch(sol, surface, data_path, cid, out='raw', hors=None):
    """hors(lon, lat), facultatif : vrai là où le relevé s'arrête dans le parcours ; prep_carte n'y trace ni courbe ni hachure."""
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']
    zone = int((P['lon0'] + 180) // 6) + 1; crs = 25800 + zone if 28 <= zone <= 38 and P['lat0'] > 0 else (32600 if P['lat0'] > 0 else 32700) + zone
    T = Transformer.from_crs(4326, crs, always_xy=True); R = Transformer.from_crs(crs, 4326, always_xy=True)
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    ll = R.transform(*np.meshgrid(e0 + (np.arange(W) + .5) / 2, n1 - (np.arange(H) + .5) / 2))
    brut = sol(*ll); mnt, trou = boucher(brut); mnt = mnt.astype('<f4')
    mnh = np.clip(np.nan_to_num(surface(*ll) - mnt, nan=0.0), 0, 80); mnh[(mnh < .5) | trou] = 0; mnh = mnh.astype('<f4')
    mnt.tofile(f'{out}/{cid}_mnt.f32'); mnh.tofile(f'{out}/{cid}_mnh.f32')
    if hors is not None: trou = hors(*ll); trou.astype(np.uint8).tofile(f'{out}/{cid}_hors.u8')
    json.dump(dict({'bb': [e0, n0, e1, n1], 'W': W, 'H': H, 'crs': crs}, **({'hors': 1} if hors is not None else {})), open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', W, H, 'hors relevé %.1f %%' % (100 * trou.mean()), 'min %.1f max %.1f' % (mnt.min(), mnt.max()), '| arbres max %.1f' % mnh.max())


def coord(S0, W0, N0, E0, DW, DH):
    return np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0))


def grille(sol, S0, W0, N0, E0, DW, DH):
    return boucher(sol(*coord(S0, W0, N0, E0, DW, DH)))[0].astype('<f4')


def photo(sol, s, w, n, e, W, H):
    """Relief ombré (BGR) là où aucune photo libre n'existe : greens, départs et bunkers s'y voient."""
    z = boucher(sol(*coord(s, w, n, e, W, H)))[0]; pas = max(.2, (n - s) * 111320 / H); z = cv2.GaussianBlur(z, (0, 0), max(.6, .6 / pas))
    gy, gx = np.gradient(z, pas); loc = z - cv2.GaussianBlur(z, (0, 0), 8 / pas)
    v = np.clip(150 + 260 * (gx + gy) + 90 * loc, 20, 245).astype(np.uint8); return cv2.merge([v, v, v])
