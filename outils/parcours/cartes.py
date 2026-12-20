#!/usr/bin/env python3
"""La base ouverte des cartes de score de Tee Line (dossier cartes/, un fichier par parcours).

    python3 outils/parcours/cartes.py                 contrôle chaque carte, la compare à l'app, réécrit le tableau de cartes/LISEZMOI.md
    python3 outils/parcours/cartes.py --appliquer ID  met la carte du parcours ID dans son fichier de données (par, handicaps, longueurs, source)

Une carte vient du club lui-même : sa page, son PDF, ou la carte en papier relevée sur place. Jamais d'un annuaire
(GolfPass, 1golf.eu et autres). Le fichier dit d'où elle vient et quand elle a été relevée (voir cartes/LISEZMOI.md).

--appliquer refuse quand une longueur change de plus de 3 m : les repères de départ de la carte de l'app sont
placés d'après les longueurs, il faut alors les replacer aussi (ajouter --forcer pour passer outre, en le sachant).
"""
import glob, json, os, re, sys

RACINE = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
CARTES = os.path.join(RACINE, 'cartes')
COULEURS = ('black', 'white', 'yellow', 'blue', 'red', 'orange', 'green')
FR = dict(black='noir', white='blanc', yellow='jaune', blue='bleu', red='rouge', orange='orange', green='vert')
ETATS = ('officielle', 'à confirmer', 'à relever')


def fichier_app(cid):
    return os.path.join(RACINE, 'data.json' if cid == 'phare' else f'data-{cid}.json')


def lire(cid):
    return json.load(open(os.path.join(CARTES, cid + '.json'), encoding='utf-8'))


def ecrire(c):
    """Un trou par ligne, pour que les différences se lisent dans git."""
    tete = {k: v for k, v in c.items() if k != 'trous'}
    s = json.dumps(tete, ensure_ascii=False, indent=1)
    if c.get('trous'):
        lignes = ',\n'.join('  ' + json.dumps(t, ensure_ascii=False, separators=(', ', ': ')) for t in c['trous'])
        s = s[:-2] + ',\n "trous": [\n' + lignes + '\n ]\n}'
    open(os.path.join(CARTES, c['parcours'] + '.json'), 'w', encoding='utf-8').write(s + '\n')


def controle(c):
    """Rend la liste des défauts d'une carte (vide = bonne)."""
    d = []
    if c.get('etat') not in ETATS: d.append(f"état inconnu : {c.get('etat')}")
    src = c.get('source', {})
    if not c.get('site'): d.append('site du club absent')
    T = c.get('trous')
    if not T:
        if c.get('etat') != 'à relever': d.append('pas de trous alors que la carte n\'est pas « à relever »')
        return d
    if not src.get('page') and not src.get('document'): d.append('source sans page ni document')
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', src.get('releve_le', '')): d.append('date du relevé absente (AAAA-MM-JJ)')
    n = len(T)
    if [t['n'] for t in T] != list(range(1, n + 1)) or n not in (9, 18): d.append('trous mal numérotés')
    if any(t['par'] not in (3, 4, 5, 6) for t in T): d.append('par hors de 3 à 6')
    h = [t.get('hcp') for t in T]
    if None in h or len(set(h)) != n or min(h) < 1 or max(h) > 18: d.append('handicaps en double ou hors de 1 à 18')
    for col in c.get('reperes', []):
        v = [t.get(col) for t in T]
        if None in v: d.append(f'{FR[col]} : longueur absente'); continue
        if any(not 40 <= x <= 700 for x in v): d.append(f'{FR[col]} : longueur hors de 40 à 700 m')
        tot = c.get('totaux_imprimes', {}).get(col)
        if tot:
            calc = [sum(v[:9]), sum(v[9:])] if n == 18 else [sum(v)]
            if list(tot) != calc: d.append(f'{FR[col]} : totaux imprimés {tot}, sommes {calc}')
    autres = sorted(set(k for t in T for k in t) - {'n', 'par', 'hcp'} - set(c.get('reperes', [])))
    if autres: d.append(f'colonnes non déclarées dans « reperes » : {autres}')
    return d


def comparer(c):
    """Compare la carte au fichier de données de l'app. Rend (verdict, détails)."""
    f = fichier_app(c['parcours'])
    if not c.get('trous'): return 'pas de carte', []
    if not os.path.exists(f): return 'parcours absent de l\'app', []
    H = json.load(open(f, encoding='utf-8'))['holes']; T = c['trous']; det = []
    if len(H) != len(T): return 'nombre de trous différent', []
    for h, t in zip(H, T):
        if h['par'] != t['par']: det.append(f"trou {t['n']} : par {h['par']} dans l'app, {t['par']} sur la carte")
        if h.get('hcp') != t['hcp']: det.append(f"trou {t['n']} : handicap {h.get('hcp')} dans l'app, {t['hcp']} sur la carte")
        for col in c['reperes']:
            if col in h['dist'] and h['dist'][col] != t[col]:
                det.append(f"trou {t['n']} {FR[col]} : {h['dist'][col]} m dans l'app, {t[col]} m sur la carte")
    return ('identique' if not det else 'écarts'), det


def appliquer(cid, forcer=False):
    c = lire(cid); defauts = controle(c)
    if defauts or not c.get('trous'): sys.exit(f'{cid} : carte incomplète ou fausse : {defauts}')
    f = fichier_app(cid); brut = open(f, encoding='utf-8').read(); D = json.loads(brut)
    gros = []
    for h, t in zip(D['holes'], c['trous']):
        for col in c['reperes']:
            if col in h['dist'] and abs(h['dist'][col] - t[col]) > 3: gros.append((t['n'], FR[col], h['dist'][col], t[col]))
    if gros and not forcer:
        sys.exit(f"{cid} : {len(gros)} longueurs changent de plus de 3 m (ex. {gros[:3]}). Les repères de départ sont à replacer : "
                 "voir avec outils/controle/audit.py, puis relancer avec --forcer.")
    for h, t in zip(D['holes'], c['trous']):
        h['par'] = t['par']; h['hcp'] = t['hcp']
        for col in c['reperes']:
            if col in h['dist']: h['dist'][col] = t[col]
    j, m, a = c['source']['releve_le'][8:], c['source']['releve_le'][5:7], c['source']['releve_le'][:4]
    mention = f" + carte de score du club ({c['nom']}, {re.sub(r'^https?://(www[.])?|/$', '', c['site'])}, relevée le {j}/{m}/{a})"
    src = D.get('src', '')
    src = re.sub(r'\s*\+\s*carte de score[^+]*', '', src) + mention
    D['src'] = src
    json.dump(D, open(f, 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii='\\u00' in brut)
    print(f'{cid} : carte appliquée à {os.path.basename(f)}. Source : …{mention}')
    print('  À faire aussi : la note du parcours dans COURSES (beta/index.html), sa longueur (len), et la version du cache.')


def tableau():
    lignes = ['| Parcours | Club | Carte | Relevée le | Dans l\'app |', '|---|---|---|---|---|']
    bilan = []; reste = []
    for f in sorted(glob.glob(os.path.join(CARTES, '*.json'))):
        c = json.load(open(f, encoding='utf-8')); cid = c['parcours']
        d = controle(c); verdict, det = comparer(c)
        if c.get('trous'):
            T = c['trous']; rep = ', '.join(FR[x] for x in c['reperes'])
            carte = f"{c['etat']} : par {sum(t['par'] for t in T)}, {len(T)} trous ({rep})"
        else: carte = c['etat']
        date = c.get('source', {}).get('releve_le', '')
        date = f'{date[8:]}/{date[5:7]}/{date[:4]}' if date else ''
        site = re.sub(r'^https?://(www[.])?|/$', '', c['site'])
        lignes.append(f"| `{cid}` | {c['nom']}, [{site}]({c['site']}) | {carte} | {date} | {verdict}{' (' + str(len(det)) + ')' if det else ''} |")
        bilan.append((cid, c['etat'], d, verdict, det))
        if c['etat'] != 'officielle': reste.append(f"- **{c['nom']}** (`{cid}`, {c['etat']}) : {c['source'].get('note', '')}")
    if reste: lignes += ['', 'Ce qui reste à relever ou à confirmer :', ''] + reste
    return '\n'.join(lignes), bilan


def main():
    if '--appliquer' in sys.argv:
        return appliquer(sys.argv[sys.argv.index('--appliquer') + 1], '--forcer' in sys.argv)
    t, bilan = tableau(); faux = 0
    for cid, etat, d, verdict, det in bilan:
        print(f"{cid:12} {etat:12} {'carte bonne' if not d else 'CARTE À CORRIGER : ' + ' ; '.join(d):40} app : {verdict}" + (f' ({len(det)})' if det else ''))
        if '-v' in sys.argv:
            for x in det: print('      ', x)
        faux += bool(d)
    p = os.path.join(CARTES, 'LISEZMOI.md'); s = open(p, encoding='utf-8').read()
    a, b = '<!-- tableau : écrit par outils/parcours/cartes.py -->', '<!-- fin du tableau -->'
    if a in s and b in s:
        s = s[:s.index(a) + len(a)] + '\n' + t + '\n' + s[s.index(b):]
        open(p, 'w', encoding='utf-8').write(s); print('Tableau de cartes/LISEZMOI.md réécrit.')
    sys.exit(1 if faux else 0)


if __name__ == '__main__':
    main()
