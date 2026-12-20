#!/usr/bin/env python3
"""planche_app.py <id> : assemble les photos d'écran de reperage.cjs en planches de 6 trous ($TEE_CONTROLE/planches/<id>-app-N.jpg),
plus <id>-app-0.jpg : l'écran de départ et le parcours entier. À regarder trou par trou : la carte s'affiche-t-elle en entier,
le green et les bunkers sont-ils dessinés, le feuillage ne recouvre-t-il pas le fairway, la ligne va-t-elle du départ au drapeau ?"""
import sys, os, glob
import numpy as np, cv2
SOR = os.environ.get('TEE_CONTROLE', '/tmp/controle/'); cid = sys.argv[1]; d = f'{SOR}rp/{cid}/'; os.makedirs(SOR + 'planches/', exist_ok=True)
W = 258
def vig(f):
    im = cv2.imread(f); h = int(im.shape[0] * W / im.shape[1]); return cv2.resize(im, (W, h), interpolation=cv2.INTER_AREA)
def planche(fs, out):
    v = [vig(f) for f in fs]; H = max(x.shape[0] for x in v); pl = np.full((H, (W + 4) * len(v) - 4, 3), 30, np.uint8)
    for k, x in enumerate(v): pl[:x.shape[0], k * (W + 4):k * (W + 4) + W] = x
    cv2.imwrite(out, pl, [cv2.IMWRITE_JPEG_QUALITY, 88])
tete = [f for f in (d + 'menu.png', d + 'tout.png') if os.path.exists(f)]
if tete:
    W0 = W; W = 520; planche(tete, f'{SOR}planches/{cid}-app-0.jpg'); W = W0
trous = sorted(glob.glob(d + 'trou-*.png')); n = 0
for k in range(0, len(trous), 6):
    n += 1; planche(trous[k:k + 6], f'{SOR}planches/{cid}-app-{n}.jpg')
print(cid, len(trous), 'trous,', n, 'planches app dans', SOR + 'planches/')
