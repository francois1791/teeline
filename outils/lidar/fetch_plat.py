"""Parcours sans relevé laser public (ou dont le relevé date d'avant la construction du parcours) : le terrain est laissé à plat, sans relief inventé.

La carte garde les surfaces, les distances et les eaux ; ni courbes de niveau, ni talus. Même format de sortie que les autres modules."""
import numpy as np
import relief_grille as rg
sol = lambda lon, lat: np.zeros(np.shape(lon), np.float32)
fetch = lambda data, cid, out='raw': rg.fetch(sol, sol, data, cid, out)
grille = lambda *a: rg.grille(sol, *a)
photo = lambda s, w, n, e, W, H: np.full((H, W, 3), 70, np.uint8)   # pas de photo libre : fond uni sur les planches de contrôle
