"""decalage.py <id> [<id> ...] : le golf est-il dessiné à la bonne place ? Fait glisser les bunkers, les départs et les greens d'OpenStreetMap sur le
relief (bunkers = cuvettes, départs = buttes, greens = plats) et donne le glissement qui les cale le mieux, en mètres vers l'est et vers le sud.

Un golf entier peut être décalé de plusieurs mètres quand il a été dessiné sur une photo mal calée (Barsebäck : 5,5 m et 5 m). Quand les trois
mesures donnent le même glissement et qu'il dépasse 3 m, l'écrire dans la fiche ("decalage": [est, sud]) et relancer nouveau.py.
Relief lu chez Mapterhorn (tous les pays de l'app en Europe)."""
import sys, os
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [ICI, ICI + '/../lidar']
import numpy as np, cv2, photo, fetch_mapterhorn as M, fetch_srsp
M.ZMAX = 16   # 0,8 m suffit pour une mesure au mètre, quatre fois moins de tuiles


def mesurer(cid, ecart=12):
    D = photo.load(cid); x0, z0, x1, z1 = photo.bbox(D, 30); W, H = int(x1 - x0), int(z1 - z0); p = D['proj']
    h = (fetch_srsp if photo.PHOTO['S']['module'] == 'fetch_srsp' else M).grille(p['lat0'] - (z0 + H) / p['my'], p['lon0'] + x0 / p['mx'], p['lat0'] - z0 / p['my'], p['lon0'] + (x0 + W) / p['mx'], W, H).astype(np.float32)
    el = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))
    creux = np.clip(cv2.morphologyEx(h, cv2.MORPH_CLOSE, el) - h, 0, 1); butte = np.clip(h - cv2.morphologyEx(h, cv2.MORPH_OPEN, el), 0, 1)
    plat = .3 - np.clip(np.hypot(cv2.Sobel(h, cv2.CV_32F, 1, 0, scale=.125), cv2.Sobel(h, cv2.CV_32F, 0, 1, scale=.125)), 0, .3); out = {}
    for k, c in (('bunker', creux), ('tee', butte), ('green', plat)):
        L = [a['p'] for a in D['areas'] if a['k'] == k and len(a['p']) > 2 and not str(a.get('id', '')).startswith(('rb', 'rr'))]
        if len(L) < 8: continue
        m = np.zeros(h.shape, np.uint8)
        for q in L: cv2.fillPoly(m, [np.array([[x - x0, z - z0] for x, z in q], np.int32)], 1)
        zs, xs = np.nonzero(m); s = {}
        for dx in range(-ecart, ecart + 1):
            for dz in range(-ecart, ecart + 1):
                s[dx, dz] = float(c[np.clip(zs + dz, 0, H - 1), np.clip(xs + dx, 0, W - 1)].mean())
        b = max(s, key=s.get); out[k] = dict(n=len(L), dx=b[0], dz=b[1], gain=round(s[b] / max(1e-6, s[0, 0]), 2))
    return out


if __name__ == '__main__':
    for cid in sys.argv[1:]:
        try: r = mesurer(cid)
        except Exception as e: print(cid, 'pas mesuré :', str(e)[:80]); continue
        g = [np.hypot(v['dx'], v['dz']) for v in r.values()]
        print(cid, ' | '.join(f"{k} ({v['n']}) {v['dx']:+d} {v['dz']:+d} x{v['gain']}" for k, v in r.items()), '  À CALER' if len(g) > 1 and sorted(g)[1] > 3 else '', flush=True)
