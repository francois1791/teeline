#!/usr/bin/env python3
"""zoom.py <id> <x> <z> [rayon=60] : un morceau de la photo IGN, nord en haut, avec une grille tous les 10 m en coordonnées locales
du fichier data (x vers l'est, z vers le sud), pour tracer une retouche à l'œil (outils/parcours/retouches/<id>.json).
Les surfaces déjà dessinées sont en couleur (green magenta, bunker jaune, départ bleu, fairway vert). Image : $TEE_CONTROLE/zoom-<id>.jpg"""
import sys, os, json, cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import photo
cid, x, z = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]); r = float(sys.argv[4]) if len(sys.argv) > 4 else 60
D = photo.load(cid); x0, z0, x1, z1 = photo.bbox(D, 70); res = 0.5; raw = f'{photo.OUT}{cid}-raw05.jpg'
if os.path.exists(raw) and os.path.exists(raw + '.json') and json.load(open(raw + '.json')) == [x0, z0, x1, z1]: im = cv2.imread(raw)
else: im = photo.fetch(D, x0, z0, x1, z1, res, 'ign'); cv2.imwrite(raw, im, [cv2.IMWRITE_JPEG_QUALITY, 90]); json.dump([x0, z0, x1, z1], open(raw + '.json', 'w'))
k = 8   # pixels par mètre dans l'image rendue
c0, r0 = int((x - r - x0) / res), int((z - r - z0) / res); c1, r1 = int((x + r - x0) / res), int((z + r - z0) / res)
crop = im[max(0, r0):r1, max(0, c0):c1]; crop = cv2.resize(crop, (int(2 * r * k), int(2 * r * k)), interpolation=cv2.INTER_CUBIC)
P = lambda p: (int((p[0] - (x - r)) * k), int((p[1] - (z - r)) * k))
col = dict(green=(255, 0, 255), bunker=(0, 230, 255), tee=(255, 120, 0), fairway=(120, 255, 120), water=(255, 200, 80))
for a in D['areas']:
    if a['k'] in col: cv2.polylines(crop, [np.array([P(p) for p in a['p']], np.int32)], True, col[a['k']], 1, cv2.LINE_AA)
for h in D['holes']: cv2.polylines(crop, [np.array([P(p) for p in h['p']], np.int32)], False, (0, 140, 255), 2, cv2.LINE_AA)
g = int((x - r) // 10 * 10)
while g <= x + r:
    u = P((g, 0))[0]; cv2.line(crop, (u, 0), (u, crop.shape[0]), (255, 255, 255) if g % 50 == 0 else (160, 160, 160), 1); cv2.putText(crop, str(g), (u + 2, 12), cv2.FONT_HERSHEY_SIMPLEX, .4, (255, 255, 255), 1); g += 10
g = int((z - r) // 10 * 10)
while g <= z + r:
    v = P((0, g))[1]; cv2.line(crop, (0, v), (crop.shape[1], v), (255, 255, 255) if g % 50 == 0 else (160, 160, 160), 1); cv2.putText(crop, str(g), (2, v - 2), cv2.FONT_HERSHEY_SIMPLEX, .4, (255, 255, 255), 1); g += 10
out = f'{photo.SOR}zoom-{cid}.jpg'; cv2.imwrite(out, crop, [cv2.IMWRITE_JPEG_QUALITY, 88]); print(out)
