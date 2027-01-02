#!/usr/bin/env python3
"""Change le relief d'un parcours déjà dans l'app, sans refaire son tracé (les fichiers .osm d'origine ne servent pas).

    python3 outils/parcours/relever.py <clé de sources.py> <id> [<id> ...]

Met la clé dans la fiche, la source dans data-<id>.json, refait lidar/<id>/ et garde le reste : surfaces, trous, départs, cartes.
Ensuite : outils/parcours/brancher.py <id> ... (la note et le crédit du catalogue), et les contrôles habituels."""
import base64, json, os, re, sys, tempfile
import numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.normpath(ICI + '/../..'); ATELIER = os.environ.get('TEE_ATELIER', '/home/user/w')
sys.path.insert(0, RAC + '/outils/lidar'); import sources


def relever(cid, cle):
    f = f'{ICI}/fiches/{cid}.json'; d = f'{RAC}/data-{cid}.json'; F = json.load(open(f, encoding='utf-8')); D = json.load(open(d, encoding='utf-8'))
    vieux, S = sources.SOURCES[F['relief']], sources.SOURCES[cle]
    if vieux['court'] != S['court']:
        assert vieux['court'] in D['src'], (cid, D['src']); D['src'] = D['src'].replace(vieux['court'], S['court'])
        t = open(d, encoding='utf-8').read(); open(d, 'w', encoding='utf-8').write(t.replace(json.dumps(vieux['court'], ensure_ascii=False)[1:-1], json.dumps(S['court'], ensure_ascii=False)[1:-1], 1))
        assert json.load(open(d, encoding='utf-8')) == D, cid
    t = open(f, encoding='utf-8').read(); open(f, 'w', encoding='utf-8').write(re.sub(r'("relief":\s*)"[a-z0-9]+"', rf'\1"{cle}"', t, count=1)); assert json.load(open(f))['relief'] == cle
    n = D['dem']; n.setdefault('b64', base64.b64encode(np.zeros(n['w'] * n['h'], '<i2').tobytes()).decode())   # le vieux relief, à plat
    raw = f'{ATELIER}/raw'; os.makedirs(raw, exist_ok=True); os.chdir(ATELIER)
    with tempfile.NamedTemporaryFile('w', suffix='.json') as q:
        json.dump(D, q); q.flush(); __import__(S['module']).fetch(q.name, cid, out=raw)
        import prep_carte; prep_carte.build(q.name, cid, f'{RAC}/lidar/{cid}')


if __name__ == '__main__':
    for c in sys.argv[2:]: relever(c, sys.argv[1])
