#!/usr/bin/env python3
"""Le trou où l'on suit la balle dans « Mode d'emploi » : écrit beta/decouvrir-trou.js.

    python3 outils/decouvrir/trou.py <trou.json>

<trou.json> est le trou 15 du Phare tiré de nos cartes (data.json et lidar/phare/), en mètres, tourné pour que le départ soit en 0,0 et le drapeau
en 0,N, vers le bas de l'écran : { N, a (l'angle), s (les surfaces), c (les courbes), h (les hachures des pentes), lip (les bords de bunker), trous }.
Celui d'aujourd'hui, et le script qui le tire des cartes, sont dans les fichiers du projet : maquette-3d/decouvrir/suis-la-balle/.
Ici on ne garde que ce que la page montre : de près autour du trou 15, de plus loin et plus simple ailleurs. Une forme = des entiers, en décimètres,
chaque point donné par son écart au précédent.
"""
import json, math, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
D = json.load(open(sys.argv[1])); N = D['N']; sys.setrecursionlimit(9999)
pts = lambda P: [(P[i], P[i+1]) for i in range(0, len(P), 2)]


def simple(p, tol):  # Douglas-Peucker
    if len(p) < 3: return p
    a, b = p[0], p[-1]; L = math.dist(a, b); m, k = 0, 0
    for i in range(1, len(p) - 1):
        q = p[i]; e = abs((b[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(b[1]-a[1]))/L if L else math.dist(a, q)
        if e > m: m, k = e, i
    return simple(p[:k+1], tol)[:-1] + simple(p[k:], tol) if m > tol else [a, b]


def anneau(p, tol):
    if len(p) < 6: return p
    k = max(range(len(p)), key=lambda i: math.dist(p[0], p[i]))
    return simple(p[:k+1], tol)[:-1] + simple(p[k:] + p[:1], tol)[:-1]


def ecarts(p):
    o, a = [], (0, 0)
    for q in p: q = (round(q[0]*10), round(q[1]*10)); o += [q[0]-a[0], q[1]-a[1]]; a = q
    return o


pres = lambda q, x=230, y=170: -x < q[0] < x and -y < q[1] < N + y
C = (sum(p[0] for t in D['trous'] for p in t)/sum(map(len, D['trous'])), sum(p[1] for t in D['trous'] for p in t)/sum(map(len, D['trous'])))
S = {}
for k, F in D['s'].items():
    S[k] = []
    for f in F:
        p = pts(f)
        if any(pres(q) for q in p): S[k].append(ecarts(anneau(p, .35 if k in ('fairway', 'bois', 'water') else .05)))
        elif any(math.dist(q, C) < 1300 for q in p): p = anneau(p, 1.6); S[k] += [ecarts(p)] if len(p) > 2 else []


def coupe(p, ok):
    o, c = [], []
    for q in p:
        if ok(q): c.append(q)
        elif c: o.append(c); c = []
    return [l for l in o + [c] if len(l) > 2]


L = {k: [ecarts(simple(l, .8)) for f in D['c'][k] for l in coupe(pts(f), pres)] for k in ('minor', 'major')}
L['green'] = [ecarts(pts(f)) for f in D['c']['green']]
LIP = [ecarts(pts(f)) for f in D['lip']]
H = []
for h in sorted((h for h in D['h'] if h[4] >= 17 and abs(h[0]) < 62), key=lambda h: h[1]): H += [round(h[0]*10), round(h[1]*10), round((h[2]-h[0])*10), round((h[3]-h[1])*10)]
j = lambda v: json.dumps(v, separators=(',', ':')).replace('"', '')
o = ("// Écrit par outils/decouvrir/trou.py : ne pas modifier à la main. Le trou 15 du Phare, tiré de nos cartes, pour la page « Mode d'emploi » (decouvrir-balle.js).\n"
     "// En décimètres, chaque point par son écart au précédent ; le départ en 0,0 et le drapeau en 0,N. A : l'angle du trou sur la carte, TROUS : les dix-huit lignes de jeu, en mètres.\n"
     f"export const N={N},A={D['a']},TROUS={j([[[round(v) for v in p] for p in t] for t in D['trous']])};\n"
     f"export const S={j(S)};\nexport const L={j(L)};\nexport const LIP={j(LIP)};\nexport const H={j(H)};\n")
f = os.path.join(R, 'beta/decouvrir-trou.js'); open(f, 'w').write(o)
print(len(o)//1024, 'Ko', {k: len(j(v))//1024 for k, v in dict(S=S, L=L, LIP=LIP, H=H).items()}, len(H)//4, 'hachures')
