#!/usr/bin/env python3
"""Branche un parcours dans la liste des golfs, d'après sa fiche, son fichier de données et sa carte de score.

    python3 outils/parcours/brancher.py <id> [<id> ...] [--essai]

Écrit ou remplace sa ligne dans catalogue.json (à la racine), que lisent la bêta, teeline.eu/app et l'app iPhone : une fois le fichier
en ligne, le golf est chez tous les joueurs, sans nouvelle version de l'app. Un nouveau parcours se range avant ceux de l'île Maurice.
La liste est ensuite mise au propre par outils/catalogue.mjs (empreintes, traductions, date). Après une traduction ajoutée dans
beta/langues/, relancer « node outils/catalogue.mjs ». Avant de pousser : « node outils/catalogue.mjs --controle ».
Ni sw.js ni beta/sw.js ne changent pour un parcours. Reste à faire à la main : la ligne du vent (outils/parcours/vent_sql.py).

La fiche (outils/parcours/fiches/<id>.json) donne : nom (le club), parcours (le nom du parcours quand le club en a plusieurs),
court, ville, zone, cle (préfixe des réglages gardés dans le téléphone), principal (couleur par défaut), notes_plus."""
import sys, os, re, json, subprocess

ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.normpath(ICI + '/../..')
sys.path.insert(0, RAC + '/outils/lidar'); import sources
FR = dict(white='blanc', yellow='jaune', blue='bleu', red='rouge', orange='orange', black='noir')
FRP = dict(white='blancs', yellow='jaunes', blue='bleus', red='rouges', orange='orange')
MOIS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
ARBRES = ("Arbres : carte mondiale de la hauteur de la végétation (CHMv2, Meta et World Resources Institute, CC BY 4.0, images satellite © Vantor, données modifiées), "
          "à quelques mètres près.")
REPERE = 'heritage'   # les nouveaux parcours se rangent avant l'île Maurice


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
    if F.get('arbres') == 'chm': notes.append(ARBRES)   # posés par outils/lidar/arbres_chm.py
    notes.append(f"{', '.join(quoi)} et lignes de jeu : OpenStreetMap (© contributeurs, licence ODbL)." + (' ' + F['note_trace'] if F.get('note_trace') else ''))
    coul = ', '.join(FR[c] for c in tees)
    a, m, j = K['source']['releve_le'].split('-'); date = f'{int(j)} {MOIS[int(m) - 1]} {a}'
    site = re.sub(r'^https?://(www[.])?|/$', '', K.get('site') or '')
    if K['source'].get('genre') == 'OpenStreetMap':
        notes.append(f"Par, handicaps et distances ({coul}) : relevés dans OpenStreetMap, à confirmer avec la carte de score du club.")
    elif K['source'].get('genre') == 'page publique':
        notes.append(f"Par, handicaps et distances ({coul}) : carte de score publique (relevée le {date}), à confirmer avec la carte du club." + (' ' + F['note_carte'] if F.get('note_carte') else ''))
    else:
        notes.append(f"Par, handicaps et distances ({coul}) : carte de score du club ({site}, relevée le {date})." + (' ' + F['note_carte'] if F.get('note_carte') else ''))
    est = sum(1 for t in D['tees'] if t.get('est')); tot = len(D['tees'])
    if est and est >= tot - 2:
        notes.append(f"Pas de repères de départ dans OpenStreetMap : {est} repères estimés sur la ligne de jeu, à la distance de la carte (± 10 à 15 m).")
    elif est:
        notes.append(f"Départs : {est} repère{'s' if est > 1 else ''} sur {tot} estimé{'s' if est > 1 else ''} sur la ligne de jeu, à la distance de la carte (± 10 à 15 m).")
    np = F.get('notes_plus', []); notes += [np] if isinstance(np, str) else np   # une phrase seule ou une liste
    notes.append("Distance au drapeau : à vol d'oiseau, avec la précision du GPS du téléphone (souvent 3 à 10 m).")
    pr = D['proj']
    e = dict(ll=[round(pr['lat0'], 5), round(pr['lon0'], 5)], lidar=f'lidar/{cid}/', nh=nh, par=par, len=milliers(total) + ' m', lenT=FRP[main], full=club, zone=F['zone'], pk=pk,
             file=f'data-{cid}.json', name=parc or club, short=court, sub=sub, key=F['cle'], tees=tees, main=main)
    for k in ('pays', 'region'):   # hors de France : pays et région forcés
        if F.get(k): e[k] = F[k]
    e['pars'] = [h['par'] for h in H]
    if F.get('tel'):   # l'accueil du golf
        assert re.fullmatch(r'\+\d[\d ]{6,18}', F['tel']), 'tel : indicatif complet, par exemple +33559037180'
        e['tel'] = F['tel']
    e.update(taille=0, v='0')   # remplis par outils/catalogue.mjs
    if S['cr']: e['cr'] = S['cr']
    e['notes'] = notes
    return e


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
    f = f'{RAC}/catalogue.json'; C = json.load(open(f, encoding='utf-8')); P = C['parcours']
    for cid in ids:
        if not essai: alleger(cid)
        assert re.fullmatch('[a-z]+', cid), "l'identifiant d'un parcours n'a que des minuscules sans accent (outils/controle/audit.py)"
        e = entree(cid); vieux = P.get(cid)
        if vieux and vieux.get('tel') and not e.get('tel'): e['tel'] = vieux['tel']   # relevé avant que les fiches portent « tel »
        if vieux or REPERE not in P: P[cid] = e
        else: P = C['parcours'] = {k: v for a, b in P.items() for k, v in (((cid, e), (a, b)) if a == REPERE else ((a, b),))}
        print(f"{cid} : {e['short']} ({e['zone']}), {e['nh']} trous, par {e['par']}")
        if essai: print(json.dumps(e, ensure_ascii=False))
    if not essai:
        open(f, 'w', encoding='utf-8').write(json.dumps(C, ensure_ascii=False, separators=(',', ':')))
        subprocess.run(['node', f'{RAC}/outils/catalogue.mjs'], check=True)


if __name__ == '__main__':
    main()
