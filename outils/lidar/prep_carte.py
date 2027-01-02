"""Fabrique les 8 fichiers lidar/<parcours>/ lus par beta/carte.js, d'après le MNT et le MNH LiDAR HD de l'IGN.
Usage : python3 prep_carte.py <data.json> <id> <dossier de sortie>   (après fetch_lidar.py)
Refait d'après prep_lidar.py / prep_relief.py / prep_m1.py et les fichiers du Phare (mêmes formats, mêmes réglages)."""
import sys, os, json, math, base64
sys.path.insert(0, os.path.dirname(__file__))
from common import *
import leger
from scipy import ndimage as ndi
from skimage import measure
from PIL import Image
import sources

def r2(v): return round(float(v), 2)
def build(data_path, cid, OUT):
    os.makedirs(OUT, exist_ok=True)
    G = Grid(data_path, cid); D = G.D; px = G.px; x0, z0 = G.x0, G.z0; mnt = G.mnt
    S = sources.de_la_fiche(cid); large = S.get('large')   # large : relief à 10 m, ou plus vieux que le parcours ; ni courbes de green ni talus de bunker, ils seraient inventés
    if S.get('lisse'): mnt = G.mnt = cv2.GaussianBlur(mnt, (0, 0), S['lisse'] / px)   # écart type en mètres
    W = lambda n, o: json.dump(o, open(f'{OUT}/{n}', 'w'), separators=(',', ':'))
    xy = lambda c, tol: [[r2(x0 + q[1] * px), r2(z0 + q[0] * G.pz)] for q in measure.approximate_polygon(c, tolerance=tol)]
    course = G.mask(G.areas('course'), 2)
    if not course.any(): course[:] = True
    if G.hors is not None: course &= ~G.hors   # pas de courbe ni de hachure là où le relevé s'arrête
    # ---- 1. relief du maillage 3D ----
    dw, dh = D['dem']['w'], D['dem']['h']
    m2 = cv2.GaussianBlur(mnt, (0, 0), 1.6)
    MX, MZ = np.meshgrid(np.linspace(0, G.GW - 1, dw).astype(np.float32), np.linspace(0, G.GH - 1, dh).astype(np.float32))
    dem = cv2.remap(m2, MX, MZ, cv2.INTER_LINEAR)
    old = (np.frombuffer(base64.b64decode(D['dem']['b64']), '<i2').astype(np.float32) / 10).reshape(dh, dw)
    sea = old <= 0.3; k = sea & (dem < 0.5); dem[k] = old[k]
    if G.nodata is not None:
        nd = cv2.remap(G.nodata.astype(np.float32), MX, MZ, cv2.INTER_LINEAR) > 0; dem[nd] = old[nd]
    leger.ecrire_relief(f'{OUT}/relief.bin', dem)
    info = {'ecart_ancien_relief': r2(np.abs(dem - old)[~sea].mean())}
    # ---- 2. ombre des creux (ao.png, demi-résolution, gris + alpha) ----
    ground = cv2.GaussianBlur(mnt, (0, 0), 0.8); blur = cv2.GaussianBlur(ground, (0, 0), 6)
    ao = np.clip((blur - ground) * 0.9, 0, 1)
    a8 = np.clip(cv2.resize(ao, ((G.GW + 1) // 2, (G.GH + 1) // 2), interpolation=cv2.INTER_AREA) * 255 + .5, 0, 255).astype(np.uint8)
    leger.ecrire_ombre(f'{OUT}/ao.png', a8)
    # ---- 3. courbes de niveau ----
    s1 = cv2.GaussianBlur(mnt, (0, 0), 4.0); s2 = cv2.GaussianBlur(mnt, (0, 0), 1.6); s3 = cv2.GaussianBlur(mnt, (0, 0), 2.0)
    cm = np.where(course, s1, np.nan); lo, hi = math.floor(np.nanmin(cm)), math.ceil(np.nanmax(cm))
    step = 1.0 if hi - lo <= 45 else 2.0   # parcours très en pente : une courbe tous les 2 m
    levels = []; raw = {}
    for Lv in np.arange(lo, hi + 0.01, step):
        cs = [c for c in measure.find_contours(cm, Lv) if len(c) >= 6]
        lines = [xy(c, 0.35) for c in cs]
        if lines:
            kk = 'major' if int(round(Lv)) % 5 == 0 or (step == 2 and int(round(Lv)) % 10 == 0) else 'minor'
            if step == 2: kk = 'major' if int(round(Lv)) % 10 == 0 else 'minor'
            levels.append({'z': r2(Lv), 'k': kk, 'lines': lines}); raw[r2(Lv)] = (kk, cs)
    greens = [(i, a) for i, a in enumerate(D['areas']) if a['k'] == 'green']
    gmask = G.mask([a['p'] for _, a in greens], 4.0) & (True if G.hors is None else ~G.hors); gm = np.where(gmask, s2, np.nan); nG = 0
    if greens and not large:
        for Lv in np.arange(math.floor(np.nanmin(gm) * 10) / 10, np.nanmax(gm) + 0.001, 0.1):
            lines = [xy(c, 0.12) for c in measure.find_contours(gm, Lv) if len(c) >= 5]; nG += len(lines)
            if lines: levels.append({'z': r2(Lv), 'k': 'green', 'lines': lines})
    W('contours.json', levels); info['courbes'] = [sum(1 for l in levels if l['k'] != 'green'), nG, step]
    # ---- 4. cotes des courbes (labels.json) : chiffres le haut vers l'amont, sur un tronçon droit ----
    gz1, gx1 = np.gradient(s1, G.pz, px); play = G.mask(G.areas('green', 'bunker', 'water', 'tee'), 2.0)
    labels = []
    def place(kk, cs, Lv, minlen, sep):
        h = 3.2 if kk == 'major' else 2.4; t = str(int(round(Lv))); gl = (6.0 if kk == 'major' else 3.95) * max(1, len(t) / 2)
        for c in cs:
            P_ = np.stack([x0 + c[:, 1] * px, z0 + c[:, 0] * G.pz], 1); seg = np.hypot(*np.diff(P_, axis=0).T); tot = seg.sum()
            if tot < minlen: continue
            cum = np.concatenate([[0], np.cumsum(seg)]); best = None
            for d in np.arange(minlen * .25, tot - minlen * .2, 6.0):
                a_, m_, b_ = (P_[np.searchsorted(cum, min(tot, max(0, d + o))) - 1] for o in (-gl / 2, 0, gl / 2))
                chord = math.hypot(*(b_ - a_))
                if chord < gl * .5: continue
                bend = (math.hypot(*(m_ - a_)) + math.hypot(*(b_ - m_))) / chord - 1
                j, i = int(round((m_[1] - z0) / G.pz)), int(round((m_[0] - x0) / px))
                if not (0 <= j < G.GH and 0 <= i < G.GW) or play[j, i] or not course[j, i]: continue
                if any(math.hypot(m_[0] - q['x'], m_[1] - q['z']) < sep for q in labels): continue
                if best is None or bend < best[0]: best = (bend, a_, m_, b_)
            if best is None or best[0] > .02: continue
            _, a_, m_, b_ = best; dx, dz = b_ - a_; n = math.hypot(dx, dz); dx, dz = dx / n, dz / n; an = math.atan2(dz, dx)
            gxv, gzv = G.at(gx1, m_)[0], G.at(gz1, m_)[0]
            if math.sin(an) * gxv - math.cos(an) * gzv < 0: an = math.atan2(-dz, -dx); dx, dz = -dx, -dz
            labels.append({'x': r2(m_[0]), 'z': r2(m_[1]), 'a': round(an, 3), 't': t, 'k': kk, 'h': h, 'flip': int(math.cos(an) < 0),
                           'gap': [[r2(m_[0] - dx * gl / 2), r2(m_[1] - dz * gl / 2)], [r2(m_[0] + dx * gl / 2), r2(m_[1] + dz * gl / 2)]]})
    for Lv, (kk, cs) in raw.items():
        if kk == 'major': place(kk, cs, Lv, 40, 80)
    for Lv, (kk, cs) in raw.items():
        if kk == 'minor': place(kk, cs, Lv, 60, 45)
    W('labels.json', labels); info['cotes'] = len(labels)
    # ---- 5. feuillages (canopy_vec.json) : végétation de plus de 2,2 m, dans le parcours ----
    bld = G.mask([b['p'] for b in D.get('blds', [])], 1.5)
    # sur un lac, le relevé des hauteurs laisse des triangles sans arbre : rien à plus de 3 m de la rive (les îles gardent leurs arbres)
    lac = G.mask([a['p'] for a in D['areas'] if a['k'] == 'water']) & ~G.mask([h for a in D['areas'] if a['k'] == 'water' for h in a.get('h', [])], 2.0)
    lac = ndi.binary_erosion(lac, iterations=max(1, int(round(3 / px))))
    veg = ndi.binary_opening((G.mnh > 2.2) & ~bld & ~lac, iterations=1)
    vs = (cv2.GaussianBlur((veg & course).astype(np.float32), (0, 0), 1.0) > .5).astype(np.uint8)
    # contours extérieurs ET clairières : une clairière entourée d'arbres (un fairway en forêt) est un anneau en sens inverse,
    # que le remplissage du canvas (règle « non nul ») laisse vide
    cnts, hier = cv2.findContours(vs, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); cvec = []; canopy = np.zeros((G.GH, G.GW), np.uint8)
    for c, hr in zip(cnts, hier[0] if hier is not None else []):
        trou = hr[3] >= 0; ar = cv2.contourArea(c) * px * G.pz
        if ar < (30 if trou else 3): continue
        if not trou and cnts[0] is not None: pass
        q = measure.approximate_polygon(c[:, 0, :].astype(float), tolerance=0.6)
        if len(q) < 4: continue
        q = q[:-1]; sg = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
        if (sg > 0) == trou: q = q[::-1]   # extérieur dans un sens, clairière dans l'autre
        cvec.append([[r2(x0 + a * px), r2(z0 + b * G.pz)] for a, b in q])
        cv2.drawContours(canopy, [c], -1, 0 if trou else 255, -1)
    # les clairières d'un contour écarté (trop petit) n'existent pas : on ne garde un trou que s'il est dans du feuillage
    canopy = canopy > 0
    W('canopy_vec.json', cvec); info['feuillages'] = [len(cvec), round(canopy.sum() * px * G.pz / 1e4, 1)]
    # ---- 6. carnet des greens (greenbook.json) ----
    gz3, gx3 = np.gradient(s3, G.pz, px); slope3 = np.hypot(gx3, gz3) * 100; book = []
    for g, (i, a) in enumerate(greens):
        m = G.mask([a['p']])
        if m.sum() < 20: continue
        jj, ii = np.nonzero(m); c = [float(np.mean([p[0] for p in a['p']])), float(np.mean([p[1] for p in a['p']]))]
        hole = None; bd = 1e9
        for hh in D['holes']:
            e = hh['p'][-1]; j, i2 = int(round((e[1] - z0) / G.pz)), int(round((e[0] - x0) / px)); d = math.hypot(e[0] - c[0], e[1] - c[1])
            if (0 <= j < G.GH and 0 <= i2 < G.GW and m[j, i2]) or d < 12:
                if d < bd: bd = d; hole = int(hh['n']) if str(hh['n']).isdigit() else hh['n']
        s = slope3[m]; mgx, mgz = float(-gx3[m].mean()), float(-gz3[m].mean()); n = math.hypot(mgx, mgz) or 1
        al = s3[m]; kh, kl = int(al.argmax()), int(al.argmin()); grid = []
        P = np.array(a['p'], np.float32)
        for zz in np.arange(c[1] - 60, c[1] + 60.01, 1.5):
            for xx in np.arange(c[0] - 60, c[0] + 60.01, 1.5):
                if cv2.pointPolygonTest(P, (float(xx), float(zz)), False) < 0: continue
                gxv, gzv = G.at(gx3, [xx, zz])[0], G.at(gz3, [xx, zz])[0]; sl = math.hypot(gxv, gzv); nn = sl or 1
                grid.append([r2(xx), r2(zz), round(sl * 100, 1), r2(-gxv / nn), r2(-gzv / nn)])
        book.append({'g': g, 'i': i, 'hole': hole, 'c': [r2(c[0]), r2(c[1])], 'alt': r2(G.at(s3, c)[0]), 'area': int(round(m.sum() * px * G.pz)),
                     'mean': round(float(s.mean()), 1), 'p90': round(float(np.percentile(s, 90)), 1), 'max': round(float(s.max()), 1),
                     'fall': [round(mgx / n, 3), round(mgz / n, 3)], 'fallpct': round(n * 100, 1),
                     'hi': [r2(G.gx[ii[kh]]), r2(G.gz[jj[kh]]), r2(al[kh])], 'lo': [r2(G.gx[ii[kl]]), r2(G.gz[jj[kl]]), r2(al[kl])], 'grid': grid})
    W('greenbook.json', book); info['greens'] = [len(book), sum(1 for b in book if b['hole'])]
    # ---- 7. bunkers : rebord, fond, profondeur, lèvres, courbes de 20 cm ----
    sb = np.zeros_like(mnt) if large else cv2.GaussianBlur(mnt, (0, 0), 1.0); bunk = []
    for i, a in enumerate(D['areas']):
        if a['k'] != 'bunker' or len(a['p']) < 3: continue
        P = np.array(a['p'], np.float64)
        if np.allclose(P[0], P[-1]): P = P[:-1]
        m = G.mask([a['p']])
        if m.sum() < 8: continue
        Pc = np.vstack([P, P[:1]]); seg = np.hypot(*np.diff(Pc, axis=0).T); cum = np.concatenate([[0], np.cumsum(seg)]); tot = cum[-1]
        n = max(8, int(tot / 1.0)); d = np.linspace(0, tot, n, endpoint=False)
        R = np.stack([np.interp(d, cum, Pc[:, 0]), np.interp(d, cum, Pc[:, 1])], 1)
        T = np.roll(R, -1, 0) - np.roll(R, 1, 0); T /= (np.linalg.norm(T, axis=1)[:, None] + 1e-9); Nn = np.stack([-T[:, 1], T[:, 0]], 1)
        cen = P.mean(0)
        if cv2.pointPolygonTest(P.astype(np.float32), tuple(map(float, R[0] + Nn[0] * .5)), False) > 0: Nn = -Nn   # normale vers l'extérieur
        out = G.at(sb, R + Nn * 1.0); inn = G.at(sb, R - Nn * 1.5); hgt = out - inn
        rim = float(np.median(out)); al = np.where(m, sb, np.inf); j, i2 = np.unravel_index(al.argmin(), al.shape); lowz = float(al[j, i2])
        on = hgt >= 0.38; lips = []
        if on.all(): runs = [list(range(n))]
        else:
            runs = []; st = int(np.argmin(on)); cur = []
            for k in range(1, n + 1):
                idx = (st + k) % n
                if on[idx]: cur.append(idx)
                elif cur: runs.append(cur); cur = []
            if cur: runs.append(cur)
        for r in runs:
            if len(r) >= 3: lips.append([[r2(R[k][0]), r2(R[k][1])] for k in r])
        lines = []; bm = np.where(G.mask([a['p']], 0.5), sb, np.nan)
        jj, ii = np.nonzero(m); j0, j1, i0, i1 = max(0, jj.min() - 4), jj.max() + 5, max(0, ii.min() - 4), ii.max() + 5; sub = bm[j0:j1, i0:i1]
        for dd in np.arange(0.2, max(0.21, rim - lowz), 0.2):
            for c in measure.find_contours(sub, rim - dd):
                if len(c) < 5: continue
                q = measure.approximate_polygon(c, tolerance=0.12)
                lines.append({'d': round(float(dd), 1), 'pts': [[r2(x0 + (b + i0) * px), r2(z0 + (a_ + j0) * G.pz)] for a_, b in q]})
        bunk.append({'i': i, 'rim': r2(rim), 'low': [r2(G.gx[i2]), r2(G.gz[j]), r2(lowz)], 'depth': r2(max(0, rim - lowz)), 'face': r2(max(0, hgt.max())), 'lip': lips, 'lines': lines})
    W('bunkers.json', bunk); info['bunkers'] = [len(bunk), sum(1 for b in bunk if b['lip']), r2(np.median([b['depth'] for b in bunk])) if bunk else 0]
    # ---- 8. hachures de pente (traits dans le sens de la pente, là où elle dépasse 8 %) ----
    sh = cv2.GaussianBlur(mnt, (0, 0), 2.0); gzh, gxh = np.gradient(sh, G.pz, px); slh = np.hypot(gxh, gzh) * 100
    ok = course & ~canopy & ~G.mask(G.areas('green', 'water', 'bunker'), 0.5)
    if G.nodata is not None: ok &= ~G.nodata
    rng = np.random.default_rng(7); hach = []
    for smin, pas in ((8, 1.25), (10, 1.4), (12, 1.6), (15, 2.0)):   # on desserre si le parcours est très en pente
        hach = []
        xs = np.arange(G.x0 + 1, G.x1 - 1, pas); zs = np.arange(G.z0 + 1, G.z1 - 1, pas); X, Z = np.meshgrid(xs, zs)
        X = X + rng.uniform(-.3, .3, X.shape) * pas; Z = Z + rng.uniform(-.3, .3, Z.shape) * pas
        pts = np.stack([X.ravel(), Z.ravel()], 1); s = G.at(slh, pts); o = G.at(ok.astype(np.float32), pts) > .9
        keep = o & (s >= smin); pts, s = pts[keep], s[keep]
        if len(pts) > 16000: continue
        gxv, gzv = G.at(gxh, pts), G.at(gzh, pts); n = np.hypot(gxv, gzv) + 1e-9; ln = np.clip(0.77 + 0.052 * s, 0.7, 3.0)
        dx, dz = -gxv / n * ln / 2, -gzv / n * ln / 2
        hach = [[r2(x - a), r2(z - b), r2(x + a), r2(z + b), round(float(v), 1)] for (x, z), a, b, v in zip(pts, dx, dz, s)]
        info['hachures'] = [len(hach), smin]; break
    else:
        o2 = np.argsort(-s)[:16000]; pts, s = pts[o2], s[o2]
        gxv, gzv = G.at(gxh, pts), G.at(gzh, pts); n = np.hypot(gxv, gzv) + 1e-9; ln = np.clip(0.77 + 0.052 * s, 0.7, 3.0)
        dx, dz = -gxv / n * ln / 2, -gzv / n * ln / 2
        hach = [[r2(x - a), r2(z - b), r2(x + a), r2(z + b), round(float(v), 1)] for (x, z), a, b, v in zip(pts, dx, dz, s)]
        info['hachures'] = [len(hach), 'plafonné']
    W('hachures.json', hach)
    info['poids_Mo'] = round(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) / 1e6, 2)
    info['alt'] = [r2(np.nanmin(cm)), r2(np.nanmax(cm))]
    print(cid, json.dumps(info, ensure_ascii=False)); return info
if __name__ == '__main__': build(sys.argv[1], sys.argv[2], sys.argv[3])
