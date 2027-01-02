import json, math, numpy as np, cv2
from pyproj import Transformer
L93 = Transformer.from_crs(4326, 2154, always_xy=True)
class Grid:
    def __init__(s, data_path, cid, raw='./raw'):
        s.D = D = json.load(open(data_path)); P = D['proj']
        s.x0, s.z0, s.x1, s.z1 = D['ext']; s.WM, s.HM = s.x1 - s.x0, s.z1 - s.z0
        s.GW, s.GH = int(round(s.WM / 0.5)) + 1, int(round(s.HM / 0.5)) + 1
        s.px = s.WM / (s.GW - 1); s.pz = s.HM / (s.GH - 1)
        M = json.load(open(f'{raw}/{cid}.json')); bb = M['bb']
        gx = np.linspace(s.x0, s.x1, s.GW); gz = np.linspace(s.z0, s.z1, s.GH); s.gx, s.gz = gx, gz
        X, Z = np.meshgrid(gx, gz)
        E, N = (L93 if M.get('crs', 2154) == 2154 else Transformer.from_crs(4326, M['crs'], always_xy=True)).transform(P['lon0'] + X / P['mx'], P['lat0'] - Z / P['my'])
        mapx = ((E - bb[0]) / 0.5 - 0.5).astype(np.float32); mapy = ((bb[3] - N) / 0.5 - 0.5).astype(np.float32)
        def rd(n):
            a = np.fromfile(f'{raw}/{cid}_{n}.f32', '<f4').reshape(M['H'], M['W']).copy()
            bad = a < -500
            if bad.any():
                a[bad] = 0 if n == 'mnh' else np.nan
            return cv2.remap(a, mapx, mapy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        s.mnt = rd('mnt'); s.mnh = np.clip(rd('mnh'), 0, 60)
        if np.isnan(s.mnt).any():
            s.nodata = np.isnan(s.mnt); s.mnt[s.nodata] = 0
        else: s.nodata = None
        s.hors = cv2.remap(np.fromfile(f'{raw}/{cid}_hors.u8', np.uint8).reshape(M['H'], M['W']), mapx, mapy, cv2.INTER_NEAREST, borderValue=1) > 0 if M.get('hors') else None   # le relevé s'arrête là
    def mask(s, polys, grow=0.0):
        m = np.zeros((s.GH, s.GW), np.uint8)
        for p in polys:
            if len(p) < 3: continue
            pts = np.array([[(x - s.x0) / s.px, (z - s.z0) / s.pz] for x, z in p], np.float32)
            cv2.fillPoly(m, [np.round(pts * 4).astype(np.int32)], 255, shift=2)
        if grow > 0:
            k = int(round(grow / s.px)) * 2 + 1
            m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
        return m > 0
    def areas(s, *ks): return [a['p'] for a in s.D['areas'] if a['k'] in ks]
    def at(s, a, pts):
        from scipy import ndimage as ndi
        pts = np.asarray(pts, np.float64).reshape(-1, 2)
        return ndi.map_coordinates(a, [(pts[:, 1] - s.z0) / s.pz, (pts[:, 0] - s.x0) / s.px], order=1, mode='nearest')
