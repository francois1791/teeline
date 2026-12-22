"""rattacher_aires.py <id> [--ecrire] : ramène les repères estimés sur une aire de départ dessinée.

prep_course.py pose un repère « estimé » sur la ligne de jeu quand aucune aire n'est assez proche de la ligne. Sur les trous en
coude ou les départs décalés, l'aire existe pourtant, à 30 ou 60 m sur le côté. Pour chaque repère estimé, on cherche une aire
libre (pas déjà prise par un autre trou) dont la distance au green tombe à 22 m au plus de celle de la carte de score.
--ecrire range le résultat dans outils/parcours/retouches/<id>.json ; relancer ensuite nouveau.py. À contrôler sur la photo."""
import json, math, os, sys
from shapely.geometry import Polygon, LineString, Point
RAC = os.path.normpath(os.path.dirname(os.path.abspath(__file__)) + '/../..')


def main():
    cid = sys.argv[1]; D = json.load(open(f'{RAC}/data-{cid}.json')); K = {t['n']: t for t in json.load(open(f'{RAC}/cartes/{cid}.json'))['trous']}
    H = {h['n']: h for h in D['holes']}; T = [Polygon(a['p']).buffer(0) for a in D['areas'] if a['k'] == 'tee']

    def dist(n, q):   # tout droit jusqu'à la première cassure de la ligne, puis le long de la ligne
        p = H[n]['p']
        if len(p) == 2 or K[n]['par'] == 3: return math.dist(q, p[-1])
        return math.dist(q, p[1]) + sum(math.dist(a, b) for a, b in zip(p[1:], p[2:]))
    pris = {}
    for t in D['tees']:
        for i, a in enumerate(T):
            if not t.get('est') and a.buffer(2).contains(Point(t['p'])): pris.setdefault(i, set()).add(t['h'])
    out = {}
    for n in sorted(H):
        E = [t for t in D['tees'] if t['h'] == n]; L = LineString(H[n]['p']); limite = .75 if K[n]['par'] == 3 else .55
        if not any(t.get('est') for t in E): continue
        cand = []
        for i, a in enumerate(T):
            c = a.centroid if a.contains(a.centroid) else a.representative_point()
            if not pris.get(i, set()) - {n} and L.distance(a) < 75 and L.project(c) < L.length * limite: cand.append((a, c))
        res = {t['c']: t['p'] for t in E}; trouve = False
        for t in E:
            if not t.get('est'): continue
            w = K[n][t['c']]; b = None
            for a, c in cand:
                pts = [((x + c.x) / 2, (y + c.y) / 2) for x, y in (a.exterior.interpolate(k).coords[0] for k in range(0, int(a.exterior.length), 2))] + [(c.x, c.y)]
                q = min(pts, key=lambda q: abs(dist(n, q) - w)); e = abs(dist(n, q) - w); s = e + .15 * L.distance(a)
                if e <= 22 and (b is None or s < b[0]): b = (s, q, e, L.distance(a))
            if b: res[t['c']] = [round(b[1][0], 1), round(b[1][1], 1)]; trouve = True; print(f"trou {n} {t['c']} : aire à {b[2]:.0f} m de la carte, {b[3]:.0f} m à côté de la ligne")
            else: print(f"trou {n} {t['c']} : pas d'aire libre pour {w} m, reste estimé")
        if trouve: out[str(n)] = res
    if '--ecrire' in sys.argv and out:
        f = f'{RAC}/outils/parcours/retouches/{cid}.json'; J = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
        for n, v in out.items(): J.setdefault('tees', {}).setdefault(n, v)   # ce qui est déjà retouché à la main reste
        open(f, 'w', encoding='utf-8').write(json.dumps(J, ensure_ascii=False, indent=1) + '\n'); print('écrit', f, 'trous', ', '.join(out))


if __name__ == '__main__': main()
