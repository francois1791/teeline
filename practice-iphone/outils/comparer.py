"""Le téléphone en poche contre la montre, balle par balle.
python3 comparer.py <poche-…>                                   le téléphone seul : compte, trous, batterie
python3 comparer.py <poche-…> <seance-… de la montre> [autre]   ce que le téléphone trouve, rate ou invente
La montre fait foi : frappe (ligne « frappe ») = balle ; geste rapide du poignet sans frappe = swing à vide.
lire_tests.py (lecture de la montre) est cherché dans LIRE_TESTS, sinon dans /mnt/project-files/apple-watch/s3-practice."""
import csv, datetime, os, sys
import numpy as np

# RÈGLE 0, copie exacte de Practice/Regle.swift. Changer l'une, c'est changer l'autre.
REGLE = dict(vitesse=110.0, descente=35.0, montee=12.0, calme=0.22, repos=3.0)

def telephone(d):
    b = open(os.path.join(d, 'mouvement.bin'), 'rb').read(); assert b[:4] == b'TLP1', 'pas une séance du téléphone'
    x = np.frombuffer(b, np.dtype([('t', '<f8'), ('v', '<f4', 9)]), (len(b) - 4) // 44, 4)
    J = [r for r in csv.reader(open(os.path.join(d, 'journal.csv'), encoding='utf-8')) if len(r) > 1 and r[0] != 'heure']
    dec = float(np.median([float(r[2]) - float(r[3]) for r in J if r[1] == 'horloge']))
    return x['t'], x['v'].astype(float), J, dec

def lisser(t, v):
    g = v[:, 6:9]; w = -(v[:, 3:6] * g).sum(1) / np.linalg.norm(g, axis=1) * 180 / np.pi
    L = np.zeros(len(w)); l = 0.0
    for i in range(len(w)):
        if i and t[i] - t[i - 1] > .5: l = 0.0
        l += .3 * (w[i] - l); L[i] = l
    return L

def swings(t, v, w=None, **r):
    """(instant, °/s signés, descente, montée, agitation)"""
    r = {**REGLE, **r}; w = lisser(t, v) if w is None else w; a2 = (v[:, :3] ** 2).sum(1); R = []; dernier = -np.inf
    dt = np.r_[0, np.minimum(np.diff(t), .05)]; coupe = np.r_[0, np.flatnonzero(np.diff(t) > .5) + 1]
    for k in np.flatnonzero(np.abs(w) >= r['vitesse']):
        p, s = t[k], np.sign(w[k])
        if p - dernier < r['repos'] or t[-1] < p + .5: continue
        d0 = coupe[np.searchsorted(coupe, k, 'right') - 1]                     # rien d'avant un trou
        i, j = max(d0, np.searchsorted(t, p - 5)), np.searchsorted(t, p + .5, 'right')
        if j < len(t) and t[j - 1] - p < .4: continue
        d = t[i:j] - p; x = w[i:j]
        if (np.abs(x[(d >= -.5) & (d < 0)]) >= abs(w[k])).any() or (np.abs(x[d > 0]) > abs(w[k])).any(): continue
        y = x * s; h = dt[i:j]
        desc = (y * h)[(np.abs(d) <= .35) & (y > 0)].sum(); mont = -(y * h)[(d >= -1.6) & (d < 0) & (y < 0)].sum()
        q = a2[i:j][(d >= -2.8) & (d < -1.4)]; agite = np.sqrt(q.mean()) if len(q) else 0.0
        if desc >= r['descente'] and mont >= r['montee'] and agite <= r['calme']:
            R.append((p, w[k], desc, mont, agite)); dernier = p
    return R

def montre(d):
    """[(heure Unix, 'balle' ou 'vide', réponse donnée au poignet)]"""
    sys.path.insert(0, os.environ.get('LIRE_TESTS', '/mnt/project-files/apple-watch/s3-practice')); import lire_tests as L
    S = L.lire(d); F = [f['t'] for f in S['frappes']]; rep = {}
    for b in L.balles(S):
        if b['frappe']: rep[min(F, key=lambda t: abs(t - b['frappe']), default=None)] = b['reponse']
    vite = S['tm'][np.linalg.norm(S['m'][:, 3:6], axis=1) >= 10.5] if len(S['tm']) else np.zeros(0)
    gestes = [g for g in np.split(vite, np.flatnonzero(np.diff(vite) > 1.5) + 1) if len(g) >= 40]
    V = [float(np.median(g)) for g in gestes if not any(g[0] - 1 <= f <= g[-1] + 1 for f in F)]
    return sorted([(f + S['dec'], 'balle', rep.get(f, '')) for f in F] + [(x + S['dec'], 'vide', '') for x in V])

def marier(P, M, ecart):
    """chaque geste de la montre avec le swing du téléphone le plus proche, un pour un"""
    C = sorted((abs(p - m[0]), i, j) for i, p in enumerate(P) for j, m in enumerate(M) if abs(p - m[0]) <= ecart); pi, mj = {}, {}
    for _, i, j in C:
        if i not in pi and j not in mj: pi[i] = j; mj[j] = i
    return pi, mj

def main():
    t, v, J, dec = telephone(sys.argv[1]); w = lisser(t, v); R = swings(t, v, w); h = lambda u: datetime.datetime.fromtimestamp(u).strftime('%H:%M:%S')
    dit = [float(r[2]) for r in J if r[1] == 'swing']; trous = [float(r[3]) for r in J if r[1] == 'trou']; bat = [int(r[2]) for r in J if r[1] == 'batterie']; b = [r[2:] for r in J if r[1] == 'balles']
    print(f"Téléphone : {(t[-1] - t[0]) / 60:.0f} min, {len(t) / max(t[-1] - t[0], 1):.0f} mesures par seconde, {len(trous)} trous ({sum(trous):.1f} s), batterie {bat[:1]} à {bat[-1:]}")
    meme = len(dit) == len(R) and all(abs(a - x[0]) < .02 for a, x in zip(dit, R))
    print(f"Swings : {len(dit)} dans l'app, {len(R)} rejoués ici" + ('' if meme else '  ATTENTION, la règle rejouée ne dit pas comme l\'app'))
    if b: print(f"Balles données à la fin : {b[-1][0]}" + ('' if b[-1][1] == '1' else ' (nombre laissé tel quel)'))
    if len(sys.argv) < 3: return
    M = sorted(m for d in sys.argv[2:] for m in montre(d) if t[0] + dec + 3 < m[0] < t[-1] + dec - 1); P = [x[0] + dec for x in R]
    pi, _ = marier(P, M, 2.0); decale = float(np.median([P[i] - M[j][0] for i, j in pi.items()])) if pi else 0.0
    P = [p - decale for p in P]; pi, mj = marier(P, M, 1.0)
    print(f"Horloges : le téléphone est à {decale * 1000:+.0f} ms de la montre (corrigé)")
    for q, nom in (('balle', 'Balles'), ('vide', 'Swings à vide')):
        L = [j for j, m in enumerate(M) if m[1] == q]; print(f"{nom} : {sum(j in mj for j in L)} trouvés sur {len(L)}")
        for j in L:
            if j not in mj:                                                     # pourquoi : ce que la poche a senti à ce moment
                k = np.abs(t + dec - decale - M[j][0]) < .6; print(f"   raté {h(M[j][0])} {M[j][2]} : {np.abs(w[k]).max() if k.any() else 0:.0f} °/s au plus dans la poche")
    F = [i for i in range(len(P)) if i not in pi]; print(f"Inventés par le téléphone : {len(F)}")
    for i in F: print(f"   {h(P[i])} : {R[i][1]:+.0f} °/s, descente {R[i][2]:.0f}°, montée {R[i][3]:.0f}°, agitation {R[i][4]:.2f} g")

if __name__ == '__main__': main()
