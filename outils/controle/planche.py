#!/usr/bin/env python3
"""planche.py <id> [fichier data] : chaque trou posé sur la photo aérienne de l'IGN, départ à gauche, drapeau à droite.

Sorties dans $TEE_CONTROLE/planches/ (par défaut /tmp/controle/planches/) : <id>-1.jpg, <id>-2.jpg, <id>-3.jpg (6 trous par planche),
à regarder un trou après l'autre avant de publier :
  - le contour du green (magenta) est-il sur le vrai green ? le drapeau (point rouge) dedans ?
  - la ligne de jeu (orange) suit-elle le fairway, sans couper un bois ni un autre trou ?
  - les repères de départ (ronds de couleur) sont-ils sur des aires de départ ?
  - un bunker, un plan d'eau ou un green visible sur la photo manque-t-il dans le tracé (jaune, bleu clair) ?
La photo du parcours entier est gardée dans $TEE_CONTROLE/ph/<id>-raw05.jpg (0,5 m par pixel)."""
import sys, os, json, math
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import photo

ECH = 2.6          # pixels par mètre
LARG = 1500; HAUT = 264; MARGE = 52   # une bande par trou ; MARGE en mètres de part et d'autre de la ligne
COUL = {'course': (255, 255, 255), 'fairway': (140, 255, 140), 'green': (255, 0, 255), 'bunker': (0, 255, 255), 'water': (255, 200, 0), 'tee': (255, 128, 0), 'rough': (90, 160, 90)}
TC = {'white': (255, 255, 255), 'yellow': (0, 230, 255), 'blue': (255, 120, 0), 'red': (0, 0, 255), 'black': (0, 0, 0), 'orange': (0, 140, 255)}


def bande(D, im, x0, z0, res, h, tees):
    p = np.array(h['p'], float); a, b = p[0], p[-1]
    t = [np.array(t['p'], float) for t in tees]
    pts = np.vstack([p] + ([np.array(t)] if t else []))
    u = (b - a) / (np.linalg.norm(b - a) or 1); v = np.array([-u[1], u[0]])
    s = (pts - a) @ u; w = (pts - a) @ v
    s0, s1 = s.min() - 28, s.max() + 34; w0, w1 = w.min(), w.max()
    demi = max(MARGE, (w1 - w0) / 2 + 30); wc = (w0 + w1) / 2
    ech = min(ECH, (LARG - 8) / (s1 - s0)); H = int(min(520, 2 * demi * ech)); Wd = int((s1 - s0) * ech)
    # (x,z) local -> pixel de la bande : X = ((q-a).u - s0)*ech ; Y = ((q-a).v - wc)*ech + H/2
    def M_local():
        return np.array([[u[0] * ech, u[1] * ech, (-(a @ u) - s0) * ech], [v[0] * ech, v[1] * ech, (-(a @ v) - wc) * ech + H / 2]])
    ML = M_local()
    # pixel photo -> local : x = x0 + px*res
    A = ML[:, :2] * res; tvec = ML[:, :2] @ np.array([x0, z0]) + ML[:, 2]
    out = cv2.warpAffine(im, np.hstack([A, tvec[:, None]]), (Wd, H), flags=cv2.INTER_LINEAR, borderValue=(40, 40, 40))
    lab = cv2.cvtColor(out, cv2.COLOR_BGR2LAB); lab[..., 0] = cv2.createCLAHE(2.0, (8, 8)).apply(lab[..., 0]); out = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
    P = lambda q: (np.array(q, float) @ ML[:, :2].T + ML[:, 2])
    for ar in D['areas']:
        if ar['k'] not in COUL or len(ar['p']) < 3: continue
        q = P(ar['p'])
        if q[:, 0].max() < -20 or q[:, 0].min() > Wd + 20 or q[:, 1].max() < -20 or q[:, 1].min() > H + 20: continue
        cv2.polylines(out, [np.round(q).astype(np.int32)], True, COUL[ar['k']], 2 if ar['k'] == 'green' else 1, cv2.LINE_AA)
    for o in D['holes']:   # les lignes des trous voisins, en fin
        if o['n'] != h['n']: cv2.polylines(out, [np.round(P(o['p'])).astype(np.int32)], False, (200, 200, 200), 1, cv2.LINE_AA)
    q = np.round(P(h['p'])).astype(np.int32); cv2.polylines(out, [q], False, (0, 140, 255), 2, cv2.LINE_AA)
    cv2.circle(out, tuple(int(x) for x in q[-1]), 5, (0, 0, 255), -1, cv2.LINE_AA)
    for tt in tees:
        c = tuple(int(x) for x in np.round(P(tt['p'])))
        cv2.circle(out, c, 6, (0, 0, 0), -1, cv2.LINE_AA); cv2.circle(out, c, 4, TC.get(tt['c'], (128, 128, 128)), -1, cv2.LINE_AA)
        if tt.get('est'): cv2.circle(out, c, 9, (0, 0, 255), 1, cv2.LINE_AA)   # repère estimé : cerclé de rouge
    L = sum(math.dist(h['p'][i], h['p'][i + 1]) for i in range(len(h['p']) - 1))
    txt = f"{h['n']}  par {h['par']}  ligne {L:.0f} m  carte " + ' / '.join(str(h['dist'][c]) for c in h['dist'])
    cv2.rectangle(out, (0, 0), (min(Wd, 12 + 11 * len(txt)), 24), (0, 0, 0), -1); cv2.putText(out, txt, (6, 17), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 1, cv2.LINE_AA)
    x = Wd - int(50 * ech) - 12; cv2.line(out, (x, H - 10), (x + int(50 * ech), H - 10), (255, 255, 255), 2); cv2.putText(out, '50 m', (x, H - 16), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1, cv2.LINE_AA)
    return out


def main():
    cid = sys.argv[1]; SOR = photo.SOR; os.makedirs(SOR + 'planches/', exist_ok=True)
    D = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else photo.load(cid)
    x0, z0, x1, z1 = photo.bbox(D, 70); res = 0.5; raw = f'{photo.OUT}{cid}-raw05.jpg'
    cle = [x0, z0, x1, z1, D['proj']['lon0'], D['proj']['lat0']]   # le cadre et l'origine : un parcours recalé redemande son image
    if os.path.exists(raw) and os.path.exists(raw + '.json') and json.load(open(raw + '.json')) == cle: im = cv2.imread(raw)
    else:
        im = photo.fetch(D, x0, z0, x1, z1, res, 'ign'); cv2.imwrite(raw, im, [cv2.IMWRITE_JPEG_QUALITY, 90]); json.dump(cle, open(raw + '.json', 'w'))
    H = sorted(D['holes'], key=lambda h: h['n']); bandes = []
    for h in H:
        tees = [t for t in D['tees'] if t.get('h') == h['n']]
        bandes.append(bande(D, im, x0, z0, res, h, tees))
    k = 0; n = 0
    while k < len(bandes):
        lot = []; hh = 0
        while k < len(bandes) and (not lot or hh + bandes[k].shape[0] + 6 <= 1560) and len(lot) < 6:
            lot.append(bandes[k]); hh += bandes[k].shape[0] + 6; k += 1
        W = max(b.shape[1] for b in lot); pl = np.full((hh, W, 3), 25, np.uint8); y = 0
        for b in lot: pl[y:y + b.shape[0], :b.shape[1]] = b; y += b.shape[0] + 6
        n += 1; cv2.imwrite(f'{SOR}planches/{cid}-{n}.jpg', pl, [cv2.IMWRITE_JPEG_QUALITY, 86])
    print(cid, n, 'planches dans', SOR + 'planches/')


if __name__ == '__main__':
    main()
