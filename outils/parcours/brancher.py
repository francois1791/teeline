#!/usr/bin/env python3
"""Branche un parcours dans la bêta, d'après sa fiche, son fichier de données et sa carte de score.

    python3 outils/parcours/brancher.py <id> [<id> ...] [--essai]

Écrit ou remplace, pour chaque parcours :
  - son entrée dans COURSES (beta/index.html), rangée avant les parcours de l'île Maurice ;
  - le téléphone de l'accueil du golf dans TEL (beta/index.html), si la fiche porte `tel` ;
  - la taille de son fichier de données dans la table de getJSON (barre de chargement) ;
  - sa ligne dans beta/parcours.js (par de chaque trou), dans FICHIER et COURT de beta/statistiques.js, dans FICHIER de beta/vip.js.
On peut relancer autant de fois qu'on veut. Reste à faire à la main : la version du cache (beta/sw.js et sw.js), le lot dans
beta/LISEZMOI.md, la ligne du vent (outils/parcours/vent_sql.py).

La fiche (outils/parcours/fiches/<id>.json) donne : nom (le club), parcours (le nom du parcours quand le club en a plusieurs),
court, ville, zone, cle (préfixe des réglages gardés dans le téléphone), principal (couleur par défaut), notes_plus."""
import sys, os, re, json, subprocess

ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.normpath(ICI + '/../..')
sys.path.insert(0, RAC + '/outils/lidar'); import sources
FR = dict(white='blanc', yellow='jaune', blue='bleu', red='rouge', orange='orange', black='noir')
FRP = dict(white='blancs', yellow='jaunes', blue='bleus', red='rouges', orange='orange')
MOIS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
REPERE = ' heritage:{ll:'   # les nouveaux parcours de France se rangent avant l'île Maurice


def js(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"


def milliers(n):
    return f'{n:,}'.replace(',', ' ')


def liste(mots):
    return mots[0] if len(mots) == 1 else ', '.join(mots[:-1]) + ' et ' + mots[-1]


def entree(cid):
    F = json.load(open(f'{ICI}/fiches/{cid}.json', encoding='utf-8'))
    if F.get('attente'): raise SystemExit(f"{cid} : en attente. {F['attente']}")
    D = json.load(open(f'{RAC}/data-{cid}.json', encoding='utf-8'))
    K = json.load(open(f'{RAC}/cartes/{cid}.json', encoding='utf-8'))
    H = sorted(D['holes'], key=lambda h: h['n']); nh = len(H); par = sum(h['par'] for h in H)
    tees = list(H[0]['dist'].keys())
    main = F.get('principal') or ('yellow' if 'yellow' in tees else tees[0])
    total = sum(h['dist'][main] for h in H)
    club = F['nom']; parc = F.get('parcours'); court = F['court']; ville = F['ville']
    pk = f"{F.get('club_court', club)} · {nh} trous · par {par}" if parc else f'{nh} trous · par {par}'
    sub = f'{ville} · {club} · {nh} trous · par {par}' if parc else f'{ville} · {nh} trous · par {par}'
    kinds = {a['k'] for a in D['areas']}
    quoi = ['Greens'] + [n for k, n in (('tee', 'départs'), ('bunker', 'bunkers'), ('fairway', 'fairways'), ('water', "obstacles d'eau")) if k in kinds]
    S = sources.SOURCES.get(F.get('relief'), sources.IGN)
    notes = [S['relief']]
    notes.append(f"{', '.join(quoi)} et lignes de jeu : OpenStreetMap (© contributeurs, licence ODbL)." + (' ' + F['note_trace'] if F.get('note_trace') else ''))
    coul = ', '.join(FR[c] for c in tees)
    a, m, j = K['source']['releve_le'].split('-'); date = f'{int(j)} {MOIS[int(m) - 1]} {a}'
    site = re.sub(r'^https?://(www[.])?|/$', '', K['site'])
    if K['source'].get('genre') == 'OpenStreetMap':
        notes.append(f"Par, handicaps et distances ({coul}) : relevés dans OpenStreetMap, à confirmer avec la carte de score du club.")
    elif K['source'].get('genre') == 'page publique':
        notes.append(f"Par, handicaps et distances ({coul}) : carte de score publique (relevée le {date}), à confirmer avec la carte du club." + (' ' + F['note_carte'] if F.get('note_carte') else ''))
    else:
        notes.append(f"Par, handicaps et distances ({coul}) : carte de score du club ({site}, relevée le {date})." + (' ' + F['note_carte'] if F.get('note_carte') else ''))
    est = sum(1 for t in D['tees'] if t.get('est')); tot = len(D['tees'])
    if est and est >= tot - 2:
        notes.append(f"Pas de repères de départ dans OpenStreetMap : {est} repères estimés sur la ligne de jeu, à la distance de la carte (± 10 à 15 m). À corriger sur place en mode contributeur.")
    elif est:
        notes.append(f"Départs : {est} repère{'s' if est > 1 else ''} sur {tot} estimé{'s' if est > 1 else ''} sur la ligne de jeu, à la distance de la carte (± 10 à 15 m). À corriger sur place en mode contributeur.")
    np = F.get('notes_plus', []); notes += [np] if isinstance(np, str) else np   # une phrase seule ou une liste
    notes.append("Distance au drapeau : à vol d'oiseau, avec la précision du GPS du téléphone (souvent 3 à 10 m).")
    pr = D['proj']
    l1 = (f" {cid}:{{ll:[{pr['lat0']:.5f},{pr['lon0']:.5f}],lidar:'lidar/{cid}/',nh:{nh},par:{par},len:{js(milliers(total) + ' m')},lenT:{js(FRP[main])},"
          f"full:{js(club)},zone:{js(F['zone'])},pk:{js(pk)},file:'data-{cid}.json',name:{js(parc or club)},short:{js(court)},sub:{js(sub)},"
          f"key:{js(F['cle'])},tees:[{','.join(js(t) for t in tees)}],main:{js(main)},"
          + ''.join(f"{k}:{js(F[k])}," for k in ('pays', 'region') if F.get(k)))   # hors de France : pays et région forcés
    l2 = '  ' + (f"cr:{js(S['cr'])}," if S['cr'] else '') + 'notes:[' + ','.join(js(n) for n in notes) + ']},'
    return F, D, l1 + '\n' + l2, [h['par'] for h in H]


def remplacer_dict(s, debut, cle, valeur):
    """Dans le littéral {…} qui suit `debut`, met cle:valeur (ajout en fin ou remplacement)."""
    i = s.index(debut) + len(debut); j = s.index('}', i); corps = s[i:j]
    motif = re.compile(r"(^|,)('?%s'?):[^,]*" % re.escape(cle))
    if motif.search(corps): corps = motif.sub(lambda m: f'{m.group(1)}{m.group(2)}:{valeur}', corps, count=1)
    else: corps = corps + f",{cle if re.fullmatch('[a-z]+', cle) else js(cle)}:{valeur}"
    return s[:i] + corps + s[j:]


def alleger(cid):
    """Un nouveau parcours part sans l'ancien relief grossier (dem.b64, les trois quarts du fichier) : la bêta lit relief.bin.
    Un parcours déjà en ligne garde le sien, car les apps installées avant la v122 en ont besoin."""
    f = f'data-{cid}.json'
    vieux = subprocess.run(['git', '-C', RAC, 'show', f'origin/main:{f}'], capture_output=True)
    if vieux.returncode == 0 and b'"b64"' in vieux.stdout: return
    D = json.load(open(f'{RAC}/{f}', encoding='utf-8'))
    if D['dem'].pop('b64', None) is not None and os.path.getsize(f'{RAC}/lidar/{cid}/relief.bin') > 1000:
        open(f'{RAC}/{f}', 'w', encoding='utf-8').write(json.dumps(D, ensure_ascii=False, separators=(',', ':')))


def main():
    ids = [a for a in sys.argv[1:] if not a.startswith('--')]; essai = '--essai' in sys.argv
    p = f'{RAC}/beta/index.html'; s = open(p, encoding='utf-8').read()
    pj = f'{RAC}/beta/parcours.js'; sj = open(pj, encoding='utf-8').read()
    ps = f'{RAC}/beta/statistiques.js'; ss = open(ps, encoding='utf-8').read()
    pv = f'{RAC}/beta/vip.js'; sv = open(pv, encoding='utf-8').read()
    for cid in ids:
        if not essai: alleger(cid)
        assert re.fullmatch('[a-z]+', cid), "l'identifiant d'un parcours n'a que des minuscules sans accent (outils/controle/audit.py)"
        F, D, bloc, pars = entree(cid)
        m = re.search(r"\n %s:\{ll:.*\n  (?:cr:.*?,)?notes:.*\]\}," % cid, s)
        if m: s = s[:m.start()] + '\n' + bloc + s[m.end():]
        else:
            i = s.index('\n' + REPERE); s = s[:i] + '\n' + bloc + s[i:]
        taille = os.path.getsize(f'{RAC}/data-{cid}.json')
        s = remplacer_dict(s, 'getJSON(CO.file,{', f'data-{cid}.json', str(taille))
        ligne = f"  {cid}:{{nom:{js(F['court'])},par:[{','.join(map(str, pars))}]}},"
        mj = re.search(r"\n  %s:\{nom:.*\}," % cid, sj)
        if mj: sj = sj[:mj.start()] + '\n' + ligne + sj[mj.end():]
        else:
            i = sj.index('\n};\nexport const nomParcours'); sj = sj[:i] + '\n' + ligne + sj[i:]
        ss = remplacer_dict(ss, 'const FICHIER={', cid, js(f'data-{cid}.json')); ss = remplacer_dict(ss, 'const COURT={', cid, js(F['court']))
        sv = remplacer_dict(sv, 'const FICHIER={', cid, js(f'data-{cid}.json'))
        print(f"{cid} : {F['court']} ({F['zone']}), {len(pars)} trous, par {sum(pars)}, données {taille} octets")
        if F.get('tel'):
            # Téléphone de l'accueil du golf (format +33…), rangé dans TEL sous le nom du golf.
            assert re.fullmatch(r'\+\d[\d ]{7,16}', F['tel']), 'tel : indicatif complet, par exemple +33559037180'
            golf = F['nom'].split(' · ')[0]; i = s.index('const TEL={') + 11; j = s.index('};', i); cle = js(golf) + ':'
            corps = s[i:j]; k = corps.find(cle)
            if k >= 0: corps = re.sub(re.escape(cle) + r"'[^']*'", lambda m: cle + js(F['tel']), corps, count=1)
            else: corps += ',' + cle + js(F['tel'])
            s = s[:i] + corps + s[j:]
        if essai: print(bloc)
    if not essai:
        for q, t in ((p, s), (pj, sj), (ps, ss), (pv, sv)): open(q, 'w', encoding='utf-8').write(t)


if __name__ == '__main__':
    main()
