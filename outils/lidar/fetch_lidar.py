"""MNT et MNH LiDAR HD (IGN, WMS-R data.geopf.fr) en Lambert-93 à 0,5 m, sur l'emprise d'un fichier data-*.json."""
import json, sys, os, math, subprocess, numpy as np
from pyproj import Transformer
def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']
    re = 55 < P['lon0'] < 56; crs, sys_ = (2975, 'RGR92UTM40S') if re else (2154, 'LAMB93')  # La Réunion : même LiDAR HD, en UTM 40 sud
    T = Transformer.from_crs(4326, crs, always_xy=True)
    pts = [(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    EN = [T.transform(*p) for p in pts]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15)
    e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    W, H = (e1 - e0) * 2, (n1 - n0) * 2
    meta = {'bb': [e0, n0, e1, n1], 'W': W, 'H': H, **({'crs': crs} if re else {})}
    for lay, name in (('IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.' + sys_, 'mnt'), ('IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.' + sys_, 'mnh')):
        dst = f'{out}/{cid}_{name}.f32'
        if os.path.exists(dst): continue
        A = np.zeros((H, W), '<f4'); TS = 2000
        for ty in range(0, H, TS):
            for tx in range(0, W, TS):
                w, h = min(TS, W - tx), min(TS, H - ty)
                bb = (e0 + tx / 2, n1 - (ty + h) / 2, e0 + (tx + w) / 2, n1 - ty / 2)
                url = ('https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=%s&STYLES=&CRS=EPSG:%d&BBOX=%s&WIDTH=%d&HEIGHT=%d&FORMAT=image/x-bil;bits=32' % (lay, crs, ','.join(map(str, bb)), w, h))
                for k in range(4):
                    r = subprocess.run(['curl', '-s', '--max-time', '120', url], capture_output=True)
                    if len(r.stdout) == w * h * 4: break
                    print('  nouvel essai', name, tx, ty, len(r.stdout), r.stdout[:200])
                else: raise SystemExit('échec ' + url)
                A[ty:ty + h, tx:tx + w] = np.frombuffer(r.stdout, '<f4').reshape(h, w)
        A.tofile(dst)
        v = A[A > -1000]; print(cid, name, W, H, 'valides %.1f %%' % (100 * v.size / A.size), 'min %.1f max %.1f' % (v.min(), v.max()) if v.size else '')
    json.dump(meta, open(f'{out}/{cid}.json', 'w'))
if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
