"""Le téléphone en poche contre la montre, balle par balle.
python3 comparer.py <poche-…>                                   le téléphone seul : compte, trous, batterie
python3 comparer.py <poche-…> <seance-… de la montre> [autre]   ce que le téléphone trouve, rate ou invente
Ajouter --regler : cherche de meilleurs réglages, et --details <fichier.csv> : ce que la poche a senti à chaque geste.
La montre fait foi : frappe (ligne « frappe ») = balle ; geste rapide du poignet sans frappe = swing à vide."""
import csv, datetime, itertools, os, struct, sys
import numpy as np

# RÈGLE 1, copie exacte de Practice/Regle.swift. Changer l'une, c'est changer l'autre.
REGLE = dict(vitesse=250.0, descente=129.0, montee=20.0, calme=0.5, repos=2.0)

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
    """[(heure Unix, 'balle' ou 'vide', réponse donnée au poignet, bloc)], lu directement : aucun autre fichier n'est nécessaire"""
    J = [r for r in csv.reader(open(os.path.join(d, 'journal.csv'), encoding='utf-8', errors='replace')) if len(r) > 1 and r[0][:2] == '20']
    u = lambda r: datetime.datetime.fromisoformat(r[0].replace('Z', '+00:00')).timestamp()
    b = open(os.path.join(d, 'capteurs.bin'), 'rb').read(); o = 0; T, W, dec = [], [], []
    while o + 36 <= len(b) and b[o:o + 4] == b'TLW1':
        _, h, tp, _, na, nm = struct.unpack_from('<IddfII', b, o + 4); o += 36 + na * 20
        x = np.frombuffer(b, np.dtype([('t', '<f8'), ('v', '<f4', 9)]), nm, o); o += nm * 44
        T.append(x['t']); W.append(np.linalg.norm(x['v'][:, 3:6], axis=1)); dec.append(h - tp)
    if not dec: return []
    dec = float(np.median(dec)); tm, i = np.unique(np.concatenate(T), return_index=True); w = np.concatenate(W)[i]
    F = sorted(float(r[3]) for r in J if r[1] == 'frappe'); blocs = [(u(r) - dec, r[2]) for r in J if r[1] == 'bloc']; rep = {}
    bloc = lambda t: next((n for x, n in reversed(blocs) if x <= t), '')
    pile = []                                                                   # rang 0 : la dernière réponse est effacée
    for r in J:
        if r[1] == 'note': pile.append((u(r) - dec, r[5])) if r[4] != '0' else pile and pile.pop()
    for t, quoi in pile:
        c = [f for f in F if t - 40 <= f <= t - .3]
        if c: rep[c[-1]] = quoi
    vite = tm[w >= 10.5]; gestes = [g for g in np.split(vite, np.flatnonzero(np.diff(vite) > 1.5) + 1) if len(g) >= 40]
    V = [float(np.median(g)) for g in gestes if not any(g[0] - 1 <= f <= g[-1] + 1 for f in F)]
    return sorted([(f + dec, 'balle', rep.get(f, ''), bloc(f)) for f in F] + [(x + dec, 'vide', '', bloc(x)) for x in V])

def marier(P, M, ecart):
    """chaque geste de la montre avec le swing du téléphone le plus proche, un pour un"""
    C = sorted((abs(p - m[0]), i, j) for i, p in enumerate(P) for j, m in enumerate(M) if abs(p - m[0]) <= ecart); pi, mj = {}, {}
    for _, i, j in C:
        if i not in pi and j not in mj: pi[i] = j; mj[j] = i
    return pi, mj

def garder(C, r):
    R = []
    for c in C:
        if abs(c[1]) >= r['vitesse'] and c[2] >= r['descente'] and c[3] >= r['montee'] and c[4] <= r['calme'] and (not R or c[0] - R[-1][0] >= r['repos']): R.append(c)
    return R

def note(C, M, r, a=-np.inf, b=np.inf):
    """(trouvés, à trouver, inventés) entre deux instants ; C et M à la même heure"""
    P = [c[0] for c in garder(C, r) if a <= c[0] < b]; m = [x for x in M if a <= x[0] < b]; pi, mj = marier(P, m, 1.0)
    return len(mj), len(m), len(P) - len(pi)

def regler(C, M):
    """essaie toutes les combinaisons ; puis le vrai contrôle : régler sur une moitié de la séance, compter sur l'autre"""
    G = [dict(vitesse=v, descente=d, montee=m, calme=c, repos=r) for v, d, m, c, r in itertools.product((110, 180, 250, 300, 350), (35, 60, 80, 90, 100, 110, 115, 120, 125, 130, 135, 140, 150), (0, 12, 20, 30), (.22, .3, .5, 9), (2., 3.))]
    def meilleur(a, b):                                                         # à égalité : le milieu des bons réglages, pas un bord
        N = [(n[0] - n[2], i) for i, n in ((i, note(C, M, g, a, b)) for i, g in enumerate(G))]; h = max(N)[0]; E = [G[i] for n, i in N if n == h]
        c = {k: np.median([g[k] for g in E]) for k in E[0]}; e = {k: np.std([g[k] for g in G]) for k in c}
        return min(E, key=lambda g: sum(((g[k] - c[k]) / e[k]) ** 2 for k in c)), len(E)
    dit = lambda n: f"{n[0]} trouvés sur {n[1]}, {n[2]} inventés"
    g, nb = meilleur(-np.inf, np.inf); print(f"Règle d'aujourd'hui : {dit(note(C, M, REGLE))}\nMeilleur réglage ({nb} à égalité) : {g} : {dit(note(C, M, g))}")
    x = M[len(M) // 2][0] - 1.5
    for a, b, c, d in ((-np.inf, x, x, np.inf), (x, np.inf, -np.inf, x)):
        g, _ = meilleur(a, b); print(f"Réglé sur une moitié {g} : sur l'autre, {dit(note(C, M, g, c, d))}")

def main():
    A = sys.argv[1:]; reg = '--regler' in A; det = A[A.index('--details') + 1] if '--details' in A else None
    A = [a for a in A if a not in ('--regler', '--details', det)]
    t, v, J, dec = telephone(A[0]); w = lisser(t, v); R = swings(t, v, w); h = lambda u: datetime.datetime.fromtimestamp(u).strftime('%H:%M:%S')
    dit = [float(r[2]) for r in J if r[1] == 'swing']; trous = [float(r[3]) for r in J if r[1] == 'trou']; bat = [int(r[2]) for r in J if r[1] == 'batterie']; b = [r[2:] for r in J if r[1] == 'balles']
    print(f"Téléphone : {(t[-1] - t[0]) / 60:.0f} min, {len(t) / max(t[-1] - t[0], 1):.0f} mesures par seconde, {len(trous)} trous ({sum(trous):.1f} s), batterie {bat[:1]} à {bat[-1:]}")
    meme = len(dit) == len(R) and all(abs(a - x[0]) < .02 for a, x in zip(dit, R))
    version = next((r[-1].split()[-1] for r in J if r[1] == 'info' and 'regle' in r[-1]), '1')
    print(f"Swings : {len(dit)} dans l'app (règle {version}), {len(R)} rejoués ici (règle 1)" + ('' if meme or version != '1' else '  ATTENTION, la règle rejouée ne dit pas comme l\'app'))
    if b: print(f"Balles données à la fin : {b[-1][0]}" + ('' if b[-1][1] == '1' else ' (nombre laissé tel quel)'))
    if len(A) < 2: return
    M = sorted(m for d in A[1:] for m in montre(d) if t[0] + dec + 3 < m[0] < t[-1] + dec - 1); P = [x[0] + dec for x in R]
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

    C = [(c[0] + dec - decale, *c[1:]) for c in swings(t, v, w, vitesse=45, descente=0, montee=0, calme=9, repos=0)]
    if det:
        with open(det, 'w', newline='') as f:
            o = csv.writer(f); o.writerow('heure,montre,reponse,bloc,vitesse,descente,montee,agitation,ecart_s'.split(',')); pi, mj = marier([c[0] for c in C if abs(c[1]) >= 45], M, 1.0)
            L = [(m[0], m[1], m[2], m[3], C[mj[j]] if j in mj else None) for j, m in enumerate(M)] + [(c[0], '-', '', '', c) for i, c in enumerate(C) if i not in pi]
            for u, q, r, b, c in sorted(L, key=lambda x: x[0]): o.writerow([h(u), q, r, b] + ([f'{c[1]:.0f}', f'{c[2]:.0f}', f'{c[3]:.0f}', f'{c[4]:.3f}', f'{c[0] - u:.2f}'] if c else [''] * 5))
        print('Détails :', det)
    if reg and len(M) >= 4: regler(C, M)

if __name__ == '__main__': main()
