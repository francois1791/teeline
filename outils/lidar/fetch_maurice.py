"""MNT de l'île Maurice (Land Drainage Authority, 2021, maille 1 m, UTM 40S) découpé sur l'emprise d'un data-*.json.
Sortie au même format que fetch_lidar.py, rééchantillonnée à 0,5 m ; pas de hauteur des arbres (MNH à zéro)."""
import json, sys, math, numpy as np, cv2, tifffile, imagecodecs
from pyproj import Transformer
TIF = './maurice/dem/MNT_2021.tif'; X0, Y0 = 531899.835304, 7791300.682995   # coin haut gauche
def fetch(data_path, cid, out='./raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']
    T = Transformer.from_crs(4326, 32740, always_xy=True)
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    c0 = int(e0 - X0); r0 = int(Y0 - n1); w = e1 - e0; h = n1 - n0
    e0 = X0 + c0; n1 = Y0 - r0
    with tifffile.TiffFile(TIF) as t:
        p = t.pages[0]; H, W = p.shape; tw = p.tilewidth; th = p.tilelength; across = -(-W // tw); fh = t.filehandle
        A = np.full((h, w), np.nan, np.float32)
        for tr in range(r0 // th, (r0 + h - 1) // th + 1):
            for tc in range(c0 // tw, (c0 + w - 1) // tw + 1):
                i = tr * across + tc; fh.seek(p.dataoffsets[i]); raw = fh.read(p.databytecounts[i])
                a = np.frombuffer(imagecodecs.lzw_decode(raw), '<f4')[:tw * th].reshape(th, tw)
                ys = max(tr * th, r0); ye = min((tr + 1) * th, r0 + h); xs = max(tc * tw, c0); xe = min((tc + 1) * tw, c0 + w)
                A[ys - r0:ye - r0, xs - c0:xe - c0] = a[ys - tr * th:ye - tr * th, xs - tc * tw:xe - tc * tw]
    bad = ~(A > -1000) ; A[bad] = 0.0    # mer et hors relevé : niveau 0
    B = cv2.resize(A, (w * 2, h * 2), interpolation=cv2.INTER_CUBIC).astype('<f4')
    B.tofile(f'{out}/{cid}_mnt.f32'); np.zeros_like(B).tofile(f'{out}/{cid}_mnh.f32')
    json.dump({'bb': [e0, n1 - h, e0 + w, n1], 'W': w * 2, 'H': h * 2, 'crs': 32740}, open(f'{out}/{cid}.json', 'w'))
    print(cid, 'mnt', w, h, 'hors relevé %.1f %%' % (100 * bad.mean()), 'min %.1f max %.1f' % (A.min(), A.max()))
if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
def grille(S0, W0, N0, E0, DW, DH):
    """Relief sur une grille lon/lat (pour le relief provisoire de prep_course.py)."""
    T = Transformer.from_crs(4326, 32740, always_xy=True)
    lon, lat = np.meshgrid(W0 + (np.arange(DW) + .5) / DW * (E0 - W0), N0 - (np.arange(DH) + .5) / DH * (N0 - S0)); E, N = T.transform(lon, lat)
    c0 = int(E.min() - X0) - 2; r0 = int(Y0 - N.max()) - 2; w = int(E.max() - E.min()) + 6; h = int(N.max() - N.min()) + 6
    with tifffile.TiffFile(TIF) as t:
        p = t.pages[0]; tw = p.tilewidth; th = p.tilelength; across = -(-p.shape[1] // tw); fh = t.filehandle; A = np.zeros((h, w), np.float32)
        for tr in range(r0 // th, (r0 + h - 1) // th + 1):
            for tc in range(c0 // tw, (c0 + w - 1) // tw + 1):
                i = tr * across + tc; fh.seek(p.dataoffsets[i]); a = np.frombuffer(imagecodecs.lzw_decode(fh.read(p.databytecounts[i])), '<f4')[:tw * th].reshape(th, tw)
                ys = max(tr * th, r0); ye = min((tr + 1) * th, r0 + h); xs = max(tc * tw, c0); xe = min((tc + 1) * tw, c0 + w)
                A[ys - r0:ye - r0, xs - c0:xe - c0] = a[ys - tr * th:ye - tr * th, xs - tc * tw:xe - tc * tw]
    A[~(A > -1000)] = 0
    return cv2.remap(A, (E - X0 - c0 - .5).astype(np.float32), (Y0 - N - r0 - .5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype('<f4')
