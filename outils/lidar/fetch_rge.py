"""RGE ALTI (MNT, maille 1 m) et modèle de surface de l'IGN, là où le LiDAR HD n'est pas encore publié (sud du Morbihan en janvier 2027).
Même rangement que fetch_lidar : Lambert-93, grille de 0,5 m (interpolée). Hauteur des arbres = surface moins terrain, calculée par photo : moins fine que le LiDAR."""
import json, math, os, subprocess, sys, numpy as np, cv2
from pyproj import Transformer
COUCHES = {'mnt': 'RGEALTI-MNT_PYR-ZIP_FXX_LAMB93_WMS', 'mns': 'ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES.MNS'}
def couche(lay, e0, n0, e1, n1):
    W, H = e1 - e0, n1 - n0; A = np.zeros((H, W), '<f4'); TS = 2000
    for ty in range(0, H, TS):
        for tx in range(0, W, TS):
            w, h = min(TS, W - tx), min(TS, H - ty); bb = (e0 + tx, n1 - ty - h, e0 + tx + w, n1 - ty)
            url = f"https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={lay}&STYLES=&CRS=EPSG:2154&BBOX={','.join(map(str, bb))}&WIDTH={w}&HEIGHT={h}&FORMAT=image/x-bil;bits=32"
            for k in range(4):
                r = subprocess.run(['curl', '-s', '--max-time', '120', url], capture_output=True)
                if len(r.stdout) == w * h * 4: break
            else: raise SystemExit('échec ' + url)
            A[ty:ty + h, tx:tx + w] = np.frombuffer(r.stdout, '<f4').reshape(h, w)
    return A
def fetch(data_path, cid, out='raw'):
    D = json.load(open(data_path)); P = D['proj']; x0, z0, x1, z1 = D['ext']; T = Transformer.from_crs(4326, 2154, always_xy=True)
    EN = [T.transform(P['lon0'] + x / P['mx'], P['lat0'] - z / P['my']) for x in (x0, x1) for z in (z0, z1)]
    e0 = math.floor(min(e for e, n in EN) - 15); n0 = math.floor(min(n for e, n in EN) - 15); e1 = math.ceil(max(e for e, n in EN) + 15); n1 = math.ceil(max(n for e, n in EN) + 15)
    meta = {'bb': [e0, n0, e1, n1], 'W': (e1 - e0) * 2, 'H': (n1 - n0) * 2}; f = f'{out}/{cid}'
    if os.path.exists(f + '_mnt.f32') and os.path.exists(f + '.json') and json.load(open(f + '.json')) == meta and os.path.getsize(f + '_mnh.f32') == meta['W'] * meta['H'] * 4: return
    t, s = (couche(COUCHES[k], e0, n0, e1, n1) for k in ('mnt', 'mns')); faux = t < -1000; t[faux] = np.median(t[~faux])
    h = np.where((s < -1000) | (s - t < 1.5), 0, s - t).astype(np.float32); d = (meta['W'], meta['H'])
    for a, k in ((cv2.GaussianBlur(t, (0, 0), 1), 'mnt'), (h, 'mnh')): cv2.resize(a, d, interpolation=cv2.INTER_CUBIC if k == 'mnt' else cv2.INTER_LINEAR).astype('<f4').tofile(f'{f}_{k}.f32')
    json.dump(meta, open(f + '.json', 'w')); print(cid, 'RGE ALTI', d, 'min %.1f max %.1f' % (t.min(), t.max()), 'arbres %.0f %%' % (100 * (h > 3).mean()))
if __name__ == '__main__': fetch(sys.argv[1], sys.argv[2])
