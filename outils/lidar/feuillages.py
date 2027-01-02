"""Contours des feuillages (canopy_vec.json) d'après un masque : partie commune de prep_carte.py (relevés laser) et de arbres_chm.py (carte mondiale)."""
import cv2, numpy as np
from skimage import measure
r2 = lambda v: round(float(v), 2)


def vectoriser(vs, x0, z0, px, pz, mini=3, tol=0.6):
    """vs : masque 0/1, un point tous les px, pz mètres depuis x0, z0. Rend les anneaux et le masque du feuillage gardé.
    Contours extérieurs ET clairières : une clairière entourée d'arbres (un fairway en forêt) est un anneau en sens inverse,
    que le remplissage du canvas (règle « non nul ») laisse vide."""
    cnts, hier = cv2.findContours(vs, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); cvec = []; canopy = np.zeros(vs.shape, np.uint8)
    for c, hr in zip(cnts, hier[0] if hier is not None else []):
        trou = hr[3] >= 0; ar = cv2.contourArea(c) * px * pz
        if ar < (30 if trou else mini): continue
        q = measure.approximate_polygon(c[:, 0, :].astype(float), tolerance=tol)
        if len(q) < 4: continue
        q = q[:-1]; sg = sum(q[i][0] * q[(i + 1) % len(q)][1] - q[(i + 1) % len(q)][0] * q[i][1] for i in range(len(q)))
        if (sg > 0) == trou: q = q[::-1]   # extérieur dans un sens, clairière dans l'autre
        cvec.append([[r2(x0 + a * px), r2(z0 + b * pz)] for a, b in q])
        cv2.drawContours(canopy, [c], -1, 0 if trou else 255, -1)
    return cvec, canopy > 0
