"""Rattache chaque repère de départ à son trou (clé h), d'après la carte de score.
Usage : python3 outils/parcours/rattacher_reperes.py data.json white,yellow,blue,red [--osm fichier.osm] [--essai]
Repères relevés : ceux du fichier de données, ou avec --osm les nœuds golf=tee du fichier OpenStreetMap.
Pour chaque trou, du repère le plus long au plus court : le repère relevé de cette couleur, près de la ligne de jeu
(50 m sur le côté, 45 m autour de son début, ou plus loin derrière dans l'axe du premier coup), dont la longueur jouée est la plus proche de la carte (écart toléré
30 m, une fois retiré l'écart constaté sur le repère le plus long, et jamais plus de 15 m plus long que la couleur
précédente) ; à défaut le repère relevé de cette couleur au départ même du trou, même si la carte dit autre chose ; sinon le centre d'une aire de départ ; sinon un repère estimé posé sur la ligne (est:1), jamais
derrière son début. Les repères en trop sont retirés : sans clé h, l'app les rattachait au début de ligne le plus
proche et pouvait choisir le départ d'un trou voisin."""
import sys, json, math, xml.etree.ElementTree as ET
from shapely.geometry import LineString, Point, Polygon
f = sys.argv[1]; COLS = sys.argv[2].split(','); ESSAI = '--essai' in sys.argv; D = json.load(open(f))
raw = D['tees']
if '--osm' in sys.argv:
    pr = D['proj']; raw = []
    for n in ET.parse(sys.argv[sys.argv.index('--osm') + 1]).getroot().findall('node'):
        t = {x.get('k'): x.get('v') for x in n.findall('tag')}
        if t.get('golf') == 'tee' and t.get('tee'):
            p = [round((float(n.get('lon')) - pr['lon0']) * pr['mx'], 1), round(-(float(n.get('lat')) - pr['lat0']) * pr['my'], 1)]
            for c in t['tee'].split(';'): raw.append(dict(c=c.strip(), p=p))
tpoly = [Polygon(a['p']) for a in D['areas'] if a['k'] == 'tee' and len(a['p']) >= 3]
def joue(t, p):   # longueur jouée depuis t, comme l'app : t puis les points de la ligne après sa projection
    best = (1e18, 0)
    for i in range(len(p) - 1):
        ax, ay = p[i]; bx, by = p[i + 1]; dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy or 1
        u = max(0, min(1, ((t[0] - ax) * dx + (t[1] - ay) * dy) / L)); d = math.hypot(t[0] - ax - u * dx, t[1] - ay - u * dy)
        if d < best[0]: best = (d, i)
    q = [t] + p[best[1] + 1:]; return sum(math.dist(q[i], q[i + 1]) for i in range(len(q) - 1))
def along(p, d):
    q = p[::-1]; acc = 0
    for a, b in zip(q, q[1:]):
        L = math.dist(a, b)
        if acc + L >= d: k = (d - acc) / L; return [round(a[0] + (b[0] - a[0]) * k, 1), round(a[1] + (b[1] - a[1]) * k, 1)]
        acc += L
    return list(p[0])
out = []; est = []
for h in sorted(D['holes'], key=lambda h: h['n']):
    L = LineString(h['p']); (ax, ay), (bx, by) = h['p'][0], h['p'][1]; d0 = math.dist(h['p'][0], h['p'][1]) or 1; ux, uy = (bx - ax) / d0, (by - ay) / d0
    def pres(p):   # sur le côté de la ligne (30 m), ou derrière son début dans l'axe du premier coup (départs reculés, jusqu'à 130 m)
        s = L.project(Point(p))
        if s >= 1: return s < L.length * .4 and L.distance(Point(p)) <= 50
        ar = -((p[0] - ax) * ux + (p[1] - ay) * uy); lat = abs((p[0] - ax) * uy - (p[1] - ay) * ux)
        return math.dist(p, h['p'][0]) <= 45 or (ar <= 130 and lat <= max(15, .35 * ar))
    off = 0; prev = None; row = []
    for k, c in enumerate(sorted([c for c in COLS if h['dist'].get(c) is not None], key=lambda c: -h['dist'][c])):
        want = h['dist'][c]; cible = want + off; lim = (prev[1] + 15) if prev and want <= prev[0] else 1e9
        cand = [(joue(t['p'], h['p']), t['p']) for t in raw if (t['c'] == c or (c == 'white' and t['c'] == 'black')) and pres(t['p'])]
        cand = sorted([v for v in cand if v[0] <= lim], key=lambda v: abs(v[0] - cible) + .5 * L.distance(Point(v[1])))   # à écart égal, le plus près de la ligne
        tout = [v for v in cand if math.dist(v[1], h['p'][0]) <= 45]   # repères de la bonne couleur au départ même du trou
        if cand and abs(cand[0][0] - cible) <= 30: g, p = cand[0]; out.append(dict(c=c, p=p, h=h['n'])); src = 'r'
        elif tout: g, p = tout[0]; out.append(dict(c=c, p=p, h=h['n'])); src = 'R'   # la carte et le terrain ne s'accordent pas : on garde le repère relevé
        else:
            ca = [[round(t.centroid.x, 1), round(t.centroid.y, 1)] for t in tpoly if L.distance(t) < 25 and L.project(t.centroid) < L.length * .5] + [list(h['p'][0])]
            ca = sorted([(joue(p, h['p']), p) for p in ca if joue(p, h['p']) <= lim], key=lambda v: abs(v[0] - cible))
            if ca and abs(ca[0][0] - cible) <= 15: g, p = ca[0]; out.append(dict(c=c, p=p, h=h['n'])); src = 'a'
            else: p = along(h['p'], max(40, min(cible, lim, L.length))); g = joue(p, h['p']); out.append(dict(c=c, p=p, h=h['n'], est=1)); est.append((h['n'], c)); src = 'E'
        if k == 0 and src in 'ra': off = g - want
        prev = (want, g); row.append(f"{c[0]}{src} {round(g)}/{want}")
    print(f"  trou {h['n']:2d} ligne {round(L.length)} : " + '  '.join(row))
autres = [t for t in raw if t['c'] not in COLS + ['black']] if '--osm' not in sys.argv else []
print(f, ':', len(raw), 'repères relevés ->', len(out), '; estimés :', len(est), est, '; autres couleurs gardées :', len(autres))
if not ESSAI:
    D['tees'] = out + autres
    json.dump(D, open(f, 'w'), separators=(',', ':'))
