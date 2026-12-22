#!/usr/bin/env python3
"""Le dessin des scènes de « Découvrir » : écrit beta/decouvrir-carte.js.

    python3 outils/decouvrir/carte.py <land-50m.json> <land-10m.json>

Le parcours vient de data.json et de lidar/phare/ (nos cartes). Les côtes d'Europe viennent de Natural Earth (domaine public),
par le paquet npm « world-atlas » 2.0.2 : npm pack world-atlas@2, puis donner package/land-50m.json et package/land-10m.json.
Repères : le parcours est en mètres (x vers l'est, y vers le sud), comme data.json. Les côtes sont en kilomètres autour du Phare.
"""
import json, math, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
D = json.load(open(os.path.join(R, 'data.json')))
lire = lambda f: json.load(open(os.path.join(R, 'lidar/phare', f)))


def simple(p, tol):  # Douglas-Peucker
    if len(p) < 3: return p
    a, b = p[0], p[-1]; L = math.dist(a, b); m, k = 0, 0
    for i in range(1, len(p) - 1):
        q = p[i]; e = abs((b[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(b[1]-a[1]))/L if L else math.dist(a, q)
        if e > m: m, k = e, i
    return simple(p[:k+1], tol)[:-1] + simple(p[k:], tol) if m > tol else [a, b]


def anneau(p, tol):  # un contour fermé : on le coupe en deux pour le simplifier
    if p[0] == p[-1]: p = p[:-1]
    if len(p) < 6: return p
    k = max(range(len(p)), key=lambda i: math.dist(p[0], p[i]))
    return simple(p[:k+1], tol)[:-1] + simple(p[k:] + p[:1], tol)[:-1]


n = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.').replace('-0.', '-.').lstrip('0') or '0'
n = (lambda f: lambda v: '0' if f(v) in ('', '-', '-.0', '-0') else f(v))(n)


def chemin(p, ferme):
    s, a = f'M{n(p[0][0])} {n(p[0][1])}l', p[0]; a = [round(a[0], 1), round(a[1], 1)]; o = []
    for q in p[1:]:
        q = [round(q[0], 1), round(q[1], 1)]; o.append(f'{n(q[0]-a[0])} {n(q[1]-a[1])}'); a = q
    return (s + ' '.join(o)).replace(' -', '-') + ('z' if ferme else '')


# --- le parcours entier
genre = lambda k, tol: ''.join(chemin(anneau(a['p'], tol), 1) for a in D['areas'] if a['k'] == k)
T = next(t['p'] for t in D['tees'] if t['h'] == 15 and t['c'] == 'white')
trous = []
for h in D['holes']:
    pin = min(D['pins'], key=lambda q: math.dist(q, h['p'][-1])); trous.append([h['par'], h['dist'].get('yellow') or h['dist']['white'], [[round(v) for v in q] for q in h['p'][:-1]] + [pin]])
P = trous[14][2][-1]; L = math.dist(T, P); u = ((P[0]-T[0])/L, (P[1]-T[1])/L)
local = lambda q: ((q[0]-T[0])*-u[1]+(q[1]-T[1])*u[0], (q[0]-T[0])*u[0]+(q[1]-T[1])*u[1])  # (à droite de l'axe, le long de l'axe)


def dedans(q, m=0): x, y = local(q); return -130-m < x < 130+m and -75-m < y < 455+m


def coupe(p):  # les morceaux d'une ligne qui passent près du trou 15
    o, c = [], []
    for q in p:
        if dedans(q): c.append(q)
        elif c: o.append(c); c = []
    if c: o.append(c)
    return [c for c in o if len(c) > 3]


relief = {}
for c in lire('contours.json'):
    for l in c['lines']:
        for m in coupe(l):
            relief.setdefault('major' if c['k'] == 'major' else 'green' if c['k'] == 'green' else 'minor', []).append(chemin(simple(m, .5 if c['k'] != 'green' else .25), 0))
arbres15 = ''.join(chemin(anneau(v, .6), 1) for v in lire('canopy_vec.json') if any(dedans(q) for q in v))
arbres = ''.join(chemin(anneau(v, 3), 1) for v in lire('canopy_vec.json') if len(anneau(v, 3)) > 3)


# --- les côtes d'Europe, en km autour du Phare
lat0, lon0 = D['proj']['lat0'], D['proj']['lon0']; COS = math.cos(math.radians(47))


def cotes(f, boite, tol, mini, sauf=None):  # sauf : un rectangle laissé vide (le Pays basque, dessiné plus finement)
    w = json.load(open(f)); sx, sy = w['transform']['scale']; tx, ty = w['transform']['translate']; A = []
    for a in w['arcs']:
        x = y = 0; o = []
        for dx, dy in a: x += dx; y += dy; o.append((x*sx+tx, y*sy+ty))
        A.append(o)
    out = []
    for g in w['objects']['land']['geometries']:
        for poly in (g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]):
            for ring in poly:
                p = []
                for i in ring: s = A[i] if i >= 0 else A[~i][::-1]; p += s if not p else s[1:]
                c = []
                for lo, la in p + [None] * 0:
                    if boite[0] < lo < boite[2] and boite[1] < la < boite[3] and not (sauf and sauf[0] < lo < sauf[2] and sauf[1] < la < sauf[3]): c.append(((lo-lon0)*111.32*COS, -(la-lat0)*111.32))
                    elif c: out.append(c); c = []
                if c: out.append(c)
    o = ''
    for c in out:
        if len(c) < 4: continue
        t = max(max(q[i] for q in c)-min(q[i] for q in c) for i in (0, 1))
        if t > mini: o += chemin(simple(c, tol), 0)
    return o


PB = (-2.6, 42.5, 0, 44.6)
EU = cotes(sys.argv[1], (-12, 33, 34, 66), 7, 90, PB) + cotes(sys.argv[2], PB, .12, 5)
js = f"""// Écrit par outils/decouvrir/carte.py : ne pas modifier à la main. Le Phare vient de nos cartes, les côtes de Natural Earth (domaine public).
// En mètres, x vers l'est et y vers le sud, comme data.json ; COTES : en kilomètres autour du Phare.
export const SOL={json.dumps({k: genre(k, .6) for k in ('fairway','green','tee','bunker','water')}, separators=(',',':'))};
export const ARBRES='{arbres}',ARBRES15='{arbres15}';
export const RELIEF={json.dumps({k: ''.join(v) for k, v in relief.items()}, separators=(',',':'))};
// chaque trou : par, longueur des jaunes, tracé du départ au drapeau
export const TROUS={json.dumps(trous, separators=(',',':'))};
// les repères du départ du trou 1, et sa longueur depuis chacun
export const LONG1={json.dumps(D['holes'][0]['dist'], separators=(',',':'))};
export const DEPARTS1={json.dumps({t['c']: t['p'] for t in D['tees'] if t['h']==1}, separators=(',',':'))};
export const COTES='{EU}',COS={COS:.5f},ICI=[{lat0},{lon0}];
"""
f = os.path.join(R, 'beta/decouvrir-carte.js'); open(f, 'w', encoding='utf-8').write(js)
print(len(js), {k: len(v) for k, v in {'cotes': EU, 'arbres': arbres, 'arbres15': arbres15, **{k: ''.join(v) for k, v in relief.items()}}.items()}, 'T', T, 'P', P, 'u', u, L)
